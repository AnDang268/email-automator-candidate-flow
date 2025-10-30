# 🔥 CRITICAL FIX - TypeError: Failed to resolve module specifier 'unpdf'

## 🐛 Lỗi gặp phải

Khi debug CV import trên production (hrflow.kienthanhtin.com):

```
❌ TypeError: Failed to resolve module specifier 'unpdf' at https://hrflow.kienthanhtin.com/...
❌ Paused on exception
❌ File import thất bại - "Cần ít nhất email hoặc số điện thoại"
```

**Screenshots:** Import CV dialog → Paused in debugger → Module resolution error

## 🔍 Nguyên nhân

Trong file `vite.config.ts`, có configuration SAI:

```typescript
rollupOptions: {
  external: [
    'unpdf',      // ❌ SAI - Đang externalize unpdf
    'pdf-parse'   // ❌ SAI - Đang externalize pdf-parse
  ]
}
```

**Vấn đề:**
- `external` option yêu cầu Vite **KHÔNG bundle** các module này
- Production build không có `unpdf` và `pdf-parse` trong bundle
- Runtime không thể resolve module → TypeError
- CV import hoàn toàn không hoạt động

## ✅ Giải pháp đã áp dụng

### 1. Fix `vite.config.ts`

**Xóa externalization:**
```typescript
// TRƯỚC (SAI):
rollupOptions: {
  external: ['unpdf', 'pdf-parse'],  // ❌
  output: { ... }
}

// SAU (ĐÚNG):
rollupOptions: {
  // Không có external - cho phép Vite bundle các module này ✅
  output: { ... }
}
```

**Thêm commonjsOptions:**
```typescript
commonjsOptions: {
  include: [/node_modules/],
  transformMixedEsModules: true
}
```

### 2. Fix `src/services/enhancedPDFTextExtractor.ts`

**Xóa @vite-ignore directive:**
```typescript
// TRƯỚC (SAI):
const unpdfModule = await import(/* @vite-ignore */ 'unpdf'); // ❌

// SAU (ĐÚNG):
const unpdfModule = await import('unpdf'); // ✅
```

**Lý do:** `@vite-ignore` bỏ qua module analysis, dẫn đến không bundle đúng.

## 🚀 Deploy

```bash
# Đã commit và push
git add vite.config.ts src/services/enhancedPDFTextExtractor.ts
git commit -m "fix: Remove unpdf externalization and fix dynamic import"
git push origin main
```

⏳ **Vercel đang rebuild** (2-3 phút)

## ✅ Kiểm tra sau khi deploy

### 1. Wait for deployment

```bash
vercel ls
# Chờ deployment mới nhất có status: ● Ready
```

### 2. Hard refresh browser

- **Ctrl + Shift + R** (Windows)
- **Cmd + Shift + R** (Mac)
- Hoặc Incognito: `Ctrl + Shift + N`

### 3. Test CV Import

1. Vào: https://hrflow.kienthanhtin.com
2. Quản lý ứng viên → Nhập từ CV
3. Upload file PDF (ví dụ: BACH TU VAN - AC.pdf)
4. Bật "Sử dụng AI để trích xuất"
5. Click "Nhập"

**Kết quả mong đợi:**
- ✅ Không có TypeError
- ✅ File được parse thành công
- ✅ Thông tin được extract (tên, email, phone)
- ✅ Import thành công

### 4. Check Console

F12 → Console:
- ✅ Không có lỗi "Failed to resolve module specifier"
- ✅ Thấy logs: `📦 Attempting unpdf extraction for: ...`
- ✅ Thấy logs: `📦 unpdf: Extracted X characters from Y pages`

## 📊 Technical Details

### Why was it externalized?

Comment cũ trong code:
```typescript
// PDF parsing libraries cause build issues with dynamic import - externalize them
```

**Phân tích:**
- Lý do ban đầu: Tránh build errors với dynamic import
- **Vấn đề:** Externalize làm module không có trong production bundle
- **Giải pháp đúng:** Để Vite bundle và tree-shake tự nhiên

### Module Resolution Flow

**TRƯỚC (SAI):**
```
Browser → import('unpdf') → 
Module not in bundle → 
Try CDN/node_modules → 
FAIL: Module specifier 'unpdf' not resolved
```

**SAU (ĐÚNG):**
```
Vite build → Bundle unpdf into chunks → 
Browser → import('unpdf') → 
Load from bundled chunk → 
SUCCESS: unpdf loaded and executed
```

### Bundle Size Impact

```bash
# Check bundle size sau khi fix
# unpdf (~50KB minified + gzipped)
# pdf-parse (~30KB minified + gzipped)
# Total impact: ~80KB thêm vào bundle

# Trade-off: Bundle lớn hơn NHƯNG CV import hoạt động
```

## 🔄 Rollback (nếu cần)

Nếu gặp vấn đề khác sau fix:

```bash
git revert d25689c
git push origin main
```

Sau đó báo ngay để tìm giải pháp khác.

## 📚 Related Files

- `vite.config.ts` - Build configuration
- `src/services/enhancedPDFTextExtractor.ts` - PDF extraction service
- `src/components/ImportCandidatesDialog.tsx` - Import UI component
- `package.json` - unpdf & pdf-parse dependencies

## 🆘 Nếu vẫn lỗi

### Lỗi: "Module not found" khác

Check `node_modules`:
```bash
npm ls unpdf pdf-parse
# Verify packages installed
```

### Lỗi: Build timeout

Vercel free tier có giới hạn build time. Nếu timeout:
1. Check Vercel dashboard → Deployments → Logs
2. Có thể cần upgrade plan hoặc optimize build

### Lỗi: Import vẫn fail

1. Clear ALL caches:
   - Browser cache (Ctrl+Shift+Delete)
   - Vercel Edge cache (auto-clears sau 24h)
   - CDN cache
2. Try different browser/device
3. Check Network tab trong DevTools

---

**Status:** 🚀 Deploying (waiting for Vercel rebuild)  
**ETA:** 2-3 phút  
**Priority:** CRITICAL - CV import không hoạt động  
**Impact:** Toàn bộ tính năng import CV từ PDF
