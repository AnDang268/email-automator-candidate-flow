# 🚨 FIX LỖI 400 - FRONTEND BUILD CŨ

## Vấn Đề

Browser đang load **JavaScript build cũ** với code không tồn tại:
- File `employeeImportService.ts` - ĐÃ BỊ XÓA nhưng vẫn trong build
- File `EmployeeManagement.tsx` - ĐÃ BỊ XÓA nhưng vẫn trong build

URL request sai:
```
POST /profiles?columns="full_name","email",...&select=id,full_name,email
```

Parameter `columns` là **SAI** - Supabase không hỗ trợ parameter này khi INSERT.

## Nguyên Nhân

1. **Files đã bị xóa** khỏi source code
2. **Browser cache** đang giữ build cũ
3. **Vercel deployment** có thể đang serve build cũ

## ✅ Giải Pháp

### Bước 1: Clear Browser Cache

**Trong Chrome/Edge:**
1. Mở DevTools (F12)
2. Right-click vào nút Refresh
3. Chọn **"Empty Cache and Hard Reload"**

**Hoặc:**
- Windows: `Ctrl + Shift + Delete` → Clear cache
- Mac: `Cmd + Shift + Delete` → Clear cache

### Bước 2: Rebuild Frontend

```powershell
# Clean build artifacts
rm -rf dist
rm -rf .vite
rm -rf node_modules/.vite

# Rebuild
npm run build
```

### Bước 3: Deploy Mới Lên Vercel

```powershell
# Deploy production
vercel --prod

# Hoặc nếu đang dùng Git
git add .
git commit -m "fix: remove old employee import code, use UserManagement instead"
git push
```

### Bước 4: Force Refresh Trên Production

Sau khi deploy:
1. Mở https://hrflow.kienthanhtin.com/employees
2. Hard refresh: `Ctrl + Shift + R` (Windows) hoặc `Cmd + Shift + R` (Mac)
3. Hoặc clear cookies/cache cho domain này

## 🔍 Xác Nhận Fix

### Kiểm Tra Local

```powershell
npm run dev
# Mở http://localhost:8080/employees
# DevTools → Network → Check không còn request với ?columns=
```

### Kiểm Tra Production

1. Mở https://hrflow.kienthanhtin.com/employees
2. DevTools → Network tab
3. Try import employee
4. Check request URL - KHÔNG được có parameter `columns`

Request đúng phải là:
```
POST /rest/v1/profiles
Content-Type: application/json

{
  "full_name": "...",
  "email": "...",
  "phone": "...",
  ... (data trong body, KHÔNG phải URL parameter)
}
```

## 📋 Checklist

- [ ] Clear browser cache
- [ ] Delete dist/, .vite/ folders
- [ ] Run `npm run build`
- [ ] Deploy to Vercel
- [ ] Hard refresh trên production
- [ ] Test import employee
- [ ] Verify không còn lỗi 400

## 🎯 Kết Quả Mong Đợi

✅ Request đúng format
✅ Không còn parameter `columns` trong URL  
✅ Employee import thành công
✅ Data được insert vào profiles table

---

**Note**: Nếu vẫn còn lỗi sau khi clear cache, có thể route `/employees` đang redirect đến component khác. Check `App.tsx` để xác nhận routing.
