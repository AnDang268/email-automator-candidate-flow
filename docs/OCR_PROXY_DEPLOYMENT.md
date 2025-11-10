# 🔍 OCR Proxy Deployment Guide

## Overview

CompDF OCR API có CORS restrictions nên không thể gọi trực tiếp từ browser. Chúng ta cần deploy backend proxy để xử lý requests.

## Architecture

```
Browser (Frontend)
    ↓
Backend Proxy (port 3001)
    ↓
CompDF API
```

---

## 📋 Development Setup

### 1. Start Email/OCR Server

```bash
npm run email-server
```

Server sẽ chạy trên http://localhost:3001

### 2. Configure Environment

File `.env` (local development):
```bash
VITE_OCR_PROXY_URL=http://localhost:3001/ocr/compdf
```

---

## 🚀 Production Deployment

### Option 1: Deploy trên cùng server với Frontend

#### Step 1: Build frontend
```bash
npm run build
```

#### Step 2: Start backend server
```bash
# Sử dụng PM2 để quản lý process
pm2 start server/email-server.js --name "ocr-proxy"
pm2 save
pm2 startup
```

#### Step 3: Configure Nginx reverse proxy
```nginx
# /etc/nginx/sites-available/your-domain

server {
    listen 80;
    server_name your-domain.com;

    # Frontend static files
    location / {
        root /var/www/email-automator/dist;
        try_files $uri $uri/ /index.html;
    }

    # OCR Proxy backend
    location /ocr/ {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;

        # Increase timeout for large files
        proxy_read_timeout 300s;
        proxy_connect_timeout 300s;
        proxy_send_timeout 300s;
    }
}
```

#### Step 4: Update environment variable
```bash
# Production .env
VITE_OCR_PROXY_URL=https://your-domain.com/ocr/compdf
```

#### Step 5: Rebuild frontend với production config
```bash
npm run build
```

---

### Option 2: Deploy backend riêng biệt

#### Deploy lên Heroku/Railway/Render

1. **Create new app** trên platform

2. **Add Procfile**:
```
web: node server/email-server.js
```

3. **Set environment variables**:
```bash
PORT=3001
NODE_ENV=production
```

4. **Deploy**:
```bash
git push heroku main
```

5. **Update frontend .env**:
```bash
VITE_OCR_PROXY_URL=https://your-backend-app.herokuapp.com/ocr/compdf
```

---

## 🧪 Testing

### Test proxy endpoint
```bash
curl -X POST http://localhost:3001/ocr/compdf \
  -H "Content-Type: application/json" \
  -d '{
    "file": "base64_encoded_pdf_here",
    "publicKey": "your_public_key",
    "secretKey": "your_secret_key"
  }'
```

### Expected response
```json
{
  "success": true,
  "data": {
    "text": "Extracted text from PDF...",
    "confidence": 0.95
  }
}
```

---

## 🔒 Security Considerations

### 1. Rate Limiting
Thêm rate limiting để tránh abuse:

```javascript
// server/email-server.js
import rateLimit from 'express-rate-limit';

const ocrLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});

app.post('/ocr/compdf', ocrLimiter, async (req, res) => {
  // ... existing code
});
```

### 2. API Key Validation
Đảm bảo chỉ authenticated users có thể sử dụng:

```javascript
// Add middleware to verify Supabase JWT
app.post('/ocr/compdf', verifySupabaseToken, async (req, res) => {
  // ... existing code
});
```

### 3. File Size Limits
```javascript
app.use(express.json({ limit: '10mb' })); // Limit request body size
```

---

## 📊 Monitoring

### Check proxy health
```bash
curl http://localhost:3001/health
```

### Expected response
```json
{
  "status": "running",
  "timestamp": "2025-11-10T10:00:00.000Z",
  "smtp": {
    "user": "nha***@***",
    "service": "gmail"
  },
  "ocr": {
    "compdf": "proxy_enabled"
  }
}
```

### PM2 Monitoring
```bash
pm2 logs ocr-proxy      # View logs
pm2 monit               # Real-time monitoring
pm2 restart ocr-proxy   # Restart server
```

---

## 🐛 Troubleshooting

### Problem: "Failed to fetch" error

**Causes:**
1. Backend server không chạy
2. CORS configuration sai
3. Network timeout

**Solutions:**
```bash
# Check if server is running
pm2 list

# Check logs
pm2 logs ocr-proxy

# Restart server
pm2 restart ocr-proxy
```

### Problem: "CompDF API failed"

**Causes:**
1. Invalid API keys
2. CompDF service down
3. Network issues

**Solutions:**
1. Verify API keys in OCR Config UI
2. Check CompDF status: https://api-dashboard.compdf.com
3. Review server logs for detailed error

### Problem: Timeout errors

**Solutions:**
1. Increase timeout in nginx config (proxy_read_timeout)
2. Increase timeout in handler (already 180s for Tesseract)
3. Use smaller PDF files or compress them

---

## 📝 Environment Variables Summary

| Variable | Development | Production | Required |
|----------|------------|------------|----------|
| `VITE_OCR_PROXY_URL` | `http://localhost:3001/ocr/compdf` | `https://your-domain.com/ocr/compdf` | Yes |
| `PORT` | `3001` | `3001` or from platform | No |
| `NODE_ENV` | `development` | `production` | No |

---

## 🔄 Fallback Strategy

Nếu CompDF proxy fail, hệ thống tự động fallback:

1. **CompDF (via proxy)** - First choice
2. **OCR.space API** - For files < 1MB
3. **Tesseract.js** - Free, client-side fallback

Không cần CompDF proxy để hệ thống hoạt động, nhưng có proxy sẽ tốt hơn cho file lớn.

---

## 📚 Related Documentation

- [OCR System Overview](./EMAIL_SYSTEM.md)
- [Database Setup](./DATABASE_SETUP_GUIDE.md)
- [API Reference](./API_REFERENCE.md)

---

**Last Updated:** 2025-11-10
**Status:** ✅ Production Ready
