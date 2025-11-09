#!/bin/bash

# Enhanced Astro Marketplace - Database Migration Script
# This script runs the new migration for multi-store and plugin system

echo "🚀 Starting Enhanced Astro Marketplace Database Migration..."

# Check if wrangler is installed
if ! command -v wrangler &> /dev/null; then
    echo "❌ Wrangler CLI is not installed. Please install it with: npm install -g wrangler"
    exit 1
fi

# Run the new migration
echo "📊 Running migration 0006_multistore_plugins_jwt_system.sql..."
wrangler d1 migrations apply astro_marketplace --local

if [ $? -eq 0 ]; then
    echo "✅ Migration completed successfully!"
    echo ""
    echo "🎉 Enhanced Astro Marketplace is ready with:"
    echo "   • Multi-store support"
    echo "   • Plugin system"
    echo "   • JWT authentication with roles"
    echo "   • Advanced product types"
    echo "   • Enhanced admin panel"
    echo ""
    echo "📝 Don't forget to update your .env file with the new environment variables:"
    echo "   JWT_SECRET=your_jwt_secret_key"
    echo "   R2_ACCESS_KEY_ID=your_r2_access_key"
    echo "   R2_SECRET_ACCESS_KEY=your_r2_secret_key"
    echo "   R2_BUCKET=your_bucket_name"
    echo "   R2_ENDPOINT=your_r2_endpoint"
    echo ""
    echo "🚀 Start the development server with: npm run dev"
else
    echo "❌ Migration failed. Please check the error above."
    exit 1
fi