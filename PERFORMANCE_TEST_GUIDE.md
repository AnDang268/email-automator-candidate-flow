# 🚀 CV Import Performance Test Guide

## ⚡ Quick Performance Fixes Applied

### 1. **CV Upload Timeout** (15 seconds max)
- Prevents hanging on slow uploads
- Non-blocking error handling
- Console timing: `⚡ CV Upload Time`

### 2. **Default CV Storage = 'none'**
- Skip CV upload completely by default
- Focus on AI extraction speed only
- User can enable if needed

### 3. **Fuzzy Validation = Disabled**
- Already applied via SQL
- Should see: `🚫 Fuzzy validation disabled` in console

## 🧪 Performance Test Steps

### **Test 1: Fast Import (No CV Upload)**
1. **Refresh page** (clear any hanging requests)
2. **Import CV** with default settings
3. **Expected timing**:
   ```
   ⚡ AI Extractor Initialization: ~300ms
   ⚡ AI Data Extraction: ~2-3s
   ⚡ Total CV Import Time: ~3-4s
   ```

### **Test 2: With CV Upload (Optional)**
1. **Enable CV Upload**: Select "Auto-upload to Supabase Storage"
2. **Import CV**
3. **Expected timing**:
   ```
   ⚡ AI Extractor Initialization: ~300ms
   ⚡ AI Data Extraction: ~2-3s
   ⚡ CV Upload Time: ~2-5s (depends on file size)
   ⚡ Total CV Import Time: ~5-8s
   ```

## 🎯 Performance Targets

| Scenario | Target Time | Status |
|----------|-------------|--------|
| **Fast Import** (No CV) | < 4 seconds | ✅ Should achieve |
| **With CV Upload** | < 8 seconds | ✅ With timeout protection |
| **Auth Issues** | N/A | 🔧 Clear localStorage if needed |

## 🚨 Troubleshooting

### **Still Slow?**
```javascript
// Clear browser cache/auth
localStorage.clear();
sessionStorage.clear();
window.location.reload();
```

### **CV Upload Fails?**
- ✅ **Good**: Candidate still gets created
- ✅ **Non-blocking**: Shows info toast, not error
- ✅ **Timeout**: Stops after 15 seconds max

### **Re-enable Fuzzy Validation** (for accuracy):
```sql
UPDATE app_config SET value = 'true' WHERE key = 'ai.extraction.fuzzy_validation_enabled';
```

## 🎛️ UI Changes

### **CV Storage Options** (now defaults to "Skip"):
- 🟢 **Skip CV Upload** (default) → Fastest
- 🟡 **Auto-upload to Supabase** → Slower but stores CV
- 🟡 **External URL** → Manual URL entry

---

**Test ngay với default settings (skip CV upload) để có performance tốt nhất!** ⚡