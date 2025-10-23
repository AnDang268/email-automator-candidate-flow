# Production AI Proxy - Vercel Deployment Guide

## 🚀 **Production Setup cho Vercel**

### 1. **Serverless Functions Structure**
```
api/
  ai/
    universal.js     # Universal AI endpoint
    providers.js     # Get available providers  
    status.js        # Health check
```

### 2. **Environment Variables trên Vercel**
Vào Vercel Dashboard → Project Settings → Environment Variables:

```bash
# Supabase (Required)
VITE_SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# AI Providers (At least one required)
GEMINI_API_KEY=your_gemini_key
OPENAI_API_KEY=your_openai_key  
CLAUDE_API_KEY=your_claude_key
```

### 3. **Package.json Dependencies**
Thêm vào package.json cho production:

```json
{
  "dependencies": {
    "@google/generative-ai": "^0.1.3",
    "openai": "^4.20.1",
    "@anthropic-ai/sdk": "^0.9.1",
    "@supabase/supabase-js": "^2.38.4"
  }
}
```

### 4. **Auto-Deploy Commands**
```bash
# Deploy to Vercel
npm run build
vercel --prod

# Or connect GitHub for auto-deploy
vercel --github
```

### 5. **Testing Production URLs**
```bash
# Health check
curl https://your-app.vercel.app/api/ai/status

# Test providers
curl https://your-app.vercel.app/api/ai/providers

# Test AI request
curl -X POST https://your-app.vercel.app/api/ai/universal \
  -H "Content-Type: application/json" \
  -d '{"content":"Hello","format":"text","fallback":true}'
```

## ✅ **Lợi ích Production Architecture**

1. **✅ Serverless**: Không cần maintain server
2. **✅ Auto-scaling**: Vercel tự động scale
3. **✅ Global CDN**: Nhanh ở mọi nơi  
4. **✅ Zero-config**: Deploy đơn giản
5. **✅ Cost-effective**: Chỉ trả khi có request

## 🔧 **Migration từ Dev sang Production**

1. **Frontend Code**: Không cần thay đổi gì!
2. **Service calls**: `proxiedAIService.ts` tự động detect dev/prod
3. **URLs**: 
   - Dev: `http://localhost:3002/api/ai/*`  
   - Prod: `/api/ai/*` (serverless functions)

## ⚠️ **Lưu ý Production**

1. **API Keys**: Phải set trong Vercel environment
2. **Cold Start**: First request có thể chậm hơn
3. **Timeout**: Vercel functions có limit 10s/request
4. **Memory**: Default 1024MB, có thể tăng nếu cần

## 🚀 **Deploy Steps**

```bash
# 1. Build project
npm run build

# 2. Deploy to Vercel  
vercel --prod

# 3. Set environment variables in Vercel dashboard

# 4. Test endpoints
curl https://your-app.vercel.app/api/ai/status
```

**Result**: Hệ thống AI flexible hoạt động hoàn hảo trên production! 🎉