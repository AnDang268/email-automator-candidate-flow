# Bài Học Kinh Nghiệm Kích Hợp MISA AMIS Kế Toán

Tài liệu này tổng hợp lại các lỗi phổ biến gặp phải khi đồng bộ danh mục từ MISA Kế Toán (actapp.misa.vn) và các giải pháp thực tế đã được áp dụng.

## 1. Lỗi API 400 Bad Request (Không có Error Message)

**Tình trạng:** Khi gọi API `get_dictionary` (hoặc bất kỳ API nào khác của Kế Toán), server trả về ngay lập tức HTTP 400 (Bad Request) nhưng phần `text()` hoặc `json()` của response hoàn toàn trống rỗng (`""`).

**Nguyên nhân:**
- Nguyên nhân sâu xa là do truyền **sai định dạng Header** `X-MISA-AccessToken`.
- Khi gọi API cấp Token (`/api/oauth/actopen/connect`), MISA trả lại payload thành công. Thông thường chúng ta lấy `tokenData.Data` để dùng ngay.
- Tuy nhiên, trong AMIS Kế Toán, `Data` này không phải là chuỗi Token thuần túy mà là một **chuỗi JSON bị Stringify** (VD: `"{\"access_token\":\"XYZ...\",\"tenant_code\":...}"`).
- Do code cũ ném cả cục chuỗi JSON này vào Request Header, Nginx/Load Balancer của hệ thống MISA lập tức từ chối request vì Header chứa các ký tự không hợp lệ, dẫn đến lỗi 400 ngay ở cổng ngoài mà không kịp vào code backend xử lý để có thông báo lỗi cụ thể.

**Giải pháp (Lesson Learned):**
Luôn phải `JSON.parse` trường `Data` thêm 1 lần nữa để móc đúng `access_token` lõi ra.
```typescript
const tokenData = await tokenResponse.json();
// MISA Kế Toán returns token stringified in the Data property!
const innerData = JSON.parse(tokenData.Data);
const accessToken = innerData.access_token;
```

## 2. API Giới hạn số lượng truy vấn (`take`)

**Tình trạng:** MISA trả về lỗi JSON `"ErrorCode": "InvalidParam", "ErrorMessage": "Số lượng bản ghi cần lấy vượt quá giới hạn cho phép: take = 5000>1000"`.

**Nguyên nhân:**
Code request gọi `take: 5000` để lấy hết tất cả dữ liệu một lần cho tiện, nhưng AMIS Kế Toán chặn cứng kích thước trang mỗi lần gọi không được vượt quá 1000 bản ghi.

**Giải pháp:**
Hạ `take: 1000`. Khi kết hợp với giải pháp Đồng bộ Nhỏ giọt (Incremental Sync), hệ thống không còn lo gặp phải tình trạng quá giới hạn 1000 record/lần.

## 3. Quản lý trùng lặp và Tối ưu hiệu năng (Incremental Sync)

**Vấn đề:** 
Khách hàng lo lắng nếu bấm "Đồng bộ" liên tục, hệ thống sẽ chèn sinh ra hàng loạt dữ liệu rác/trùng lặp (duplicate data) vào database Supabase, đồng thời gọi API liên tục làm quá tải.

**Giải pháp:**
Đã áp dụng mô hình thiết kế **2 tầng chống trùng và tối ưu hóa**:

1. **Từ phía Database (Supabase Upsert):**
   Sử dụng hàm `.upsert(data, { onConflict: 'khóa_chính' })`. PostgreSQL tại tầng dưới sẽ tự động phân giải: 
   - Nếu record có `customer_id` hoặc `sku_id` đó ĐÃ tồn tại -> Lệnh Tự động chuyển thành `UPDATE`.
   - Nếu HOÀN TOÀN MỚI -> Lệnh Tự động chuyển thành `INSERT`.
   *(Nhờ thiết kế DB này, không bao giờ có 2 dòng dữ liệu trùng lặp tồn tại song song).*

2. **Từ phía Mạng/API (Incremental Fetch):**
   Thay vì luôn báo với MISA rằng "Hãy lấy từ ngày 01-01-2020" (`last_sync_time`), code tự động SELECT trong bảng để tìm ngày hóa đơn hoặc danh mục `updated_at` MỚI NHẤT hiện đang nằm trong máy chủ.
   ```typescript
    const { data: latestRecord } = await supabaseAdmin
      .from(tableName)
      .select('updated_at')
      .order('updated_at', { ascending: false })
      .limit(1);
   ```
   Sau đó truyền mốc thời gian này vào cục Request cho MISA `last_sync_time`. Từ đó, mỗi lần ấn "Đồng bộ", hệ thống sẽ chỉ "hỏi xin" các record mà nhân viên vừa tạo thêm/sửa tay trên Web nền tảng của MISA thôi (Payload rất nhỏ, tốc độ tức thời và không lo quá 1000 records).

## 4. Thiết lập MISA Data Types Mapping thực địa

API Document của MISA đôi khi chưa mô tả đầy đủ tất cả bảng dữ liệu. Quá trình kiểm tra thực tế đã thiết lập được Map ID đối tượng chính xác để gọi API (`data_type`):
- `customers` (Khách hàng) = 1
- `products` (Vật tư HH) = 2
- `warehouses` (Kho) = 3
- `units` (Đơn vị tính) = 4
- `customer-groups` (Nhóm KH) = 7
- `product-groups` (Nhóm Vật tư) = 14
