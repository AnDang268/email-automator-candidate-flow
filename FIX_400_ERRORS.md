# 🚀 Quick Start - Fix Lỗi 400 trong Console

## ⚡ Chạy ngay để fix lỗi

```bash
npm run dev:full
```

**Hoặc double-click file:**
- Windows: `start-dev.bat`
- Linux/Mac: `start-dev.sh` (cần chmod +x trước)

## ✅ Kiểm tra đã OK chưa

Sau 15 giây, kiểm tra:

1. ✅ Mở browser: http://localhost:8080
2. ✅ F12 → Console tab
3. ✅ Không còn lỗi 400
4. ✅ Không còn "not available"

## 🔍 3 Servers cần chạy

| Server | Port | Kiểm tra |
|--------|------|----------|
| Frontend (Vite) | 8080 | http://localhost:8080 |
| Email API | 3001 | http://localhost:3001/health |
| AI Proxy | 3002 | http://localhost:3002/health |

## 📖 Chi tiết

Xem file: [docs/TROUBLESHOOTING_400_ERRORS.md](./docs/TROUBLESHOOTING_400_ERRORS.md)
