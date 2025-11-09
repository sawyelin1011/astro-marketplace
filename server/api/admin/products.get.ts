import { createDatabase } from '../../lib/database/adapter'
import { requireAuth, requireStoreAccess } from '../../lib/auth/jwt'
import type { Product, ProductType, PaginatedResponse } from '../../../types'

export default defineEventHandler(async (event) => {
  const user = requireAuth(event)
  
  try {
    const db = createDatabase()
    const query = getQuery(event)
    const page = parseInt(query.page as string) || 1
    const limit = parseInt(query.limit as string) || 20
    const offset = (page - 1) * limit
    const search = query.search as string || ''
    const type = query.type as ProductType
    const storeId = query.storeId ? parseInt(query.storeId as string) : undefined
    const featured = query.featured === 'true'

    // Build WHERE clause
    let whereClause = '1=1'
    const params: any[] = []

    // Filter by store
    if (user.role !== 'admin') {
      if (!user.storeId) {
        throw createError({
          statusCode: 403,
          statusMessage: 'Access denied'
        })
      }
      whereClause += ' AND p.store_id = ?'
      params.push(user.storeId)
    } else if (storeId) {
      whereClause += ' AND p.store_id = ?'
      params.push(storeId)
    }

    if (search) {
      whereClause += ' AND (p.title LIKE ? OR p.description LIKE ?)'
      const searchPattern = `%${search}%`
      params.push(searchPattern, searchPattern)
    }

    if (type) {
      whereClause += ' AND p.type = ?'
      params.push(type)
    }

    if (featured) {
      whereClause += ' AND p.is_featured = 1'
    }

    // Get total count
    const countResult = await db
      .prepare(`
        SELECT COUNT(*) as total 
        FROM products p 
        WHERE ${whereClause}
      `)
      .bind(...params)
      .first<{ total: number }>()

    const total = countResult?.total || 0

    // Get products with pagination
    const productsResult = await db
      .prepare(`
        SELECT 
          p.*,
          s.name as store_name,
          GROUP_CONCAT(c.name) as categories
        FROM products p
        LEFT JOIN stores s ON p.store_id = s.id
        LEFT JOIN product_categories pc ON p.id = pc.product_id
        LEFT JOIN categories c ON pc.category_id = c.id
        WHERE ${whereClause}
        GROUP BY p.id
        ORDER BY p.created_at DESC
        LIMIT ? OFFSET ?
      `)
      .bind(...params, limit, offset)
      .all()

    const products: Product[] = productsResult.results.map((productRecord: any) => ({
      id: productRecord.id,
      slug: productRecord.slug,
      title: productRecord.title,
      description: productRecord.description,
      priceCents: productRecord.price_cents,
      stock: productRecord.stock,
      imageUrl: productRecord.image_url,
      allowDirectPurchase: !!productRecord.allow_direct_purchase,
      type: productRecord.type,
      meta: JSON.parse(productRecord.meta || '{}'),
      fileUrl: productRecord.file_url,
      fileSize: productRecord.file_size,
      downloadLimit: productRecord.download_limit,
      activationCodes: JSON.parse(productRecord.activation_codes || '[]'),
      gameAccountData: JSON.parse(productRecord.game_account_data || '{}'),
      coinAmount: productRecord.coin_amount,
      gsmServiceData: JSON.parse(productRecord.gsm_service_data || '{}'),
      isFeatured: !!productRecord.is_featured,
      tags: JSON.parse(productRecord.tags || '[]'),
      storeId: productRecord.store_id,
      storeName: productRecord.store_name,
      categories: productRecord.categories ? productRecord.categories.split(',') : []
    }))

    const totalPages = Math.ceil(total / limit)

    const response: PaginatedResponse<Product> = {
      success: true,
      data: products,
      pagination: {
        page,
        limit,
        total,
        totalPages
      }
    }

    return response
  } catch (error) {
    console.error('[admin/products] error:', error)
    
    if (error.statusCode) {
      throw error
    }
    
    throw createError({
      statusCode: 500,
      statusMessage: 'Failed to fetch products'
    })
  }
})