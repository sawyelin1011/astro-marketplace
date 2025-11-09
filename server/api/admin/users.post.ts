import { createDatabase } from '../../lib/database/adapter'
import { requireRole } from '../../lib/auth/jwt'
import { hashPassword } from '../../lib/auth/password'
import type { User, UserRole } from '../../../types'

export default defineEventHandler(async (event) => {
  const user = requireRole(event, 'admin')
  
  try {
    const body = await readBody(event)
    const { 
      email, 
      password, 
      role, 
      firstName, 
      lastName, 
      phone, 
      avatarUrl, 
      storeId,
      emailVerified = false 
    } = body

    // Validate required fields
    if (!email || !role) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Email and role are required'
      })
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Invalid email format'
      })
    }

    // Validate role
    const validRoles: UserRole[] = ['admin', 'store_owner', 'customer', 'reseller']
    if (!validRoles.includes(role)) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Invalid role'
      })
    }

    const db = createDatabase()

    // Check if email already exists
    const existingUser = await db
      .prepare('SELECT id FROM users WHERE email = ?')
      .bind(email)
      .first()

    if (existingUser) {
      throw createError({
        statusCode: 409,
        statusMessage: 'User with this email already exists'
      })
    }

    // Validate store access if provided
    if (storeId) {
      const store = await db
        .prepare('SELECT id FROM stores WHERE id = ?')
        .bind(storeId)
        .first()

      if (!store) {
        throw createError({
          statusCode: 400,
          statusMessage: 'Store not found'
        })
      }
    }

    // Hash password if provided
    let passwordHash = null
    if (password) {
      passwordHash = hashPassword(password)
    }

    // Create user
    const result = await db
      .prepare(`
        INSERT INTO users (
          email, password_hash, is_admin, role, first_name, last_name, 
          phone, avatar_url, email_verified, store_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .bind(
        email,
        passwordHash,
        role === 'admin' ? 1 : 0,
        role,
        firstName || '',
        lastName || '',
        phone || '',
        avatarUrl || '',
        emailVerified ? 1 : 0,
        storeId || null
      )
      .run()

    const userId = result.meta?.lastInsertRowid as number

    // Fetch created user
    const userRecord = await db
      .prepare('SELECT * FROM users WHERE id = ?')
      .bind(userId)
      .first()

    const newUser: User = {
      id: userRecord.id,
      email: userRecord.email,
      role: userRecord.role,
      firstName: userRecord.first_name,
      lastName: userRecord.last_name,
      phone: userRecord.phone,
      avatarUrl: userRecord.avatar_url,
      emailVerified: !!userRecord.email_verified,
      storeId: userRecord.store_id,
      lastLogin: userRecord.last_login,
      isAdmin: !!userRecord.is_admin
    }

    return {
      success: true,
      data: newUser
    }
  } catch (error) {
    console.error('[admin/users] POST error:', error)
    
    if (error.statusCode) {
      throw error
    }
    
    throw createError({
      statusCode: 500,
      statusMessage: 'Failed to create user'
    })
  }
})