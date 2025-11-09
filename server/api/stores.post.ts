import { createDatabase } from '../lib/database/adapter'
import { requireRole } from '../lib/auth/jwt'
import type { Store } from '../../types'

export default defineEventHandler(async (event) => {
  const user = requireRole(event, 'admin')
  
  try {
    const body = await readBody(event)
    const { slug, name, description, domain, logoUrl, settings } = body

    // Validate required fields
    if (!slug || !name) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Slug and name are required'
      })
    }

    // Validate slug format
    if (!/^[a-z0-9-]+$/.test(slug)) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Slug must contain only lowercase letters, numbers, and hyphens'
      })
    }

    const db = createDatabase()

    // Check if slug already exists
    const existingStore = await db
      .prepare('SELECT id FROM stores WHERE slug = ?')
      .bind(slug)
      .first()

    if (existingStore) {
      throw createError({
        statusCode: 409,
        statusMessage: 'Store with this slug already exists'
      })
    }

    // Create store
    const result = await db
      .prepare(`
        INSERT INTO stores (slug, name, description, domain, logo_url, settings, is_active)
        VALUES (?, ?, ?, ?, ?, ?, 1)
      `)
      .bind(
        slug,
        name,
        description || '',
        domain || '',
        logoUrl || '',
        JSON.stringify(settings || {})
      )
      .run()

    const storeId = result.meta?.lastInsertRowid as number

    // Fetch created store
    const storeRecord = await db
      .prepare('SELECT * FROM stores WHERE id = ?')
      .bind(storeId)
      .first()

    const store: Store = {
      id: storeRecord.id,
      slug: storeRecord.slug,
      name: storeRecord.name,
      description: storeRecord.description,
      domain: storeRecord.domain,
      logoUrl: storeRecord.logo_url,
      settings: JSON.parse(storeRecord.settings || '{}'),
      isActive: !!storeRecord.is_active,
      createdAt: storeRecord.created_at,
      updatedAt: storeRecord.updated_at
    }

    return {
      success: true,
      data: store
    }
  } catch (error) {
    console.error('[stores] POST error:', error)
    
    if (error.statusCode) {
      throw error
    }
    
    throw createError({
      statusCode: 500,
      statusMessage: 'Failed to create store'
    })
  }
})