import { findUserByEmail } from '../../lib/repositories/users'
import { createDatabase } from '../../lib/database/adapter'
import { generateJWT, setJWTCookie } from '../../lib/auth/jwt'
import { verifyPassword } from '../../lib/auth/password'
import type { User } from '../../../types'

export default defineEventHandler(async (event) => {
  try {
    const body = await readBody(event)
    const { email, password } = body
    
    if (typeof email !== 'string' || typeof password !== 'string') {
      throw createError({
        statusCode: 400,
        statusMessage: 'Invalid payload'
      })
    }

    const db = createDatabase()

    const userRecord = await findUserByEmail(db, email)
    if (!userRecord || !userRecord.password_hash || !verifyPassword(password, userRecord.password_hash)) {
      // Add delay to prevent timing attacks
      await new Promise(resolve => setTimeout(resolve, 300))
      throw createError({
        statusCode: 401,
        statusMessage: 'Invalid email or password'
      })
    }

    // Update last login
    await db
      .prepare('UPDATE users SET last_login = ? WHERE id = ?')
      .bind(Math.floor(Date.now() / 1000), userRecord.id)
      .run()

    // Transform to User type
    const user: User = {
      id: userRecord.id,
      email: userRecord.email,
      role: userRecord.role,
      firstName: userRecord.first_name,
      lastName: userRecord.last_name,
      phone: userRecord.phone,
      avatarUrl: userRecord.avatar_url,
      emailVerified: !!userRecord.email_verified,
      storeId: userRecord.store_id,
      lastLogin: Math.floor(Date.now() / 1000),
      isAdmin: !!userRecord.is_admin
    }

    // Generate JWT token
    const token = generateJWT(user)
    
    // Set JWT cookie
    setJWTCookie(event, token)

    return {
      success: true,
      user,
      token
    }
  } catch (error) {
    console.error('[auth/login] error', error)
    
    if (error.statusCode) {
      throw error
    }
    
    throw createError({
      statusCode: 500,
      statusMessage: 'Internal Server Error'
    })
  }
})
