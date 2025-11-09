import { createDatabase } from '../lib/database/adapter'
import { requireAuth, requireStoreAccess } from '../lib/auth/jwt'
import { hashPassword } from '../lib/auth/password'
import type { Product, ProductType } from '../../types'

export default defineEventHandler(async (event) => {
  const user = requireAuth(event)
  
  try {
    const body = await readBody(event)
    const { 
      slug, 
      title, 
      description, 
      priceCents, 
      stock, 
      imageUrl, 
      allowDirectPurchase = true,
      type = 'digital_download',
      meta = {},
      fileUrl,
      fileSize,
      downloadLimit,
      activationCodes,
      gameAccountData,
      coinAmount,
      gsmServiceData,
      isFeatured = false,
      tags,
      categories,
      storeId
    } = body

    // Validate required fields
    if (!slug || !title || !type) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Slug, title, and type are required'
      })
    }

    // Validate slug format
    if (!/^[a-z0-9-]+$/.test(slug)) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Slug must contain only lowercase letters, numbers, and hyphens'
      })
    }

    // Validate product type
    const validTypes: ProductType[] = ['digital_download', 'activation_code', 'game_account', 'game_coin', 'gsm_service']
    if (!validTypes.includes(type)) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Invalid product type'
      })
    }

    const db = createDatabase()

    // Determine store ID
    let targetStoreId = storeId
    if (user.role !== 'admin') {
      targetStoreId = user.storeId
    } else if (storeId) {
      // Validate store exists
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

    // Check if slug already exists in store
    const existingProduct = await db
      .prepare('SELECT id FROM products WHERE slug = ? AND store_id = ?')
      .bind(slug, targetStoreId)
      .first()

    if (existingProduct) {
      throw createError({
        statusCode: 409,
        statusMessage: 'Product with this slug already exists in this store'
      })
    }

    // Validate type-specific fields
    if (type === 'digital_download' && !fileUrl) {
      throw createError({
        statusCode: 400,
        statusMessage: 'File URL is required for digital download products'
      })
    }

    if (type === 'activation_code' && (!activationCodes || activationCodes.length === 0)) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Activation codes are required for activation code products'
      })
    }

    if (type === 'game_coin' && (!coinAmount || coinAmount <= 0)) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Coin amount is required for game coin products'
      })
    }

    // Create product
    const result = await db
      .prepare(`
        INSERT INTO products (
          slug, title, description, price_cents, stock, image_url, allow_direct_purchase,
          type, meta, file_url, file_size, download_limit, activation_codes,
          game_account_data, coin_amount, gsm_service_data, is_featured, tags, store_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .bind(
        slug,
        title,
        description || '',
        priceCents || 0,
        stock || 0,
        imageUrl || '',
        allowDirectPurchase ? 1 : 0,
        type,
        JSON.stringify(meta),
        fileUrl || '',
        fileSize || 0,
        downloadLimit || 0,
        JSON.stringify(activationCodes || []),
        JSON.stringify(gameAccountData || {}),
        coinAmount || 0,
        JSON.stringify(gsmServiceData || {}),
        isFeatured ? 1 : 0,
        JSON.stringify(tags || []),
        targetStoreId
      )
      .run()

    const productId = result.meta?.lastInsertRowid as number

    // Handle categories
    if (categories && Array.isArray(categories) && categories.length > 0) {
      for (const categoryId of categories) {
        await db
          .prepare('INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES (?, ?)')
          .bind(productId, categoryId)
          .run()
      }
    }

    // Fetch created product
    const productRecord = await db
      .prepare(`
        SELECT 
          p.*,
          s.name as store_name
        FROM products p
        LEFT JOIN stores s ON p.store_id = s.id
        WHERE p.id = ?
      `)
      .bind(productId)
      .first()

    const product: Product = {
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
      storeName: productRecord.store_name
    }

    setResponseStatus(event, 201)

    return {
      success: true,
      data: product
    }
  } catch (error) {
    console.error('[admin/products] POST error:', error)
    
    if (error.statusCode) {
      throw error
    }
    
    throw createError({
      statusCode: 500,
      statusMessage: 'Failed to create product'
    })
  }
})