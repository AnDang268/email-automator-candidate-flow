# Workspace Rules - UI Design & Space Optimization Standards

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
- Group addition, import, and export buttons on the right side of the row.

## 4. Theme & Layout Consistency

- Always retrieve styling tokens from the active configuration/settings:
  - Typography: Use the global font settings (e.g., `var(--theme-font-family, inherit)`) for text and tabular figures for numbers.
  - Colors: Use semantic CSS color tokens (`primary`, `success`, `destructive`, etc.) rather than hardcoded Tailwind color overrides or hex values.
  - Layouts: Adhere to the dense, clean visual style specified in `executive-bsc-design`.
