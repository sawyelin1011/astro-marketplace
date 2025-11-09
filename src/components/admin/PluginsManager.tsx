import React, { useState, useEffect } from 'react'

interface Plugin {
  id: number
  name: string
  slug: string
  version: string
  description: string
  status: 'enabled' | 'disabled' | 'error'
  config: Record<string, any>
  isLoaded: boolean
}

export default function PluginsManager() {
  const [plugins, setPlugins] = useState<Plugin[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedPlugin, setSelectedPlugin] = useState<Plugin | null>(null)

  useEffect(() => {
    fetchPlugins()
  }, [])

  const fetchPlugins = async () => {
    try {
      setLoading(true)
      // Mock data
      const mockPlugins: Plugin[] = [
        {
          id: 1,
          name: 'Example Payment Plugin',
          slug: 'example-payment-plugin',
          version: '1.0.0',
          description: 'Example payment processor plugin',
          status: 'enabled',
          config: { apiKey: '***', webhookUrl: '' },
          isLoaded: true
        },
        {
          id: 2,
          name: 'Email Notifications',
          slug: 'email-notifications',
          version: '1.2.0',
          description: 'Send email notifications for orders and events',
          status: 'disabled',
          config: { smtpHost: '', smtpPort: 587 },
          isLoaded: false
        }
      ]
      
      setTimeout(() => {
        setPlugins(mockPlugins)
        setLoading(false)
      }, 500)
    } catch (error) {
      console.error('Failed to fetch plugins:', error)
      setLoading(false)
    }
  }

  const togglePlugin = async (pluginId: number, action: 'enable' | 'disable') => {
    try {
      const response = await fetch('/api/admin/plugins', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pluginId, action })
      })

      if (response.ok) {
        fetchPlugins()
        showToast(`Plugin ${action}d successfully`, 'success')
      }
    } catch (error) {
      showToast(`Failed to ${action} plugin`, 'error')
    }
  }

  const updatePluginConfig = async (pluginId: number, config: Record<string, any>) => {
    try {
      const response = await fetch('/api/admin/plugins', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pluginId, action: 'update', config })
      })

      if (response.ok) {
        fetchPlugins()
        setSelectedPlugin(null)
        showToast('Plugin configuration updated', 'success')
      }
    } catch (error) {
      showToast('Failed to update plugin configuration', 'error')
    }
  }

  const installPlugin = async (pluginName: string) => {
    try {
      const response = await fetch('/api/plugins/install', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'install', pluginName })
      })

      if (response.ok) {
        fetchPlugins()
        showToast('Plugin installed successfully', 'success')
      }
    } catch (error) {
      showToast('Failed to install plugin', 'error')
    }
  }

  const showToast = (message: string, type: 'success' | 'error') => {
    const toast = document.createElement('div')
    toast.className = `fixed top-4 right-4 px-4 py-2 rounded-lg text-white z-50 ${
      type === 'success' ? 'bg-green-500' : 'bg-red-500'
    }`
    toast.textContent = message
    document.body.appendChild(toast)
    setTimeout(() => document.body.removeChild(toast), 3000)
  }

  const statusColors = {
    enabled: 'bg-green-100 text-green-800',
    disabled: 'bg-gray-100 text-gray-800',
    error: 'bg-red-100 text-red-800'
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Plugins Management</h1>
          <p className="text-gray-600">Configure and manage system plugins</p>
        </div>
        <button
          onClick={() => installPlugin('new-plugin')}
          className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
        >
          Install Plugin
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {loading ? (
          <div className="col-span-2 flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
          </div>
        ) : (
          plugins.map((plugin) => (
            <div key={plugin.id} className="bg-white rounded-lg shadow p-6">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">{plugin.name}</h3>
                  <p className="text-sm text-gray-600">{plugin.description}</p>
                  <div className="flex items-center space-x-2 mt-2">
                    <span className="text-xs text-gray-500">v{plugin.version}</span>
                    <span className={`px-2 py-1 text-xs rounded-full ${statusColors[plugin.status]}`}>
                      {plugin.status}
                    </span>
                    {plugin.isLoaded && (
                      <span className="px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded-full">
                        Loaded
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex space-x-2">
                {plugin.status === 'enabled' ? (
                  <button
                    onClick={() => togglePlugin(plugin.id, 'disable')}
                    className="px-3 py-1 bg-yellow-500 text-white rounded hover:bg-yellow-600 text-sm"
                  >
                    Disable
                  </button>
                ) : (
                  <button
                    onClick={() => togglePlugin(plugin.id, 'enable')}
                    className="px-3 py-1 bg-green-500 text-white rounded hover:bg-green-600 text-sm"
                  >
                    Enable
                  </button>
                )}
                <button
                  onClick={() => setSelectedPlugin(plugin)}
                  className="px-3 py-1 bg-primary-500 text-white rounded hover:bg-primary-600 text-sm"
                >
                  Configure
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {selectedPlugin && (
        <PluginConfigModal
          plugin={selectedPlugin}
          onClose={() => setSelectedPlugin(null)}
          onSave={(config) => updatePluginConfig(selectedPlugin.id, config)}
        />
      )}
    </div>
  )
}

interface PluginConfigModalProps {
  plugin: Plugin
  onClose: () => void
  onSave: (config: Record<string, any>) => void
}

function PluginConfigModal({ plugin, onClose, onSave }: PluginConfigModalProps) {
  const [config, setConfig] = useState(plugin.config)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSave(config)
  }

  const renderConfigField = (key: string, value: any) => {
    if (typeof value === 'boolean') {
      return (
        <input
          type="checkbox"
          checked={value}
          onChange={(e) => setConfig({ ...config, [key]: e.target.checked })}
          className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
        />
      )
    }

    if (typeof value === 'number') {
      return (
        <input
          type="number"
          value={value}
          onChange={(e) => setConfig({ ...config, [key]: parseFloat(e.target.value) })}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
        />
      )
    }

    return (
      <input
        type="text"
        value={value}
        onChange={(e) => setConfig({ ...config, [key]: e.target.value })}
        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
      />
    )
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-screen overflow-y-auto">
        <h2 className="text-xl font-bold mb-4">Configure {plugin.name}</h2>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          {Object.entries(config).map(([key, value]) => (
            <div key={key}>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
              </label>
              {renderConfigField(key, value)}
            </div>
          ))}

          <div className="flex justify-end space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
            >
              Save Configuration
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}