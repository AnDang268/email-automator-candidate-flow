# 🧰 Danh Mục 42 Skills & Hướng Dẫn Tái Sử Dụng Cho Dự Án Khác

Thư mục `.agents/skills/` của dự án này chứa **42 skills chuyên biệt**, được chia thành 5 nhóm năng lực cốt lõi. Bất kỳ dự án mới nào cũng có thể kế thừa và copy các skill phù hợp.

---

## 🎨 1. Nhóm UI/UX & Design Systems (15 Skills)

Hệ thống biến AI thành chuyên gia thiết kế UI/UX theo chuẩn Vercel, Shadcn và Google Stitch:

| Tên Skill | Chức năng chính | Khi nào copy sang dự án khác? |
|---|---|---|
| `DESIGN.md` | Bộ Design Tokens, Executive Navy Palette, bố cục 4 tầng SSOT. | Mọi dự án Dashboard, Portal, SaaS. |
| `ui-ux-pro-max` | Kiểm toán Heuristic UI/UX, tối ưu visual hierarchy, responsive Web + Mobile (Capacitor). | Khi cần AI tự động review và nâng cấp giao diện frontend. |
| `executive-bsc-design` | Chuẩn thiết kế dashboard điều hành BOD, RAG status, dense data-viz. | Khi làm màn hình phân tích số liệu, KPI, báo cáo lãnh đạo. |
| `ui-ux-design-system` | Figma Tokens, 8pt Grid, chuẩn WCAG 2.1 AA, hợp đồng giao tiếp Frontend-Backend. | Khi chuẩn bị thiết kế hệ thống component dùng chung. |
| `dynamic-theme-engine` | Cấu hình theme động, CSS Variables, chuyển đổi HSL, đồng bộ trạng thái thời gian thực. | Khi dự án cần tính năng đổi màu chủ đề, dark mode, multi-brand. |
| `print-theme-styling` | Chuẩn hóa font in ấn và xuất Word/PDF (Montserrat vs Times New Roman co-scaling). | Khi dự án có tính năng in ấn tài liệu hoặc xuất file Word `.docx`. |
| `shadcn-ui` | Hướng dẫn tích hợp, tùy biến và lắp ghép Radix / Shadcn components chuẩn chỉ. | Mọi dự án dùng React + Tailwind + Shadcn. |
| `taste-design` & `design-md` | Semantic Design System Skill tạo file `DESIGN.md` chống giao diện generic. | Dùng khi khởi tạo dự án mới cần định hình phong cách thiết kế cao cấp. |
| `stitch-*` (9 skills) | Bộ công cụ tương tác 2 chiều giữa Frontend Code và Google Stitch / Figma. | Khi làm việc với Google Stitch design workflow. |
| `vercel-*` (6 skills) | Best practices từ Vercel: Composition patterns, view transitions, tối ưu hóa bundle. | Mọi dự án React/Next.js/Vite. |

---

## 🕸️ 2. Nhóm Đồ Thị Tri Thức & Quản Lý Mã Nguồn (Graphify)

| Tên Skill | Chức năng chính | Lợi ích |
|---|---|---|
| `graphify` | Phân tích Abstract Syntax Tree (AST), phát hiện God Nodes, lập bản đồ quan hệ giữa các components, functions và schemas. | Giảm **80% token** khi nạp context cho AI. AI không cần đoán mò import hay cấu trúc code. |
| `.agents/rules/graphify.md` | Rule bắt buộc AI Agent phải tra cứu `graphify-out/graph.json` trước khi đọc mã nguồn thô. | Triệt tiêu hoàn toàn hiện tượng AI bịa đặt hoặc tạo hàm trùng lặp. |

---

## 🛡️ 3. Nhóm An Ninh Mạng & Release Gate (4 Skills)

| Tên Skill | Chức năng chính | Khi nào copy sang dự án khác? |
|---|---|---|
| `cyber-security-expert` | Review an ninh mã nguồn, IAM, RLS Supabase, OWASP, Release Gate trước khi build. | Áp dụng cho mọi dự án trước khi deploy lên Production. |
| `website-security-audit` | Quét thụ động lỗ hổng bảo mật bên ngoài website (headers, SSL, CORS, data exposure). | Khi cần audit an toàn cho domain công khai của dự án. |
| `code-review` & `autofix` | Tự động review pull request bằng CodeRabbit và áp dụng bản vá an toàn. | Khi thiết lập luồng CI/CD GitHub PR review. |

---

## ⚙️ 4. Nhóm Kiến Trúc AI Engine (Harness Engineering)

| Tên Skill | Chức năng chính | Khi nào copy sang dự án khác? |
|---|---|---|
| `harness-engineering` | Khung 5 pha khép kín: GATHER -> CURATE -> ACT -> VERIFY -> RETRY với 4 cổng an toàn (ghi vết JSONL, trần chi phí, unit test, cổng xuất bản). | Áp dụng cho bất kỳ module AI tự động nào cần độ tin cậy tuyệt đối (chống ảo giác). |

---

## 📄 5. Nhóm Xử Lý Dữ Liệu Nghiệp Vụ Thực Tế (6 Skills)

| Tên Skill | Chức năng chính | Ứng dụng thực tế |
|---|---|---|
| `ktt-transcript-normalizer` | Bóc băng âm thanh (`.m4a`, `.mp3`) tiếng Việt gán nhãn người nói theo danh bạ nhân sự. | Ứng dụng họp nội bộ, trợ lý ghi âm. |
| `meeting-note` | Chuyển nội dung cuộc họp thành biên bản HTML chuyên nghiệp, in PDF giữ màu. | Quản lý biên bản cuộc họp doanh nghiệp. |
| `vietnamese-spellcheck` | Soát lỗi chính tả tiếng Việt và chống lỗi font Unicode phân rã khi xuất Word. | Bất kỳ dự án nào làm việc với văn bản tiếng Việt. |
| `mpp-project-reader` | Đọc và phân tích tiến độ, WBS, Gantt từ file Microsoft Project (`.mpp`). | Quản lý dự án, tiến độ công việc. |
| `qr-generation` | Quản lý và in ấn tem nhãn mã QR tài sản/sản phẩm. | Quản lý kho, tài sản thiết bị. |
| `pdf-html-export` | Xuất PDF từ HTML/CSS độ nét cao không bị lỗi cuộn ngang. | Xuất báo cáo, hợp đồng, chứng chỉ. |

---

## 📋 Cách Di Chuyển Skills Sang Dự Án Mới

1. Tạo thư mục `.agents/skills/` trong dự án mới.
2. Sao chép các folder skill cần dùng từ `.agents/skills/[tên-skill]` sang thư mục tương ứng của dự án mới.
3. Trong file `.agents/AGENTS.md` của dự án mới, khai báo phần **Skill Routing** để hướng dẫn Agent tự động kích hoạt skill khi gặp ngữ cảnh phù hợp.
