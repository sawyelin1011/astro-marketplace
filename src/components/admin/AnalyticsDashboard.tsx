import React, { useState, useEffect } from 'react'

interface AnalyticsData {
  totalRevenue: number
  totalOrders: number
  totalUsers: number
  conversionRate: number
  salesChart: Array<{ date: string; revenue: number; orders: number }>
  topAffiliates: Array<{ name: string; commission: number; referrals: number }>
  recentActivity: Array<{ type: string; description: string; timestamp: string }>
}

export default function AnalyticsDashboard() {
  const [analytics, setAnalytics] = useState<AnalyticsData>({
    totalRevenue: 0,
    totalOrders: 0,
    totalUsers: 0,
    conversionRate: 0,
    salesChart: [],
    topAffiliates: [],
    recentActivity: []
  })
  const [loading, setLoading] = useState(true)
  const [dateRange, setDateRange] = useState('30d')

  useEffect(() => {
    fetchAnalytics()
  }, [dateRange])

  const fetchAnalytics = async () => {
    try {
      setLoading(true)
      // Mock data
      const mockData: AnalyticsData = {
        totalRevenue: 125678,
        totalOrders: 847,
        totalUsers: 3421,
        conversionRate: 3.2,
        salesChart: [
          { date: '2024-01-01', revenue: 2100, orders: 14 },
          { date: '2024-01-02', revenue: 3200, orders: 22 },
          { date: '2024-01-03', revenue: 2800, orders: 18 },
          { date: '2024-01-04', revenue: 4100, orders: 28 },
          { date: '2024-01-05', revenue: 3600, orders: 24 },
          { date: '2024-01-06', revenue: 5200, orders: 35 },
          { date: '2024-01-07', revenue: 4800, orders: 31 },
        ],
        topAffiliates: [
          { name: 'John Affiliate', commission: 2340, referrals: 45 },
          { name: 'Sarah Partner', commission: 1890, referrals: 38 },
          { name: 'Mike Reseller', commission: 1560, referrals: 31 },
        ],
        recentActivity: [
          { type: 'order', description: 'New order #1248 - $299', timestamp: '2 minutes ago' },
          { type: 'user', description: 'New user registration', timestamp: '15 minutes ago' },
          { type: 'affiliate', description: 'Affiliate commission earned', timestamp: '1 hour ago' },
          { type: 'order', description: 'Order #1247 shipped', timestamp: '2 hours ago' },
        ]
      }
      
      setTimeout(() => {
        setAnalytics(mockData)
        setLoading(false)
      }, 1000)
    } catch (error) {
      console.error('Failed to fetch analytics:', error)
      setLoading(false)
    }
  }

  const StatCard = ({ title, value, change, icon }: {
    title: string
    value: string | number
    change?: { value: number, type: 'increase' | 'decrease' }
    icon: string
  }) => (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
          {change && (
            <p className={`text-sm ${change.type === 'increase' ? 'text-green-600' : 'text-red-600'}`}>
              {change.type === 'increase' ? '↑' : '↓'} {Math.abs(change.value)}%
            </p>
          )}
        </div>
        <div className="text-3xl">{icon}</div>
      </div>
    </div>
  )

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Analytics & Affiliate</h1>
          <p className="text-gray-600">View detailed analytics and affiliate performance</p>
        </div>
        <select
          value={dateRange}
          onChange={(e) => setDateRange(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
        >
          <option value="7d">Last 7 days</option>
          <option value="30d">Last 30 days</option>
          <option value="90d">Last 90 days</option>
          <option value="1y">Last year</option>
        </select>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Revenue"
          value={`$${analytics.totalRevenue.toLocaleString()}`}
          change={{ value: 12, type: 'increase' }}
          icon="💰"
        />
        <StatCard
          title="Total Orders"
          value={analytics.totalOrders.toLocaleString()}
          change={{ value: 8, type: 'increase' }}
          icon="🛒"
        />
        <StatCard
          title="Total Users"
          value={analytics.totalUsers.toLocaleString()}
          change={{ value: 15, type: 'increase' }}
          icon="👥"
        />
        <StatCard
          title="Conversion Rate"
          value={`${analytics.conversionRate}%`}
          change={{ value: 2, type: 'increase' }}
          icon="📈"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sales Chart */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Sales Overview</h3>
          <div className="h-64">
            <div className="flex items-end justify-between h-full space-x-1">
              {analytics.salesChart.map((item, index) => (
                <div key={index} className="flex-1 flex flex-col items-center">
                  <div
                    className="w-full bg-primary-500 rounded-t hover:bg-primary-600 transition-colors"
                    style={{
                      height: `${(item.revenue / Math.max(...analytics.salesChart.map(s => s.revenue))) * 100}%`
                    }}
                    title={`${item.date}: $${item.revenue} (${item.orders} orders)`}
                  ></div>
                  <span className="text-xs text-gray-600 mt-2 transform -rotate-45">
                    {new Date(item.date).toLocaleDateString('en', { month: 'short', day: 'numeric' })}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Top Affiliates */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Top Affiliates</h3>
          <div className="space-y-3">
            {analytics.topAffiliates.map((affiliate, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div>
                  <p className="font-medium text-gray-900">{affiliate.name}</p>
                  <p className="text-sm text-gray-600">{affiliate.referrals} referrals</p>
                </div>
                <div className="text-right">
                  <p className="font-medium text-gray-900">${affiliate.commission}</p>
                  <p className="text-sm text-gray-600">Commission</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Activity</h3>
        <div className="space-y-3">
          {analytics.recentActivity.map((activity, index) => (
            <div key={index} className="flex items-center space-x-3 p-3 hover:bg-gray-50 rounded-lg">
              <div className="flex-shrink-0">
                <span className="text-2xl">
                  {activity.type === 'order' ? '🛒' :
                   activity.type === 'user' ? '👤' :
                   activity.type === 'affiliate' ? '💰' : '📊'}
                </span>
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-900">{activity.description}</p>
                <p className="text-xs text-gray-500">{activity.timestamp}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}