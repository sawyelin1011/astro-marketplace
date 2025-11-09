import React, { useState } from 'react'

interface SidebarItem {
  id: string
  label: string
  icon: string
  href: string
  badge?: string
}

const sidebarItems: SidebarItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: '📊', href: '/admin/dashboard' },
  { id: 'products', label: 'Products', icon: '📦', href: '/admin/products' },
  { id: 'orders', label: 'Orders', icon: '🛒', href: '/admin/orders' },
  { id: 'users', label: 'Users', icon: '👥', href: '/admin/users' },
  { id: 'plugins', label: 'Plugins', icon: '🔌', href: '/admin/plugins' },
  { id: 'analytics', label: 'Analytics', icon: '📈', href: '/admin/analytics' },
]

interface Store {
  id: number
  name: string
  slug: string
}

export default function AdminSidebar() {
  const [isCollapsed, setIsCollapsed] = useState(false)
  const [currentPath, setCurrentPath] = useState(typeof window !== 'undefined' ? window.location.pathname : '')
  const [selectedStore, setSelectedStore] = useState<number | null>(null)
  const [stores, setStores] = useState<Store[]>([])

  React.useEffect(() => {
    // Fetch stores
    fetchStores()
    
    // Update current path on navigation
    const handleLocationChange = () => {
      setCurrentPath(window.location.pathname)
    }
    
    // Only add event listener on client side
    if (typeof window !== 'undefined') {
      setCurrentPath(window.location.pathname)
      window.addEventListener('popstate', handleLocationChange)
      
      return () => {
        window.removeEventListener('popstate', handleLocationChange)
      }
    }
  }, [])

  const fetchStores = async () => {
    try {
      const response = await fetch('/api/stores')
      if (response.ok) {
        const data = await response.json()
        setStores(data.data || [])
        if (data.data && data.data.length > 0) {
          setSelectedStore(data.data[0].id)
        }
      }
    } catch (error) {
      console.error('Failed to fetch stores:', error)
    }
  }

  const handleNavigation = (href: string) => {
    window.location.href = href
  }

  return (
    <aside className={`bg-white border-r border-gray-200 ${isCollapsed ? 'w-16' : 'w-64'} transition-all duration-300 ease-in-out`}>
      <div className="flex flex-col h-full">
        {/* Logo/Brand */}
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div className={`flex items-center space-x-3 ${isCollapsed ? 'hidden' : 'block'}`}>
              <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">AM</span>
              </div>
              <span className="font-bold text-gray-900">Admin Panel</span>
            </div>
            <button
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <span className="text-gray-500">{isCollapsed ? '→' : '←'}</span>
            </button>
          </div>
        </div>

        {/* Store Selector */}
        {!isCollapsed && (
          <div className="p-4 border-b border-gray-200">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Store
            </label>
            <select
              value={selectedStore || ''}
              onChange={(e) => setSelectedStore(Number(e.target.value))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              {stores.map((store) => (
                <option key={store.id} value={store.id}>
                  {store.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Navigation */}
        <nav className="flex-1 p-4">
          <ul className="space-y-2">
            {sidebarItems.map((item) => {
              const isActive = currentPath === item.href
              return (
                <li key={item.id}>
                  <button
                    onClick={() => handleNavigation(item.href)}
                    className={`w-full flex items-center space-x-3 px-3 py-2 rounded-lg transition-colors ${
                      isActive
                        ? 'bg-primary-50 text-primary-600 border-l-4 border-primary-600'
                        : 'text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    <span className="text-xl">{item.icon}</span>
                    {!isCollapsed && (
                      <>
                        <span className="flex-1 text-left">{item.label}</span>
                        {item.badge && (
                          <span className="px-2 py-1 text-xs bg-red-500 text-white rounded-full">
                            {item.badge}
                          </span>
                        )}
                      </>
                    )}
                  </button>
                </li>
              )
            })}
          </ul>
        </nav>

        {/* User Section */}
        {!isCollapsed && (
          <div className="p-4 border-t border-gray-200">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center">
                <span className="text-gray-600 text-sm">👤</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">Admin User</p>
                <p className="text-xs text-gray-500 truncate">admin@marketplace.com</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  )
}