# 🔍 Cách Kiểm Tra Marketing Template Trong Database

## Phương án 1: Sử dụng Debug Component (Nhanh nhất)

### Cách 1: Thêm vào trang Dashboard
1. Mở file `src/pages/Dashboard.tsx`
2. Import component:
   ```tsx
   import { DebugMarketingTemplate } from '@/components/DebugMarketingTemplate';
   ```
3. Thêm vào render (đầu trang):
   ```tsx
   return (
     <div className="container mx-auto py-6 space-y-6">
       <DebugMarketingTemplate />
       {/* ... rest of dashboard ... */}
     </div>
   );
   ```
4. Save và refresh trang Dashboard
5. Xem kết quả debug ngay trên trang

### Cách 2: Thêm vào trang Routing Template Management
1. Mở file `src/pages/RoutingTemplateManagement.tsx`
2. Import component:
   ```tsx
   import { DebugMarketingTemplate } from '@/components/DebugMarketingTemplate';
   ```
3. Thêm sau header section (dòng ~193):
   ```tsx
   {/* Debug Section - Remove after checking */}
   <DebugMarketingTemplate />
   ```
4. Save và vào trang "Quản lý Routing Templates"

## Phương án 2: Chạy SQL Query Trực Tiếp

### Vào Supabase SQL Editor:
1. Đăng nhập: https://supabase.com/dashboard
2. Chọn project: **gfsokdunlgahmjdarwaf**
3. Vào **SQL Editor**
4. Copy và chạy query này:

```sql
-- Quick check
SELECT
  d.name as department,
  rt.name as template_name,
  COUNT(irr.id) as rounds_count
FROM departments d
LEFT JOIN routing_templates rt ON rt.department_id = d.id AND rt.is_active = true
LEFT JOIN interview_routing_rules irr ON irr.routing_template_id = rt.id AND irr.is_active = true
WHERE d.name ILIKE '%marketing%'
GROUP BY d.id, d.name, rt.id, rt.name;
```

### Kết quả mong đợi:
```
department  | template_name              | rounds_count
------------|----------------------------|-------------
Marketing   | Route tuyển dụng Marketing | 5
```

### Nếu kết quả khác:

#### Trường hợp 1: `rounds_count = 0` hoặc `NULL`
→ **Marketing template CHƯA CÓ** trong database
→ **Cần tạo qua UI** hoặc chạy migration

#### Trường hợp 2: `rounds_count = 4` hoặc khác 5
→ Template có nhưng **thiếu rounds**
→ **Cần edit template** để thêm rounds

#### Trường hợp 3: `rounds_count = 5`
→ Template **ĐÃ ĐÚNG** nhưng vẫn hiển thị 4 rounds
→ Vấn đề có thể là:
- Browser cache (hard refresh: Ctrl+Shift+R)
- Ứng viên chưa được link với department đúng
- Lỗi trong code load routing

## Phương án 3: Kiểm Tra Qua Browser Console

1. Mở trang đánh giá ứng viên Dương Lê Yến Ngọc
2. Nhấn **F12** → Tab **Console**
3. Chạy đoạn code này:

```javascript
// Check routing template being loaded
(async () => {
  const { createClient } = await import('@supabase/supabase-js');
  const supabase = createClient(
    'https://gfsokdunlgahmjdarwaf.supabase.co',
    'YOUR_ANON_KEY_HERE' // Get from .env
  );

  // Check department
  const { data: dept } = await supabase
    .from('departments')
    .select('*')
    .ilike('name', '%marketing%')
    .single();

  console.log('Department:', dept);

  if (dept) {
    // Check template
    const { data: template } = await supabase
      .from('routing_templates')
      .select('*')
      .eq('department_id', dept.id)
      .eq('is_active', true)
      .single();

    console.log('Template:', template);

    if (template) {
      // Check rounds
      const { data: rounds } = await supabase
        .from('interview_routing_rules')
        .select('*')
        .eq('routing_template_id', template.id)
        .eq('is_active', true)
        .order('display_order');

      console.log('Rounds:', rounds);
      console.log('Total rounds:', rounds?.length);
    }
  }
})();
```

## ✅ Sau Khi Kiểm Tra

### Nếu Marketing Template CHƯA CÓ:
1. Vào **Quản lý Routing Templates**
2. Click **"Tạo Template Mới"**
3. Điền:
   - Tên: "Route tuyển dụng Marketing"
   - Phòng ban: Chọn "Marketing"
4. Thêm 5 rounds:
   - Sàng lọc CV
   - Phỏng vấn qua điện thoại
   - Phỏng vấn chuyên môn Marketing
   - Phỏng vấn với Giám đốc Marketing
   - Quyết định tuyển dụng
5. Click **"Lưu"**

### Nếu Template ĐÃ CÓ nhưng thiếu rounds:
1. Vào **Quản lý Routing Templates**
2. Tìm template "Marketing"
3. Click **Edit**
4. Thêm/xóa rounds cho đủ 5 rounds
5. Click **"Lưu"**

### Sau khi fix:
- **Hard refresh** browser: `Ctrl+Shift+R` (Windows) hoặc `Cmd+Shift+R` (Mac)
- Mở lại form đánh giá ứng viên
- Sẽ thấy **5 rounds**! 🎉
