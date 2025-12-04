#!/bin/bash

# ===========================================================================
# Quick Production Deployment Script
# ===========================================================================
# This script will:
# 1. Pull latest code
# 2. Install dependencies (if needed)
# 3. Build frontend
# 4. Show next steps for restarting server
# ===========================================================================

set -e  # Exit on error

echo ""
echo "╔══════════════════════════════════════════════════╗"
echo "║  🚀 Deploying to Production                      ║"
echo "╚══════════════════════════════════════════════════╝"
echo ""

# Step 1: Pull latest code
echo "📥 Step 1: Pulling latest code..."
git pull origin claude/fix-permission-display-01MrVybnSawd64DUeVy8Uunm
echo "✅ Code pulled successfully"
echo ""

# Step 2: Install dependencies
echo "📦 Step 2: Installing dependencies..."
npm install
echo "✅ Dependencies installed"
echo ""

# Step 3: Build frontend
echo "🔨 Step 3: Building frontend..."
npm run build
echo "✅ Build completed successfully"
echo ""

# Step 4: Instructions for restart
echo "╔══════════════════════════════════════════════════╗"
echo "║  ✅ BUILD COMPLETE!                              ║"
echo "╚══════════════════════════════════════════════════╝"
echo ""
echo "📋 Next steps:"
echo ""
echo "1. Restart your production server:"
echo "   - PM2: pm2 restart email-automator"
echo "   - systemd: sudo systemctl restart email-automator"
echo "   - Manual: pkill -f 'npm run' && npm run start"
echo ""
echo "2. Clear browser cache:"
echo "   - Press: Ctrl + Shift + Delete"
echo "   - Hard refresh: Ctrl + F5"
echo ""
echo "3. Verify changes:"
echo "   - Go to: Quản lý phân quyền → Edit super_admin"
echo "   - Check: vote_show should now appear"
echo ""
echo "╔══════════════════════════════════════════════════╗"
echo "║  🎉 Ready to restart server!                     ║"
echo "╚══════════════════════════════════════════════════╝"
echo ""
