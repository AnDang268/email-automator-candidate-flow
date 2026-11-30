# Workspace Rules - UI Design & Space Optimization Standards

## Skill Routing

Before specialized work, read the matching guide in `.agents/skills/` and follow its scope:

- Use `cyber-security-expert` for authorized source security reviews and remediation; use `website-security-audit` for externally observable website security checks.
- Use `harness-engineering` for agent-loop, orchestration, context-budget, verification, retry, or harness-readiness work.
- Use `graphify` for codebase structure analysis, call graphs, architecture visualization, dependency mapping, and topological queries before modifying complex multi-file features.
- Use `ui-ux-pro-max` for heuristic UI/UX audits, visual hierarchy planning, catalog screen design, and responsive optimizations following DESIGN.md.
- Use `ktt-transcript-normalizer` and `meeting-note` for transcript cleanup and meeting minutes, respectively.
- Use `mpp-project-reader` for Microsoft Project files and `vietnamese-spellcheck` for Vietnamese text or Unicode spelling checks.
- Use `project-bootstrap` whenever asked to scaffold, initialize, bootstrap, or deploy the standard framework to a new project directory.

## Project References

- Global Design System & UI Tokens: `DESIGN.md`
- Architecture and data flow: `docs/ARCHITECTURE.md`
- Database schema and migrations: `docs/DATABASE.md`
- Coding conventions and agent guardrails: `docs/DEVELOPMENT.md`
- Security and RLS: `docs/SECURITY.md`
- Email workflows: `docs/EMAIL_SYSTEM.md`

Always apply the following layout, space optimization, and design standards when modifying or creating screens in this project:

## 1. Table Index (STT) Column Standard

- **Always** include a resizable **STT (Số thứ tự / Index)** column at the beginning of all record tables.
- Dynamically calculate and render row numbers using the current page and page size: `((currentPage - 1) * pageSize) + idx + 1`.
- Set an appropriate default width (e.g., `50px` - `70px`) to save space.

## 2. Decluttering Table Actions (Thao tác)

- **Do not** place a long series of buttons (text or icons) directly in the action cells, as this causes ugly wrapping and increases row height.
- Keep only the **primary action** (e.g., `Sửa` / Edit, or `Xem` / View) as a standalone button.
- Consolidate all secondary actions (e.g., Upgrade Role, Reset Password, Send Emails, individual configurations, Delete) into a clean Shadcn `DropdownMenu` triggered by a `MoreVertical` icon button.
- Move simple toggle controls (like account active/inactive `Switch`) directly into their respective columns (e.g., the **Trạng thái** column) instead of placing them in the actions cell.

## 3. Compact & Unified Dashboard Toolbars

- **Never** stack search inputs and filters in multiple vertical rows with large empty spaces on the right.
- Build a single, responsive layout toolbar using a container styled with a light gray background (`bg-slate-50/50 border border-slate-200/60 rounded-xl p-4`).
- Group the search input (with a defined `max-w-md` width to prevent over-stretching), segmented filters, and filter selectors on the left side of the row.
- Group addition, import, export, print, and refresh buttons on the right side of the row:
  - **Unified Height & Style**: All buttons must share the exact same height (typically `h-8` for compact layouts) and border-radius.
  - **No Double Borders**: Do not wrap a subset of buttons (like Import/Export) in nested containers with borders (`border rounded`) that create ugly double-border boxes. Place all buttons inline with a consistent `gap-2`.
  - **Typography & Icon Cohesion**: Use identical font sizes (e.g., `text-[11px]` or `text-xs`) and icon dimensions (e.g., `w-3.5 h-3.5`) across all text-carrying action buttons.
  - **Component Customization**: Always design shared action components (like `ImportButton`, `ExportButton`) to accept and apply a `className` prop so their trigger button styles can match adjacent standard Shadcn buttons.

## 4. Theme & Layout Consistency

- Always retrieve styling tokens from the active configuration/settings:
  - Typography: Use the global font settings (e.g., `var(--theme-font-family, inherit)`) for text and tabular figures for numbers.
  - Colors: Use semantic CSS color tokens (`primary`, `success`, `destructive`, etc.) rather than hardcoded Tailwind color overrides or hex values.
  - Layouts: Adhere to the dense, clean visual style specified in `executive-bsc-design`.

## 5. Dynamic Print & Export Font Scaling (Quy định In ấn & Xuất Word động)

- **Do not** use static font families (e.g., `'Times New Roman'`) or static font sizes in print templates, Word export HTML templates, or A4 preview overlays.
- **Always** use the helper `getPrintTheme()` from `@/utils/printTheme` to retrieve the active print typography configuration (font-family, Google Font link, and co-scaled sizes).
- Apply sizes dynamically from `theme.sizes`:
  - Main/Title elements: `theme.sizes.title` (e.g., 10.5-11pt Montserrat vs 13pt Times New Roman)
  - Subtitle/Section Headers: `theme.sizes.subtitle` (e.g., 9.5-10pt Montserrat vs 12pt Times New Roman)
  - Body text: `theme.sizes.body`
  - Tables: `theme.sizes.tableHeader` and `theme.sizes.tableCell`
  - Footnotes & Meta information: `theme.sizes.footer` and `theme.sizes.small`
- For MS Word export via HTML blob, always embed the Google Fonts link tag (`theme.fontLink`) into the HTML `<head>` block so the document correctly renders Montserrat on client systems without the font pre-installed.

## 6. Uniform Form Controls Border-Radius (Đồng bộ Bo góc Form)

- **Always** ensure that all form input elements (such as `Input`, `Textarea`, `SelectTrigger` / `<button role="combobox">`, and Combobox buttons) share the **exact same border-radius** on any given form or dialog.
- Avoid situations where buttons (like Select triggers) are highly rounded (e.g., `rounded-xl` or `rounded-full`) while adjacent text inputs are sharp (e.g., `rounded-md`).
- To enforce this globally, use standard unified CSS selectors under the theme root container:
  ```css
  .bod-report-theme-root input,
  .bod-report-theme-root select,
  .bod-report-theme-root textarea,
  .bod-report-theme-root button[role="combobox"],
  .bod-report-theme-root button[aria-haspopup="listbox"] {
    border-radius: calc(var(--theme-border-radius, 0.75rem) * 0.5) !important;
  }
  ```

- **Searchable Combobox for Dynamic Lists**: **Luôn luôn** sử dụng bộ chọn hỗ trợ tìm kiếm (`Popover` + `Command` / Combobox) đối với tất cả các trường chọn liên kết dữ liệu động hoặc có số lượng bản ghi dài (như Danh sách nhân viên, Danh sách máy tính, Phòng ban) thay vì dùng `<Select>` tĩnh của Shadcn. Điều này giúp IT có thể gõ tìm nhanh họ tên/email/phòng ban của nhân viên trên mọi form/dialog.

## 7. Zero Hardcoding & 100% Dynamic Aggregation (Tuyệt đối Không Hardcode & Tính toán Động)

- **TUYỆT ĐỐI KHÔNG HARDCODE** bất kỳ chỉ số tiến độ KPI, giá trị ngân sách hay tỷ lệ hoàn thành nào trong mã nguồn giao diện, dashboard hay file xuất báo cáo.
- **Tính toán theo phân rã công việc (WBS Roll-up)**:
  - Tiến độ của KPI cha phải **luôn luôn** được tính toán tự động bằng giá trị trung bình cộng (hoặc có trọng số) từ các đầu việc/task con thuộc quý tương ứng trong cơ sở dữ liệu (`bod_quarterly_tasks`).
  - Khi cập nhật tiến độ ở bất kỳ task con nào, KPI cha và toàn bộ các dashboard liên quan (ReportEditor, QuarterlyDashboard, BscInteractiveDashboard, ActionPlanDashboard, BODReport) phải tự động phản ánh tiến độ mới ngay lập tức.
  - Các ánh xạ mã WBS sang KPI cha phải tuân thủ chuẩn tự nhiên: nhóm `1.x -> IT-1`, `2.x -> IT-2`, `3.x -> IT-3`, `4.x -> IT-4`, `5.x -> IT-5`, `6.x -> IT-6`. Không được đảo lộn mã WBS hoặc gán cố định giá trị dự phòng (fallback value).
