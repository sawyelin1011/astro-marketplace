import { createDatabase } from '../../lib/database/adapter'
import { requireAuth, requireRole, requireStoreAccess } from '../../lib/auth/jwt'
import { hashPassword } from '../../lib/auth/password'
import type { User, UserRole, PaginatedResponse } from '../../../types'

export default defineEventHandler(async (event) => {
  const user = requireAuth(event)
  
  try {
    const db = createDatabase()
    const query = getQuery(event)
    const page = parseInt(query.page as string) || 1
    const limit = parseInt(query.limit as string) || 20
    const offset = (page - 1) * limit
    const search = query.search as string || ''
    const role = query.role as UserRole
    const storeId = query.storeId ? parseInt(query.storeId as string) : undefined

    // Build WHERE clause
    let whereClause = '1=1'
    const params: any[] = []

    // Non-admin users can only see users from their store
    if (user.role !== 'admin') {
      if (!user.storeId) {
        throw createError({
          statusCode: 403,
          statusMessage: 'Access denied'
        })
      }
      whereClause += ' AND store_id = ?'
      params.push(user.storeId)
    } else if (storeId) {
      // Admin filtering by store
      whereClause += ' AND store_id = ?'
      params.push(storeId)
    }

    if (search) {
      whereClause += ' AND (email LIKE ? OR first_name LIKE ? OR last_name LIKE ?)'
      const searchPattern = `%${search}%`
      params.push(searchPattern, searchPattern, searchPattern)
    }

    if (role) {
      whereClause += ' AND role = ?'
      params.push(role)
    }

    // Get total count
    const countResult = await db
      .prepare(`SELECT COUNT(*) as total FROM users WHERE ${whereClause}`)
      .bind(...params)
      .first<{ total: number }>()

    const total = countResult?.total || 0

    // Get users with pagination
    const usersResult = await db
      .prepare(`
        SELECT * FROM users 
        WHERE ${whereClause}
        ORDER BY created_at DESC
        LIMIT ? OFFSET ?
      `)
      .bind(...params, limit, offset)
      .all()

    const users: User[] = usersResult.results.map((userRecord: any) => ({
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
    }))

    const totalPages = Math.ceil(total / limit)

    const response: PaginatedResponse<User> = {
      success: true,
      data: users,
      pagination: {
        page,
        limit,
        total,
        totalPages
      }
    }

    return response
  } catch (error) {
    console.error('[admin/users] error:', error)
    
    if (error.statusCode) {
      throw error
    }
    
    throw createError({
      statusCode: 500,
      statusMessage: 'Failed to fetch users'
    })
  }
})