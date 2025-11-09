// Shared TypeScript types for the Nitro server

export interface User {
  id: number
  email: string
  role: UserRole
  firstName?: string
  lastName?: string
  phone?: string
  avatarUrl?: string
  emailVerified: boolean
  storeId?: number
  sessionId?: string
  lastLogin?: number
  isAdmin: boolean
}

export type UserRole = 'admin' | 'store_owner' | 'customer' | 'reseller'

export interface SessionData {
  id: string
  userId: number
  createdAt: number
  expiresAt: number
}

export interface Store {
  id: number
  slug: string
  name: string
  description: string
  domain: string
  logoUrl: string
  settings: Record<string, any>
  isActive: boolean
  createdAt: number
  updatedAt: number
}

export interface Product {
  id: number
  slug: string
  title: string
  description: string
  descriptionHtml?: string
  shortDescription?: string
  marketplaceUrls?: Record<string, string>
  priceCents: number
  stock: number
  imageUrl: string
  allowDirectPurchase: boolean
  type: ProductType
  meta: Record<string, any>
  fileUrl?: string
  fileSize?: number
  downloadLimit?: number
  activationCodes?: string[]
  gameAccountData?: Record<string, any>
  coinAmount?: number
  gsmServiceData?: Record<string, any>
  isFeatured: boolean
  tags?: string[]
  storeId?: number
  affiliate?: AffiliateLink | null
  gallery?: string[]
  categories?: string[]
  rating?: number
  soldCount?: number
  location?: string
  storeName?: string
  freeShipping?: boolean
}

export type ProductType = 'digital_download' | 'activation_code' | 'game_account' | 'game_coin' | 'gsm_service'

export interface AffiliateLink {
  label: string
  targetUrl: string
  clickCount?: number
}

export interface Category {
  id: number
  slug: string
  name: string
  storeId?: number
}

export interface Settings {
  purchasingEnabled: boolean
  siteTitle?: string
  siteDescription?: string
  primaryColor?: string
  ogImage?: string
  canonicalDomain?: string
}

export interface PagesContent {
  aboutHtml?: string
  privacyHtml?: string
  policyHtml?: string
  heroTitle?: string
  heroSubtitle?: string
}

export interface UserRecord {
  id: number
  email: string
  password_hash: string | null
  is_admin: number
  role: UserRole
  first_name: string
  last_name: string
  phone: string
  avatar_url: string
  email_verified: number
  store_id: number | null
  last_login: number | null
  created_at: number
  updated_at: number
}

export interface Plugin {
  id: number
  name: string
  slug: string
  version: string
  description: string
  author: string
  status: PluginStatus
  config: Record<string, any>
  storeId?: number
  installedAt: number
  updatedAt: number
}

export type PluginStatus = 'enabled' | 'disabled' | 'error'

export interface Order {
  id: number
  userId: number
  storeId?: number
  totalCents: number
  status: OrderStatus
  createdAt: number
  updatedAt: number
  items?: OrderItem[]
}

export type OrderStatus = 'pending' | 'paid' | 'shipped' | 'delivered' | 'cancelled' | 'refunded'

export interface OrderItem {
  id: number
  orderId: number
  productId: number
  quantity: number
  priceCents: number
  product?: Product
}

export interface DownloadLink {
  id: number
  orderItemId: number
  userId: number
  productId: number
  signedUrl: string
  expiresAt: number
  downloadCount: number
  maxDownloads: number
  createdAt: number
}

export interface AffiliateTracking {
  id: number
  affiliateId: number
  referredUserId?: number
  productId?: number
  orderId?: number
  storeId?: number
  clickId: string
  commissionRate: number
  commissionCents: number
  status: AffiliateStatus
  createdAt: number
  updatedAt: number
}

export type AffiliateStatus = 'pending' | 'approved' | 'rejected'

export interface ApiKey {
  id: number
  name: string
  keyHash: string
  permissions: string[]
  storeId?: number
  isActive: boolean
  expiresAt?: number
  lastUsed?: number
  createdAt: number
}

export interface AuditLog {
  id: number
  userId?: number
  storeId?: number
  action: string
  resourceType: string
  resourceId?: number
  oldValues: Record<string, any>
  newValues: Record<string, any>
  ipAddress: string
  userAgent: string
  createdAt: number
}

// JWT Payload
export interface JWTPayload {
  userId: number
  email: string
  role: UserRole
  storeId?: number
  iat?: number
  exp?: number
}

// Plugin System Types
export interface PluginHook {
  name: string
  handler: Function
  priority?: number
}

export interface PluginContext {
  store: any
  user?: User
  config: Record<string, any>
  emit: (event: string, data: any) => void
}

export interface PluginManifest {
  name: string
  version: string
  description: string
  author: string
  hooks: string[]
  config: Record<string, any>
  dependencies?: string[]
}

// API Response Types
export interface ApiResponse<T = any> {
  success: boolean
  data?: T
  error?: string
  message?: string
}

export interface PaginatedResponse<T = any> extends ApiResponse<T[]> {
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

// Event context extension for auth middleware
declare module 'h3' {
  interface H3EventContext {
    user?: User
    store?: Store
  }
}