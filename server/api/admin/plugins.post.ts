import { createDatabase } from '../../lib/database/adapter'
import { requireRole } from '../../lib/auth/jwt'
import { getPluginManager } from '../../lib/plugins/manager'
import type { Plugin } from '../../../types'

export default defineEventHandler(async (event) => {
  const user = requireRole(event, 'store_owner')
  
  try {
    const body = await readBody(event)
    const { pluginId, action, config } = body

    if (!pluginId || !action) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Plugin ID and action are required'
      })
    }

    if (!['enable', 'disable', 'update'].includes(action)) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Invalid action. Must be enable, disable, or update'
      })
    }

    const db = createDatabase()

    // Get plugin
    const pluginRecord = await db
      .prepare('SELECT * FROM plugins WHERE id = ?')
      .bind(pluginId)
      .first()

    if (!pluginRecord) {
      throw createError({
        statusCode: 404,
        statusMessage: 'Plugin not found'
      })
    }

    // Check permissions
    if (user.role !== 'admin') {
      if (pluginRecord.store_id && pluginRecord.store_id !== user.storeId) {
        throw createError({
          statusCode: 403,
          statusMessage: 'Access denied for this plugin'
        })
      }
      
      if (!pluginRecord.store_id) {
        throw createError({
          statusCode: 403,
          statusMessage: 'Only admins can manage global plugins'
        })
      }
    }

    const pluginManager = getPluginManager()
    const pluginName = pluginRecord.name

    switch (action) {
      case 'enable':
        await pluginManager.enablePlugin(pluginName)
        break

      case 'disable':
        await pluginManager.disablePlugin(pluginName)
        break

      case 'update':
        if (config) {
          await pluginManager.updatePluginConfig(pluginName, config)
        }
        break
    }

    // Fetch updated plugin
    const updatedPluginRecord = await db
      .prepare('SELECT * FROM plugins WHERE id = ?')
      .bind(pluginId)
      .first()

    const plugin: Plugin = {
      id: updatedPluginRecord.id,
      name: updatedPluginRecord.name,
      slug: updatedPluginRecord.slug,
      version: updatedPluginRecord.version,
      description: updatedPluginRecord.description,
      author: updatedPluginRecord.author,
      status: updatedPluginRecord.status,
      config: JSON.parse(updatedPluginRecord.config || '{}'),
      storeId: updatedPluginRecord.store_id,
      installedAt: updatedPluginRecord.installed_at,
      updatedAt: updatedPluginRecord.updated_at
    }

    return {
      success: true,
      data: plugin,
      message: `Plugin ${action}d successfully`
    }
  } catch (error) {
    console.error('[admin/plugins] POST error:', error)
    
    if (error.statusCode) {
      throw error
    }
    
    throw createError({
      statusCode: 500,
      statusMessage: 'Failed to update plugin'
    })
  }
})