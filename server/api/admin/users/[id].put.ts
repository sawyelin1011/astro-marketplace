import { createDatabase } from '../../lib/database/adapter'
import { requireRole } from '../../lib/auth/jwt'
import { hashPassword } from '../../lib/auth/password'
import type { User, UserRole } from '../../../types'

export default defineEventHandler(async (event) => {
  const user = requireRole(event, 'admin')
  
  try {
    const userId = parseInt(getRouterParam(event, 'id') as string)
    if (!userId || isNaN(userId)) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Invalid user ID'
      })
    }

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
      emailVerified 
    } = body

    const db = createDatabase()

    // Check if user exists
    const existingUser = await db
      .prepare('SELECT * FROM users WHERE id = ?')
      .bind(userId)
      .first()

    if (!existingUser) {
      throw createError({
        statusCode: 404,
        statusMessage: 'User not found'
      })
    }

    // Validate email uniqueness if changed
    if (email && email !== existingUser.email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!emailRegex.test(email)) {
        throw createError({
          statusCode: 400,
          statusMessage: 'Invalid email format'
        })
      }

      const emailExists = await db
        .prepare('SELECT id FROM users WHERE email = ? AND id != ?')
        .bind(email, userId)
        .first()

      if (emailExists) {
        throw createError({
          statusCode: 409,
          statusMessage: 'Email already exists'
        })
      }
    }

    // Validate role if changed
    if (role) {
      const validRoles: UserRole[] = ['admin', 'store_owner', 'customer', 'reseller']
      if (!validRoles.includes(role)) {
        throw createError({
          statusCode: 400,
          statusMessage: 'Invalid role'
        })
      }
    }

    // Validate store access if provided
    if (storeId !== undefined && storeId !== null) {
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

    // Build update query
    const updates: string[] = []
    const params: any[] = []

    if (email !== undefined) {
      updates.push('email = ?')
      params.push(email)
    }

    if (password) {
      updates.push('password_hash = ?')
      params.push(hashPassword(password))
    }

    if (role !== undefined) {
      updates.push('role = ?')
      updates.push('is_admin = ?')
      params.push(role, role === 'admin' ? 1 : 0)
    }

    if (firstName !== undefined) {
      updates.push('first_name = ?')
      params.push(firstName)
    }

    if (lastName !== undefined) {
      updates.push('last_name = ?')
      params.push(lastName)
    }

    if (phone !== undefined) {
      updates.push('phone = ?')
      params.push(phone)
    }

    if (avatarUrl !== undefined) {
      updates.push('avatar_url = ?')
      params.push(avatarUrl)
    }

    if (emailVerified !== undefined) {
      updates.push('email_verified = ?')
      params.push(emailVerified ? 1 : 0)
    }

    if (storeId !== undefined) {
      updates.push('store_id = ?')
      params.push(storeId)
    }

    if (updates.length === 0) {
      throw createError({
        statusCode: 400,
        statusMessage: 'No fields to update'
      })
    }

    updates.push('updated_at = ?')
    params.push(Math.floor(Date.now() / 1000))
    params.push(userId)

    // Update user
    await db
      .prepare(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`)
      .bind(...params)
      .run()

    // Fetch updated user
    const userRecord = await db
      .prepare('SELECT * FROM users WHERE id = ?')
      .bind(userId)
      .first()

    const updatedUser: User = {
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
      data: updatedUser
    }
  } catch (error) {
    console.error('[admin/users] PUT error:', error)
    
    if (error.statusCode) {
      throw error
    }
    
    throw createError({
      statusCode: 500,
      statusMessage: 'Failed to update user'
    })
  }
})