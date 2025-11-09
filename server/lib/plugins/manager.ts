import type { Plugin, PluginHook, PluginContext, PluginManifest } from '../../types'
import { createDatabase } from '../database/adapter'

export interface PluginInstance {
  manifest: PluginManifest
  hooks: Map<string, PluginHook[]>
  context: PluginContext
  isEnabled: boolean
}

export class PluginManager {
  private plugins: Map<string, PluginInstance> = new Map()
  private hooks: Map<string, PluginHook[]> = new Map()
  private db: any

  constructor() {
    this.db = createDatabase()
  }

  async initialize(): Promise<void> {
    console.log('[PluginManager] Initializing plugin system...')
    
    // Load enabled plugins from database
    await this.loadEnabledPlugins()
    
    // Auto-discover plugins from filesystem
    await this.discoverPlugins()
    
    console.log(`[PluginManager] Loaded ${this.plugins.size} plugins`)
  }

  async discoverPlugins(): Promise<void> {
    try {
      // In a real implementation, this would scan /server/plugins directory
      // For now, we'll simulate plugin discovery
      const pluginDirs = await this.getPluginDirectories()
      
      for (const pluginDir of pluginDirs) {
        try {
          await this.loadPlugin(pluginDir)
        } catch (error) {
          console.error(`[PluginManager] Failed to load plugin ${pluginDir}:`, error)
        }
      }
    } catch (error) {
      console.error('[PluginManager] Plugin discovery failed:', error)
    }
  }

  private async getPluginDirectories(): Promise<string[]> {
    // This would scan the filesystem in a real implementation
    // For now, return empty array - plugins will be loaded manually
    return []
  }

  async loadPlugin(pluginPath: string): Promise<void> {
    try {
      // Load plugin manifest
      const manifest = await this.loadPluginManifest(pluginPath)
      
      // Check if plugin is already loaded
      if (this.plugins.has(manifest.name)) {
        console.warn(`[PluginManager] Plugin ${manifest.name} is already loaded`)
        return
      }

      // Load plugin module
      const pluginModule = await import(pluginPath)
      
      // Create plugin context
      const context: PluginContext = {
        store: useStorage('plugins'),
        config: manifest.config,
        emit: this.emit.bind(this)
      }

      // Create plugin instance
      const instance: PluginInstance = {
        manifest,
        hooks: new Map(),
        context,
        isEnabled: false
      }

      // Register plugin hooks
      if (pluginModule.hooks) {
        for (const [hookName, handler] of Object.entries(pluginModule.hooks)) {
          this.registerHook(manifest.name, hookName, handler as Function)
        }
      }

      // Call plugin initialization
      if (pluginModule.initialize) {
        await pluginModule.initialize(context)
      }

      this.plugins.set(manifest.name, instance)
      
      // Update database
      await this.registerPluginInDatabase(manifest)
      
      console.log(`[PluginManager] Loaded plugin: ${manifest.name}`)
    } catch (error) {
      console.error(`[PluginManager] Failed to load plugin ${pluginPath}:`, error)
      throw error
    }
  }

  private async loadPluginManifest(pluginPath: string): Promise<PluginManifest> {
    // In a real implementation, this would read manifest.json or package.json
    // For now, return a default manifest
    const pluginName = pluginPath.split('/').pop() || 'unknown'
    
    return {
      name: pluginName,
      version: '1.0.0',
      description: `Plugin: ${pluginName}`,
      author: 'System',
      hooks: [],
      config: {}
    }
  }

  private async registerPluginInDatabase(manifest: PluginManifest): Promise<void> {
    try {
      await this.db
        .prepare(`
          INSERT OR IGNORE INTO plugins (name, slug, version, description, author, status, config)
          VALUES (?, ?, ?, ?, ?, 'disabled', ?)
        `)
        .bind(
          manifest.name,
          manifest.name.toLowerCase().replace(/[^a-z0-9]/g, '-'),
          manifest.version,
          manifest.description,
          manifest.author,
          JSON.stringify(manifest.config)
        )
        .run()
    } catch (error) {
      console.error(`[PluginManager] Failed to register plugin ${manifest.name} in database:`, error)
    }
  }

  async enablePlugin(pluginName: string): Promise<void> {
    const plugin = this.plugins.get(pluginName)
    if (!plugin) {
      throw new Error(`Plugin ${pluginName} not found`)
    }

    plugin.isEnabled = true
    
    // Update database
    await this.db
      .prepare('UPDATE plugins SET status = ? WHERE name = ?')
      .bind('enabled', pluginName)
      .run()

    // Emit plugin enabled event
    await this.emit('plugin:enabled', { plugin: pluginName })
    
    console.log(`[PluginManager] Enabled plugin: ${pluginName}`)
  }

  async disablePlugin(pluginName: string): Promise<void> {
    const plugin = this.plugins.get(pluginName)
    if (!plugin) {
      throw new Error(`Plugin ${pluginName} not found`)
    }

    plugin.isEnabled = false
    
    // Update database
    await this.db
      .prepare('UPDATE plugins SET status = ? WHERE name = ?')
      .bind('disabled', pluginName)
      .run()

    // Emit plugin disabled event
    await this.emit('plugin:disabled', { plugin: pluginName })
    
    console.log(`[PluginManager] Disabled plugin: ${pluginName}`)
  }

  registerHook(pluginName: string, hookName: string, handler: Function, priority: number = 10): void {
    const hook: PluginHook = {
      name: hookName,
      handler,
      priority
    }

    // Add to plugin's hooks
    const plugin = this.plugins.get(pluginName)
    if (plugin) {
      if (!plugin.hooks.has(hookName)) {
        plugin.hooks.set(hookName, [])
      }
      plugin.hooks.get(hookName)!.push(hook)
    }

    // Add to global hooks
    if (!this.hooks.has(hookName)) {
      this.hooks.set(hookName, [])
    }
    this.hooks.get(hookName)!.push(hook)

    // Sort by priority (lower number = higher priority)
    this.hooks.get(hookName)!.sort((a, b) => a.priority! - b.priority!)
  }

  async emit(hookName: string, data: any): Promise<any> {
    const hooks = this.hooks.get(hookName) || []
    let result = data

    for (const hook of hooks) {
      const plugin = Array.from(this.plugins.values()).find(p => 
        p.hooks.get(hookName)?.includes(hook)
      )
      
      if (plugin && plugin.isEnabled) {
        try {
          result = await hook.handler(result, plugin.context)
        } catch (error) {
          console.error(`[PluginManager] Hook ${hookName} failed:`, error)
        }
      }
    }

    return result
  }

  async getEnabledPlugins(): Promise<Plugin[]> {
    try {
      const results = await this.db
        .prepare('SELECT * FROM plugins WHERE status = ?')
        .bind('enabled')
        .all()

      return results.results || []
    } catch (error) {
      console.error('[PluginManager] Failed to get enabled plugins:', error)
      return []
    }
  }

  async getAllPlugins(): Promise<Plugin[]> {
    try {
      const results = await this.db
        .prepare('SELECT * FROM plugins ORDER BY name')
        .all()

      return results.results || []
    } catch (error) {
      console.error('[PluginManager] Failed to get all plugins:', error)
      return []
    }
  }

  async updatePluginConfig(pluginName: string, config: Record<string, any>): Promise<void> {
    try {
      await this.db
        .prepare('UPDATE plugins SET config = ?, updated_at = ? WHERE name = ?')
        .bind(JSON.stringify(config), Math.floor(Date.now() / 1000), pluginName)
        .run()

      // Update plugin instance
      const plugin = this.plugins.get(pluginName)
      if (plugin) {
        plugin.context.config = config
      }
    } catch (error) {
      console.error(`[PluginManager] Failed to update config for ${pluginName}:`, error)
      throw error
    }
  }

  getPlugin(name: string): PluginInstance | undefined {
    return this.plugins.get(name)
  }

  isPluginEnabled(name: string): boolean {
    const plugin = this.plugins.get(name)
    return plugin?.isEnabled || false
  }
}

// Global plugin manager instance
let pluginManager: PluginManager | null = null

export function getPluginManager(): PluginManager {
  if (!pluginManager) {
    pluginManager = new PluginManager()
  }
  return pluginManager
}

// Initialize plugin manager on server start
export async function initializePluginManager(): Promise<void> {
  const manager = getPluginManager()
  await manager.initialize()
}