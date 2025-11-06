# 🚨 CV Import Error - Quick Fix Guide

## **Vấn đề phát hiện:**

### 1. **Bucket Storage không tồn tại**
```
⚠️ candidates-cvs bucket not found
```

### 2. **AI Configuration trống**
```
✅ Found 0 AI config entries
```

### 3. **Server Connection Issue**
```
ERR_CONNECTION_REFUSED - localhost refused to connect
```

---

## 🔧 **Immediate Fixes:**

### **FIX 1: Tạo Supabase Storage Bucket**
👉 **CRITICAL - Làm ngay:**

1. Mở: https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf/storage/buckets
2. Click **"Create bucket"**
3. **Name**: `candidates-cvs`
4. **Public**: ✅ **YES** (quan trọng!)
5. Click **"Save"**

### **FIX 2: Test Import with Workaround**
👉 **Temporary solution:**

1. Mở: http://localhost:8080
2. Vào **Import Candidates**
3. Chọn **"❌ Không lưu CV gốc"** (bypass storage issue)
4. Upload file `NGUYEN NGOC QUYNH ANH - A24H.pdf`
5. Chọn **"Standard mode"** (bypass AI config issue)

### **FIX 3: Manual CV URL**
👉 **Alternative approach:**

1. Upload CV lên Google Drive
2. Share với "Anyone with link can view"
3. Copy link
4. Trong Import, chọn **"🔗 Lưu link CV từ nguồn ngoài"**
5. Paste link vào field

---

## 🧪 **Test Steps:**

### **Step 1: Basic Import (No CV)**
```
✅ Option: "Không lưu CV gốc"
✅ Mode: "Standard" (không dùng AI)
✅ Expected: Candidate created, no CV stored
```

### **Step 2: External URL**
```
✅ Option: "Lưu link CV từ nguồn ngoài"  
✅ URL: Google Drive share link
✅ Expected: Candidate + external CV link
```

### **Step 3: Auto Upload (after bucket fix)**
```
✅ Option: "Tự động upload lên Supabase Storage"
✅ Prerequisite: Bucket must exist first
✅ Expected: Candidate + uploaded CV
```

---

## 🎯 **Debug Commands:**

```bash
# Check server status
curl http://localhost:8080/health

# Test bucket creation
node fix-import-issues.js
```

---

## 📋 **Checklist để fix hoàn toàn:**

- [ ] 🔥 **Tạo bucket `candidates-cvs` trong Supabase Dashboard**
- [ ] ⚙️ **Setup AI configuration (optional)**
- [ ] 🧪 **Test import với option "Không lưu CV"**
- [ ] 🔗 **Test external URL option**
- [ ] 📄 **Test auto upload sau khi có bucket**

---

**🚀 Ưu tiên làm FIX 1 trước để hệ thống hoạt động đầy đủ!**