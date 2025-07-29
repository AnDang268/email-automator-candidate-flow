# 🚀 Hướng dẫn thiết lập Auto-Deployment Supabase

## 📋 Tổng quan

File này hướng dẫn cách thiết lập auto-deployment cho Supabase migrations và functions khi commit code lên branch `main`.

## 🔧 Bước 1: Cấu hình GitHub Secrets

### 1.1. Lấy Supabase Access Token

1. Truy cập [Supabase Dashboard](https://supabase.com/dashboard)
2. Vào **Settings** → **Access Tokens**
3. Click **Generate new token**
4. Đặt tên token (VD: `GitHub Actions Deployment`)
5. Copy token (chỉ hiện 1 lần)

### 1.2. Lấy Project Reference

1. Trong Supabase Dashboard, vào project của bạn
2. Vào **Settings** → **General**
3. Copy **Project ID** (Reference ID)
4. Hoặc lấy từ URL: `https://supabase.com/dashboard/project/[PROJECT_REF]`

### 1.3. Lấy Database Password

1. Vào **Settings** → **Database**
2. Trong phần **Connection parameters**
3. Copy **Password** (password bạn đặt khi tạo project)

### 1.4. Thêm Secrets vào GitHub

1. Vào GitHub repository → **Settings** → **Secrets and variables** → **Actions**
2. Click **New repository secret** và thêm:

| Secret Name | Value | Mô tả |
|-------------|-------|--------|
| `SUPABASE_ACCESS_TOKEN` | `sbp_xxx...` | Token từ bước 1.1 |
| `SUPABASE_PROJECT_REF` | `gfsokdunlgahmjdarwaf` | Project ID từ bước 1.2 |
| `SUPABASE_DB_PASSWORD` | `your_db_password` | Password từ bước 1.3 |

## 🔄 Bước 2: Cách hoạt động

### 2.1. Triggers

Workflow sẽ chạy khi:
- ✅ Push code lên branch `main`
- ✅ Có thay đổi trong `supabase/migrations/**`
- ✅ Có thay đổi trong `supabase/functions/**`
- ✅ Chạy thủ công từ GitHub Actions tab

### 2.2. Quy trình deployment

1. **Checkout code** từ repository
2. **Setup Node.js** và install dependencies
3. **Setup Supabase CLI** phiên bản mới nhất
4. **Link project** với Supabase
5. **Check migration status** hiện tại
6. **Run migrations** (`supabase db push`)
7. **Deploy functions** (nếu có)
8. **Verify deployment** thành công

## 📝 Bước 3: Test Auto-Deployment

### 3.1. Test đầu tiên

1. Commit và push file workflow này lên `main`:
```bash
git add .github/workflows/deploy.yml
git commit -m "Add auto-deployment workflow for Supabase"
git push origin main
```

2. Vào **GitHub Actions** tab để xem workflow chạy

### 3.2. Test với migration mới

1. Tạo migration mới:
```bash
# Tạo file migration mới trong supabase/migrations/
echo "-- Test migration
ALTER TABLE test_table ADD COLUMN IF NOT EXISTS test_column TEXT;" > supabase/migrations/$(date +%Y%m%d%H%M%S)_test_migration.sql
```

2. Commit và push:
```bash
git add supabase/migrations/
git commit -m "Add test migration"
git push origin main
```

3. Workflow sẽ tự động chạy và apply migration

## ⚠️ Lưu ý quan trọng

### 🔒 Bảo mật
- ❌ **KHÔNG BAO GIỜ** commit secrets vào code
- ✅ Chỉ sử dụng GitHub Secrets
- ✅ Kiểm tra permissions của Access Token

### 📊 Monitoring
- ✅ Luôn kiểm tra logs trong GitHub Actions
- ✅ Verify migrations trong Supabase Dashboard
- ✅ Test application sau mỗi deployment

### 🚨 Rollback
- Nếu có lỗi, có thể rollback migrations thủ công
- Sử dụng `supabase migration repair` nếu cần

## 🛠️ Troubleshooting

### Lỗi thường gặp:

1. **Authentication failed**
   - Kiểm tra `SUPABASE_ACCESS_TOKEN`
   - Đảm bảo token chưa hết hạn

2. **Project not found**
   - Kiểm tra `SUPABASE_PROJECT_REF`
   - Đảm bảo project exists và accessible

3. **Migration failed**
   - Kiểm tra syntax SQL trong migration files
   - Đảm bảo migrations chạy theo đúng thứ tự

4. **Permission denied**
   - Kiểm tra `SUPABASE_DB_PASSWORD`
   - Đảm bảo user có quyền ALTER DATABASE

## 📞 Hỗ trợ

Nếu gặp vấn đề, kiểm tra:
1. [Supabase CLI Documentation](https://supabase.com/docs/reference/cli)
2. [GitHub Actions Logs](https://github.com/[your-repo]/actions)
3. [Supabase Dashboard](https://supabase.com/dashboard)

---

**✅ Sau khi hoàn thành setup này, mọi thay đổi database sẽ được deploy tự động!**