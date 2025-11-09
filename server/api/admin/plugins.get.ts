import { createDatabase } from '../../lib/database/adapter'
import { requireRole } from '../../lib/auth/jwt'
import { getPluginManager } from '../../lib/plugins/manager'
import type { Plugin } from '../../../types'

export default defineEventHandler(async (event) => {
  const user = requireRole(event, 'store_owner')
  
  try {
    const db = createDatabase()
    const query = getQuery(event)
    const storeId = query.storeId ? parseInt(query.storeId as string) : undefined

    // Build WHERE clause
    let whereClause = '1=1'
    const params: any[] = []

    if (user.role !== 'admin') {
      // Non-admin users can only see global plugins and their store's plugins
      if (user.storeId) {
        whereClause += ' AND (store_id IS NULL OR store_id = ?)'
        params.push(user.storeId)
      } else {
        whereClause += ' AND store_id IS NULL'
      }
    } else if (storeId) {
      // Admin filtering by store
      whereClause += ' AND store_id = ?'
      params.push(storeId)
    }

    // Get plugins from database
    const results = await db
      .prepare(`
        SELECT * FROM plugins 
        WHERE ${whereClause}
        ORDER BY name
      `)
      .bind(...params)
      .all()

    const plugins: Plugin[] = results.results.map((pluginRecord: any) => ({
      id: pluginRecord.id,
      name: pluginRecord.name,
      slug: pluginRecord.slug,
      version: pluginRecord.version,
      description: pluginRecord.description,
      author: pluginRecord.author,
      status: pluginRecord.status,
      config: JSON.parse(pluginRecord.config || '{}'),
      storeId: pluginRecord.store_id,
      installedAt: pluginRecord.installed_at,
      updatedAt: pluginRecord.updated_at
    }))

    // Get plugin manager instance for runtime status
    const pluginManager = getPluginManager()
    
    // Update status based on runtime state
    const pluginsWithRuntimeStatus = plugins.map(plugin => ({
      ...plugin,
      isLoaded: pluginManager.isPluginEnabled(plugin.name)
    }))

    return {
      success: true,
      data: pluginsWithRuntimeStatus
    }
  } catch (error) {
    console.error('[admin/plugins] error:', error)
    throw createError({
      statusCode: 500,
      statusMessage: 'Failed to fetch plugins'
    })
  }
})