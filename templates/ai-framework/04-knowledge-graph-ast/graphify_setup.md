# 🕸️ Quản Lý Ngữ Cảnh Mã Nguồn Bằng Đồ Thị Tri Thức (Codebase Knowledge Graph via AST)

Khi dự án mở rộng lên hàng trăm file, việc AI Agent phải đọc toàn bộ code sẽ làm **tràn cửa sổ ngữ cảnh (Context Window)**, gây tốn kém chi phí token và sinh ra ảo giác (hallucination).

Giải pháp từ dự án này: **Sử dụng `graphify` để phân tích tĩnh (AST - Abstract Syntax Tree) và xây dựng đồ thị quan hệ giữa các component, function, schema.**

---

## 🚀 Cách Cài Đặt và Sử Dụng

### 1. Cài đặt và Sinh Đồ Thị
Chạy lệnh phân tích trong thư mục dự án:
```bash
# Phân tích toàn bộ mã nguồn và sinh graph vào graphify-out/
npx graphify scan .
# Hoặc cập nhật khi code có thay đổi
npm run graph:update
```

### 2. Tích hợp Rule cho AI Agent (`.agents/rules/graphify.md`)
Tạo file `.agents/rules/graphify.md` với nội dung:
```markdown
## Codebase Knowledge Graph Navigation Rule
Khi nhận câu hỏi về kiến trúc dự án hoặc quan hệ giữa các module:
1. Đọc đồ thị tại \`graphify-out/graph.json\` hoặc wiki tại \`graphify-out/wiki/index.md\`.
2. Không đọc trực tiếp hàng chục file source code nếu đồ thị đã mô tả được mối quan hệ caller-callee hoặc component dependency.
3. Cập nhật đồ thị sau khi refactor các khối logic lớn bằng lệnh \`graphify update .\`.
```

### 3. Lợi Ích Đạt Được
- **Tiết kiệm 80% Token**: AI Agent chỉ cần tra cứu subgraph của tính năng cần sửa thay vì nạp toàn bộ repo.
- **Không ảo giác về import/export**: Agent biết chính xác function X nằm ở file nào, được gọi bởi component nào.
- **Độ chính xác cao**: Không đoán mò kiến trúc hay tạo ra các hàm trùng lặp.
