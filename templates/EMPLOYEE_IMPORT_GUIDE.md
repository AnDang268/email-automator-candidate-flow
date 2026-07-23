# 📋 Hướng dẫn Import Nhân viên

## 📂 Files mẫu

- **`employee_import_template.csv`** - File trống để điền thông tin
- **`employee_import_example.csv`** - File ví dụ với dữ liệu mẫu

---

## 📊 Cấu trúc file CSV

### Các cột bắt buộc:

| Tên cột        | Bắt buộc       | Mô tả         | Ví dụ           |
| -------------- | -------------- | ------------- | --------------- |
| **Tên**        | ✅ Bắt buộc    | Họ tên đầy đủ | Nguyễn Văn A    |
| **Email**      | ⚠️ Khuyến nghị | Email công ty | nva@company.com |
| **Điện thoại** | ⚠️ Khuyến nghị | Số điện thoại | 0901234567      |

### Các cột tùy chọn:

| Tên cột        | Mô tả               | Giá trị hợp lệ                                       | Ví dụ                     |
| -------------- | ------------------- | ---------------------------------------------------- | ------------------------- |
| **STT**        | Số thứ tự           | Số bất kỳ                                            | 1, 2, 3...                |
| **Mã NV**      | Mã nhân viên        | Tự động nếu để trống                                 | IT001, HR002              |
| **Vị trí**     | Chức vụ             | Text tự do                                           | Senior Developer, Manager |
| **Bộ phận**    | Phòng ban           | IT, HR, SALES, MARKETING, OPERATIONS, FINANCE, ADMIN | IT                        |
| **Team**       | Nhóm làm việc       | Text tự do                                           | Engineering, Sales Team   |
| **Địa điểm**   | Văn phòng           | Text tự do                                           | Hà Nội, TP.HCM            |
| **Ngày vào**   | Ngày tuyển dụng     | DD/MM/YYYY                                           | 15/01/2023                |
| **Trạng thái** | Trạng thái làm việc | Đang làm, Nghỉ phép, Đã nghỉ                         | Đang làm                  |

---

## 🔄 Tên cột linh hoạt

Hệ thống tự động nhận diện các tên cột sau (không phân biệt hoa thường):

### Họ tên:

- `Tên`, `Họ tên`, `Name`, `Full Name`

### Email:

- `Email`

### Điện thoại:

- `Điện thoại`, `SĐT`, `Liên hệ`, `Phone`

### Mã nhân viên:

- `Mã NV`, `Mã nhân viên`, `Employee Code`

### Vị trí:

- `Vị trí`, `Chức vụ`, `Position`

### Bộ phận:

- `Bộ phận`, `Phòng ban`, `Department`, `Dept`

### Team:

- `Team`, `Nhóm`

### Địa điểm:

- `Địa điểm`, `Văn phòng`, `Location`

### Ngày vào:

- `Ngày vào`, `Ngày tuyển dụng`, `Hire date`

### Trạng thái:

- `Trạng thái`, `Status`

---

## ✅ Validation Rules

### 1. **Email**

- Phải có định dạng hợp lệ: `user@domain.com`
- Tự động chuyển thành chữ thường
- Kiểm tra trùng lặp với DB

### 2. **Điện thoại**

- Chấp nhận: `0901234567`, `84901234567`, `+84901234567`
- Tự động format thành `+84901234567`
- Cho phép 9-10 chữ số

### 3. **Ngày vào**

- Định dạng: `DD/MM/YYYY` (15/01/2023)
- Hoặc: `YYYY-MM-DD` (2023-01-15)
- Tự động chuyển đổi

### 4. **Bộ phận**

Tự động chuẩn hóa:

| Nhập vào                     | Kết quả    |
| ---------------------------- | ---------- |
| IT, công nghệ, technology    | IT         |
| HR, nhân sự, human resources | HR         |
| Sales, bán hàng, kinh doanh  | SALES      |
| Marketing, tiếp thị          | MARKETING  |
| Operations, vận hành         | OPERATIONS |
| Finance, tài chính, kế toán  | FINANCE    |
| Admin, hành chính, quản trị  | ADMIN      |

### 5. **Trạng thái**

Tự động chuẩn hóa:

| Nhập vào                       | Kết quả    |
| ------------------------------ | ---------- |
| Active, Hoạt động, Đang làm    | ACTIVE     |
| Nghỉ phép, Leave               | ON_LEAVE   |
| Inactive, Không hoạt động      | INACTIVE   |
| Terminated, Nghỉ việc, Đã nghỉ | TERMINATED |

### 6. **Mã nhân viên**

- Nếu để trống: Tự động tạo (VD: `ITCP123456`)
- Nếu có: Kiểm tra trùng lặp
- Format: Bộ phận + Category + Timestamp

---

## 📥 Cách Import

### Bước 1: Chuẩn bị file

```
1. Tải file mẫu: employee_import_template.csv
2. Mở bằng Excel hoặc Google Sheets
3. Điền thông tin 42 nhân viên
4. Lưu lại dạng CSV
```

### Bước 2: Import vào hệ thống

```
1. Vào component EmployeeManagement
2. Click nút "Import CSV"
3. Chọn file CSV vừa tạo
4. Click "Import"
```

### Bước 3: Kiểm tra kết quả

```
Hệ thống sẽ hiển thị:
✅ Số lượng import thành công
❌ Số lượng thất bại (với lý do)
⚠️  Số lượng bỏ qua (trùng lặp)
```

---

## 🎯 Ví dụ file hoàn chỉnh

### File từ user (42 nhân viên):

```csv
STT,TÊN,VỊ TRÍ,BỘ PHẬN,LIÊN HỆ,EMAIL
1,Nguyễn Văn A,Developer,IT,0901234567,nva@company.com
2,Trần Thị B,QA,IT,0901234568,ttb@company.com
3,Lê Văn C,Manager,HR,0901234569,lvc@company.com
...
42,Vũ Thị Z,Sales,SALES,0901234599,vtz@company.com
```

**Lưu ý:** Tên cột có thể khác nhau, hệ thống tự động map!

---

## ❗ Xử lý lỗi

### Lỗi thường gặp:

| Lỗi                          | Nguyên nhân      | Giải pháp                   |
| ---------------------------- | ---------------- | --------------------------- |
| `Tên nhân viên là bắt buộc`  | Cột Tên trống    | Điền tên đầy đủ             |
| `Email không hợp lệ`         | Email sai format | Sửa thành `user@domain.com` |
| `Số điện thoại không hợp lệ` | SĐT không đúng   | Sửa thành 10 số bắt đầu 0   |
| `Email đã tồn tại`           | Trùng với DB     | Bỏ qua hoặc sửa email       |
| `Mã NV đã tồn tại`           | Trùng mã         | Để trống để auto-generate   |

---

## 💡 Tips

1. **Encoding**: Lưu file CSV với encoding UTF-8 để hiển thị tiếng Việt đúng
2. **Excel**: Khi lưu CSV từ Excel, chọn "CSV UTF-8 (Comma delimited)"
3. **Duplicate**: Nếu nhân viên đã tồn tại (theo email hoặc mã NV), hệ thống sẽ bỏ qua
4. **Batch Import**: Có thể import nhiều lần, hệ thống tự động kiểm tra trùng
5. **Rollback**: Nếu import sai, có thể xóa và import lại

---

## 📞 Hỗ trợ

Nếu gặp vấn đề, kiểm tra:

1. Format file CSV đúng chưa
2. Tên cột có trong danh sách hỗ trợ không
3. Dữ liệu có hợp lệ không (email, phone, date)
4. Console log để xem lỗi chi tiết
