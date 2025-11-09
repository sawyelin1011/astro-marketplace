-- 0006_multistore_plugins_jwt_system.sql
-- Multi-store support, plugin system, JWT roles, and enhanced product types

-- Stores table for multi-store support
CREATE TABLE IF NOT EXISTS stores (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  domain TEXT DEFAULT '',
  logo_url TEXT DEFAULT '',
  settings TEXT DEFAULT '{}', -- JSON settings
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL DEFAULT (strftime('%s','now')),
  updated_at INTEGER NOT NULL DEFAULT (strftime('%s','now'))
);
CREATE INDEX IF NOT EXISTS idx_stores_slug ON stores(slug);
CREATE INDEX IF NOT EXISTS idx_stores_active ON stores(is_active);

-- Add store_id to existing tables
ALTER TABLE users ADD COLUMN store_id INTEGER DEFAULT NULL;
ALTER TABLE products ADD COLUMN store_id INTEGER DEFAULT NULL;
ALTER TABLE orders ADD COLUMN store_id INTEGER DEFAULT NULL;
ALTER TABLE categories ADD COLUMN store_id INTEGER DEFAULT NULL;

-- Add foreign key constraints for store_id
CREATE INDEX IF NOT EXISTS idx_users_store ON users(store_id);
CREATE INDEX IF NOT EXISTS idx_products_store ON products(store_id);
CREATE INDEX IF NOT EXISTS idx_orders_store ON orders(store_id);
CREATE INDEX IF NOT EXISTS idx_categories_store ON categories(store_id);

-- Enhanced users table with JWT roles
ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'customer';
ALTER TABLE users ADD COLUMN first_name TEXT DEFAULT '';
ALTER TABLE users ADD COLUMN last_name TEXT DEFAULT '';
ALTER TABLE users ADD COLUMN phone TEXT DEFAULT '';
ALTER TABLE users ADD COLUMN avatar_url TEXT DEFAULT '';
ALTER TABLE users ADD COLUMN email_verified INTEGER DEFAULT 0;
ALTER TABLE users ADD COLUMN last_login INTEGER DEFAULT NULL;
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_store_role ON users(store_id, role);

-- Plugin registry table
CREATE TABLE IF NOT EXISTS plugins (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  version TEXT NOT NULL DEFAULT '1.0.0',
  description TEXT DEFAULT '',
  author TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'disabled', -- enabled, disabled, error
  config TEXT DEFAULT '{}', -- JSON configuration
  store_id INTEGER DEFAULT NULL, -- NULL for global plugins
  installed_at INTEGER DEFAULT (strftime('%s','now')),
  updated_at INTEGER DEFAULT (strftime('%s','now')),
  FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_plugins_status ON plugins(status);
CREATE INDEX IF NOT EXISTS idx_plugins_store ON plugins(store_id);

-- Enhanced products table with new types
ALTER TABLE products ADD COLUMN type TEXT NOT NULL DEFAULT 'digital_download';
ALTER TABLE products ADD COLUMN meta TEXT DEFAULT '{}'; -- JSON metadata for different product types
ALTER TABLE products ADD COLUMN file_url TEXT DEFAULT ''; -- For digital downloads
ALTER TABLE products ADD COLUMN file_size INTEGER DEFAULT 0;
ALTER TABLE products ADD COLUMN download_limit INTEGER DEFAULT 0;
ALTER TABLE products ADD COLUMN activation_codes TEXT DEFAULT ''; -- JSON array of codes
ALTER TABLE products ADD COLUMN game_account_data TEXT DEFAULT ''; -- JSON for game accounts
ALTER TABLE products ADD COLUMN coin_amount INTEGER DEFAULT 0; -- For game coins
ALTER TABLE products ADD COLUMN gsm_service_data TEXT DEFAULT ''; -- JSON for GSM services
ALTER TABLE products ADD COLUMN is_featured INTEGER DEFAULT 0;
ALTER TABLE products ADD COLUMN tags TEXT DEFAULT ''; -- JSON array of tags
CREATE INDEX IF NOT EXISTS idx_products_type ON products(type);
CREATE INDEX IF NOT EXISTS idx_products_store_type ON products(store_id, type);
CREATE INDEX IF NOT EXISTS idx_products_featured ON products(is_featured);

-- Download links table for signed R2 URLs
CREATE TABLE IF NOT EXISTS download_links (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_item_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  product_id INTEGER NOT NULL,
  signed_url TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  download_count INTEGER DEFAULT 0,
  max_downloads INTEGER DEFAULT 3,
  created_at INTEGER NOT NULL DEFAULT (strftime('%s','now')),
  FOREIGN KEY (order_item_id) REFERENCES order_items(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_download_links_user ON download_links(user_id);
CREATE INDEX IF NOT EXISTS idx_download_links_expires ON download_links(expires_at);

-- Enhanced affiliate tracking
CREATE TABLE IF NOT EXISTS affiliate_tracking (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  affiliate_id INTEGER NOT NULL, -- User who is the affiliate
  referred_user_id INTEGER, -- User who was referred
  product_id INTEGER,
  order_id INTEGER,
  store_id INTEGER,
  click_id TEXT DEFAULT '', -- Tracking click ID
  commission_rate REAL DEFAULT 0.0,
  commission_cents INTEGER DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending', -- pending, approved, rejected
  created_at INTEGER NOT NULL DEFAULT (strftime('%s','now')),
  updated_at INTEGER NOT NULL DEFAULT (strftime('%s','now')),
  FOREIGN KEY (affiliate_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (referred_user_id) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE SET NULL,
  FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS idx_affiliate_tracking_affiliate ON affiliate_tracking(affiliate_id);
CREATE INDEX IF NOT EXISTS idx_affiliate_tracking_status ON affiliate_tracking(status);

-- API keys table for plugin integrations
CREATE TABLE IF NOT EXISTS api_keys (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  key_hash TEXT NOT NULL UNIQUE, -- Hashed API key
  permissions TEXT DEFAULT '[]', -- JSON array of permissions
  store_id INTEGER DEFAULT NULL,
  is_active INTEGER DEFAULT 1,
  expires_at INTEGER DEFAULT NULL,
  last_used INTEGER DEFAULT NULL,
  created_at INTEGER NOT NULL DEFAULT (strftime('%s','now')),
  FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_api_keys_hash ON api_keys(key_hash);
CREATE INDEX IF NOT EXISTS idx_api_keys_store ON api_keys(store_id);

-- Audit log table
CREATE TABLE IF NOT EXISTS audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER,
  store_id INTEGER,
  action TEXT NOT NULL, -- create, update, delete, login, logout, etc.
  resource_type TEXT NOT NULL, -- user, product, order, plugin, etc.
  resource_id INTEGER DEFAULT NULL,
  old_values TEXT DEFAULT '{}', -- JSON of old values
  new_values TEXT DEFAULT '{}', -- JSON of new values
  ip_address TEXT DEFAULT '',
  user_agent TEXT DEFAULT '',
  created_at INTEGER NOT NULL DEFAULT (strftime('%s','now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_store ON audit_logs(store_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs(action);

-- Insert default store
INSERT OR IGNORE INTO stores (id, slug, name, description) VALUES (1, 'default', 'Default Store', 'Main marketplace store');

-- Update existing users to belong to default store
UPDATE users SET store_id = 1 WHERE store_id IS NULL;

-- Update existing products to belong to default store  
UPDATE products SET store_id = 1 WHERE store_id IS NULL;

-- Update existing categories to belong to default store
UPDATE categories SET store_id = 1 WHERE store_id IS NULL;

-- Create default admin user with enhanced fields if not exists
INSERT OR IGNORE INTO users (
  id, email, password_hash, is_admin, role, store_id, first_name, last_name, email_verified
) VALUES (
  999, 
  'admin@marketplace.com', 
  '$2a$10$rOzJqQjQjQjQjQjQjQjQjOzJqQjQjQjQjQjQjQjQjQjQjQjQjQjQ', 
  1, 
  'admin', 
  1, 
  'Admin', 
  'User', 
  1
);