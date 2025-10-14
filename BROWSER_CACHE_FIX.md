# 🚨 URGENT: CLEAR BROWSER CACHE

## Tại sao UI vẫn cũ?

Bạn đang thấy UI cũ vì **browser đang dùng cached version**!

```
Code trong VSCode: ✅ MỚI (đã sửa)
Code trong Browser: ❌ CŨ (cached)
```

## ⚡ FIX NGAY (30 giây)

### Cách 1: Empty Cache and Hard Reload (KHUYẾN NGHỊ)

```
1. Mở DevTools
   └─ Nhấn F12
   
2. Tìm nút Refresh 
   └─ Bên cạnh thanh URL
   
3. Click chuột PHẢI vào nút Refresh
   └─ Menu sẽ hiện ra
   
4. Chọn dòng GIỮA:
   └─ "Empty Cache and Hard Reload"
   
5. Đợi page load lại
   └─ UI mới sẽ hiển thị!
```

**Hình minh họa:**
```
┌─────────────────────────────────────────┐
│  [←] [→] [⟳] http://localhost:8080     │ ← Chuột PHẢI vào đây
└─────────────────────────────────────────┘
              ↓
       ┌─────────────────────────────┐
       │ Normal Reload              │
       │ Hard Reload                │
       │ Empty Cache and Hard Reload│ ← CHỌN CÁI NÀY
       └─────────────────────────────┘
```

### Cách 2: Clear Browsing Data

```
1. Ctrl + Shift + Delete
   └─ Mở "Clear browsing data"

2. Tab "Basic"
   └─ Chọn CHỈ: ☑ Cached images and files
   └─ Bỏ tick các cái khác

3. Time range: Last hour

4. Click "Clear data"

5. Refresh: Ctrl + Shift + R
```

### Cách 3: Incognito Window (Test nhanh)

```
1. Ctrl + Shift + N (mở Incognito)

2. Vào: http://localhost:8080

3. Login

4. Check OCR tab

→ Nếu Incognito hiển thị UI MỚI
  → Xác nhận là cache issue
  → Quay lại cách 1 hoặc 2
```

---

## ✅ UI MỚI - Phải thấy thế này:

```
┌────────────────────────────────────────────────────────┐
│ 🤖 AI Auto-Mapping sau OCR                             │
│                                                        │
│ ⚙️ Chế độ tự động: Sau khi OCR xong, AI sẽ tự động... │
│                                                        │
│ AI Provider: gemini                                    │
│ Điều kiện kích hoạt: OCR ≥ 70%                        │
│                                                        │
│ [Lưu cấu hình]  [Xóa cache hệ thống]                  │
└────────────────────────────────────────────────────────┘

┌────────────────────────────────────────────────────────┐
│ ⚙️ Quản lý cấu hình OCR                                │
│                                            [🔄 Tải lại]│
├────────────────────────────────────────────────────────┤
│ Chưa có cấu hình OCR                                   │
│                                                        │
│ [⚙️ Khởi tạo cấu hình mặc định]                        │
│                                                        │
└────────────────────────────────────────────────────────┘

HOẶC (nếu đã khởi tạo):

┌────────────────────────────────────────────────────────┐
│ Provider         │Trạng thái│Mặc định│Ưu tiên│Thao tác │
├──────────────────┼──────────┼────────┼───────┼─────────┤
│ Tesseract.js     │ ✅ Active│  ⭐    │  10   │ [✏️][❌] │
│ OCR.space API    │ ❌ Paused│        │  20   │ [✏️][❌] │
│ Google Vision    │ ❌ Paused│        │  30   │ [✏️][❌] │
└────────────────────────────────────────────────────────┘
```

---

## ❌ UI CŨ - KHÔNG được thấy:

```
❌ Hệ thống OCR
   Multi-tier OCR với automatic fallback
   
   [✓] Tier 1: Tesseract.js
       Client-side, FREE, Unlimited
   
   [✓] Tier 2: OCR.space API  
       Server-side, FREE 25k/month
   
   Tesseract Scale: 4x (288 DPI)
   Language: Vietnamese (vie)
   Confidence Threshold: 70%
   Fallback: Enabled
   
   [ℹ️ Xem cấu hình chi tiết (Console)]  ← BUTTON NÀY KHÔNG CÒN!
   
   ──────────────────────────────────
   
   OCR.space Usage (Tháng 2025-10)
   FREE tier: 25,000 requests/month
   
   0 / 25,000
   ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓░░░░░░░░░░░░  0% used
```

**NẾU VẪN THẤY UI NÀY → CHƯA CLEAR CACHE THÀNH CÔNG!**

---

## 🔍 Verify Cache Đã Clear

Mở Console (F12) và chạy:

```javascript
if (document.body.innerText.includes('Tier 1:')) {
  console.error('❌ CACHE CHƯA CLEAR! Vẫn thấy UI cũ');
  console.log('Hãy thử: Close browser hoàn toàn -> Mở lại');
} else {
  console.log('✅ Cache đã clear! UI mới đang hiển thị');
}
```

---

## 🆘 Vẫn không được?

### Nuclear Option:

```powershell
# 1. Stop dev server (Ctrl+C)

# 2. Clear ALL caches
Remove-Item -Path "node_modules\.vite" -Recurse -Force
Remove-Item -Path "dist" -Recurse -Force
Remove-Item -Path ".vite" -Recurse -Force

# 3. Restart
npm run dev

# 4. Close browser HOÀN TOÀN (thoát browser)

# 5. Mở lại browser

# 6. Vào http://localhost:8080

# 7. Hard refresh (Ctrl + Shift + R)
```

---

## 📝 Technical Details

**What happened:**
- Code đã xóa `OCRConfigPanel` từ `SystemAdmin.tsx` (commit 8654582)
- Browser đã cache component cũ trong memory
- Vite HMR (Hot Module Replacement) không force reload

**What we did:**
- Renamed `OCRConfigPanel.tsx` → `OCRConfigPanel.tsx.OLD` (commit 18d8f9c)
- Component cũ không thể load được nữa
- Browser phải fetch UI mới

**Why you still see old UI:**
- Browser aggressive caching
- Service Worker cache (nếu có)
- Vite dev server cache
- Browser tab cache (in-memory)

---

## ✅ CHECKLIST

- [ ] Stopped dev server (Ctrl+C)
- [ ] Cleared Vite cache (`.vite` folder)
- [ ] Restarted dev server (`npm run dev`)
- [ ] Opened DevTools (F12)
- [ ] Right-clicked Refresh button
- [ ] Selected "Empty Cache and Hard Reload"
- [ ] Waited for page to reload
- [ ] Checked OCR tab
- [ ] Verified NEW UI is showing
- [ ] Tested: Upload PDF still works
- [ ] Tested: OCR providers can be initialized

---

## 🎯 Expected Result

Sau khi clear cache:

```
✅ OLD UI disappeared (Tier 1/Tier 2 gone)
✅ NEW UI appears (AI Mapping + Provider Table)
✅ Button "Khởi tạo cấu hình mặc định" works
✅ Can enable/disable OCR providers
✅ PDF upload triggers OCR with new DynamicOCRService
```

---

**Status:** ✅ Code fixed  
**Action:** 🔴 MUST clear browser cache  
**Time:** ⏱️ 30 seconds  
**Doc:** 📖 CLEAR_CACHE_NOW.md

---

**Last Updated:** 2025-10-14 14:45  
**Commits:** 8654582, 36d6a54, 9473b1f, 18d8f9c
