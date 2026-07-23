---
name: quarterly-bsc-report
description: >
  Tạo báo cáo KPI/BSC (Balanced Scorecard) theo quý cho công ty hoặc phòng ban
  (Tài chính, Khách hàng, Quy trình nội bộ, Học hỏi & Phát triển), dựa trên cấu
  trúc file "MỤC TIÊU CÔNG TY/PHÒNG BAN" chuẩn của công ty (mục tiêu, KPI, công
  thức đo, ĐVT, tỷ trọng, chỉ tiêu Năm/Q1-Q4, trách nhiệm, ghi chú) và dữ liệu
  kết quả thực tế lấy từ Supabase, file Excel/CSV export, hoặc nhập tay.
  LUÔN dùng skill này khi người dùng nhắc đến: "báo cáo quý", "báo cáo KPI",
  "BSC", "balanced scorecard", "tổng kết quý", "review KPI", "dashboard KPI",
  "kết quả đạt được so với chỉ tiêu", hoặc khi họ upload/refer tới file dạng
  "BSC KPI" / "MỤC TIÊU CÔNG TY" / "MỤC TIÊU (tên phòng ban)", ngay cả khi họ không
  gõ chính xác từ "skill" hay "report".
---

# Quarterly BSC/KPI Report

## Bối cảnh dữ liệu (đã học từ file mẫu của công ty)

File BSC gốc có nhiều sheet, mỗi sheet là một cấp (công ty hoặc 1 phòng ban:
IT, Sales, Kế toán, Kho, HR, PP...). Mỗi sheet BSC có cùng một cấu trúc bảng:

| Cột                               | Ý nghĩa                                                                                                                                                                 |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mục tiêu (nhóm)                   | 1 trong 4 viễn cảnh BSC: **Tài chính, Khách hàng, Quy trình nội bộ, Học hỏi & Phát triển**                                                                              |
| STT                               | Số thứ tự KPI                                                                                                                                                           |
| Mục tiêu cụ thể (objective)       | Mục tiêu định tính, vd "Kiểm soát hiệu quả chi phí IT"                                                                                                                  |
| KPI                               | Tên chỉ số đo lường                                                                                                                                                     |
| Công thức đo                      | Cách tính (thường có công thức %, tỷ lệ)                                                                                                                                |
| ĐVT                               | Đơn vị tính: %, Tỷ đồng, Số lượng, Ứng dụng, Thời gian, Khóa học, Số buổi...                                                                                            |
| Tỷ trọng                          | Trọng số KPI trong tổng điểm (0–1), **tổng tỷ trọng mỗi sheet = 1**                                                                                                     |
| Chỉ tiêu: Năm / Q1 / Q2 / Q3 / Q4 | Target cả năm và/hoặc theo từng quý (không phải KPI nào cũng có target quý — nhiều KPI chỉ có target Năm hoặc chỉ có target ở 1 quý cụ thể, vd "Launching app đúng Q3") |
| Trách nhiệm                       | Phòng ban/người chịu trách nhiệm                                                                                                                                        |
| Ghi chú                           | Điều kiện, diễn giải thêm, chi phí liên quan...                                                                                                                         |

Chi tiết đầy đủ cấu trúc + ví dụ thật (sheet CTY và sheet IT) nằm ở
`references/bsc_data_model.md`. Đọc file đó khi cần đối chiếu cấu trúc gốc
hoặc khi người dùng đưa một sheet BSC mới (phòng ban khác) để bạn tự nhận diện
đúng cột.

## Quy trình tạo báo cáo quý — làm theo đúng thứ tự

### Bước 1 — Xác định khung KPI (structure)

Nguồn khung KPI (mục tiêu/KPI/công thức/ĐVT/tỷ trọng/target) có thể là:

- File Excel BSC gốc (dùng skill `xlsx`/`extract-text` để đọc, KHÔNG hardcode số liệu — luôn đọc lại từ file thật)
- Bảng `kpis` trong Supabase (xem schema ở `references/supabase_schema.sql`)

Nếu người dùng chưa có Supabase, hoặc muốn AI dựng cấu trúc: dùng
`references/supabase_schema.sql` để tạo các bảng `departments`, `kpis`,
`kpi_actuals` — gửi cho người dùng chạy trong Supabase SQL Editor. Ánh xạ mỗi
sheet phòng ban → 1 `department`, mỗi dòng KPI → 1 record trong `kpis`.

### Bước 2 — Thu thập kết quả thực tế của quý

Kết quả thực tế (actual) có thể đến từ 3 nguồn, tùy người dùng chọn:

1. **Form nhập liệu trên web (artifact)** — Khi người dùng muốn tự nhập số
   liệu quý, tạo một artifact HTML nhập liệu (1 dòng/KPI, hiển thị luôn
   Mục tiêu + Chỉ tiêu để người dùng nhập Kết quả thực tế + Ghi chú bên
   cạnh). Lưu tạm bằng `window.storage` (xem `persistent_storage_for_artifacts`)
   để không mất dữ liệu giữa các lần mở lại artifact, và có nút **"Export
   JSON/CSV để import Supabase"** xuất đúng schema ở bước 1. Không dùng
   localStorage/sessionStorage.
2. **File export từ Supabase (CSV/Excel/JSON)** — người dùng tải xuống rồi
   đưa cho bạn → đọc bằng pandas (xem `xlsx` skill) hoặc `json.load`.
3. **Kết nối trực tiếp Supabase** — nếu người dùng cung cấp Project URL +
   anon/service key, artifact có thể gọi thẳng Supabase REST API
   (`https://<project>.supabase.co/rest/v1/kpi_actuals`) bằng `fetch` với
   header `apikey`/`Authorization`. Luôn hỏi rõ và xác nhận trước khi artifact
   gửi/ghi dữ liệu thật lên Supabase của họ (đây là hành động ghi dữ liệu bên
   ngoài, không phải chỉ đọc).

Nếu người dùng không nói rõ nguồn, hỏi 1 câu ngắn để chọn cách trên.

### Bước 3 — Tính điểm KPI

Với mỗi KPI:

```
% hoàn thành = Kết quả thực tế / Chỉ tiêu (Năm hoặc theo quý tương ứng) × 100%
```

- Với KPI dạng "càng thấp càng tốt" (vd tỷ lệ nợ quá hạn, tỷ lệ đơn trễ, chi
  phí vượt ngân sách) đảo công thức: `% hoàn thành = Chỉ tiêu / Kết quả thực tế × 100%`.
  Xem cột "Công thức đo"/"Ghi chú" để biết chiều đo là thuận hay nghịch — nếu
  không chắc, hỏi người dùng thay vì đoán.
- KPI dạng nhị phân (đạt/không đạt, vd "Launching app đúng hạn Q3") → 100%
  nếu đạt, 0% nếu không đạt (hoặc % theo mức độ nếu người dùng có thang đo).
- Điểm quy đổi theo tỷ trọng: `Điểm KPI = % hoàn thành (cap tối đa 100%, trừ khi người dùng muốn cho điểm vượt) × Tỷ trọng`
- Điểm viễn cảnh (perspective) = tổng Điểm KPI trong viễn cảnh đó
- Điểm tổng BSC (sheet/phòng ban) = tổng Điểm KPI toàn bộ sheet (vì tổng tỷ trọng = 1 → thang điểm 0–100%)

Ngưỡng màu (RAG status) mặc định, có thể chỉnh theo yêu cầu người dùng:

- 🟢 Xanh: % hoàn thành ≥ 95%
- 🟡 Vàng: 80% ≤ % hoàn thành < 95%
- 🔴 Đỏ: % hoàn thành < 80%

### Bước 4 — Xuất báo cáo (luôn tạo cả 2 loại, trừ khi người dùng chỉ định 1 loại)

**A. Dashboard tương tác (artifact)**

- Trước khi code, đọc `frontend-design` SKILL.md để lấy design tokens.
- Bố cục gợi ý: header (Tên phòng ban/công ty + Quý + điểm tổng BSC dạng gauge/donut lớn) →
  4 khối theo 4 viễn cảnh BSC (mỗi khối: danh sách KPI, thanh progress bar
  thực tế/target, % hoàn thành, badge màu RAG) → biểu đồ so sánh Q1→Q4 xu
  hướng (nếu có dữ liệu nhiều quý) → bảng ghi chú/rủi ro/next actions.
- Dùng React hoặc HTML thuần (recharts nếu React) cho biểu đồ radar/bar theo
  4 viễn cảnh và progress bar theo từng KPI.

**B. File trình chiếu PPTX**

- Đọc `/mnt/skills/public/pptx/SKILL.md` trước khi tạo file.
- Cấu trúc đề xuất:
  1. Slide tiêu đề: Tên công ty/phòng ban — Báo cáo KPI Quý X/2026
  2. Tóm tắt điều hành: điểm tổng BSC, % hoàn thành theo 4 viễn cảnh (biểu đồ radar/cột)
  3. 1 slide/viễn cảnh: bảng KPI (Mục tiêu, Chỉ tiêu, Thực tế, %, trạng thái)
  4. Slide rủi ro & việc cần làm quý tới (kéo từ Ghi chú/ghi nhận thực tế)
  5. Slide kết luận / định hướng quý sau

### Bước 5 — Đối chiếu số liệu

Trước khi trả kết quả, đối chiếu: tổng tỷ trọng mỗi sheet phải ≈ 1 (báo cho
người dùng nếu lệch); không được tự bịa số liệu thực tế nếu người dùng chưa
cung cấp — hỏi lại thay vì giả định.

## Tệp tham chiếu

- `references/bsc_data_model.md` — cấu trúc gốc + ví dụ KPI thật (sheet CTY, sheet IT) để đối chiếu/tái sử dụng logic đọc file.
- `references/supabase_schema.sql` — script SQL tạo bảng `departments`, `kpis`, `kpi_actuals` trên Supabase, kèm view tính % hoàn thành và điểm BSC.
