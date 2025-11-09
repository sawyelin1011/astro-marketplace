import { createDatabase } from '../lib/database/adapter'
import { requireAuth, requireStoreAccess } from '../lib/auth/jwt'
import { getPluginManager } from '../lib/plugins/manager'
import type { Order, OrderStatus, PaginatedResponse } from '../../types'

export default defineEventHandler(async (event) => {
  const user = requireAuth(event)
  
  try {
    const db = createDatabase()
    const query = getQuery(event)
    const page = parseInt(query.page as string) || 1
    const limit = parseInt(query.limit as string) || 20
    const offset = (page - 1) * limit
    const status = query.status as OrderStatus
    const storeId = query.storeId ? parseInt(query.storeId as string) : undefined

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
      whereClause += ' AND o.store_id = ?'
      params.push(user.storeId)
    } else if (storeId) {
      // Admin filtering by store
      whereClause += ' AND o.store_id = ?'
      params.push(storeId)
    }

    if (status) {
      whereClause += ' AND o.status = ?'
      params.push(status)
    }

    // Get total count
    const countResult = await db
      .prepare(`
        SELECT COUNT(*) as total 
        FROM orders o 
        WHERE ${whereClause}
      `)
      .bind(...params)
      .first<{ total: number }>()

    const total = countResult?.total || 0

    // Get orders with items and user info
    const ordersResult = await db
      .prepare(`
        SELECT 
          o.*,
          u.email as user_email,
          u.first_name,
          u.last_name,
          s.name as store_name,
          COUNT(oi.id) as item_count
        FROM orders o
        LEFT JOIN users u ON o.user_id = u.id
        LEFT JOIN stores s ON o.store_id = s.id
        LEFT JOIN order_items oi ON o.id = oi.order_id
        WHERE ${whereClause}
        GROUP BY o.id
        ORDER BY o.created_at DESC
        LIMIT ? OFFSET ?
      `)
      .bind(...params, limit, offset)
      .all()

    const orders: Order[] = []

    for (const orderRecord of ordersResult.results) {
      // Get order items
      const itemsResult = await db
        .prepare(`
          SELECT 
            oi.*,
            p.title as product_title,
            p.slug as product_slug,
            p.type as product_type
          FROM order_items oi
          LEFT JOIN products p ON oi.product_id = p.id
          WHERE oi.order_id = ?
        `)
        .bind(orderRecord.id)
        .all()

      const order: Order = {
        id: orderRecord.id,
        userId: orderRecord.user_id,
        storeId: orderRecord.store_id,
        totalCents: orderRecord.total_cents,
        status: orderRecord.status,
        createdAt: orderRecord.created_at,
        updatedAt: orderRecord.updated_at,
        items: itemsResult.results.map((item: any) => ({
          id: item.id,
          orderId: item.order_id,
          productId: item.product_id,
          quantity: item.quantity,
          priceCents: item.price_cents,
          product: {
            id: item.product_id,
            title: item.product_title,
            slug: item.product_slug,
            type: item.product_type
          }
        }))
      }

      orders.push(order)
    }

    const totalPages = Math.ceil(total / limit)

    const response: PaginatedResponse<Order> = {
      success: true,
      data: orders,
      pagination: {
        page,
        limit,
        total,
        totalPages
      }
    }

    return response
  } catch (error) {
    console.error('[admin/orders] error:', error)
    
    if (error.statusCode) {
      throw error
    }
    
    throw createError({
      statusCode: 500,
      statusMessage: 'Failed to fetch orders'
    })
  }
})