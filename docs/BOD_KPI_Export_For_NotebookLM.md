# Hướng dẫn Xuất dữ liệu BOD Report sang NotebookLM làm Slide thuyết trình

Hệ thống hiện đã bổ sung tính năng xuất dữ liệu chuyên biệt dành cho **NotebookLM** dưới dạng tệp tin **Markdown (.md)**. Tệp tin này tổng hợp toàn bộ nội dung từ 3 màn hình:
1. **Tổng quan (Overview)**: Điểm số BSC chung, phân bổ trạng thái RAG, tình hình thực tế ngân sách kế hoạch so với thực chi.
2. **BSC & KPI (Strategic Map)**: Bảng điểm chi tiết chia theo 4 viễn cảnh (Tài chính, Khách hàng, Quy trình nội bộ, Học hỏi & Phát triển) kèm chỉ tiêu và tỷ trọng.
3. **Hành động & Giải pháp (Action Plan)**: Danh sách Lagging KPIs, phân tích nguyên nhân cốt lõi (Root Cause), kế hoạch cứu vãn (Recovery Plan), ý kiến chỉ đạo của Ban điều hành và lộ trình nhiệm vụ WBS còn lại.

---

## Cách thực hiện:

1. **Bước 1**: Trên màn hình Báo cáo BOD, click vào nút **Xuất báo cáo** ở thanh menu.
2. **Bước 2**: Chọn **Tài liệu NotebookLM (.md)** từ danh sách. Một tệp tin dạng `.md` chứa toàn bộ dữ liệu thô và các chỉ thị thiết kế slide sẽ tự động được tải xuống máy tính của bạn.
3. **Bước 3**: Truy cập vào **NotebookLM** (của Google) và tải tệp `.md` vừa tải về lên làm **Tài liệu nguồn (Source)**.
4. **Bước 4**: Copy đoạn prompt cấu trúc slide dưới đây dán vào khung chat của NotebookLM để AI tự động xây dựng kịch bản trình chiếu chi tiết và cấu trúc slide hoàn chỉnh cho bạn.

---

## Prompt mẫu gửi NotebookLM (Có sẵn trong file xuất):

```text
Dựa trên tài liệu báo cáo toàn diện của Phòng IT được cung cấp làm nguồn dữ liệu:
1. Hãy thiết kế cho tôi cấu trúc slide thuyết trình PowerPoint chi tiết bao gồm 10 slide theo đúng thứ tự logic báo cáo.
2. Với mỗi slide, hãy ghi rõ:
   - TIÊU ĐỀ SLIDE (sử dụng phong cách font Space Grotesk in đậm)
   - KỊCH BẢN NÓI CHI TIẾT (dành cho người thuyết trình trước hội đồng Ban Giám Đốc)
   - NỘI DUNG HIỂN THỊ TRÊN SLIDE (chia dạng gạch đầu dòng bullet points cực kỳ ngắn gọn, trực quan)
   - HƯỚNG DẪN PHỐI MÀU & LAYOUT: Áp dụng bảng màu Executive Navy (Nền chính #0B192C, nền thẻ #152A4A, màu nhấn #2B59FF). Chỉ định rõ slide nào sử dụng thẻ màu xanh lục (#10B981) cho Đạt chỉ tiêu, hoặc màu đỏ (#EF4444) cho Lagging KPIs. Gợi ý vị trí đặt biểu đồ tiến độ hoặc thanh tiến độ theo chiều ngang.
   - HƯỚNG DẪN FONT SIZE: Nêu rõ cỡ chữ tiêu đề 36px và cỡ chữ nội dung 14px.
3. Đảm bảo toàn bộ số liệu phần trăm (%), ngân sách thực chi (M VNĐ) và các nhiệm vụ WBS cụ thể của phòng IT được giữ nguyên chính xác tuyệt đối từ tài liệu nguồn.
```

---

## Chi tiết Định hướng thiết kế (Design Tokens) được gửi kèm tài liệu:

*   **Bảng màu chủ đạo (Color Palette)**:
    *   **Màu nền chính (Background)**: Navy đậm cao cấp (`#0B192C`) - Tạo chiều sâu và phong thái chuyên nghiệp của Ban Điều Hành.
    *   **Màu nền thẻ (Card Background)**: Navy sáng kết hợp hiệu ứng kính mờ (`#152A4A` / `rgba(21, 42, 74, 0.7)`), bo tròn góc 12px, có viền nét mảnh màu xám thép (`#1E293B`).
    *   **Màu nhấn mạnh (Accent Color)**: Xanh dương hoàng gia sáng (`#2B59FF`) - Dùng cho các tiêu đề chính hoặc chỉ số nổi bật.
    *   **Màu trạng thái Đạt (Achieved)**: Ngọc lục bảo (`#10B981` / `rgba(16, 185, 129, 0.1)` cho nền thẻ) - Chữ màu xanh lục đậm.
    *   **Màu trạng thái Cảnh báo (Warning)**: Vàng hổ phách (`#F59E0B` / `rgba(245, 158, 11, 0.1)` cho nền thẻ).
    *   **Màu trạng thái Chưa đạt (Danger)**: Đỏ san hô (`#EF4444` / `rgba(239, 68, 68, 0.1)` cho nền thẻ).
*   **Typography & Font**:
    *   **Tiêu đề lớn / Slide Title**: Sử dụng font chữ hình khối mạnh mẽ **Space Grotesk** (Kích thước: 36px, Trọng lượng: Extrabold 800, Màu trắng hoặc Xanh nhấn).
    *   **Nội dung / Body Text**: Sử dụng font chữ không chân tinh tế **DM Sans** hoặc **Inter** (Kích thước: 14px - 16px, Trọng lượng: Medium 500, Màu xám nhạt `#94A3B8` hoặc trắng bạc `#E2E8F0`).
    *   **Badge / Chỉ số nhỏ**: Sử dụng font chữ **Space Grotesk** in hoa (Kích thước: 11px, Trọng lượng: Black 900).
*   **Logo nhãn hiệu**: Đặt logo thương hiệu tại góc trên bên trái của slide thuyết trình để tạo sự đồng bộ nhận diện.
