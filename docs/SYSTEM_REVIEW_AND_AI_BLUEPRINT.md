# Đánh Giá Kiến Trúc Hệ Thống & Bộ Khung Setup AI Chuẩn Hóa

**Dự án cơ sở:** KTT Corporation Portal (`email-automator-candidate-flow`)  
**Ngày thực hiện:** 30/11/2026  
**Mục tiêu:** 
1. Đánh giá toàn diện kiến trúc hệ thống hiện tại (điểm mạnh, hạn chế, rủi ro kỹ thuật).
2. Đúc kết và chuẩn hóa các khung setup AI (Universal AI Gateway, Harness Engineering, Agent Governance, AST Graph) để có thể tái sử dụng ngay lập tức cho các dự án phần mềm khác.

---

## PHẦN 1: REVIEW TOÀN DIỆN CẤU TRÚC HỆ THỐNG HIỆN TẠI

### 1.1 Tổng quan Kiến trúc (High-Level Architecture)
Hệ thống hiện tại theo mô hình **SPA + Hybrid Microservices + Serverless Database**:
- **Frontend**: React 18.3, TypeScript 5.5, Vite 5.4, Tailwind CSS, Radix UI / Shadcn UI, `@tanstack/react-query`, tích hợp Capacitor 6.2 (hỗ trợ mobile Android wrapper cho kiểm kho di động và wiki).
- **Backend & Cơ sở dữ liệu**:
  - **Supabase PostgreSQL**: Đảm nhiệm Auth, RLS bảo mật theo hàng, Storage (CV uploads, handovers, wiki docs) và RPC functions.
  - **Express Email Server (Port 3001)**: Dịch vụ gửi email SMTP chuyên dụng dùng Nodemailer, tách biệt khỏi luồng frontend để tránh nghẽn.
  - **Express Universal AI Proxy (Port 3002)**: Cổng chuyển tiếp gọi LLM đa nhà cung cấp, giải quyết bài toán CORS và bảo mật API keys.
- **Phân hệ nghiệp vụ thực tế**:
  1. Tuyển dụng & Bóc tách CV tự động bằng AI (CV OCR + Parser + Gợi ý email cá nhân hóa).
  2. Wiki doanh nghiệp & Ký số chính sách (DocSign).
  3. Quản trị tài sản, tài nguyên cấp phát (SIM, Email, Bản quyền phần mềm) & Biên bản bàn giao ký số.
  4. Quản lý kiểm kho qua thiết bị di động (Camera QR) & Máy quét mã vạch Desktop.
  5. Dashboard điều hành BOD: Đánh giá BSC/KPI Quý với cơ chế WBS Roll-up động (không hardcode).

### 1.2 Những Điểm Mạnh Nổi Bật (Architectural Highlights)
1. **Thiết kế giao diện và không gian hiển thị tối ưu**:
   - Tuân thủ Vercel Design Standards, responsive mobile-first, có `container-main` chuẩn 1170px.
   - Thống nhất các quy tắc UI thực chiến: Cột STT động theo trang, gom cụm thao tác phụ vào dropdown menu, thanh công cụ đồng bộ chiều cao và không lồng viền kép.
2. **Nguyên tắc "Zero Hardcoding" trong báo cáo & KPI**:
   - Tiến độ KPI cha được tự động tổng hợp (roll-up) từ các đầu việc con (`bod_quarterly_tasks`) theo nhóm mã WBS tự nhiên (`1.x -> IT-1`, `2.x -> IT-2`, v.v.).
3. **Bảo mật cơ sở dữ liệu với RLS**:
   - Toàn bộ các bảng nghiệp vụ đều bật Row Level Security, xác thực thông qua JWT và phân quyền RBAC.
4. **Hệ thống AI Agent Skills phong phú**:
   - Chứa hơn 30+ skills và rules chuyên biệt trong `.agents/skills/` (Cyber Security, UI/UX Pro Max, Harness Engineering, Code Review, Graphify, Vietnamese Spellcheck...).

### 1.3 Những Điểm Nghẽn & Khuyến Nghị Tái Cấu Trúc (Areas for Improvement)
1. **Phân mảnh dịch vụ AI ở Frontend**:
   - Trong `src/services/` tồn tại nhiều file service AI phát triển qua các thời kỳ: `aiService.ts`, `simpleAIProviderService.ts`, `universalCVExtractor.ts`, `vietnameseCVExtractor.ts`, `reliableAIConfigService.ts`...
   - *Khuyến nghị*: Gom toàn bộ các tác vụ gọi AI về một **AI Gateway Client** duy nhất (như template `aiClientService.ts`), phân tách rõ giữa tầng Transport (gọi proxy) và tầng Business Logic (trích xuất CV, sinh email).
2. **Quản lý Secrets và Environment Variables**:
   - File cấu hình AI hiện có hỗ trợ đọc từ bảng `app_config`. Cần đảm bảo các API keys của nhà cung cấp bên thứ 3 trong database phải được mã hóa (encrypted at rest) hoặc chỉ truy cập thông qua Supabase Vault / Edge Functions với secret role, không để lộ qua RLS public read.
3. **Chuyển đổi các tác vụ nặng sang Background Queue**:
   - Các tác vụ xử lý hàng loạt như bóc tách nhiều file CV hoặc gửi email số lượng lớn hiện chạy trực tiếp từ Express/Client. Trong tương lai với dự án lớn, nên bổ sung hàng đợi tin nhắn (Message Queue như Redis/BullMQ hoặc Supabase pg_net / Inngest) để đảm bảo không bị timeout khi tải cao.

---

## PHẦN 2: 4 KHUNG SETUP AI CHUẨN ĐƯỢC ĐÚC KẾT CHO DỰ ÁN MỚI

Các khung setup đã được đóng gói sẵn thành các template có thể tái sử dụng ngay tại thư mục:
`templates/ai-framework/`

### Khung 1: Universal AI Gateway (Backend Proxy & Dynamic Multi-Provider)
- **Vấn đề giải quyết**: Tránh lộ API keys ở frontend, vượt rào cản CORS, và cho phép linh hoạt đổi giữa các mô hình (Gemini, Claude, OpenAI, DeepSeek, Ollama) mà không cần viết lại mã nguồn hay deploy lại ứng dụng.
- **Thành phần mẫu**:
  - `templates/ai-framework/02-universal-ai-gateway/server.js`: Server Express làm proxy với tính năng chuyển đổi nhà cung cấp động và fallback.
  - `templates/ai-framework/02-universal-ai-gateway/aiClientService.ts`: SDK TypeScript cho client, hỗ trợ `generateText()` và `extractStructuredData()` (JSON schema an toàn).
  - `templates/ai-framework/02-universal-ai-gateway/ai_config_schema.sql`: Bảng database cấu hình providers, lưu trữ dynamic config.

### Khung 2: Harness Engineering Loop (Pipeline AI Tự Động Chống Ảo Giác)
- **Vấn đề giải quyết**: Đảm bảo các tác vụ AI tự động (như xử lý hồ sơ, duyệt báo cáo, sinh code) có độ tin cậy tuyệt đối, không xuất bản dữ liệu ảo giác và có trần khống chế chi phí token.
- **Quy trình 5 pha khép kín**:
  1. **GATHER**: Thu thập dữ liệu đa nguồn (DB, Files, API) với cơ chế timeout và allowlist.
  2. **CURATE**: Quản lý ngân sách ngữ cảnh (Context Budget), gắn mã bằng chứng (Evidence IDs), lọc sạch nội dung rác trước khi đưa vào LLM.
  3. **ACT**: Thực thi công cụ thông qua allowlist có kiểm tra tham số nghiêm ngặt.
  4. **VERIFY**: Bộ kiểm chứng độc lập (Evaluator code / LLM riêng) đối chiếu trích dẫn thật trước khi phê duyệt.
  5. **RETRY**: Tự sửa lỗi có phân loại và chẩn đoán cụ thể; khống chế trần số lần retry (max 3) và trần token.
- **Tài liệu hướng dẫn**: `templates/ai-framework/03-harness-engineering/harness_pipeline_blueprint.md`.

### Khung 3: AI Agent Governance (Bộ Quy Chuẩn Cho Các Lập Trình Viên AI)
- **Vấn đề giải quyết**: Khi dùng Cursor, Claude Code, Antigravity hay Copilot, AI thường tạo file rác ở thư mục gốc, hardcode giá trị, phá vỡ cấu trúc design tokens hoặc import lộn xộn.
- **Thành phần mẫu**:
  - `templates/ai-framework/01-ai-agent-governance/AGENTS.md`: Luật cốt lõi của repo (Coding convention, UI standards, Zero hardcoding).
  - `templates/ai-framework/01-ai-agent-governance/AI_AGENT_RULES.md`: Quy định bảo vệ thư mục gốc, phân cấp scripts (`scripts/database/`, `scripts/build/`, `scripts/archive/`), dọn dẹp file tạm.
  - `templates/ai-framework/01-ai-agent-governance/.cursor/rules/ui-audit.mdc`: Tự động audit table, toolbar, form border-radius mỗi khi sửa UI.
  - `templates/ai-framework/01-ai-agent-governance/.cursor/mcp.json`: Kết nối các máy chủ Model Context Protocol (Supabase, FileSystem).

### Khung 4: Codebase Knowledge Graph via AST (Quản Lý Tri Thức Dự Án Bằng Đồ Thị)
- **Vấn đề giải quyết**: Dự án có hàng trăm file khiến AI đọc mã nguồn tốn hàng triệu token và dễ bị hallucination.
- **Giải pháp**: Tích hợp `graphify` để phân tích tĩnh cú pháp mã nguồn (AST), trích xuất thành đồ thị quan hệ trong `graphify-out/graph.json`. AI Agent chỉ cần tra cứu subgraph theo từ khóa hoặc đường dẫn (path) là có đủ context chính xác.
- **Tài liệu hướng dẫn**: `templates/ai-framework/04-knowledge-graph-ast/graphify_setup.md`.

---

## PHẦN 3: CHECKLIST TRIỂN KHAI CHO DỰ ÁN MỚI

Khi khởi tạo một dự án phần mềm mới, thực hiện tuần tự theo 4 bước sau:

1. **Bước 1: Thiết lập Governance cho AI Agent (Copy thư mục `01-ai-agent-governance/`)**
   - Đặt `AGENTS.md` vào thư mục gốc hoặc `.agents/AGENTS.md`.
   - Đặt `AI_AGENT_RULES.md` vào `.claude/` hoặc `.cursor/rules/`.
   - Copy thư mục `.cursor/` để kích hoạt rule UI audit và cấu hình MCP.
2. **Bước 2: Cài đặt Universal AI Gateway (Copy thư mục `02-universal-ai-gateway/`)**
   - Chạy file SQL `ai_config_schema.sql` vào cơ sở dữ liệu.
   - Thêm `server.js` vào backend và cài các package `@google/generative-ai`, `@anthropic-ai/sdk`, `openai`.
   - Đặt `aiClientService.ts` vào `src/services/` của frontend.
3. **Bước 3: Tích hợp AST Knowledge Graph (Theo `04-knowledge-graph-ast/`)**
   - Thêm lệnh `"graph:update": "graphify update ."` vào `package.json`.
   - Chạy quét ban đầu để tạo cấu trúc đồ thị.
4. **Bước 4: Áp dụng vòng lặp Harness (Theo `03-harness-engineering/`)**
   - Đối với các module AI tự động (sinh báo cáo, phân tích hồ sơ, ra quyết định), bọc toàn bộ luồng trong 5 bước: Gather -> Curate -> Act -> Verify -> Retry trước khi ghi nhận vào DB.
