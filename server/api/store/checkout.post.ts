import { createDatabase } from '../../lib/database/adapter'
import { requireAuth } from '../../lib/auth/jwt'
import { getPluginManager } from '../../lib/plugins/manager'
import type { ApiResponse, Order } from '../../../types'

export default defineEventHandler(async (event) => {
  const user = requireAuth(event)
  
  try {
    const db = createDatabase()
    
    // Get cart from storage
    const cartStorage = useStorage('sessions')
    const cartKey = `cart:${user.id}`
    const cart = await cartStorage.getItem(cartKey) || []

    if (!Array.isArray(cart) || cart.length === 0) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Cart is empty'
      })
    }

    // Validate cart items and calculate total
    let totalCents = 0
    const orderItems: any[] = []

    for (const cartItem of cart) {
      const product = await db
        .prepare('SELECT * FROM products WHERE id = ?')
        .bind(cartItem.productId)
        .first()

      if (!product) {
        throw createError({
          statusCode: 400,
          statusMessage: `Product ${cartItem.productId} no longer available`
        })
      }

      if (!product.allow_direct_purchase) {
        throw createError({
          statusCode: 400,
          statusMessage: `Product ${product.title} is not available for direct purchase`
        })
      }

      if (product.stock < cartItem.quantity) {
        throw createError({
          statusCode: 400,
          statusMessage: `Insufficient stock for ${product.title}`
        })
      }

      const itemTotal = product.price_cents * cartItem.quantity
      totalCents += itemTotal

      orderItems.push({
        productId: product.id,
        quantity: cartItem.quantity,
        priceCents: product.price_cents,
        itemTotal
      })
    }

    if (totalCents <= 0) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Invalid cart total'
      })
    }

    // Determine store ID (use user's store if they have one, otherwise first product's store)
    const storeId = user.storeId || (orderItems.length > 0 ? 
      await db
        .prepare('SELECT store_id FROM products WHERE id = ?')
        .bind(orderItems[0].productId)
        .first<{ store_id: number }>()
        .then(r => r?.store_id) : undefined
    )

    // Start transaction
    await db.prepare('BEGIN TRANSACTION').run()

    try {
      // Create order
      const orderResult = await db
        .prepare(`
          INSERT INTO orders (user_id, store_id, total_cents, status)
          VALUES (?, ?, ?, 'pending')
        `)
        .bind(user.id, storeId, totalCents)
        .run()

      const orderId = orderResult.meta?.lastInsertRowid as number

      // Create order items
      for (const item of orderItems) {
        await db
          .prepare(`
            INSERT INTO order_items (order_id, product_id, quantity, price_cents)
            VALUES (?, ?, ?, ?)
          `)
          .bind(orderId, item.productId, item.quantity, item.priceCents)
          .run()

        // Update product stock
        await db
          .prepare('UPDATE products SET stock = stock - ? WHERE id = ?')
          .bind(item.quantity, item.productId)
          .run()
      }

      // Commit transaction
      await db.prepare('COMMIT').run()

      // Clear cart
      await cartStorage.removeItem(cartKey)

      // Fetch complete order
      const orderRecord = await db
        .prepare('SELECT * FROM orders WHERE id = ?')
        .bind(orderId)
        .first()

      const order: Order = {
        id: orderRecord.id,
        userId: orderRecord.user_id,
        storeId: orderRecord.store_id,
        totalCents: orderRecord.total_cents,
        status: orderRecord.status,
        createdAt: orderRecord.created_at,
        updatedAt: orderRecord.updated_at
      }

      // Emit plugin event for order creation
      const pluginManager = getPluginManager()
      await pluginManager.emit('order:created', {
        order,
        items: orderItems,
        user
      })

      const response: ApiResponse = {
        success: true,
        message: 'Order created successfully',
        data: {
          order,
          items: orderItems
        }
      }

      return response
    } catch (error) {
      // Rollback on error
      await db.prepare('ROLLBACK').run()
      throw error
    }
  } catch (error) {
    console.error('[store/checkout] POST error:', error)
    
    if (error.statusCode) {
      throw error
    }
    
    throw createError({
      statusCode: 500,
      statusMessage: 'Failed to create order'
    })
  }
})