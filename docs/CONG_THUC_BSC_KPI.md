# HƯỚNG DẪN CÔNG THỨC & CÁCH TÍNH TOÁN BSC - KPI PHÒNG IT (2026)

Tài liệu này tổng hợp toàn bộ công thức tính toán và số liệu thực tế kỳ hiện tại (Quý 1 -> Quý 2 - H1 năm 2026) của phòng IT, được phân tách rõ ràng giữa **Cấp báo cáo Phòng IT** (Đánh giá nội bộ) và **Cấp báo cáo Công ty** (Đóng góp của IT).

---

## PHẦN I: BÁO CÁO CẤP PHÒNG IT (Đánh giá nội bộ phòng ban)
*Mục tiêu: Đánh giá 100% năng lực tự hoàn thành các KPI nội bộ được giao của IT.*

### 1. Công thức tính toán
*   **Điểm quy đổi từng KPI**:
    $$\text{Điểm quy đổi} = \% \text{ Đạt thực tế} \times \text{Trọng số của KPI đó}$$
*   **Điểm Tổng BSC phòng IT (Thẻ số 1)**:
    $$\text{Điểm Tổng BSC} = \sum_{i=1}^{6} \text{Điểm quy đổi của KPI } IT_i$$
    *(Mẫu số mặc định là **100.00%**).*
*   **Tỷ lệ hiệu suất để xếp loại RAG (Thẻ số 2)**:
    $$\text{Tỷ lệ hiệu suất} = \frac{\text{Điểm Tổng BSC}}{100\%} \times 100\%$$
    *   *Hiệu suất $\ge$ 75%:* **Đạt yêu cầu** (Màu Xanh lá)
    *   *Hiệu suất từ 50% đến dưới 75%:* **Cảnh báo** (Màu Vàng / Cam)
    *   *Hiệu suất < 50%:* **Không đạt** (Màu Đỏ)
*   **Tiến độ công việc (Thẻ số 3)**:
    $$\text{Tiến độ công việc} = \frac{\text{Tổng \% tiến độ của 17 nhiệm vụ chi tiết (WBS)}}{17}$$
    *(Hệ thống đếm tổng số nhiệm vụ chi tiết thuộc 5 KPI từ IT-2 đến IT-6).*

### 2. Bảng số liệu tính toán chi tiết kỳ hiện tại
*   **Điểm Tổng BSC đạt:** **`56.75% / 100.00%`**
*   **Trạng thái hoàn thành:** **`Cảnh báo`** (Vàng/Cam) (Do $56.75\% \ge 50\%$ và $< 75\%$).
*   **Tiến độ công việc:** **`63%`** (Phụ đề: `0 / 17 nhiệm vụ hoàn thành` - do chưa có nhiệm vụ nào đạt đúng 100%).

| Mã KPI | Tên chỉ số KPI | % Đạt thực tế | Trọng số KPI | Công thức tính Điểm | Điểm quy đổi | Trạng thái RAG của KPI |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| **`IT-1`** | Kiểm soát chi phí IT | **`60%`** | **`5%`** | $60\% \times 5\%$ | **`3.00%`** | **Đạt** (Xanh)* |
| **`IT-2`** | Cải tiến hệ thống CRM | **`75%`** | **`20%`** | $75\% \times 20\%$ | **`15.00%`** | **Cảnh báo** (Vàng) |
| **`IT-3`** | Quản lý & vận hành Kho | **`70%`** | **`20%`** | $70\% \times 20\%$ | **`14.00%`** | **Cảnh báo** (Vàng) |
| **`IT-4`** | Hoạt động mua hàng | **`70%`** | **`25%`** | $70\% \times 25\%$ | **`17.50%`** | **Cảnh báo** (Vàng) |
| **`IT-5`** | Phân tích Machine Learning | **`45%`** | **`5%`** | $45\% \times 5\%$ | **`2.25%`** | **Chưa đạt** (Đỏ) |
| **`IT-6`** | Ứng dụng Automation | **`20%`** | **`25%`** | $20\% \times 25\%$ | **`5.00%`** | **Chưa đạt** (Đỏ) |

*\*Lưu ý đối với chỉ số `IT-1` (Ngân sách): Do là chỉ số ngược (lower_better), target H1 chi tiêu tối đa 50% ngân sách năm, IT chi tiêu thực tế đạt 60% ngân sách năm (đạt 120% tiến độ yêu cầu) nên được xếp loại màu Xanh.*

---

## PHẦN II: BÁO CÁO CẤP CÔNG TY (Đóng góp của IT vào Công ty)
*Mục tiêu: Đánh giá số điểm thực tế IT đem về cho Công ty dựa trên Trọng số Công ty và Tỷ lệ đóng góp chiến lược.*

### 1. Công thức tính toán
*   **Tiến độ của KPI Công ty (do IT đóng góp)**:
    $$\% \text{ Đạt cấp Công ty} = \text{Tiến độ thực tế của IT} \times \text{Tỷ lệ đóng góp của IT}$$
*   **Điểm IT đóng góp cho chỉ số Công ty**:
    $$\text{Điểm đóng góp} = \% \text{ Đạt cấp Công ty} \times \text{Trọng số của chỉ số tại Công ty}$$
*   **Mẫu số Điểm tối đa IT có thể đóng góp (Thẻ số 1 - Mẫu số)**:
    $$\text{Mẫu số tối đa} = \sum (\text{Tỷ lệ IT đóng góp} \times \text{Trọng số KPI Cty})$$
    *   *Tính toán cụ thể:* $(5\% \times 50\%_{\text{CRM}}) + (10\% \times 50\%_{\text{Tự động hóa}}) + (10\% \times 60\%_{\text{Dự án}}) = 2.5\% + 5\% + 6\% = \mathbf{13.50\%}$
*   **Tử số Điểm thực tế đạt được (Thẻ số 1 - Tử số)**:
    $$\text{Điểm đạt thực tế} = \sum \text{Điểm đóng góp của các KPI Công ty liên quan}$$
*   **Hiệu suất hoàn thành cấp Công ty của IT để xếp loại RAG (Thẻ số 2)**:
    $$\text{Tỷ lệ hiệu suất} = \frac{\text{Điểm đạt thực tế}}{\text{Mẫu số đóng góp tối đa (13.50\%)}} \times 100\%$$
*   **Tiến độ công việc (Thẻ số 3)**:
    *   **Không áp dụng** ở cấp báo cáo Công ty (công việc chi tiết WBS chỉ theo dõi nội bộ phòng IT).

### 2. Bảng số liệu tính toán chi tiết kỳ hiện tại
*   **Điểm đóng góp đạt:** **`7.18% / 13.50%`**
*   **Tỷ lệ hiệu suất:** **`53.15%`** (Hiệu suất = $7.18\% / 13.50\% \times 100\%$).
*   **Trạng thái hoàn thành:** **`Cảnh báo`** (Vàng/Cam) (Do $53.15\% \ge 50\%$ và $< 75\%$).

| Mã KPI | Tên chỉ số Công ty | Trọng số Cty | Tỷ lệ IT đóng góp | Công thức tính % Đạt cấp Công ty | % Đạt cấp Công ty | Điểm đóng góp của IT |
| :--- | :--- | :---: | :---: | :--- | :---: | :---: |
| **`CTY-8`** | Cải tiến hệ thống CRM | **`5%`** | **`50%`** | $75\% \text{ (tiến độ IT-2)} \times 50\%$ | **`37.5%`** *(Làm tròn: 38%)* | $37.5\% \times 5\% = \mathbf{1.88\%}$ |
| **`CTY-9`** | Tự động hóa quy trình | **`10%`** | **`50%`** | $20\% \text{ (tiến độ IT-6)} \times 50\%$ | **`10.0%`** | $10.0\% \times 10\% = \mathbf{1.00\%}$ |
| **`CTY-11`**| Nâng cao năng lực dự án | **`10%`** | **`60%`** | $71.67\% \text{ (tiến độ TB IT-2,3,4)} \times 60\%$ | **`43.0%`** | $43.0\% \times 10\% = \mathbf{4.30\%}$ |
| **`CTY-2`** | Tăng tỷ lệ lợi nhuận | **`0%`** | *Gián tiếp* | $60\% \text{ (tiến độ IT-1)}$ | **`60.0%`** | **`0.00%`** |
| **`CTY-5`** | Tăng doanh thu bình quân | **`0%`** | *Hỗ trợ* | $75\% \text{ (tiến độ IT-2)}$ | **`75.0%`** | **`0.00%`** |
| **`CTY-7`** | Tăng chất lượng sản phẩm | **`0%`** | **`50%`** | $70\% \text{ (tiến độ IT-3)} \times 50\%$ | **`35.0%`** | **`0.00%`** |

---

## PHẦN III: THUYẾT MINH CHI TIẾT KẾT QUẢ ĐÓNG GÓP CHO CHỈ SỐ DỰ ÁN LỚN (CTY-11)
Chỉ số `CTY-11` (Nâng cao năng lực triển khai dự án, Trọng số Công ty `10%`) nhận đóng góp từ **3 dự án thành phần do IT chạy** (mỗi dự án chiếm tỷ lệ đóng góp là **`20%`** trong tổng số 5 dự án trọng điểm của Công ty):

1.  **Dự án CRM (`IT-2` ➔ `CTY-11`)**:
    *   Tiến độ dự án thực tế của IT đạt: `75%`.
    *   Tỷ lệ đóng góp: `20%`.
    *   Điểm đóng góp đạt được: $75\% \times 20\% \times 10\% (\text{Trọng số Cty}) = \mathbf{1.50\%}$.
2.  **Dự án Kho bãi APP (`IT-3` ➔ `CTY-11`)**:
    *   Tiến độ dự án thực tế của IT đạt: `70%`.
    *   Tỷ lệ đóng góp: `20%`.
    *   Điểm đóng góp đạt được: $70\% \times 20\% \times 10\% (\text{Trọng số Cty}) = \mathbf{1.40\%}$.
3.  **Dự án APP Dự báo mua hàng (`IT-4` ➔ `CTY-11`)**:
    *   Tiến độ dự án thực tế của IT đạt: `70%`.
    *   Tỷ lệ đóng góp: `20%`.
    *   Điểm đóng góp đạt được: $70\% \times 20\% \times 10\% (\text{Trọng số Cty}) = \mathbf{1.40\%}$.

➔ **Tổng điểm IT đóng góp cho CTY-11:** $1.50\% + 1.40\% + 1.40\% = \mathbf{4.30\%}$.
➔ **% Tiến độ quy đổi của CTY-11:** $\frac{4.30\%}{10\% (\text{Trọng số Cty})} = \mathbf{43.0\%}$.
