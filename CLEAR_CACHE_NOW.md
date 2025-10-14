# 🔄 CLEAR BROWSER CACHE - URGENT

## ❌ VẤN ĐỀ:
UI vẫn hiển thị **component cũ** (Tier 1/Tier 2, button "Xem cấu hình chi tiết")

## ✅ GIẢI PHÁP:

### **Bước 1: Force Clear Cache trong Browser**

**Chrome/Edge:**
1. Mở DevTools (F12)
2. Click chuột phải vào nút **Refresh** (bên cạnh URL bar)
3. Chọn: **"Empty Cache and Hard Reload"** (ở giữa menu)
4. Đợi page reload

HOẶC:

1. Ctrl + Shift + Delete (mở Clear browsing data)
2. Chọn: **"Cached images and files"**
3. Time range: **"Last hour"**
4. Click **"Clear data"**
5. Refresh page (Ctrl + Shift + R)

### **Bước 2: Verify New UI**

Sau khi clear cache, vào: **System Admin → OCR tab**

**UI MỚI (phải thấy):**
```
✅ AI Auto-Mapping sau OCR
   - Toggle switch (Enabled/Disabled)
   - Chế độ tự động/thủ công
   - AI Provider: gemini
   - Điều kiện kích hoạt

✅ Quản lý cấu hình OCR
   - Bảng table với 3 providers
   - Cột: Provider | Trạng thái | Mặc định | Ưu tiên | Thống kê | Thao tác
   - Nút: "Khởi tạo cấu hình mặc định"
   - Nút: "Tải lại"
```

**UI CŨ (KHÔNG còn nữa):**
```
❌ "Hệ thống OCR - Multi-tier OCR với automatic fallback"
❌ "Tier 1: Tesseract.js - Client-side, FREE, Unlimited"
❌ "Tier 2: OCR.space API - Server-side, FREE 25k/month"
❌ "Tesseract Scale: 4x (288 DPI)"
❌ "Confidence Threshold: 70%"
❌ Button "Xem cấu hình chi tiết (Console)"
❌ "OCR.space Usage (Tháng 2025-10)"
❌ Progress bar với "0 / 25,000"
```

### **Bước 3: Nếu vẫn thấy UI cũ**

**Chắc chắn 100% là browser cache!**

Làm thêm:

1. **Close ALL browser tabs** của app
2. **Close browser hoàn toàn** (thoát khỏi browser)
3. **Mở lại browser**
4. Vào **http://localhost:8080**
5. Login và check lại

HOẶC:

1. **Mở Incognito/Private window** (Ctrl + Shift + N)
2. Vào **http://localhost:8080**
3. Login và check
4. Nếu Incognito hiển thị UI mới → Xác nhận là cache issue

### **Bước 4: Nuclear Option (nếu vẫn không được)**

```powershell
# Stop dev server
# Ctrl + C trong terminal

# Clear all caches
Remove-Item -Path "node_modules\.vite" -Recurse -Force
Remove-Item -Path "dist" -Recurse -Force
Remove-Item -Path ".vite" -Recurse -Force

# Restart dev server
npm run dev
```

Sau đó:
1. Close browser hoàn toàn
2. Mở lại
3. Hard refresh (Ctrl + Shift + R)

---

## 🔍 DEBUG: Check Component Source

Nếu vẫn thấy UI cũ, mở DevTools Console và chạy:

```javascript
// Check xem component nào đang render
const ocrTab = document.querySelector('[data-value="ocr"]');
console.log(ocrTab.innerHTML);

// Check xem có component cũ không
const tierText = document.body.innerText;
if (tierText.includes('Tier 1:')) {
  console.error('❌ OLD UI STILL LOADED!');
  console.log('Browser is using cached version');
} else {
  console.log('✅ NEW UI loaded successfully');
}
```

---

## 📝 WHAT WE CHANGED:

**File disabled:**
- `src/components/OCRConfigPanel.tsx` → renamed to `.OLD`

**OCR Tab now only has:**
1. `AIMappingConfigPanel` - AI Mapping configuration
2. `OCRConfigManagerSimple` - Provider management table

**Old components removed:**
- ❌ OCRConfigPanel (Tier 1/Tier 2 display)
- ❌ OCRDebugPanel (debug info)

---

## ✅ FINAL CHECKLIST:

- [ ] Stopped dev server
- [ ] Cleared cache (browser + vite)
- [ ] Restarted dev server
- [ ] Closed all browser tabs
- [ ] Opened browser fresh
- [ ] Hard refresh (Ctrl + Shift + R)
- [ ] Checked OCR tab
- [ ] Verified NEW UI is showing
- [ ] Verified OLD UI is gone

---

**Dev Server:** http://localhost:8080  
**Status:** ✅ Code updated, OCRConfigPanel.tsx disabled  
**Next:** Clear browser cache and verify UI
