# Quick Migration - Chạy 1 lần duy nhất

## Cách đơn giản nhất (Recommended)

### Bước 1: Lấy DB Password

1. Vào: https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf/settings/database
2. Click "Reset database password" hoặc xem password hiện tại
3. Copy password

### Bước 2: Chạy migration

```bash
# Windows
set DB_PASSWORD=your_password_here && npm run db:migrate:simple

# Linux/Mac
DB_PASSWORD="your_password_here" npm run db:migrate:simple
```

**Xong!** Migration sẽ tự động:
- ✅ Merge network_devices → basic_assets
- ✅ Merge assets → basic_assets
- ✅ Tạo backup tables
- ✅ Drop old tables
- ✅ In ra báo cáo kết quả

---

## Rollback nếu cần

```bash
DB_PASSWORD="your_password" npm run db:rollback
```

---

## Lưu password để lần sau (Optional)

Tạo file `.env.local`:

```bash
DB_PASSWORD=your_password_here
```

Lần sau chỉ cần:

```bash
npm run db:migrate:simple
```

---

## What happens?

**BEFORE (5 tables):**
- ❌ assets
- ❌ basic_assets
- ❌ network_devices
- ✅ user_resources
- ✅ contracts

**AFTER (3 tables):**
- ✅ basic_assets (consolidated)
- ✅ user_resources
- ✅ contracts

**Backups created:**
- 📦 network_devices_backup_20251004
- 📦 assets_backup_20251004
