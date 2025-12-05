# 🚀 Production Deployment Steps

## Current Status
✅ Code committed: `c517424 temp: Add vote_show back to basic permissions until RPC is fixed`
✅ Branch pushed: `claude/fix-permission-display-01MrVybnSawd64DUeVy8Uunm`

## What Changed
- Added `vote_show` to `BASIC_MODULES` in `EnhancedPermissionManagement.tsx`
- This makes vote_show visible in the basic permissions section until granular permissions RPC is fixed

---

## 📋 Deployment Instructions

### Step 1: Pull Latest Code (on production server)
```bash
# Navigate to project directory
cd /path/to/email-automator-candidate-flow

# Pull latest changes
git pull origin claude/fix-permission-display-01MrVybnSawd64DUeVy8Uunm
```

### Step 2: Install Dependencies (if needed)
```bash
npm install
```

### Step 3: Build Frontend
```bash
# Build for production
npm run build
```

### Step 4: Restart Production Server
```bash
# If using PM2
pm2 restart email-automator

# If using systemd
sudo systemctl restart email-automator

# If running manually
# Kill old process and start new one
pkill -f "npm run" || pkill -f "node"
npm run start
```

### Step 5: Verify Changes
1. **Clear browser cache**: `Ctrl + Shift + Delete`
2. **Hard refresh**: `Ctrl + F5`
3. **Go to**: Quản lý phân quyền → Edit super_admin → Tab "Chi tiết"
4. **Check**: vote_show should now appear in the basic permissions list

---

## 🔍 Troubleshooting

### Issue: Still don't see vote_show
**Solution**: Clear browser cache completely and logout/login again

### Issue: Build fails
**Solution**:
```bash
# Clean and rebuild
rm -rf node_modules/.cache
rm -rf dist/ build/
npm run build
```

### Issue: Port already in use
**Solution**:
```bash
# Find process using port (e.g., 3000)
lsof -i :3000

# Kill the process
kill -9 <PID>
```

---

## ⏱️ Expected Time
- Pull code: ~5 seconds
- Install deps: ~30 seconds (if needed)
- Build: ~2-3 minutes
- Restart: ~10 seconds
- **Total: ~3-4 minutes**

---

## ✅ Success Criteria
- [ ] Code pulled successfully
- [ ] Build completed without errors
- [ ] Production server restarted
- [ ] Browser cache cleared
- [ ] vote_show visible in permissions dialog
- [ ] Can check/uncheck vote_show permissions
- [ ] Changes save successfully
