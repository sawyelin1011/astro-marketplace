import React, { useState } from 'react'

export default function AdminHeader() {
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false)

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' })
      window.location.href = '/login'
    } catch (error) {
      console.error('Logout failed:', error)
    }
  }

  return (
    <header className="bg-white border-b border-gray-200 px-6 py-4">
      <div className="flex items-center justify-between">
        {/* Page Title */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {getPageTitle()}
          </h1>
          <p className="text-sm text-gray-500">
            {getPageDescription()}
          </p>
        </div>

        {/* Actions */}
        <div className="flex items-center space-x-4">
          {/* Notifications */}
          <button className="relative p-2 text-gray-500 hover:text-gray-700 transition-colors">
            <span className="text-xl">🔔</span>
            <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
          </button>

          {/* Search */}
          <div className="hidden md:block">
            <div className="relative">
              <input
                type="text"
                placeholder="Search..."
                className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
              <span className="absolute left-3 top-2.5 text-gray-400">🔍</span>
            </div>
          </div>

          {/* Profile Menu */}
          <div className="relative">
            <button
              onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
              className="flex items-center space-x-3 p-2 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <div className="w-8 h-8 bg-primary-600 rounded-full flex items-center justify-center">
                <span className="text-white font-medium">A</span>
              </div>
              <span className="hidden md:block text-sm font-medium text-gray-700">
                Admin
              </span>
              <span className="text-gray-400">▼</span>
            </button>

            {isProfileMenuOpen && (
              <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-50">
                <a
                  href="/admin/profile"
                  className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                >
                  Profile Settings
                </a>
                <a
                  href="/admin/settings"
                  className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                >
                  System Settings
                </a>
                <hr className="my-1" />
                <button
                  onClick={handleLogout}
                  className="block w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                >
                  Sign Out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}

function getPageTitle(): string {
  const path = typeof window !== 'undefined' ? window.location.pathname : ''
  const titles: Record<string, string> = {
    '/admin/dashboard': 'Dashboard',
    '/admin/products': 'Products Management',
    '/admin/orders': 'Orders Management',
    '/admin/users': 'Users Management',
    '/admin/plugins': 'Plugins Management',
    '/admin/analytics': 'Analytics & Affiliate'
  }
  return titles[path] || 'Admin Panel'
}

function getPageDescription(): string {
  const path = typeof window !== 'undefined' ? window.location.pathname : ''
  const descriptions: Record<string, string> = {
    '/admin/dashboard': 'Overview of your marketplace performance',
    '/admin/products': 'Manage your product catalog and inventory',
    '/admin/orders': 'Track and manage customer orders',
    '/admin/users': 'Manage user accounts and permissions',
    '/admin/plugins': 'Configure and manage system plugins',
    '/admin/analytics': 'View detailed analytics and affiliate reports'
  }
  return descriptions[path] || 'Admin Panel'
}