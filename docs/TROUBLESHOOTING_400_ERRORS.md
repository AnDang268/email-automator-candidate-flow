# 🔧 Hướng dẫn Fix Lỗi 400 - Backend Servers Not Running

## 🚨 Triệu chứng

Khi mở ứng dụng trong browser và mở DevTools Console (F12), bạn thấy nhiều lỗi:

```
❌ Failed to load resource: the server responded with a status of 400 ()
❌ ocr.instance.configs - not available
❌ ocr_instance_configs - not available  
❌ generativelanguage.googleapis - 400 error
❌ /api/ai/universal - 400 error
❌ tasksarchiver - 400 error
```

## 🔍 Nguyên nhân

Hệ thống cần **3 servers chạy đồng thời**:

1. **Frontend Server** (Vite) - Port **8080**
2. **Email API Server** - Port **3001**
3. **AI Proxy Server** - Port **3002** ⚠️ **Thường bị thiếu server này!**

Lỗi 400 xảy ra khi browser cố gắng gọi API đến các backend servers nhưng chúng **không chạy**.

## ✅ Giải pháp nhanh

### Cách 1: Sử dụng script tự động (Khuyến nghị)

**Windows:**
```bash
# Double-click file hoặc chạy trong terminal
start-dev.bat
```

**Linux/Mac:**
```bash
chmod +x start-dev.sh
./start-dev.sh
```

### Cách 2: Chạy tất cả bằng 1 lệnh

```bash
npm run dev:full
```

Script này sử dụng `concurrently` để chạy song song:
- `npm run dev` → Frontend (8080)
- `npm run email-server` → Email API (3001)  
- `npm run ai-proxy` → AI Proxy (3002)

### Cách 3: Chạy từng server riêng biệt (Debug mode)

Mở **3 terminal windows/tabs** riêng biệt:

**Terminal 1 - Frontend:**
```bash
npm run dev
```

**Terminal 2 - Email Server:**
```bash
npm run email-server
```

**Terminal 3 - AI Proxy:**
```bash
npm run ai-proxy
```

## 🔍 Kiểm tra servers đã chạy chưa

### Windows PowerShell:
```powershell
netstat -ano | findstr "8080 3001 3002"
```

### Linux/Mac/Git Bash:
```bash
netstat -tuln | grep -E '(8080|3001|3002)'
# Hoặc
lsof -i :8080 -i :3001 -i :3002
```

**Kết quả mong đợi:**
```
TCP    0.0.0.0:8080    LISTENING    # Frontend
TCP    0.0.0.0:3001    LISTENING    # Email API
TCP    0.0.0.0:3002    LISTENING    # AI Proxy ⭐ Quan trọng!
```

## 📋 Checklist sau khi khởi động

1. ✅ Mở browser: `http://localhost:8080`
2. ✅ Mở DevTools Console (F12)
3. ✅ Không còn lỗi 400 hoặc "not available"
4. ✅ Kiểm tra tab Network - các request `/api/ai/*` trả về 200 OK

## ⚙️ Cấu hình quan trọng

File `vite.config.ts` đã cấu hình proxy routing:

```typescript
proxy: {
  '/api/ai': {
    target: 'http://localhost:3002',  // AI Proxy Server
    changeOrigin: true
  },
  '/api': {
    target: 'http://localhost:3001',  // Email Server
    changeOrigin: true
  }
}
```

⚠️ **Quan trọng:** Frontend PHẢI chạy trên port 8080 (không phải 5173) để proxy hoạt động đúng.

## 🐛 Troubleshooting thêm

### Lỗi "Port already in use"

**Tìm process đang dùng port:**
```bash
# Windows
netstat -ano | findstr :8080
taskkill /PID <PID_NUMBER> /F

# Linux/Mac
lsof -ti:8080 | xargs kill -9
```

### Lỗi "Cannot find module"

```bash
# Xóa node_modules và cài lại
rm -rf node_modules package-lock.json
npm install
```

### AI Proxy không start được

Kiểm tra file `.env` có đầy đủ:
```env
VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
VITE_GEMINI_API_KEY=...
```

### Frontend không connect được AI Proxy

1. Kiểm tra console logs của AI Proxy server (terminal #3)
2. Verify proxy config trong `vite.config.ts`
3. Clear browser cache và reload

## 📚 Tài liệu liên quan

- [ARCHITECTURE.md](./ARCHITECTURE.md) - Kiến trúc hệ thống 3-layer
- [DEVELOPMENT.md](./DEVELOPMENT.md) - Hướng dẫn development workflow
- [API_REFERENCE.md](./API_REFERENCE.md) - API endpoints documentation

## 🆘 Vẫn gặp lỗi?

1. **Stop tất cả Node processes:**
   ```bash
   # Windows
   taskkill /F /IM node.exe
   
   # Linux/Mac
   killall node
   ```

2. **Xóa cache và restart:**
   ```bash
   npm run clean:install
   npm run dev:full
   ```

3. **Kiểm tra logs chi tiết:**
   - Terminal 1: Frontend build logs
   - Terminal 2: Email server logs  
   - Terminal 3: AI proxy logs (quan trọng nhất!)

4. **Test individual endpoints:**
   ```bash
   # Test AI Proxy
   curl http://localhost:3002/health
   
   # Test Email Server
   curl http://localhost:3001/health
   ```

---

**Last Updated:** 2025-10-30  
**Issue:** Fixed 400 errors due to missing backend servers  
**Solution:** Always run all 3 servers with `npm run dev:full`
