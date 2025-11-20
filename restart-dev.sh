#!/bin/bash

echo "🧹 Clearing Vite cache and restarting dev server..."
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# Kill any running dev servers
echo "1️⃣ Stopping any running dev servers..."
pkill -f "vite" 2>/dev/null || true
sleep 1

# Clear Vite cache
echo "2️⃣ Clearing Vite cache..."
rm -rf node_modules/.vite
rm -rf .vite
rm -rf dist

# Clear any TypeScript build cache
echo "3️⃣ Clearing TypeScript cache..."
rm -rf .tsbuildinfo

echo ""
echo "✅ Cache cleared!"
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "📝 Next steps:"
echo "   1. Run: npm run dev"
echo "   2. Open browser and press Ctrl+Shift+R (hard reload)"
echo "   3. Open DevTools (F12) → Application → Clear storage"
echo "   4. Reload page again"
echo "   5. Test password change function"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
