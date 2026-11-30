# 🚀 Khung Setup AI Chuẩn Hóa Cho Dự Án Mới (Standard AI Framework Blueprint)

Được đúc kết từ hệ thống thực tế **KTT Corporation Portal (`email-automator-candidate-flow`)**, bộ khung này giải quyết trọn vẹn 5 bài toán lớn:
1. **Lớp AI trong Ứng dụng (In-App Production AI)**: Tích hợp đa mô hình LLM, gateway bảo mật, dynamic config qua database, trích xuất dữ liệu có cấu trúc.
2. **Lớp AI Agent hỗ trợ phát triển (Development AI Governance & Harness)**: Điều phối agent (Claude, Cursor, Copilot, Antigravity), quy chuẩn coding/UI, triệt tiêu ảo giác bằng AST Knowledge Graph (Graphify) và vòng lặp Harness Engineering 5 pha khép kín.
3. **Hệ Sinh Thái 42 Skills & Bộ Chuẩn UI/UX Enterprise**: Bộ quy chuẩn thiết kế `DESIGN.md`, bảng màu Executive Navy, kiểm toán Heuristic UI/UX, và 42 skills nghiệp vụ sẵn sàng copy sang dự án mới.
4. **Quy Định Vận Hành Thực Chiến**: Cổng kiểm soát xuất bản (Release Gate), chính sách bảo mật RLS, Két sắt mật mã (pgcrypto), và quy trình Fix bug chuẩn hóa.
5. **Cẩm Nang Sửa Lỗi UI/UX & Danh Mục Thư Viện Chuẩn**: Hướng dẫn xử lý 9 bug UI/UX kinh điển, trọn bộ câu lệnh cài đặt các thư viện sản phẩm đã được kiểm nghiệm.

---

## 📂 Cấu trúc Bộ Khung Đầy Đủ

```
ai-framework/
├── 01-ai-agent-governance/        # Quy chuẩn thiết lập AI Agent cho Repo (Cursor, Claude, Antigravity)
│   ├── AGENTS.md                 # Quy chuẩn cốt lõi: coding standard, UI rules, zero hardcoding
│   ├── AI_AGENT_RULES.md         # Quy tắc vệ sinh repo, cấu trúc thư mục, bảo vệ root
│   ├── .cursor/rules/ui-audit.mdc# Rule kiểm toán giao diện trên Cursor IDE
│   └── .cursor/mcp.json          # Mẫu kết nối MCP Servers (Supabase, FileSystem)
│
├── 02-universal-ai-gateway/       # Production Universal AI Proxy & Client Service
│   ├── server.js                 # Express server đa nhà cung cấp (Gemini, Claude, OpenAI, DeepSeek, Ollama)
│   ├── aiClientService.ts        # Client TypeScript gọi proxy an toàn (không lộ API key ở Frontend)
│   └── ai_config_schema.sql      # Schema PostgreSQL lưu trữ nhà cung cấp động (Hot Reloading)
│
├── 03-harness-engineering/        # Vòng lặp Agent 5 pha (GATHER -> CURATE -> ACT -> VERIFY -> RETRY)
│   └── harness_pipeline_blueprint.md # Hướng dẫn triển khai pipeline AI tự động chống ảo giác
│
├── 04-knowledge-graph-ast/        # Quản lý ngữ cảnh code thông qua đồ thị tri thức (Graphify)
│   └── graphify_setup.md         # Tự động lập bản đồ cấu trúc hàm/module mà không tốn token
│
├── 05-ui-ux-design-system/        # Hệ thống Thiết kế UI/UX Enterprise (SSOT)
│   └── DESIGN.md.template        # Executive Navy Palette, 4-tier layout, typography Montserrat
│
├── 06-skills-ecosystem/           # Danh mục 42 Skills chuyên biệt & Hướng dẫn porting
│   └── SKILLS_CATALOG.md         # Phân loại 42 skills thành 5 nhóm năng lực thực chiến
│
├── 07-deployment-security-fixbug/ # Bộ quy tắc Triển khai, Bảo mật & Sửa lỗi
│   └── DEPLOYMENT_AND_SECURITY_RULES.md # Release Gate, RLS, Vault pgcrypto, Narrow try/catch
│
└── 08-ui-ux-troubleshooting-and-techstack/ # Cẩm nang Fix bug UI/UX & Danh mục Thư viện
    └── UI_UX_FIXBUG_AND_TECHSTACK.md # 9 lỗi UI/UX kinh điển, lệnh cài npm, repos tham khảo
```

---

## ⚡ Hướng dẫn cài đặt nhanh cho Project mới

### 1. Kích hoạt AI Agent Governance & UI/UX (5 phút)
- Copy `01-ai-agent-governance/AGENTS.md` vào `.agents/AGENTS.md` của project mới.
- Copy `05-ui-ux-design-system/DESIGN.md.template` thành `DESIGN.md` ở thư mục gốc của project mới.
- Copy `01-ai-agent-governance/AI_AGENT_RULES.md` vào `.claude/` hoặc `.cursor/rules/`.

### 2. Cài Đặt Bộ Thư Viện Chuẩn
- Mở `08-ui-ux-troubleshooting-and-techstack/UI_UX_FIXBUG_AND_TECHSTACK.md` và chạy lệnh cài đặt npm (Radix UI, Shadcn, TanStack Query, Sonner, CMDK, Vaul, Recharts).

### 3. Triển khai Universal AI Gateway (15 phút)
- Khởi tạo bảng `app_config` bằng file SQL `02-universal-ai-gateway/ai_config_schema.sql`.
- Copy `02-universal-ai-gateway/server.js` vào backend của bạn, cài dependencies: `npm i express cors dotenv @google/generative-ai @anthropic-ai/sdk openai`.
- Copy `aiClientService.ts` vào `src/services/` của frontend.

### 4. Thiết lập AST Knowledge Graph (Graphify)
- Cài đặt và cấu hình lệnh `"graph:update": "graphify update ."` theo `04-knowledge-graph-ast/graphify_setup.md`.

### 5. Áp Dụng Cẩm Nang Fix Bug & Cổng Kiểm Soát
- Tham khảo `07-deployment-security-fixbug/` và `08-ui-ux-troubleshooting-and-techstack/` khi code và review.
