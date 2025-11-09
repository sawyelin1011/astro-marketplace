import { createDatabase } from '../../lib/database/adapter'
import { requireRole } from '../../lib/auth/jwt'
import { getPluginManager } from '../../lib/plugins/manager'
import type { Order, OrderStatus } from '../../../types'

export default defineEventHandler(async (event) => {
  const user = requireRole(event, 'store_owner')
  
  try {
    const orderId = parseInt(getRouterParam(event, 'id') as string)
    if (!orderId || isNaN(orderId)) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Invalid order ID'
      })
    }

    const body = await readBody(event)
    const { status, note } = body

    if (!status) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Status is required'
      })
    }

    const validStatuses: OrderStatus[] = ['pending', 'paid', 'shipped', 'delivered', 'cancelled', 'refunded']
    if (!validStatuses.includes(status)) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Invalid status'
      })
    }

    const db = createDatabase()

    // Get order
    const orderRecord = await db
      .prepare('SELECT * FROM orders WHERE id = ?')
      .bind(orderId)
      .first()

    if (!orderRecord) {
      throw createError({
        statusCode: 404,
        statusMessage: 'Order not found'
      })
    }

    // Check permissions
    if (user.role !== 'admin' && orderRecord.store_id !== user.storeId) {
      throw createError({
        statusCode: 403,
        statusMessage: 'Access denied for this order'
      })
    }

    const oldStatus = orderRecord.status

    // Update order status
    await db
      .prepare('UPDATE orders SET status = ?, updated_at = ? WHERE id = ?')
      .bind(status, Math.floor(Date.now() / 1000), orderId)
      .run()

    // Create audit log
    await db
      .prepare(`
        INSERT INTO audit_logs (user_id, store_id, action, resource_type, resource_id, old_values, new_values, ip_address, user_agent)
        VALUES (?, ?, 'update', 'order', ?, ?, ?, ?, ?)
      `)
      .bind(
        user.id,
        orderRecord.store_id,
        orderId,
        JSON.stringify({ status: oldStatus }),
        JSON.stringify({ status }),
        getClientIP(event) || '',
        getHeader(event, 'user-agent') || ''
      )
      .run()

    // Emit plugin event
    const pluginManager = getPluginManager()
    await pluginManager.emit('order:status_updated', {
      orderId,
      oldStatus,
      newStatus: status,
      updatedBy: user.id
    })

    // Fetch updated order
    const updatedOrderRecord = await db
      .prepare('SELECT * FROM orders WHERE id = ?')
      .bind(orderId)
      .first()

    const order: Order = {
      id: updatedOrderRecord.id,
      userId: updatedOrderRecord.user_id,
      storeId: updatedOrderRecord.store_id,
      totalCents: updatedOrderRecord.total_cents,
      status: updatedOrderRecord.status,
      createdAt: updatedOrderRecord.created_at,
      updatedAt: updatedOrderRecord.updated_at
    }

    return {
      success: true,
      data: order,
      message: `Order status updated to ${status}`
    }
  } catch (error) {
    console.error('[admin/orders] PUT error:', error)
    
    if (error.statusCode) {
      throw error
    }
    
    throw createError({
      statusCode: 500,
      statusMessage: 'Failed to update order'
    })
  }
})