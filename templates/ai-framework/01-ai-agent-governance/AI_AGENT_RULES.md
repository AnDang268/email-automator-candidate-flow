# 🤖 AI Agent Governance & File Organization Rules

**Scope**: Claude Code, Cursor Composer, Antigravity, Copilot, Cline.

---

## 🗂️ 1. Quy Tắc Thư Mục Gốc (Root is Sacred)

**Chỉ cho phép các file cấu hình hệ thống nằm ở root:**
- `package.json`, `tsconfig.json`, `vite.config.ts`, `tailwind.config.js`, `.env.example`
- `README.md`, `LICENSE`, `CHANGELOG.md`

❌ **TUYỆT ĐỐI CẤM ở thư mục gốc**:
- File test tạm thời (`test-*.js`, `test.ts`)
- Script sửa lỗi tạm (`debug-*.js`, `fix-*.ts`)
- File xuất dữ liệu nháp (`*.txt`, `*.json`, `temp-*.*`)
- Script migration (`*.sql` - phải nằm trong `supabase/migrations/` hoặc `database/migrations/`)

---

## 📁 2. Phân Cấp Thư Mục Scripts Chuẩn

```
scripts/
├── database/
│   ├── setup/          # Scripts khởi tạo DB lần đầu
│   ├── check/          # Scripts chẩn đoán, kiểm tra dữ liệu
│   ├── fix/            # Scripts vá lỗi dữ liệu có kiểm soát
│   └── migration/      # Utilities hỗ trợ chạy migration tự động
├── build/              # Scripts phục vụ đóng gói và build
├── test/               # Scripts kiểm thử tích hợp & stress test
└── archive/            # Scripts cũ đã hết hạn sử dụng (lưu trữ theo năm-tháng)
```

**Quy ước đặt tên script:**
- `setup-[tên-chức-năng].ts`
- `check-[tên-chức-năng].ts`
- `fix-[tên-vấn-đề].ts`

---

## 🧹 3. Clean As You Go (Dọn dẹp liên tục)

1. Khi tạo script tạm để debug: Đặt tại thư mục `scratch/` hoặc `tmp/` (đã được đưa vào `.gitignore`).
2. Xóa bỏ hoặc di chuyển script vào `scripts/archive/` ngay sau khi giải quyết xong sự cố.
3. Không để lại mã chết (dead code, commented-out blocks lớn).

---

## 📝 4. Commit Conventions

Mọi commit do AI Agent tạo ra phải tuân thủ Conventional Commits:
- `feat(scope): ...` (Thêm tính năng mới)
- `fix(scope): ...` (Vá lỗi)
- `refactor(scope): ...` (Tái cấu trúc mã nguồn)
- `docs(scope): ...` (Cập nhật tài liệu)
- `chore(scope): ...` (Cập nhật cấu hình, dependency)
