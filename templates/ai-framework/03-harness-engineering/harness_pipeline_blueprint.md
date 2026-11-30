# 🔄 Harness Engineering: Kiến Trúc Pipeline AI Tự Động & Chống Ảo Giác

Harness Engineering là lớp kỹ thuật bao bọc xung quanh Model LLM. **Model chỉ là một thành phần, còn độ tin cậy, chi phí và độ an toàn do Harness quyết định.**

---

## 🎯 Vòng Lặp 5 Bước Khép Kín (5-Phase Closed Loop)

```
[ Nguồn dữ liệu ]
       │
       ▼
┌──────────────┐
│ 1. GATHER    │  Thu thập thô từ nhiều nguồn song song, có timeout và allowlist.
└──────┬───────┘
       │
       ▼
┌──────────────┐
│ 2. CURATE    │  Sàng lọc token, loại bỏ trùng lặp, đánh ID bằng chứng (Evidence IDs).
└──────┬───────┘
       │
       ▼
┌──────────────┐
│ 3. ACT       │  Model đề xuất hành động -> Bộ điều phối thực thi trong Tool Allowlist.
└──────┬───────┘
       │
       ▼
┌──────────────┐
│ 4. VERIFY    │  Kiểm chứng độc lập (check mã, trích dẫn, tính nhất quán).
└──────┬───────┘
       │
   [ Đạt? ] ── Không ──► ┌──────────────┐
       │                 │ 5. RETRY     │ Tự sửa có chẩn đoán (Trần số lần/token).
       ▼ Có              └──────┬───────┘
┌──────────────┐                │ (Quá giới hạn: Escalate cho người dùng)
│ PUBLISH GATE │ ◄──────────────┘
└──────────────┘
       │
       ▼
[ Người dùng / Hệ thống ]
```

---

## 5 Tiêu Chí Đạt Của Từng Pha

| Pha | Nhiệm vụ | Tiêu chí ĐẠT (Pass Criteria) |
|---|---|---|
| **1. GATHER** | Thu thập đa nguồn (DB, API, tài liệu, web) | Mỗi bằng chứng có `source`, `uri`, `timestamp`; lỗi 1 nguồn không làm sập cả vòng; có timeout. |
| **2. CURATE** | Quản lý cửa sổ ngữ cảnh (Context Budget) | Tổng token không vượt ngân sách; có trích dẫn `id` cho từng đoạn dữ liệu; loại bỏ nội dung rác. |
| **3. ACT** | Điều phối công cụ | Chỉ thực thi tool trong allowlist; kiểm tra tham số nghiêm ngặt; xử lý tác dụng phụ (`side_effects`). |
| **4. VERIFY** | Kiểm chứng độc lập | Bộ kiểm tra độc lập (code evaluator hoặc model evaluator riêng); kiểm tra trích dẫn có căn cứ thật. |
| **5. RETRY** | Tự sửa lỗi | Phân loại lỗi, có feedback cụ thể; trần cứng số lần thử (vd: max 3 lần) và trần chi phí; dừng khi dậm chân tại chỗ. |

---

## 🛡️ 4 Cổng An Toàn Bắt Buộc (Safety Gates)

1. **Ghi vết (Traceability)**: Mọi vòng chạy phải ghi log JSONL theo `run_id` (input token, output token, tool gọi, kết quả verify).
2. **Trần chi phí (Cost Ceiling)**: Đặt giới hạn token tối đa và timeout cho mỗi request.
3. **Kiểm thử tự động (Unit Tests)**: Viết test cho logic của từng pha (đặc biệt là pha verify và curate).
4. **Cổng xuất bản (Publish Gate)**: Chỉ những kết quả có trạng thái `verified` mới được phép lưu vào database hoặc trả về cho người dùng cuối.
