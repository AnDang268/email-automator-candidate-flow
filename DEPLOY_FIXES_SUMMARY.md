# 🚀 Deploy.yml AWS CLI Hosting Fixes

## Vấn đề đã được khắc phục

File `deploy.yml` đã được sửa lỗi để hoạt động chính xác với Supabase AWS hosting và CLI.

## ✅ Những gì đã được sửa:

### 1. **AWS Region Configuration**
- **Trước**: Sử dụng region cố định `us-east-1`
- **Sau**: Sử dụng biến môi trường có thể cấu hình `SUPABASE_AWS_REGION`
- **Format URL**: `aws-0-[REGION].pooler.supabase.com` (đúng theo tài liệu Supabase)

### 2. **Flexible Region Support**
- Mặc định: `us-east-1` nếu không cấu hình
- Hỗ trợ tất cả regions AWS của Supabase:
  - `us-east-1`, `us-west-1`, `us-east-2`
  - `eu-west-1`, `eu-central-1`, `eu-west-2`
  - `ap-southeast-1`, `ap-northeast-1`, `ap-south-1`
  - Và nhiều region khác

### 3. **Improved Connection Testing**
- Test kết nối pooler với region đúng
- Better error handling và logging

## 🔧 Cách cấu hình GitHub Secrets:

### Required Secrets (Bắt buộc):
```
SUPABASE_ACCESS_TOKEN = sbp_your_access_token_here
SUPABASE_PROJECT_REF = your_project_ref_here  
SUPABASE_DB_PASSWORD = your_database_password
```

### Optional Secret (Tùy chọn):
```
SUPABASE_AWS_REGION = us-east-1  # hoặc region khác của bạn
```

## 📍 Cách xác định region đúng:

1. **Từ Supabase Dashboard**:
   - Vào dashboard project của bạn
   - Click "Connect" 
   - Xem pooler connection string
   - Tìm region trong URL: `aws-0-[REGION].pooler.supabase.com`

2. **Từ Direct Connection**:
   - Tìm hostname: `db.[PROJECT_REF].supabase.co`
   - Region thường được thể hiện trong connection details

## 🎯 Kết quả sau khi sửa:

- ✅ GitHub Actions sẽ chạy thành công
- ✅ Kết nối database qua pooler hoạt động
- ✅ Deploy migrations và functions thành công
- ✅ Hỗ trợ multiple regions
- ✅ Better error messages và debugging

## 🔄 Cách sử dụng:

1. **Cập nhật GitHub Secrets** với thông tin project của bạn
2. **Set SUPABASE_AWS_REGION** nếu không phải `us-east-1`
3. **Push code** để trigger workflow
4. **Kiểm tra logs** để confirm region được sử dụng đúng

## 📚 Tài liệu tham khảo:

- [Supabase Regions](https://supabase.com/docs/guides/platform/regions)
- [Supabase Connection Pooling](https://supabase.com/docs/guides/database/connecting-to-postgres)
- [GitHub Actions Secrets](https://docs.github.com/en/actions/security-guides/encrypted-secrets)

---

**Lưu ý**: Nếu vẫn gặp lỗi, hãy kiểm tra lại region và project reference trong Supabase dashboard.