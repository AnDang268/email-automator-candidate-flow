# 🔴 CRITICAL: Browser Cache Issue - PDF.js Worker Version Mismatch

## Current Status

**Problem**: Browser is loading cached JavaScript modules that contain old pdfjs-dist version (5.4.149)
**Error**: `The API version "5.4.296" does not match the Worker version "5.4.149"`
**Cached File**: `chunk-SEAOGVLU.js?v=2c04679f` (old Vite pre-bundle)

## What We've Fixed in Code

✅ Updated all 7 service files to pdfjs-dist@5.4.296
✅ Added cache-busting timestamps to worker URLs
✅ Cleared Vite's dependency cache (`node_modules/.vite`)
✅ Reinstalled pdfjs-dist@5.4.296
✅ Rebuilt production bundle
✅ Restarted dev server with `--force` flag

**Dev Server**: http://localhost:8080 (with fresh dependencies)

## 🚨 THE PROBLEM: Browser Cache

Despite all code fixes, the **browser** still serves cached JavaScript bundles instead of fetching new ones from the dev server.

## ✅ SOLUTION: Clear Browser Cache

### Method 1: Hard Refresh (RECOMMENDED)

1. **Close ALL browser tabs** with the app
2. Open **NEW Incognito/Private window**:
   - Chrome/Edge: `Ctrl+Shift+N`
   - Firefox: `Ctrl+Shift+P`
3. Navigate to: **http://localhost:8080**
4. Test PDF import

**Why this works**: Incognito mode has NO cached data

### Method 2: Clear Browser Cache

1. Open browser settings
2. Navigate to: **Clear browsing data**
   - Chrome: `chrome://settings/clearBrowserData`
   - Edge: `edge://settings/clearBrowserData`
3. Select:
   - ✅ **Cached images and files** (REQUIRED)
   - ✅ **Cookies and site data** (optional but recommended)
4. Time range: **Last 24 hours**
5. Click **Clear data**
6. Restart browser
7. Open: http://localhost:8080

### Method 3: Developer Tools (Quick)

1. Open http://localhost:8080
2. Press **F12** (DevTools)
3. **Right-click** the refresh button (⟳)
4. Select: **"Empty Cache and Hard Reload"**

### Method 4: Disable Cache (For Testing)

1. Open http://localhost:8080
2. Press **F12** (DevTools)
3. Go to **Network** tab
4. Check: ☑️ **Disable cache**
5. Keep DevTools open
6. Refresh page (F5)

## 🔍 How to Verify It's Fixed

After clearing cache, the error should change from:

❌ **OLD ERROR**:
```
The API version "5.4.296" does not match the Worker version "5.4.149"
chunk-SEAOGVLU.js?v=2c04679f  ← OLD CHUNK HASH
```

✅ **NEW ERROR** (or success):
```
- No version mismatch error
- Different chunk hash (e.g., chunk-XXXXXXXX.js?v=YYYYYYYY)
- PDF processing starts without worker errors
```

## 🎯 Expected Behavior After Fix

1. ✅ PDF text extraction attempts
2. ✅ OCR processing starts (may have other errors, but NOT version mismatch)
3. ✅ No "Worker version 5.4.149" errors

## 📝 Notes

- The file `BANH THI TINH - AC.pdf` you're testing is **1044KB** which exceeds OCR.space's free tier limit (1024KB)
- This is a SEPARATE issue from the version mismatch
- After fixing the version mismatch, you may see different OCR errors (file size, quality, etc.)

## 🔧 Alternative: Use Production Build

If browser cache continues to be problematic:

```bash
npm run build
npm run preview
```

Then open: http://localhost:4173

Production builds have different caching behavior and may bypass the issue.

---

**Last Updated**: 2025-10-25
**Dev Server**: http://localhost:8080 (with --force flag)
**pdfjs-dist Version**: 5.4.296 (verified in package.json and node_modules)
