import jwt from 'jsonwebtoken'
import type { JWTPayload, User, UserRole } from '../../types'

const JWT_COOKIE_NAME = 'astro_jwt'
const DEFAULT_JWT_EXPIRY = '7d'

export interface JWTAuthResult {
  success: boolean
  user?: User
  token?: string
  error?: string
}

export function generateJWT(user: User): string {
  const config = useRuntimeConfig()
  const payload: JWTPayload = {
    userId: user.id,
    email: user.email,
    role: user.role,
    storeId: user.storeId
  }

  return jwt.sign(payload, config.jwtSecret, {
    expiresIn: DEFAULT_JWT_EXPIRY,
    issuer: 'astro-marketplace',
    audience: 'astro-marketplace-users'
  })
}

export function verifyJWT(token: string): JWTPayload | null {
  try {
    const config = useRuntimeConfig()
    const decoded = jwt.verify(token, config.jwtSecret, {
      issuer: 'astro-marketplace',
      audience: 'astro-marketplace-users'
    }) as JWTPayload
    
    return decoded
  } catch (error) {
    console.warn('[JWT] Verification failed:', error.message)
    return null
  }
}

export function setJWTCookie(event: any, token: string): void {
  setCookie(event, JWT_COOKIE_NAME, token, {
    maxAge: 60 * 60 * 24 * 7, // 7 days
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/'
  })
}

export function clearJWTCookie(event: any): void {
  deleteCookie(event, JWT_COOKIE_NAME, {
    path: '/'
  })
}

export function getJWTFromRequest(event: any): string | null {
  // Try to get from cookie first
  const token = getCookie(event, JWT_COOKIE_NAME)
  if (token) {
    return token
  }

  // Try Authorization header
  const authHeader = getHeader(event, 'authorization')
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.substring(7)
  }

  return null
}

export function hasRole(user: User | JWTPayload, requiredRole: UserRole): boolean {
  const roleHierarchy = {
    'customer': 0,
    'reseller': 1,
    'store_owner': 2,
    'admin': 3
  }

  const userLevel = roleHierarchy[user.role] || 0
  const requiredLevel = roleHierarchy[requiredRole] || 0

  return userLevel >= requiredLevel
}

export function canAccessStore(user: User | JWTPayload, storeId: number): boolean {
  // Admins can access any store
  if (user.role === 'admin') {
    return true
  }

  // Store owners can only access their own store
  if (user.role === 'store_owner') {
    return user.storeId === storeId
  }

  // Other roles can access if they belong to the store
  return user.storeId === storeId
}

export function requireAuth(event: any): JWTPayload {
  const token = getJWTFromRequest(event)
  if (!token) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Authentication required'
    })
  }

  const payload = verifyJWT(token)
  if (!payload) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Invalid or expired token'
    })
  }

  return payload
}

export function requireRole(event: any, requiredRole: UserRole): JWTPayload {
  const payload = requireAuth(event)
  
  if (!hasRole(payload, requiredRole)) {
    throw createError({
      statusCode: 403,
      statusMessage: 'Insufficient permissions'
    })
  }

  return payload
}

export function requireStoreAccess(event: any, storeId: number): JWTPayload {
  const payload = requireAuth(event)
  
  if (!canAccessStore(payload, storeId)) {
    throw createError({
      statusCode: 403,
      statusMessage: 'Access denied for this store'
    })
  }

  return payload
}