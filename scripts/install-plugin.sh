#!/bin/bash

# Plugin Installation Helper Script
# This script helps install and configure plugins

PLUGIN_NAME=$1
PLUGIN_DIR="/server/plugins/$PLUGIN_NAME"

if [ -z "$PLUGIN_NAME" ]; then
    echo "❌ Please provide a plugin name"
    echo "Usage: ./install-plugin.sh <plugin-name>"
    exit 1
fi

echo "🔌 Installing plugin: $PLUGIN_NAME"

# Check if plugin directory exists
if [ ! -d "$PLUGIN_DIR" ]; then
    echo "❌ Plugin directory not found: $PLUGIN_DIR"
    echo "Available plugins:"
    ls -la /server/plugins/
    exit 1
fi

# Check if plugin.json exists
if [ ! -f "$PLUGIN_DIR/plugin.json" ]; then
    echo "❌ plugin.json not found in plugin directory"
    exit 1
fi

# Install plugin via API
echo "📡 Registering plugin with system..."
curl -X POST http://localhost:3000/api/plugins/install \
  -H "Content-Type: application/json" \
  -d "{\"action\": \"install\", \"pluginName\": \"$PLUGIN_NAME\"}"

if [ $? -eq 0 ]; then
    echo "✅ Plugin $PLUGIN_NAME installed successfully!"
    echo ""
    echo "🔧 Configure the plugin in the admin panel:"
    echo "   http://localhost:4321/admin/plugins"
else
    echo "❌ Plugin installation failed"
    exit 1
fi