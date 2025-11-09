import { defineNitroConfig } from 'nitropack/config'

export default defineNitroConfig({
  compatibilityDate: '2025-10-03',
  // Serve static files from Astro build
  publicAssets: [
    {
      baseURL: '/',
      dir: '../dist',
      maxAge: 60 * 60 * 24 * 7 // 7 days
    }
  ],
  
  // Runtime config for environment variables
  runtimeConfig: {
    // Private keys (only available on server-side)
    sessionSecret: process.env.SESSION_SECRET || 'dev-secret-change-in-production',
    tursoAuthToken: process.env.TURSO_AUTH_TOKEN,
    jwtSecret: process.env.JWT_SECRET || 'jwt-secret-change-in-production',
    
    // R2 Configuration
    r2AccessKeyId: process.env.R2_ACCESS_KEY_ID,
    r2SecretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
    r2Bucket: process.env.R2_BUCKET,
    r2Endpoint: process.env.R2_ENDPOINT,
    r2PublicUrl: process.env.R2_PUBLIC_URL,
    
    // Public keys (exposed to client-side)
    public: {
      tursoDatabaseUrl: process.env.TURSO_DATABASE_URL,
      sessionDriver: process.env.SESSION_DRIVER || 'memory',
      r2PublicUrl: process.env.R2_PUBLIC_URL
    }
  },

  // Storage configuration
  storage: {
    // Session storage - driver selected by SESSION_DRIVER env var
    sessions: {
      driver: process.env.SESSION_DRIVER || 'memory',
      // Cloudflare KV configuration
      ...(process.env.SESSION_DRIVER === 'cloudflare-kv' && {
        binding: 'SESSION'
      }),
      // Upstash Redis configuration
      ...(process.env.SESSION_DRIVER === 'redis' && {
        url: process.env.UPSTASH_REDIS_REST_URL,
        token: process.env.UPSTASH_REDIS_REST_TOKEN
      })
    },
    // Plugin storage
    plugins: {
      driver: process.env.SESSION_DRIVER || 'memory',
      ...(process.env.SESSION_DRIVER === 'cloudflare-kv' && {
        binding: 'PLUGINS'
      })
    },
    // Cache storage
    cache: {
      driver: process.env.SESSION_DRIVER || 'memory',
      ...(process.env.SESSION_DRIVER === 'cloudflare-kv' && {
        binding: 'CACHE'
      })
    }
  },

  // Preset-specific configurations
  cloudflare: {
    // Cloudflare Workers specific settings
    compatibilityDate: '2024-01-01'
  },

  // Development settings
  devProxy: {
    '/api': {
      target: 'http://localhost:3000/api',
      changeOrigin: true
    }
  }
})
