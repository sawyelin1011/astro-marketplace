import { initializePluginManager } from '../lib/plugins/manager'

// Initialize plugin system when server starts
export default defineNitroPlugin(async (nitroApp) => {
  console.log('[Server] Initializing plugin system...')
  
  try {
    await initializePluginManager()
    console.log('[Server] Plugin system initialized successfully')
  } catch (error) {
    console.error('[Server] Failed to initialize plugin system:', error)
  }
})