import { createDatabase } from '../../lib/database/adapter'
import { requireAuth } from '../../lib/auth/jwt'
import { createR2Storage } from '../../lib/storage/r2'
import { createDownloadLink, incrementDownloadCount } from '../../lib/storage/r2'
import type { ApiResponse, DownloadLink } from '../../../types'

export default defineEventHandler(async (event) => {
  const user = requireAuth(event)
  
  try {
    const orderItemId = parseInt(getRouterParam(event, 'orderItemId') as string)
    if (!orderItemId || isNaN(orderItemId)) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Invalid order item ID'
      })
    }

    const db = createDatabase()

    // Get order item with product and order
    const orderItemRecord = await db
      .prepare(`
        SELECT 
          oi.*,
          o.user_id as order_user_id,
          o.store_id,
          p.title as product_title,
          p.type as product_type,
          p.file_url,
          p.download_limit,
          p.file_size
        FROM order_items oi
        JOIN orders o ON oi.order_id = o.id
        JOIN products p ON oi.product_id = p.id
        WHERE oi.id = ?
      `)
      .bind(orderItemId)
      .first()

    if (!orderItemRecord) {
      throw createError({
        statusCode: 404,
        statusMessage: 'Order item not found'
      })
    }

    // Verify ownership
    if (orderItemRecord.order_user_id !== user.id) {
      throw createError({
        statusCode: 403,
        statusMessage: 'Access denied'
      })
    }

    // Check if order is paid
    if (orderItemRecord.status !== 'paid') {
      throw createError({
        statusCode: 400,
        statusMessage: 'Order must be paid before download'
      })
    }

    // Check if product is downloadable
    if (orderItemRecord.product_type !== 'digital_download') {
      throw createError({
        statusCode: 400,
        statusMessage: 'This product is not downloadable'
      })
    }

    // Check if there's an existing valid download link
    const existingLink = await db
      .prepare(`
        SELECT * FROM download_links 
        WHERE order_item_id = ? AND user_id = ? AND expires_at > ? AND download_count < max_downloads
        ORDER BY created_at DESC
        LIMIT 1
      `)
      .bind(orderItemId, user.id, Math.floor(Date.now() / 1000))
      .first()

    if (existingLink) {
      return {
        success: true,
        data: {
          downloadUrl: existingLink.signed_url,
          expiresAt: existingLink.expires_at,
          remainingDownloads: existingLink.max_downloads - existingLink.download_count,
          fileName: orderItemRecord.product_title,
          fileSize: orderItemRecord.file_size
        }
      }
    }

    // Create new download link
    try {
      const r2Storage = createR2Storage()
      const maxDownloads = orderItemRecord.download_limit || 3
      
      // Generate signed URL (valid for 1 hour)
      const signedUrl = await r2Storage.getSignedDownloadUrl(orderItemRecord.file_url, 3600)
      const expiresAt = Math.floor(Date.now() / 1000) + 3600

      // Save download link to database
      const linkId = await createDownloadLink(
        db,
        orderItemId,
        user.id,
        orderItemRecord.product_id,
        signedUrl,
        maxDownloads
      )

      return {
        success: true,
        data: {
          downloadUrl: signedUrl,
          expiresAt,
          remainingDownloads: maxDownloads,
          fileName: orderItemRecord.product_title,
          fileSize: orderItemRecord.file_size
        }
      }
    } catch (error) {
      console.error('[Download] Failed to create download link:', error)
      throw createError({
        statusCode: 500,
        statusMessage: 'Failed to generate download link'
      })
    }
  } catch (error) {
    console.error('[store/download] error:', error)
    
    if (error.statusCode) {
      throw error
    }
    
    throw createError({
      statusCode: 500,
      statusMessage: 'Download failed'
    })
  }
})