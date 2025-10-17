# 🗄️ Database Setup - Quick Start

## 🎯 Vấn đề hiện tại
Database chưa được khởi tạo → một số tính năng mới chưa hoạt động:
- ❌ Processing history
- ❌ Batch processing  
- ❌ SystemAdmin monitoring
- ✅ Single ShareLink vẫn work bình thường

## 🚀 Giải pháp - Auto Setup

### Windows Users
```cmd
# Double-click hoặc chạy:
setup-database.bat
```

### Mac/Linux Users  
```bash
# Chạy script:
./setup-database.sh
```

## 🔧 Manual Setup (nếu script lỗi)

### 1. Setup Supabase (preferred - Docker optional)
The project uses the Supabase CLI to run and manage the local database. Docker is optional — you don't need Docker to run the local database if you use the hosted Supabase or run the CLI directly.

```bash
# Install Supabase CLI (if missing)
npm install -g @supabase/cli

# Start local Supabase services (the CLI will handle runtime requirements)
npx supabase start

# Apply migrations to create tables
npx supabase db push
```

If you prefer to run Supabase inside Docker, the Supabase CLI can still spin up a Docker-based local environment when appropriate, but it's not required for day-to-day development.

### 3. Verify Setup
```bash
# Check status
npx supabase status

# Nên thấy:
# API URL: http://localhost:54321
# DB URL: postgresql://postgres:postgres@localhost:54322/postgres
```

## ✅ Expected Result

Sau khi setup thành công:

### 🌐 URLs Available:
- **App**: `http://localhost:8080` (Vite dev server)
- **Supabase Studio**: `http://localhost:54323` (Database admin)
- **API**: `http://localhost:54321` (Supabase API)

### 📊 Features Enabled:
- ✅ **Single ShareLink**: Process individual links
- ✅ **Batch Processing**: Process multiple links
- ✅ **History**: View processing history  
- ✅ **SystemAdmin**: Full monitoring dashboard
- ✅ **Knowledge Files**: Custom GPT export

## 🛠️ Troubleshooting

### Issue: Docker not running
```
❌ Error: Docker daemon not running
```
**Solution**: Start Docker Desktop

### Issue: Port conflicts
```
❌ Error: Port 54321 already in use
```
**Solution**: 
```bash
npx supabase stop
npx supabase start
```

### Issue: Migration errors
```
⚠️ Some migrations failed
```
**Solution**: Usually safe to continue. Check with:
```bash
npx supabase migration list
```

## 🔍 Verify Everything Works

1. **Open app**: `http://localhost:8080`
2. **Navigate to**: Email → ShareLink Processor
3. **Test**: Single link processing (should work)
4. **Check**: History tab (should show without errors)
5. **Visit**: System Admin → Overview (should show status)

## 📚 Need Help?

- [Database Setup Guide](./docs/DATABASE_SETUP_GUIDE.md) - Detailed guide
- [System Admin Module](./docs/SYSTEM_ADMIN_MODULE.md) - Feature overview
- [Troubleshooting](./docs/DATABASE_SETUP_GUIDE.md#troubleshooting) - Common issues