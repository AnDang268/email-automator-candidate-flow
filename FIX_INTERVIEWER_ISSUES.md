# 🔧 Hướng dẫn Fix các vấn đề với Người phỏng vấn

## 🐛 Vấn đề 1: Lỗi "Column not found"

**Error:** `Could not find the 'auto_select_from_pool' column of 'interview_routing_rules' in the schema cache`

**Nguyên nhân:** Migration chưa được apply vào database

**Giải pháp:** Xem file `APPLY_MIGRATION_MANUAL.md` để apply migration qua Supabase Dashboard.

---

## 🐛 Vấn đề 2: "Chỉ hiển thị 1 người phỏng vấn"

### Nguyên nhân có thể:

**A. Trong database chỉ có 1 người được đánh dấu là interviewer**

Query load người phỏng vấn:
```sql
SELECT * FROM company_contacts
WHERE is_active = true
  AND can_be_interviewer = true;
```

**Giải pháp A:** Thêm người phỏng vấn vào database

#### Cách 1: Qua Supabase Dashboard
1. Vào Supabase Dashboard → Table Editor
2. Chọn table `company_contacts`
3. Tìm người cần set làm interviewer
4. Edit row và set:
   - `can_be_interviewer = true`
   - `is_active = true`
5. Save

#### Cách 2: Chạy SQL
```sql
-- Ví dụ: Set 5 người làm interviewer
UPDATE company_contacts
SET can_be_interviewer = true
WHERE id IN (
  'uuid-1',
  'uuid-2',
  'uuid-3',
  'uuid-4',
  'uuid-5'
);

-- Hoặc set TẤT CẢ người trong phòng ban Marketing
UPDATE company_contacts
SET can_be_interviewer = true
WHERE department_id = (SELECT id FROM departments WHERE name ILIKE '%marketing%')
  AND is_active = true;
```

#### Cách 3: Insert người mới
```sql
-- Thêm người phỏng vấn mới
INSERT INTO company_contacts (
  full_name,
  email,
  can_be_interviewer,
  is_active,
  department_id,
  position_title
) VALUES
  ('Nguyễn Văn A', 'nguyenvana@company.com', true, true, 1, 'Senior Manager'),
  ('Trần Thị B', 'tranthib@company.com', true, true, 1, 'HR Lead'),
  ('Lê Văn C', 'levanc@company.com', true, true, 2, 'Tech Lead'),
  ('Phạm Thị D', 'phamthid@company.com', true, true, 2, 'Senior Developer');
```

---

**B. Filter theo department quá hẹp**

Nếu bạn chọn một phòng ban cụ thể khi tạo routing template, component sẽ chỉ load người phỏng vấn TRONG phòng ban đó.

**Giải pháp B:**
- Kiểm tra xem có đúng người phỏng vấn trong phòng ban đó không
- Hoặc set `department_id = NULL` trong routing template để load TẤT CẢ người phỏng vấn

---

## 🧪 Kiểm tra dữ liệu hiện tại

### 1. Xem có bao nhiêu người phỏng vấn trong hệ thống:
```sql
SELECT
  id,
  full_name,
  email,
  position_title,
  d.name as department,
  can_be_interviewer,
  is_active
FROM company_contacts
LEFT JOIN departments d ON d.id = company_contacts.department_id
WHERE can_be_interviewer = true
  AND is_active = true
ORDER BY department, full_name;
```

### 2. Xem người phỏng vấn theo phòng ban:
```sql
SELECT
  d.name as department,
  COUNT(*) as interviewer_count
FROM company_contacts cc
JOIN departments d ON d.id = cc.department_id
WHERE cc.can_be_interviewer = true
  AND cc.is_active = true
GROUP BY d.name
ORDER BY interviewer_count DESC;
```

### 3. Check console logs
Mở F12 Console khi mở dialog sửa routing template, bạn sẽ thấy log:
```
[InterviewerMultiSelect] Loaded interviewers: X
```

Nếu X = 1 → Chỉ có 1 người trong database thỏa điều kiện
Nếu X > 1 → Có nhiều người nhưng UI không hiển thị đúng (có thể do CSS overflow)

---

## 🎯 Checklist tổng hợp

- [ ] Apply migration (theo file `APPLY_MIGRATION_MANUAL.md`)
- [ ] Kiểm tra xem có bao nhiêu người có `can_be_interviewer = true` trong database
- [ ] Nếu < 5 người → Thêm người phỏng vấn (theo hướng dẫn trên)
- [ ] Reload trang Routing Template Management
- [ ] Mở dialog sửa routing template
- [ ] Chuyển sang tab "Vòng phỏng vấn"
- [ ] Click "Sửa" một round
- [ ] Kiểm tra danh sách người phỏng vấn có đủ không
- [ ] Test chọn nhiều người và lưu

---

## 📸 Screenshot Expected Behavior

Khi mở form sửa round, bạn sẽ thấy:

```
👥 Người phỏng vấn được phép (3/10)     [Chọn tất cả]

┌─────────────────────────────────────┐
│ ☐ Nguyễn Văn A                      │
│   📋 Senior Manager                  │
│   🏢 Marketing                       │
│   ✉️ nguyenvana@company.com         │
├─────────────────────────────────────┤
│ ☐ Trần Thị B                        │
│   📋 HR Lead                         │
│   🏢 HR                              │
│   ✉️ tranthib@company.com           │
├─────────────────────────────────────┤
│ ... (rest of list)                   │
└─────────────────────────────────────┘

💡 Để trống = cho phép tất cả người có role phù hợp.
   Chọn cụ thể = chỉ những người này được phỏng vấn.
```

Nếu chỉ thấy 1 người → Check database theo hướng dẫn trên!
