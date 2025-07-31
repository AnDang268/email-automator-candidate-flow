#!/bin/bash
# Install pdf-parse inside N8N Docker container

# Method 1: Install in running container
echo "🐳 Installing pdf-parse in N8N Docker container..."

# Find N8N container ID
CONTAINER_ID=$(docker ps | grep n8n | awk '{print $1}')

if [ -z "$CONTAINER_ID" ]; then
    echo "❌ No N8N container found. Please start N8N first."
    exit 1
fi

echo "📦 Found N8N container: $CONTAINER_ID"

# Install pdf-parse inside container
echo "📥 Installing pdf-parse..."
docker exec -it $CONTAINER_ID npm install pdf-parse

# Alternative: Install with specific path
echo "📁 Installing to /home/node/.n8n/nodes..."
docker exec -it $CONTAINER_ID sh -c "cd /home/node/.n8n && npm install pdf-parse"

# Verify installation
echo "✅ Verifying installation..."
docker exec -it $CONTAINER_ID node -e "console.log(require('pdf-parse'))"

echo "🚀 Done! Restart your workflow in N8N." 