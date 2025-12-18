# 📋 HƯỚNG DẪN SẮP XẾP THỨ TỰ SIDEBAR

## 🎯 Cách Sidebar Order Hoạt Động

Thứ tự hiển thị trên sidebar được xác định bởi **2 yếu tố**:

### 1. **Menu Group** (Nhóm Menu)
```
Ứng viên   → group_order = 1 (hiển thị đầu tiên)
Tài sản    → group_order = 2 (hiển thị thứ hai)
Quản trị   → group_order = 3 (hiển thị thứ ba)
```

### 2. **ui_order** (Thứ tự trong nhóm)
- Số thứ tự trong metadata của mỗi module
- Số nhỏ hơn → hiển thị trước
- Ví dụ: `ui_order: 1` sẽ hiển thị trước `ui_order: 2`

---

## 📊 Thứ Tự Hiện Tại

Chạy query này để xem thứ tự hiện tại:
```bash
psql $DATABASE_URL -f check-sidebar-order.sql
```

Hoặc query trực tiếp:
```sql
SELECT
    metadata->>'menu_group' as "Nhóm",
    (metadata->>'ui_order')::integer as "Thứ tự",
    metadata->>'ui_label' as "Tên"
FROM permissions
WHERE level = 0 AND is_active = true AND metadata->>'menu_url' IS NOT NULL
ORDER BY
    CASE metadata->>'menu_group'
        WHEN 'Ứng viên' THEN 1
        WHEN 'Tài sản' THEN 2
        WHEN 'Quản trị' THEN 3
    END,
    (metadata->>'ui_order')::integer;
```

---

## ⚙️ Cách Thay Đổi Thứ Tự

### **Option 1: Chạy Migration Có Sẵn**

Migration `20251217100000_reorder_sidebar_menu.sql` đã sắp xếp thứ tự mặc định:

**Nhóm Ứng viên:**
1. Candidates
2. Analytics
3. Calendar
4. Evaluation
5. Routing Templates

**Nhóm Tài sản:**
1. Assets
2. Contracts
3. Network
4. User Resources

**Nhóm Quản trị:**
1. Users
2. Nhân viên
3. Master Data
4. System
5. Company Wiki

**Chạy migration:**
```bash
npx supabase migration up --file supabase/migrations/20251217100000_reorder_sidebar_menu.sql
```

---

### **Option 2: Tùy Chỉnh Thủ Công**

**Cách 1: Update trực tiếp trong SQL**
```sql
-- Ví dụ: Đưa Master Data lên đầu nhóm Quản trị
UPDATE permissions
SET metadata = jsonb_set(metadata, '{ui_order}', '1')
WHERE code = 'master_data' AND level = 0;

-- Đưa Users xuống vị trí 2
UPDATE permissions
SET metadata = jsonb_set(metadata, '{ui_order}', '2')
WHERE code = 'users' AND level = 0;
```

**Cách 2: Thay đổi menu_group (di chuyển sang nhóm khác)**
```sql
-- Ví dụ: Di chuyển Employees từ Quản trị sang Ứng viên
UPDATE permissions
SET metadata = jsonb_set(metadata, '{menu_group}', '"Ứng viên"')
WHERE code = 'employees' AND level = 0;
```

---

## 🔧 Template Migration Tùy Chỉnh

Tạo migration mới với thứ tự bạn muốn:

```sql
BEGIN;

-- Nhóm Ứng viên
UPDATE permissions SET metadata = jsonb_set(metadata, '{ui_order}', '1')
WHERE code = 'candidates' AND level = 0;

UPDATE permissions SET metadata = jsonb_set(metadata, '{ui_order}', '2')
WHERE code = 'analytics' AND level = 0;

-- Nhóm Tài sản
UPDATE permissions SET metadata = jsonb_set(metadata, '{ui_order}', '1')
WHERE code = 'assets' AND level = 0;

-- Nhóm Quản trị
UPDATE permissions SET metadata = jsonb_set(metadata, '{ui_order}', '1')
WHERE code = 'users' AND level = 0;

COMMIT;
```

---

## 📍 Ví Dụ Cụ Thể

### **Ví dụ 1: Đổi thứ tự trong nhóm Quản trị**

**Hiện tại:**
1. Nhân viên
2. Master Data
3. System
4. Users

**Muốn thành:**
1. Users
2. Nhân viên
3. Master Data
4. System

```sql
UPDATE permissions SET metadata = jsonb_set(metadata, '{ui_order}', '1')
WHERE code = 'users' AND level = 0;

UPDATE permissions SET metadata = jsonb_set(metadata, '{ui_order}', '2')
WHERE code = 'employees' AND level = 0;

UPDATE permissions SET metadata = jsonb_set(metadata, '{ui_order}', '3')
WHERE code = 'master_data' AND level = 0;

UPDATE permissions SET metadata = jsonb_set(metadata, '{ui_order}', '4')
WHERE code = 'system' AND level = 0;
```

---

### **Ví dụ 2: Tạo nhóm mới**

```sql
-- Tạo nhóm "Báo cáo" cho Analytics và Evaluation
UPDATE permissions
SET metadata = jsonb_set(
    jsonb_set(metadata, '{menu_group}', '"Báo cáo"'),
    '{ui_order}', '1'
)
WHERE code = 'analytics' AND level = 0;

UPDATE permissions
SET metadata = jsonb_set(
    jsonb_set(metadata, '{menu_group}', '"Báo cáo"'),
    '{ui_order}', '2'
)
WHERE code = 'evaluation' AND level = 0;
```

**Sau đó cần update RPC function để thêm group order:**
```sql
-- Trong get_user_sidebar_menu, thêm:
CASE p.metadata->>'menu_group'
    WHEN 'Ứng viên' THEN 1
    WHEN 'Báo cáo' THEN 2  -- Thêm dòng này
    WHEN 'Tài sản' THEN 3
    WHEN 'Quản trị' THEN 4
    ELSE 5
END
```

---

## ✅ Verify Sau Khi Thay Đổi

```sql
-- Xem thứ tự mới
SELECT
    metadata->>'menu_group' as "Nhóm",
    (metadata->>'ui_order')::integer as "STT",
    metadata->>'ui_label' as "Tên"
FROM permissions
WHERE level = 0 AND is_active = true AND metadata->>'menu_url' IS NOT NULL
ORDER BY
    CASE metadata->>'menu_group'
        WHEN 'Ứng viên' THEN 1
        WHEN 'Tài sản' THEN 2
        WHEN 'Quản trị' THEN 3
    END,
    (metadata->>'ui_order')::integer;
```

---

## 🎨 Best Practices

1. **ui_order bắt đầu từ 1** (không phải 0)
2. **Dùng số nguyên cách nhau 1** để dễ chèn thêm sau này
3. **Không dùng số âm** hoặc số quá lớn
4. **Refresh browser** sau khi update để thấy thay đổi
5. **Test trên local** trước khi apply lên production

---

## 🔄 Frontend Tự Động Cập Nhật

Sidebar tự động load lại khi:
- User login
- Refresh page
- Permission thay đổi

**Không cần restart server!**

---

## 📞 Troubleshooting

**Sidebar không thay đổi sau khi update?**
- ✅ Clear browser cache (Ctrl+Shift+R)
- ✅ Logout và login lại
- ✅ Check metadata đã update chưa (chạy query verify)

**Module bị mất khỏi sidebar?**
- ✅ Check `is_active = true`
- ✅ Check `menu_url IS NOT NULL`
- ✅ Check `ui_order` có hợp lệ không

---

## 📚 Files Liên Quan

- `check-sidebar-order.sql` - Xem thứ tự hiện tại
- `supabase/migrations/20251217100000_reorder_sidebar_menu.sql` - Migration mặc định
- `supabase/migrations/*_sidebar_menu.sql` - RPC function get_user_sidebar_menu
