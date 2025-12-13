# 📊 Wiki Analytics - Hệ thống Tracking và Báo cáo

## ✨ Tính năng mới đã triển khai

### 1. **Badge "Cần xác nhận" trong WikiList**
- Hiển thị badge 📝 "Cần xác nhận" cho các bài viết có `requires_acknowledgment = true`
- Người dùng biết ngay bài viết nào cần xác nhận đã đọc

### 2. **Device Tracking cho mọi lượt xem**
Hệ thống tự động thu thập:
- ✅ **IP Address** - Địa chỉ IP người xem
- ✅ **Device Type** - Loại thiết bị (mobile/tablet/desktop)
- ✅ **Browser** - Trình duyệt (Chrome, Firefox, Safari, Edge...)
- ✅ **OS** - Hệ điều hành (Windows, macOS, Android, iOS...)
- ✅ **Geolocation** - Quốc gia và thành phố (qua IP API)
- ✅ **Session ID** - Tracking người dùng ẩn danh

### 3. **Analytics Dashboard** (`/wiki/analytics`)
Trang báo cáo toàn diện với:

#### 📈 **Summary Cards**
- Tổng lượt xem
- Số người dùng unique
- Phân loại: Đã đăng nhập / Ẩn danh
- Breakdown theo thiết bị (Mobile/Desktop/Tablet)

#### 📄 **Thống kê theo bài viết**
Bảng hiển thị:
- Tiêu đề bài viết
- Tổng lượt xem
- Số người dùng unique
- Lượt xem từ mobile/desktop
- Số lượng xác nhận + tỷ lệ % (nếu yêu cầu)
- Lần xem cuối cùng

#### 👥 **Chi tiết lượt xem**
Bảng log chi tiết:
- Bài viết được xem
- Thông tin người xem:
  - Email + tên (nếu đã đăng nhập)
  - Badge "Ẩn danh" (nếu chưa đăng nhập)
- Thời gian xem
- **IP Address** (cho anonymous users)
- **Device info**: Thiết bị + trình duyệt + OS
- **Vị trí**: Quốc gia, thành phố

#### 🔍 **Bộ lọc mạnh mẽ**
- Tìm kiếm theo: Bài viết, email, IP
- Lọc theo bài viết cụ thể
- Lọc theo loại người xem (Đã đăng nhập / Ẩn danh)

#### 📥 **Export CSV**
- Export toàn bộ dữ liệu ra file CSV
- Bao gồm tất cả thông tin tracking

## 🚀 Cách sử dụng

### **Bước 1: Apply Database Migration**

Vào Supabase SQL Editor:
1. Mở https://supabase.com/dashboard/project/YOUR_PROJECT/sql/new
2. Copy toàn bộ nội dung file `APPLY_WIKI_ANALYTICS_MIGRATION.sql`
3. Paste vào SQL Editor
4. Click "Run" để execute
5. Kiểm tra kết quả: `Migration completed successfully!`

### **Bước 2: Test Analytics**

1. **Xem trang Wiki công khai**:
   ```
   http://localhost:8080/wiki
   ```
   - Click vào một vài bài viết
   - Hệ thống sẽ tự động track device info

2. **Truy cập Analytics Dashboard** (Admin only):
   ```
   http://localhost:8080/wiki/analytics
   ```
   - Xem tổng quan thống kê
   - Check chi tiết lượt xem
   - Filter và tìm kiếm
   - Export CSV

3. **Từ WikiAdmin**:
   - Vào `/wiki/admin`
   - Click button "Analytics" ở góc trên bên phải
   - Được redirect sang `/wiki/analytics`

## 📊 Database Schema

### **Bảng `wiki_post_views`** (đã mở rộng)
```sql
- id (UUID)
- post_id (UUID) → company_wiki_posts.id
- user_id (UUID) → auth.users.id (NULL nếu anonymous)
- session_id (TEXT) - Tracking anonymous users
- viewed_at (TIMESTAMPTZ)
- ip_address (INET) ← MỚI
- user_agent (TEXT) ← MỚI
- device_type (TEXT) ← MỚI ['mobile', 'tablet', 'desktop', 'unknown']
- browser (TEXT) ← MỚI
- os (TEXT) ← MỚI
- country (TEXT) ← MỚI
- city (TEXT) ← MỚI
```

### **View `wiki_post_analytics`** (MỚI)
Aggregated statistics per post:
- Total views, unique users, unique IPs
- Authenticated vs anonymous breakdown
- Device type breakdown
- Acknowledgment count & rate

### **View `wiki_post_view_details`** (MỚI)
Detailed log with user info joined from auth.users

## 🔐 Security & Privacy

### **Authenticated Users**
- Email và tên hiển thị từ `auth.users`
- IP và device info được lưu để audit

### **Anonymous Users**
- Không lưu thông tin cá nhân
- Chỉ lưu:
  - Session ID (random string trong localStorage)
  - IP address
  - Device/Browser/OS
  - Geolocation (country/city)

### **RLS Policies**
- ✅ Mọi người có thể insert view record của mình
- ✅ User chỉ đọc được view history của chính mình
- ✅ Analytics views: Admin only (checked ở application layer)

## 📝 Các Service mới

### **`wikiPostViewsService.ts`** (Đã cập nhật)
Methods mới:
```typescript
// Analytics
getAllPostsAnalytics(): Promise<WikiPostAnalytics[]>
getPostAnalytics(postId): Promise<WikiPostAnalytics>
getPostViewDetails(postId): Promise<WikiPostViewDetail[]>
getAllViewDetails(limit): Promise<WikiPostViewDetail[]>

// Updated tracking với device info
markAsViewed(postId): Promise<void> // Bây giờ lưu IP + device
```

### **`deviceDetection.ts`** (MỚI)
Utilities:
```typescript
detectDevice(userAgent?): DeviceInfo
getClientIP(): Promise<string | null>
getGeolocation(ip): Promise<{country, city} | null>
getOrCreateSessionId(): string
```

## 🎨 UI Components

### **WikiList.tsx**
- ✅ Badge "📝 Cần xác nhận" hiển thị khi `requires_acknowledgment = true`

### **WikiAdmin.tsx**
- ✅ Button "Analytics" để navigate sang `/wiki/analytics`

### **WikiAnalytics.tsx** (MỚI)
- Comprehensive dashboard với:
  - Summary cards
  - Post analytics table
  - View details table
  - Filters & search
  - CSV export

## 🧪 Testing Checklist

- [ ] Apply migration thành công
- [ ] View một vài bài Wiki (cả authenticated & anonymous)
- [ ] Check `/wiki/analytics` hiển thị đúng stats
- [ ] Device type được detect chính xác
- [ ] Filter và search hoạt động
- [ ] Export CSV thành công
- [ ] Badge "Cần xác nhận" hiển thị trong WikiList
- [ ] Button Analytics trong WikiAdmin hoạt động

## 🐛 Troubleshooting

### **Migration failed?**
- Check Supabase dashboard logs
- Verify table `wiki_post_views` exists
- Re-run migration script từ SQL Editor

### **Analytics không hiển thị data?**
- Kiểm tra RLS policies: `SELECT * FROM wiki_post_analytics`
- Verify views đã được tạo: `\dv wiki_post_*` trong psql
- Check user có quyền admin

### **Device detection không chính xác?**
- User agent string có thể thay đổi
- Geolocation API có thể bị block
- Check console logs trong browser DevTools

### **IP address luôn NULL?**
- `getClientIP()` cần external API
- Có thể bị CORS block
- Alternative: Implement server-side IP detection

## 📚 Tài liệu tham khảo

- Migration file: `supabase/migrations/20251213000000_enhance_wiki_tracking.sql`
- Service: `src/services/wikiPostViewsService.ts`
- Utility: `src/utils/deviceDetection.ts`
- Analytics page: `src/pages/Wiki/WikiAnalytics.tsx`

---

**Version**: 1.0.0  
**Date**: 2025-12-13  
**Author**: AI Coding Agent
