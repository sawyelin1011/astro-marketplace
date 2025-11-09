import { createDatabase } from '../lib/database/adapter'
import { requireAuth, requireRole } from '../lib/auth/jwt'
import type { Store } from '../../types'

export default defineEventHandler(async (event) => {
  const user = requireAuth(event)
  
  // Only admins can list all stores, others can only see their own
  if (user.role !== 'admin' && !user.storeId) {
    throw createError({
      statusCode: 403,
      statusMessage: 'Access denied'
    })
  }

  try {
    const db = createDatabase()
    let query = 'SELECT * FROM stores'
    const params: any[] = []

    if (user.role !== 'admin') {
      query += ' WHERE id = ?'
      params.push(user.storeId)
    }

    query += ' ORDER BY name'

    const results = await db
      .prepare(query)
      .bind(...params)
      .all()

    const stores: Store[] = results.results.map((store: any) => ({
      id: store.id,
      slug: store.slug,
      name: store.name,
      description: store.description,
      domain: store.domain,
      logoUrl: store.logo_url,
      settings: JSON.parse(store.settings || '{}'),
      isActive: !!store.is_active,
      createdAt: store.created_at,
      updatedAt: store.updated_at
    }))

    return {
      success: true,
      data: stores
    }
  } catch (error) {
    console.error('[stores] error:', error)
    throw createError({
      statusCode: 500,
      statusMessage: 'Failed to fetch stores'
    })
  }
})