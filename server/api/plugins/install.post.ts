import { createDatabase } from '../../lib/database/adapter'
import { requireRole } from '../../lib/auth/jwt'
import { getPluginManager } from '../../lib/plugins/manager'
import type { ApiResponse, Plugin } from '../../../types'

export default defineEventHandler(async (event) => {
  const user = requireRole(event, 'admin')
  
  try {
    const body = await readBody(event)
    const { action, pluginName, pluginUrl, config } = body

    if (!action || !pluginName) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Action and plugin name are required'
      })
    }

    if (!['install', 'upgrade', 'uninstall'].includes(action)) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Invalid action. Must be install, upgrade, or uninstall'
      })
    }

    const db = createDatabase()
    const pluginManager = getPluginManager()

    switch (action) {
      case 'install':
        return await installPlugin(db, pluginManager, pluginName, pluginUrl, config)
      
      case 'upgrade':
        return await upgradePlugin(db, pluginManager, pluginName)
      
      case 'uninstall':
        return await uninstallPlugin(db, pluginManager, pluginName)
      
      default:
        throw createError({
          statusCode: 400,
          statusMessage: 'Invalid action'
        })
    }
  } catch (error) {
    console.error('[plugins/install] error:', error)
    
    if (error.statusCode) {
      throw error
    }
    
    throw createError({
      statusCode: 500,
      statusMessage: 'Plugin operation failed'
    })
  }
})

async function installPlugin(
  db: any, 
  pluginManager: any, 
  pluginName: string, 
  pluginUrl?: string,
  config?: any
): Promise<ApiResponse> {
  // Check if plugin already exists
  const existingPlugin = await db
    .prepare('SELECT id FROM plugins WHERE name = ?')
    .bind(pluginName)
    .first()

  if (existingPlugin) {
    throw createError({
      statusCode: 409,
      statusMessage: 'Plugin already exists'
    })
  }

  try {
    // In a real implementation, this would download and install the plugin
    // For now, we'll simulate installation
    console.log(`[Plugins] Installing plugin: ${pluginName}`)
    
    // Load plugin (this would normally be from the installed location)
    const pluginPath = `/server/plugins/${pluginName.toLowerCase()}/index.ts`
    
    try {
      await pluginManager.loadPlugin(pluginPath)
    } catch (error) {
      console.warn(`[Plugins] Could not load plugin from ${pluginPath}, creating database entry only`)
    }

    // Create plugin record in database
    await db
      .prepare(`
        INSERT INTO plugins (name, slug, version, description, author, status, config)
        VALUES (?, ?, ?, ?, ?, 'disabled', ?)
      `)
      .bind(
        pluginName,
        pluginName.toLowerCase().replace(/[^a-z0-9]/g, '-'),
        '1.0.0',
        `Installed plugin: ${pluginName}`,
        'System',
        JSON.stringify(config || {})
      )
      .run()

    return {
      success: true,
      message: `Plugin ${pluginName} installed successfully`
    }
  } catch (error) {
    throw createError({
      statusCode: 500,
      statusMessage: `Failed to install plugin: ${error.message}`
    })
  }
}

async function upgradePlugin(
  db: any, 
  pluginManager: any, 
  pluginName: string
): Promise<ApiResponse> {
  // Check if plugin exists
  const existingPlugin = await db
    .prepare('SELECT * FROM plugins WHERE name = ?')
    .bind(pluginName)
    .first()

  if (!existingPlugin) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Plugin not found'
    })
  }

  try {
    // Disable plugin during upgrade
    await pluginManager.disablePlugin(pluginName)
    
    // In a real implementation, this would download and apply the upgrade
    console.log(`[Plugins] Upgrading plugin: ${pluginName}`)
    
    // Simulate upgrade - increment version
    const versionParts = existingPlugin.version.split('.')
    versionParts[2] = (parseInt(versionParts[2]) + 1).toString()
    const newVersion = versionParts.join('.')

    // Update database
    await db
      .prepare(`
        UPDATE plugins 
        SET version = ?, updated_at = ?, status = 'disabled'
        WHERE name = ?
      `)
      .bind(newVersion, Math.floor(Date.now() / 1000), pluginName)
      .run()

    // Re-enable plugin
    await pluginManager.enablePlugin(pluginName)

    return {
      success: true,
      message: `Plugin ${pluginName} upgraded to version ${newVersion}`
    }
  } catch (error) {
    throw createError({
      statusCode: 500,
      statusMessage: `Failed to upgrade plugin: ${error.message}`
    })
  }
}

async function uninstallPlugin(
  db: any, 
  pluginManager: any, 
  pluginName: string
): Promise<ApiResponse> {
  // Check if plugin exists
  const existingPlugin = await db
    .prepare('SELECT * FROM plugins WHERE name = ?')
    .bind(pluginName)
    .first()

  if (!existingPlugin) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Plugin not found'
    })
  }

  try {
    // Disable plugin first
    await pluginManager.disablePlugin(pluginName)
    
    // Remove from plugin manager
    const plugin = pluginManager.getPlugin(pluginName)
    if (plugin) {
      pluginManager.plugins.delete(pluginName)
    }

    // Remove from database
    await db
      .prepare('DELETE FROM plugins WHERE name = ?')
      .bind(pluginName)
      .run()

    return {
      success: true,
      message: `Plugin ${pluginName} uninstalled successfully`
    }
  } catch (error) {
    throw createError({
      statusCode: 500,
      statusMessage: `Failed to uninstall plugin: ${error.message}`
    })
  }
}