# HƯỚNG DẪN CÔNG THỨC & CÁCH TÍNH TOÁN BSC - KPI PHÒNG IT (2026)

Tài liệu này tổng hợp toàn bộ công thức tính toán và số liệu thực tế kỳ hiện tại (Quý 1 -> Quý 2 - H1 năm 2026) của phòng IT, được phân tách rõ ràng giữa **Cấp báo cáo Phòng IT** (Đánh giá nội bộ) và **Cấp báo cáo Công ty** (Đóng góp của IT).

---

## VÍ DỤ XUYÊN SUỐT: HÀNH TRÌNH TÍNH TOÁN CỦA KPI CRM (IT-2)

_Để hiểu rõ toàn bộ logic tính toán, hãy đi từ các công việc thực tế (WBS) lên đến điểm đóng góp cuối cùng cho Công ty:_

- **BƯỚC 1: Tính tiến độ nội bộ của KPI `IT-2`**:
  - CRM gồm 4 nhiệm vụ WBS chi tiết: 3 nhiệm vụ đạt `100%`, 1 nhiệm vụ đạt `0%` tiến độ.
  - ➔ **Tiến độ IT-2** = $\frac{100\% \times 3 + 0\%}{4} = \mathbf{75\%}$
  - ➔ **Điểm nội bộ IT** = $75\% \times 20\% \text{ (Trọng số IT)} = \mathbf{15.00\%}$ (Đóng góp vào Điểm Tổng BSC IT `56.75%`).
- **BƯỚC 2: Quy đổi Tiến độ lên mục tiêu Công ty `CTY-8`**:
  - CRM liên kết với mục tiêu `CTY-8` (Trọng số Công ty `5%`).
  - Trách nhiệm trên Excel là "Phòng HCNS và tất cả" ➔ Tỷ lệ IT đóng góp kỹ thuật thống nhất là **`50%`**.
  - ➔ **Tiến độ CTY-8** = $75\% \text{ (Tiến độ IT)} \times 50\% \text{ (Tỷ lệ đóng góp)} = \mathbf{37.5\%}$ (Bảng điểm hiển thị làm tròn: **`38%`**).
- **BƯỚC 3: Tính Điểm đóng góp của `CTY-8`**:
  - **Điểm đóng góp tối đa (Mẫu số):**
    $$\text{Điểm tối đa} = 5\% \text{ (Trọng số Cty)} \times 50\% \text{ (Đóng góp)} = \mathbf{2.50\%}$$
  - **Điểm thực tế đạt được (Tử số):**
    $$\text{Điểm thực tế} = 37.5\% \text{ (Tiến độ Cty)} \times 5\% \text{ (Trọng số Cty)} = \mathbf{1.88\%}$$
- **BƯỚC 4: Tổng hợp lên đầu trang (Thẻ Điểm Tổng)**:
  - **Tổng Điểm tối đa (Mẫu số):** $2.5\% \text{ (CRM)} + 5.0\% \text{ (Tự động hóa)} + 6.0\% \text{ (Dự án)} = \mathbf{13.50\%}$
  - **Tổng Điểm đạt thực tế (Tử số):** $1.88\% \text{ (CRM)} + 1.00\% \text{ (Tự động hóa)} + 4.30\% \text{ (Dự án)} = \mathbf{7.18\%}$
  - ➔ **Điểm tổng hiển thị:** **`7.18% / 13.50%`** (Hiệu suất đạt: **`53.15%`** $\rightarrow$ xếp loại **`Cảnh báo`**).

---

## PHẦN I: BÁO CÁO CẤP PHÒNG IT (Đánh giá nội bộ phòng ban)

_Mục tiêu: Đánh giá 100% năng lực tự hoàn thành các KPI nội bộ được giao của IT._

### 1. Công thức tính toán

- **Điểm quy đổi từng KPI**:
  $$\text{Điểm quy đổi} = \% \text{ Đạt thực tế} \times \text{Trọng số của KPI đó}$$
- **Điểm Tổng BSC phòng IT (Thẻ số 1)**:
  $$\text{Điểm Tổng BSC} = \sum_{i=1}^{6} \text{Điểm quy đổi của KPI } IT_i$$
  _(Mẫu số mặc định là **100.00%**)._
- **Tỷ lệ hiệu suất để xếp loại RAG (Thẻ số 2)**:
  $$\text{Tỷ lệ hiệu suất} = \frac{\text{Điểm Tổng BSC}}{100\%} \times 100\%$$
  - _Hiệu suất $\ge$ 75%:_ **Đạt yêu cầu** (Màu Xanh lá)
  - _Hiệu suất từ 50% đến dưới 75%:_ **Cảnh báo** (Màu Vàng / Cam)
  - _Hiệu suất < 50%:_ **Không đạt** (Màu Đỏ)
- **Tiến độ công việc (Thẻ số 3)**:
  $$\text{Tiến độ công việc} = \frac{\text{Tổng \% tiến độ của 17 nhiệm vụ chi tiết (WBS)}}{17}$$

### 2. Bảng số liệu tính toán chi tiết kỳ hiện tại

- **Điểm Tổng BSC đạt:** **`56.75% / 100.00%`**
- **Trạng thái hoàn thành:** **`Cảnh báo`** (Vàng/Cam) (Do $56.75\% \ge 50\%$ và $< 75\%$).
- **Tiến độ công việc:** **`63%`** (Phụ đề: `0 / 17 nhiệm vụ hoàn thành` - do chưa có nhiệm vụ nào đạt đúng 100%).

| Mã KPI     | Tên chỉ số KPI             | % Đạt thực tế | Trọng số KPI | Công thức tính Điểm | Điểm quy đổi | Trạng thái RAG của KPI |
| :--------- | :------------------------- | :-----------: | :----------: | :-----------------: | :----------: | :--------------------: |
| **`IT-1`** | Kiểm soát chi phí IT       |   **`60%`**   |   **`5%`**   |  $60\% \times 5\%$  | **`3.00%`**  |    **Đạt** (Xanh)\*    |
| **`IT-2`** | Cải tiến hệ thống CRM      |   **`75%`**   |  **`20%`**   | $75\% \times 20\%$  | **`15.00%`** |  **Cảnh báo** (Vàng)   |
| **`IT-3`** | Quản lý & vận hành Kho     |   **`70%`**   |  **`20%`**   | $70\% \times 20\%$  | **`14.00%`** |  **Cảnh báo** (Vàng)   |
| **`IT-4`** | Hoạt động mua hàng         |   **`70%`**   |  **`25%`**   | $70\% \times 25\%$  | **`17.50%`** |  **Cảnh báo** (Vàng)   |
| **`IT-5`** | Phân tích Machine Learning |   **`45%`**   |   **`5%`**   |  $45\% \times 5\%$  | **`2.25%`**  |   **Chưa đạt** (Đỏ)    |
| **`IT-6`** | Ứng dụng Automation        |   **`20%`**   |  **`25%`**   | $20\% \times 25\%$  | **`5.00%`**  |   **Chưa đạt** (Đỏ)    |

_\*Lưu ý đối với chỉ số `IT-1` (Ngân sách): Do là chỉ số ngược (lower_better), target H1 chi tiêu tối đa 50% ngân sách năm, IT chi tiêu thực tế đạt 60% ngân sách năm (đạt 120% tiến độ yêu cầu) nên được xếp loại màu Xanh._

---

## PHẦN II: BÁO CÁO CẤP CÔNG TY (Đóng góp của IT vào Công ty)

_Mục tiêu: Đánh giá số điểm thực tế IT đem về cho Công ty dựa trên Trọng số Công ty và Tỷ lệ đóng góp chiến lược._

### 1. Công thức tính toán

- **Tiến độ của KPI Công ty (do IT đóng góp)**:
  $$\% \text{ Đạt cấp Công ty} = \text{Tiến độ thực tế của IT} \times \text{Tỷ lệ đóng góp của IT}$$
- **Điểm IT đóng góp cho chỉ số Công ty**:
  $$\text{Điểm đóng góp} = \% \text{ Đạt cấp Công ty} \times \text{Trọng số của chỉ số tại Công ty}$$
- **Mẫu số Điểm tối đa IT có thể đóng góp (Thẻ số 1 - Mẫu số)**:
  $$\text{Mẫu số tối đa} = \sum (\text{Tỷ lệ IT đóng góp} \times \text{Trọng số KPI Cty})$$
- **Tử số Điểm thực tế đạt được (Thẻ số 1 - Tử số)**:
  $$\text{Điểm đạt thực tế} = \sum \text{Điểm đóng góp của các KPI Công ty liên quan}$$
- **Hiệu suất hoàn thành cấp Công ty của IT để xếp loại RAG (Thẻ số 2)**:
  $$\text{Tỷ lệ hiệu suất} = \frac{\text{Điểm đạt thực tế}}{\text{Mẫu số đóng góp tối đa (13.50\%)}} \times 100\%$$

### 2. Bảng số liệu tính toán chi tiết kỳ hiện tại

- **Điểm đóng góp đạt:** **`7.18% / 13.50%`**
- **Tỷ lệ hiệu suất:** **`53.15%`** (Hiệu suất = $7.18\% / 13.50\% \times 100\%$).
- **Trạng thái hoàn thành:** **`Cảnh báo`** (Vàng/Cam) (Do $53.15\% \ge 50\%$ và $< 75\%$).

| Mã KPI       | Tên chỉ số Công ty       | Trọng số Cty | Tỷ lệ IT đóng góp | Công thức tính % Đạt cấp Công ty                    |       % Đạt cấp Công ty       |          Điểm đóng góp của IT          |
| :----------- | :----------------------- | :----------: | :---------------: | :-------------------------------------------------- | :---------------------------: | :------------------------------------: |
| **`CTY-8`**  | Cải tiến hệ thống CRM    |   **`5%`**   |     **`50%`**     | $75\% \text{ (tiến độ IT-2)} \times 50\%$           | **`37.5%`** _(Làm tròn: 38%)_ | $37.5\% \times 5\% = \mathbf{1.88\%}$  |
| **`CTY-9`**  | Tự động hóa quy trình    |  **`10%`**   |     **`50%`**     | $20\% \text{ (tiến độ IT-6)} \times 50\%$           |          **`10.0%`**          | $10.0\% \times 10\% = \mathbf{1.00\%}$ |
| **`CTY-11`** | Nâng cao năng lực dự án  |  **`10%`**   |     **`60%`**     | $71.67\% \text{ (tiến độ TB IT-2,3,4)} \times 60\%$ |          **`43.0%`**          | $43.0\% \times 10\% = \mathbf{4.30\%}$ |
| **`CTY-2`**  | Tăng tỷ lệ lợi nhuận     |   **`0%`**   |    _Gián tiếp_    | $60\% \text{ (tiến độ IT-1)}$                       |          **`60.0%`**          |              **`0.00%`**               |
| **`CTY-5`**  | Tăng doanh thu bình quân |   **`0%`**   |     _Hỗ trợ_      | $75\% \text{ (tiến độ IT-2)}$                       |          **`75.0%`**          |              **`0.00%`**               |
| **`CTY-7`**  | Tăng chất lượng sản phẩm |   **`0%`**   |     **`50%`**     | $70\% \text{ (tiến độ IT-3)} \times 50\%$           |          **`35.0%`**          |              **`0.00%`**               |

---

## PHẦN III: CHI TIẾT TÍNH TOÁN PHẦN MẪU SỐ & TỬ SỐ CẤP CÔNG TY

### 1. Cách tính Mẫu số tối đa (13.50%)

Đây là tổng điểm tối đa phòng IT chịu trách nhiệm tại cấp Công ty, tính bằng: `Trọng số Cty × Tỷ lệ IT đóng góp`.

- **CRM (CTY-8):** $5\% \text{ (Trọng số Cty)} \times 50\% \text{ (Tỷ lệ đóng góp)} = \mathbf{2.50\%}$
- **Tự động hóa (CTY-9):** $10\% \text{ (Trọng số Cty)} \times 50\% \text{ (Tỷ lệ đóng góp)} = \mathbf{5.00\%}$
- **Dự án lớn (CTY-11):** $10\% \text{ (Trọng số Cty)} \times 60\% \text{ (Tỷ lệ đóng góp)} = \mathbf{6.00\%}$
- **Các chỉ số khác (CTY-2, CTY-5, CTY-7):** Trọng số Cty là $0\% \rightarrow \mathbf{0.00\%}$
- ➔ **Mẫu số Điểm tối đa:** $2.50\% + 5.00\% + 6.00\% = \mathbf{13.50\%}$

### 2. Cách tính Điểm đạt thực tế (7.18%)

Đây là số điểm thực tế phòng IT thu về cho Công ty dựa trên tiến độ hoàn thành nhân với trọng số, tính bằng: `% Đạt cấp Cty × Trọng số Cty`.

- **CRM (CTY-8):** $37.5\% \text{ (Tiến độ quy đổi)} \times 5\% \text{ (Trọng số Cty)} = \mathbf{1.88\%}$
- **Tự động hóa (CTY-9):** $10.0\% \text{ (Tiến độ quy đổi)} \times 10\% \text{ (Trọng số Cty)} = \mathbf{1.00\%}$
- **Dự án lớn (CTY-11):** $43.0\% \text{ (Tiến độ quy đổi)} \times 10\% \text{ (Trọng số Cty)} = \mathbf{4.30\%}$
- ➔ **Tổng Điểm đạt thực tế:** $1.88\% + 1.00\% + 4.30\% = \mathbf{7.18\%}$

---

## PHẦN IV: CHI TIẾT ĐÓNG GÓP CHO CHỈ SỐ DỰ ÁN LỚN (CTY-11)

Chỉ số `CTY-11` (Nâng cao năng lực triển khai dự án, Trọng số Công ty `10%`) nhận đóng góp từ **3 dự án thành phần do IT chạy** (mỗi dự án đóng góp `20%` trong tổng số 5 dự án trọng điểm của Công ty):

1.  **Dự án CRM (`IT-2` ➔ `CTY-11`)**:
    - Tiến độ dự án thực tế của IT đạt: `75%`.
    - Điểm đóng góp đạt được: $75\% \text{ (tiến độ)} \times 20\% \text{ (tỷ lệ)} \times 10\% \text{ (trọng số)} = \mathbf{1.50\%}$.
2.  **Dự án Kho bãi APP (`IT-3` ➔ `CTY-11`)**:
    - Tiến độ dự án thực tế của IT đạt: `70%`.
    - Điểm đóng góp đạt được: $70\% \text{ (tiến độ)} \times 20\% \text{ (tỷ lệ)} \times 10\% \text{ (trọng số)} = \mathbf{1.40\%}$.
3.  **Dự án APP Dự báo mua hàng (`IT-4` ➔ `CTY-11`)**:
    - Tiến độ dự án thực tế của IT đạt: `70%`.
    - Điểm đóng góp đạt được: $70\% \text{ (tiến độ)} \times 20\% \text{ (tỷ lệ)} \times 10\% \text{ (trọng số)} = \mathbf{1.40\%}$.

➔ **Tổng điểm IT đóng góp cho CTY-11:** $1.50\% + 1.40\% + 1.40\% = \mathbf{4.30\%}$.
➔ **% Tiến độ quy đổi của CTY-11:** $\frac{4.30\%}{10\% (\text{Trọng số Cty})} = \mathbf{43.0\%}$.
