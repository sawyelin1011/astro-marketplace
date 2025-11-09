# Enhanced Astro Marketplace - Multi-Store E-Commerce Platform

A comprehensive multi-store e-commerce marketplace built with Astro, React, and Nitro, featuring plugin architecture, JWT authentication, and advanced product management.

## 🚀 New Features

### Multi-Store Support
- **Stores Management**: Create and manage multiple stores from a single admin panel
- **Store-Specific Data**: Products, orders, and users can be scoped to specific stores
- **Store Switcher**: Easy navigation between stores in the admin panel
- **Store Configuration**: Custom settings, branding, and domain per store

### Advanced Product Types
- **Digital Downloads**: File-based products with R2 integration and signed URLs
- **Activation Codes**: Software license or game key delivery
- **Game Accounts**: Pre-configured gaming accounts
- **Game Coins**: Virtual currency packages
- **GSM Services**: Mobile top-up and services

### Plugin System
- **Auto-Loading**: Plugins automatically discovered from `/server/plugins`
- **Event Hooks**: `order:created`, `payment:success`, `product:added`
- **Plugin Management**: Enable/disable plugins per store
- **Configuration**: Dynamic plugin configuration through admin panel

### JWT Authentication & Roles
- **Role-Based Access**: `admin`, `store_owner`, `customer`, `reseller`
- **JWT Tokens**: Secure authentication with configurable expiry
- **Permissions**: Granular access control based on user roles
- **Store Access**: Users can be restricted to specific stores

### Enhanced Admin Panel
- **Modern UI**: Responsive, mobile-first design with Tailwind CSS
- **Dashboard**: Overview with analytics and quick stats
- **Products Management**: CRUD operations for all product types
- **Orders Management**: Status tracking and updates
- **Users Management**: User administration with role assignment
- **Plugins Management**: Plugin configuration and control
- **Analytics Dashboard**: Sales data and affiliate performance

### Cloud Integrations
- **R2 Storage**: Digital file hosting with signed URLs
- **KV Storage**: Session management and caching
- **Cloudflare Pages**: Optimized deployment workflow

## 📁 Project Structure

```
├── server/
│   ├── api/                    # API routes
│   │   ├── admin/             # Admin-only endpoints
│   │   │   ├── products.*    # Product CRUD
│   │   │   ├── orders.*       # Order management
│   │   │   ├── users.*        # User management
│   │   │   └── plugins.*      # Plugin management
│   │   ├── store/             # Storefront endpoints
│   │   │   ├── products.*     # Product listing
│   │   │   ├── cart.*         # Shopping cart
│   │   │   ├── checkout.*     # Order creation
│   │   │   └── download.*    # File downloads
│   │   ├── auth/              # Authentication
│   │   └── plugins/           # Plugin installation
│   ├── lib/
│   │   ├── auth/              # JWT authentication
│   │   ├── plugins/           # Plugin system
│   │   ├── storage/           # R2 integration
│   │   └── database/          # Database adapters
│   └── plugins/               # Plugin directory
│       └── example-payment/    # Example plugin
├── src/
│   ├── components/
│   │   └── admin/            # Admin panel components
│   │       ├── Dashboard.tsx
│   │       ├── ProductsManager.tsx
│   │       ├── OrdersManager.tsx
│   │       ├── UsersManager.tsx
│   │       ├── PluginsManager.tsx
│   │       └── AnalyticsDashboard.tsx
│   ├── layouts/
│   │   └── AdminLayout.astro  # Admin panel layout
│   └── pages/
│       └── admin/            # Admin panel pages
└── migrations/
    └── 0006_multistore_plugins_jwt_system.sql
```

## 🔧 Configuration

### Environment Variables

```bash
# Database
TURSO_DATABASE_URL=your_turso_database_url
TURSO_AUTH_TOKEN=your_turso_auth_token

# JWT
JWT_SECRET=your_jwt_secret_key

# R2 Storage
R2_ACCESS_KEY_ID=your_r2_access_key
R2_SECRET_ACCESS_KEY=your_r2_secret_key
R2_BUCKET=your_bucket_name
R2_ENDPOINT=https://your_account_id.r2.cloudflarestorage.com
R2_PUBLIC_URL=https://your-cdn-domain.com

# Session Storage
SESSION_DRIVER=memory|cloudflare-kv|redis
SESSION_SECRET=your_session_secret

# Redis (if using Redis for sessions)
UPSTASH_REDIS_REST_URL=your_redis_url
UPSTASH_REDIS_REST_TOKEN=your_redis_token

# Cloudflare (if using KV)
SESSION=your_kv_namespace
PLUGINS=your_plugins_kv_namespace
CACHE=your_cache_kv_namespace
```

## 🗄️ Database Schema

The enhanced schema includes:

- **stores**: Multi-store configuration
- **users**: Enhanced with roles and store association
- **products**: Extended with new product types
- **plugins**: Plugin registry and configuration
- **download_links**: Signed URL management for digital products
- **affiliate_tracking**: Enhanced affiliate system
- **api_keys**: Plugin integration keys
- **audit_logs**: Activity tracking

## 🔌 Plugin Development

### Creating a Plugin

1. Create a directory in `/server/plugins/your-plugin-name/`
2. Add a `plugin.json` manifest file
3. Implement your plugin in `index.ts`

### Plugin Manifest

```json
{
  "name": "your-plugin-name",
  "version": "1.0.0",
  "description": "Plugin description",
  "author": "Your Name",
  "hooks": ["order:created", "payment:success"],
  "config": {
    "apiKey": {
      "type": "string",
      "required": true,
      "label": "API Key"
    }
  }
}
```

### Plugin Implementation

```typescript
// index.ts
export async function initialize(context: PluginContext) {
  // Plugin initialization
}

export const hooks = {
  'order:created': async (data: any, context: PluginContext) => {
    // Handle order creation
    return data
  }
}
```

## 🚀 Deployment

### Cloudflare Pages

1. Build the application:
   ```bash
   npm run build:cloudflare
   ```

2. Deploy to Cloudflare Pages with environment variables

3. Run database migrations:
   ```bash
   wrangler d1 migrations apply astro_marketplace
   ```

### Node.js

1. Build for Node.js:
   ```bash
   npm run build:node
   ```

2. Deploy to your preferred Node.js hosting

## 📚 API Documentation

### Authentication

All admin endpoints require JWT authentication. Include the token in the Authorization header:

```
Authorization: Bearer <jwt_token>
```

### Admin Endpoints

- `GET /api/admin/products` - List products with pagination
- `POST /api/admin/products` - Create new product
- `PUT /api/admin/products/:id` - Update product
- `DELETE /api/admin/products/:id` - Delete product
- `GET /api/admin/orders` - List orders
- `PUT /api/admin/orders/:id` - Update order status
- `GET /api/admin/users` - List users
- `POST /api/admin/users` - Create user
- `PUT /api/admin/users/:id` - Update user
- `GET /api/admin/plugins` - List plugins
- `POST /api/admin/plugins` - Enable/disable/update plugin

### Store Endpoints

- `GET /api/store/products` - List products for storefront
- `POST /api/store/cart` - Add item to cart
- `POST /api/store/checkout` - Create order
- `GET /api/store/download/:orderItemId` - Get download link

## 🎨 Frontend Features

### Admin Panel

- **Responsive Design**: Works on all device sizes
- **Real-time Updates**: Live data updates
- **Modal Interfaces**: Clean modal-based forms
- **Toast Notifications**: User-friendly feedback
- **Loading States**: Proper loading indicators
- **Error Handling**: Comprehensive error management

### Components

- **AdminSidebar**: Navigation with store switcher
- **AdminHeader**: User menu and search
- **Dashboard**: Analytics overview
- **ProductsManager**: Product CRUD with type-specific fields
- **OrdersManager**: Order status management
- **UsersManager**: User administration
- **PluginsManager**: Plugin configuration
- **AnalyticsDashboard**: Sales and affiliate data

## 🔒 Security Features

- **JWT Authentication**: Secure token-based auth
- **Role-Based Access**: Granular permissions
- **Input Validation**: Comprehensive input sanitization
- **SQL Injection Protection**: Parameterized queries
- **Rate Limiting**: Built-in protection (can be extended)
- **CORS Configuration**: Proper cross-origin setup

## 🧪 Development

### Local Development

1. Install dependencies:
   ```bash
   npm install
   cd server && npm install
   ```

2. Set up environment variables

3. Run database migrations:
   ```bash
   npm run db:migrate:local
   npm run db:seed:local
   ```

4. Start development servers:
   ```bash
   npm run dev
   ```

### Testing

The project includes comprehensive error handling and validation. Test with different user roles and scenarios.

## 📈 Performance

- **Optimized Build**: Astro's static generation
- **Code Splitting**: Automatic code splitting
- **Image Optimization**: Built-in image handling
- **Caching**: KV storage for frequently accessed data
- **CDN Ready**: Optimized for CDN deployment

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Implement your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

---

## 🆘 Support

For issues and questions:

1. Check the documentation
2. Review existing issues
3. Create a new issue with detailed information

Built with ❤️ using Astro, React, and Nitro