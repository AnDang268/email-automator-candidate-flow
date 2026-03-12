import { useState, useEffect, useRef } from "react";

// ─── MOCK DATA (replace with Supabase calls) ───────────────────────────────
const MOCK_ASSETS = [
  { id: "A001", name: "MacBook Pro 14\"", category: "Laptop", brand: "Apple", model: "MBP14-M3", serial: "C02ZK1ABMD6T", purchase_date: "2024-03-15", purchase_price: 52000000, status: "assigned", assigned_to: "EMP001", condition: "good", warranty_expiry: "2027-03-15" },
  { id: "A002", name: "Dell Monitor 27\"", category: "Monitor", brand: "Dell", model: "U2722D", serial: "CN-0XY123-12345", purchase_date: "2024-03-15", purchase_price: 12500000, status: "assigned", assigned_to: "EMP001", condition: "good", warranty_expiry: "2027-03-15" },
  { id: "A003", name: "iPhone 15 Pro", category: "Mobile", brand: "Apple", model: "A2848", serial: "F4GT8NXXX123", purchase_date: "2024-01-10", purchase_price: 29000000, status: "assigned", assigned_to: "EMP002", condition: "good", warranty_expiry: "2026-01-10" },
  { id: "A004", name: "ThinkPad X1 Carbon", category: "Laptop", brand: "Lenovo", model: "X1C-Gen11", serial: "PF3A1234X", purchase_date: "2023-11-20", purchase_price: 38000000, status: "available", assigned_to: null, condition: "good", warranty_expiry: "2026-11-20" },
  { id: "A005", name: "Magic Keyboard", category: "Peripheral", brand: "Apple", model: "MK2C3LL/A", serial: "C3FG9ABCDEF", purchase_date: "2024-03-15", purchase_price: 3200000, status: "assigned", assigned_to: "EMP003", condition: "good", warranty_expiry: "2025-03-15" },
  { id: "A006", name: "Cisco IP Phone", category: "Phone", brand: "Cisco", model: "CP-8861", serial: "FCH2241G0BT", purchase_date: "2023-05-10", purchase_price: 6500000, status: "maintenance", assigned_to: null, condition: "fair", warranty_expiry: "2026-05-10" },
  { id: "A007", name: "HP LaserJet Pro", category: "Printer", brand: "HP", model: "M404dn", serial: "PHBR123456", purchase_date: "2022-08-01", purchase_price: 8900000, status: "available", assigned_to: null, condition: "good", warranty_expiry: "2025-08-01" },
];

const MOCK_EMPLOYEES = [
  { id: "EMP001", name: "Nguyễn Văn An", department: "Engineering", position: "Senior Dev", email: "an.nv@company.com", avatar: "NV" },
  { id: "EMP002", name: "Trần Thị Bình", department: "Marketing", position: "Marketing Lead", email: "binh.tt@company.com", avatar: "TB" },
  { id: "EMP003", name: "Lê Minh Cường", department: "Sales", position: "Sales Manager", email: "cuong.lm@company.com", avatar: "LC" },
  { id: "EMP004", name: "Phạm Thu Dung", department: "HR", position: "HR Specialist", email: "dung.pt@company.com", avatar: "PD" },
  { id: "EMP005", name: "Hoàng Văn Em", department: "Finance", position: "Accountant", email: "em.hv@company.com", avatar: "HE" },
];

const MOCK_PURCHASE_REQUESTS = [
  { id: "PR001", title: "Mua laptop cho team dev Q2/2025", requester: "IT Department", items: [{ name: "MacBook Pro 16\"", qty: 3, est_price: 65000000 }], status: "approved", created_at: "2025-02-10", total: 195000000, note: "Cần gấp cho 3 dev mới" },
  { id: "PR002", title: "Monitor ergonomic cho văn phòng", requester: "IT Department", items: [{ name: "LG 32UN880", qty: 5, est_price: 18000000 }], status: "pending", created_at: "2025-03-01", total: 90000000, note: "Nâng cấp màn hình cũ" },
  { id: "PR003", title: "Headset cho team CS", requester: "IT Department", items: [{ name: "Jabra Evolve2 65", qty: 10, est_price: 5500000 }], status: "draft", created_at: "2025-03-08", total: 55000000, note: "" },
];

const MOCK_ASSIGNMENTS = [
  { id: "AS001", asset_id: "A001", employee_id: "EMP001", assigned_date: "2024-03-20", assigned_by: "IT Dept", note: "Máy mới cho nhân viên mới", status: "active" },
  { id: "AS002", asset_id: "A002", employee_id: "EMP001", assigned_date: "2024-03-20", assigned_by: "IT Dept", note: "Bàn giao cùng laptop", status: "active" },
  { id: "AS003", asset_id: "A003", employee_id: "EMP002", assigned_date: "2024-01-15", assigned_by: "IT Dept", note: "Điện thoại công tác", status: "active" },
];

// ─── SUPABASE SCHEMA COMMENT ──────────────────────────────────────────────
/*
-- SUPABASE SCHEMA
create table assets (
  id text primary key,
  name text not null,
  category text,
  brand text,
  model text,
  serial text unique,
  purchase_date date,
  purchase_price numeric,
  status text default 'available', -- available | assigned | maintenance | retired
  assigned_to text references employees(id),
  condition text default 'good',
  warranty_expiry date,
  created_at timestamptz default now()
);

create table employees (
  id text primary key,
  name text not null,
  department text,
  position text,
  email text unique,
  avatar text,
  active boolean default true
);

create table purchase_requests (
  id text primary key,
  title text not null,
  requester text,
  items jsonb,
  status text default 'draft', -- draft | pending | approved | rejected | purchased
  total numeric,
  note text,
  created_at timestamptz default now(),
  approved_at timestamptz,
  approved_by text
);

create table assignments (
  id text primary key,
  asset_id text references assets(id),
  employee_id text references employees(id),
  assigned_date date,
  assigned_by text,
  note text,
  status text default 'active', -- active | returned
  return_date date,
  created_at timestamptz default now()
);
*/

// ─── STYLES ──────────────────────────────────────────────────────────────
const css = `
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  :root {
    --bg: #0C0E14;
    --surface: #13161E;
    --surface2: #1A1E2A;
    --surface3: #222736;
    --border: #2A2F3E;
    --border2: #353B4E;
    --accent: #4F8EF7;
    --accent2: #6C63FF;
    --success: #10B981;
    --warning: #F59E0B;
    --danger: #EF4444;
    --text: #E8EAF0;
    --text2: #9AA0B4;
    --text3: #5C6378;
    --font: 'Plus Jakarta Sans', sans-serif;
    --mono: 'JetBrains Mono', monospace;
    --radius: 10px;
    --radius-lg: 16px;
    --shadow: 0 4px 24px rgba(0,0,0,0.4);
    --shadow-lg: 0 8px 40px rgba(0,0,0,0.5);
  }

  body { font-family: var(--font); background: var(--bg); color: var(--text); min-height: 100vh; }

  .app { display: flex; height: 100vh; overflow: hidden; }

  /* Sidebar */
  .sidebar {
    width: 240px; min-width: 240px; background: var(--surface);
    border-right: 1px solid var(--border); display: flex; flex-direction: column;
    padding: 0; overflow: hidden;
  }
  .sidebar-logo {
    padding: 20px 20px 16px; border-bottom: 1px solid var(--border);
    display: flex; align-items: center; gap: 10px;
  }
  .logo-icon {
    width: 34px; height: 34px; background: linear-gradient(135deg, var(--accent), var(--accent2));
    border-radius: 8px; display: flex; align-items: center; justify-content: center;
    font-size: 16px;
  }
  .logo-text { font-size: 14px; font-weight: 700; color: var(--text); letter-spacing: -0.3px; }
  .logo-sub { font-size: 10px; color: var(--text3); font-weight: 500; letter-spacing: 0.5px; text-transform: uppercase; }

  .sidebar-nav { flex: 1; padding: 12px 10px; overflow-y: auto; }
  .nav-section-label {
    font-size: 9px; font-weight: 700; color: var(--text3); text-transform: uppercase;
    letter-spacing: 1px; padding: 8px 10px 4px;
  }
  .nav-item {
    display: flex; align-items: center; gap: 10px; padding: 9px 12px;
    border-radius: 8px; cursor: pointer; transition: all 0.15s; margin-bottom: 1px;
    font-size: 13px; font-weight: 500; color: var(--text2);
    border: none; background: none; width: 100%; text-align: left;
  }
  .nav-item:hover { background: var(--surface2); color: var(--text); }
  .nav-item.active { background: rgba(79,142,247,0.12); color: var(--accent); }
  .nav-item .icon { font-size: 15px; width: 18px; text-align: center; flex-shrink: 0; }
  .nav-badge {
    margin-left: auto; background: var(--accent); color: white; border-radius: 10px;
    padding: 1px 6px; font-size: 10px; font-weight: 700;
  }

  .sidebar-footer {
    padding: 12px 10px; border-top: 1px solid var(--border);
  }
  .user-card {
    display: flex; align-items: center; gap: 10px; padding: 8px 10px;
    border-radius: 8px; cursor: pointer;
  }
  .user-avatar {
    width: 30px; height: 30px; border-radius: 50%;
    background: linear-gradient(135deg, #4F8EF7, #6C63FF);
    display: flex; align-items: center; justify-content: center;
    font-size: 11px; font-weight: 700; color: white; flex-shrink: 0;
  }
  .user-name { font-size: 12px; font-weight: 600; }
  .user-role { font-size: 10px; color: var(--text3); }

  /* Main */
  .main { flex: 1; display: flex; flex-direction: column; overflow: hidden; }

  .topbar {
    height: 56px; background: var(--surface); border-bottom: 1px solid var(--border);
    display: flex; align-items: center; padding: 0 24px; gap: 16px; flex-shrink: 0;
  }
  .page-title { font-size: 15px; font-weight: 700; }
  .page-sub { font-size: 12px; color: var(--text3); margin-top: 1px; }
  .topbar-right { margin-left: auto; display: flex; align-items: center; gap: 8px; }

  .btn {
    display: inline-flex; align-items: center; gap: 6px; padding: 7px 14px;
    border-radius: 8px; font-size: 12px; font-weight: 600; cursor: pointer;
    border: none; transition: all 0.15s; font-family: var(--font);
  }
  .btn-primary { background: var(--accent); color: white; }
  .btn-primary:hover { background: #3a7ce8; }
  .btn-secondary { background: var(--surface3); color: var(--text); border: 1px solid var(--border2); }
  .btn-secondary:hover { background: var(--border2); }
  .btn-success { background: var(--success); color: white; }
  .btn-danger { background: var(--danger); color: white; }
  .btn-ghost { background: transparent; color: var(--text2); }
  .btn-ghost:hover { background: var(--surface2); color: var(--text); }
  .btn-sm { padding: 5px 10px; font-size: 11px; border-radius: 6px; }

  .content { flex: 1; overflow-y: auto; padding: 24px; }

  /* Cards */
  .card {
    background: var(--surface); border: 1px solid var(--border);
    border-radius: var(--radius-lg); padding: 20px;
  }
  .card-header {
    display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px;
  }
  .card-title { font-size: 13px; font-weight: 700; }
  .card-sub { font-size: 11px; color: var(--text3); margin-top: 2px; }

  /* Stats */
  .stats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 20px; }
  .stat-card {
    background: var(--surface); border: 1px solid var(--border);
    border-radius: var(--radius-lg); padding: 16px 20px;
    position: relative; overflow: hidden;
  }
  .stat-card::before {
    content: ''; position: absolute; top: 0; left: 0; right: 0; height: 2px;
  }
  .stat-card.blue::before { background: linear-gradient(90deg, var(--accent), var(--accent2)); }
  .stat-card.green::before { background: var(--success); }
  .stat-card.yellow::before { background: var(--warning); }
  .stat-card.red::before { background: var(--danger); }
  .stat-num { font-size: 26px; font-weight: 800; letter-spacing: -1px; margin: 4px 0; }
  .stat-label { font-size: 11px; color: var(--text3); font-weight: 500; }
  .stat-icon { position: absolute; right: 16px; top: 16px; font-size: 20px; opacity: 0.2; }

  /* Table */
  .table-wrap { overflow-x: auto; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th {
    text-align: left; padding: 10px 14px; font-size: 10px; font-weight: 700;
    color: var(--text3); text-transform: uppercase; letter-spacing: 0.8px;
    border-bottom: 1px solid var(--border); white-space: nowrap;
  }
  td { padding: 12px 14px; border-bottom: 1px solid var(--border); vertical-align: middle; }
  tr:last-child td { border-bottom: none; }
  tr:hover td { background: var(--surface2); }

  /* Badge */
  .badge {
    display: inline-flex; align-items: center; gap: 4px;
    padding: 3px 9px; border-radius: 20px; font-size: 10px; font-weight: 700;
    text-transform: uppercase; letter-spacing: 0.5px;
  }
  .badge-available { background: rgba(16,185,129,0.15); color: var(--success); }
  .badge-assigned { background: rgba(79,142,247,0.15); color: var(--accent); }
  .badge-maintenance { background: rgba(245,158,11,0.15); color: var(--warning); }
  .badge-retired { background: rgba(239,68,68,0.15); color: var(--danger); }
  .badge-pending { background: rgba(245,158,11,0.15); color: var(--warning); }
  .badge-approved { background: rgba(16,185,129,0.15); color: var(--success); }
  .badge-draft { background: rgba(92,99,120,0.3); color: var(--text3); }
  .badge-active { background: rgba(16,185,129,0.15); color: var(--success); }

  .dot { width: 5px; height: 5px; border-radius: 50%; background: currentColor; }

  /* Avatar chip */
  .emp-chip {
    display: inline-flex; align-items: center; gap: 6px;
    background: var(--surface3); border-radius: 20px; padding: 3px 10px 3px 4px;
  }
  .emp-av {
    width: 20px; height: 20px; border-radius: 50%;
    background: linear-gradient(135deg, #4F8EF7, #6C63FF);
    display: flex; align-items: center; justify-content: center;
    font-size: 8px; font-weight: 700; color: white; flex-shrink: 0;
  }
  .emp-name { font-size: 11px; font-weight: 500; }

  /* Grid 2 col */
  .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
  .grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }

  /* Form */
  .form-group { margin-bottom: 16px; }
  .form-label { font-size: 11px; font-weight: 600; color: var(--text2); margin-bottom: 6px; display: block; }
  .form-input, .form-select, .form-textarea {
    width: 100%; padding: 9px 12px; background: var(--surface2);
    border: 1px solid var(--border2); border-radius: 8px; color: var(--text);
    font-size: 12px; font-family: var(--font); transition: border 0.15s;
    outline: none;
  }
  .form-input:focus, .form-select:focus, .form-textarea:focus {
    border-color: var(--accent); box-shadow: 0 0 0 3px rgba(79,142,247,0.12);
  }
  .form-textarea { resize: vertical; min-height: 80px; }
  .form-select option { background: var(--surface2); }

  /* Modal */
  .modal-overlay {
    position: fixed; inset: 0; background: rgba(0,0,0,0.7); z-index: 100;
    display: flex; align-items: center; justify-content: center; padding: 20px;
    backdrop-filter: blur(4px);
    animation: fadeIn 0.15s ease;
  }
  @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
  .modal {
    background: var(--surface); border: 1px solid var(--border2);
    border-radius: var(--radius-lg); width: 100%; max-height: 90vh;
    overflow-y: auto; box-shadow: var(--shadow-lg);
    animation: slideUp 0.2s ease;
  }
  @keyframes slideUp { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
  .modal-sm { max-width: 480px; }
  .modal-md { max-width: 640px; }
  .modal-lg { max-width: 820px; }
  .modal-xl { max-width: 960px; }
  .modal-header {
    display: flex; align-items: center; justify-content: space-between;
    padding: 20px 24px 0; margin-bottom: 20px;
  }
  .modal-title { font-size: 16px; font-weight: 800; }
  .modal-body { padding: 0 24px 20px; }
  .modal-footer {
    display: flex; align-items: center; justify-content: flex-end; gap: 8px;
    padding: 16px 24px; border-top: 1px solid var(--border);
  }
  .btn-close {
    width: 28px; height: 28px; border-radius: 6px; background: var(--surface3);
    border: none; cursor: pointer; display: flex; align-items: center; justify-content: center;
    color: var(--text2); font-size: 16px;
  }

  /* Search */
  .search-bar {
    display: flex; align-items: center; gap: 8px;
    background: var(--surface2); border: 1px solid var(--border);
    border-radius: 8px; padding: 7px 12px; flex: 1; max-width: 320px;
  }
  .search-bar input {
    background: none; border: none; outline: none; color: var(--text);
    font-size: 12px; font-family: var(--font); width: 100%;
  }

  /* Tab */
  .tabs { display: flex; gap: 2px; background: var(--surface2); border-radius: 10px; padding: 3px; margin-bottom: 20px; }
  .tab {
    padding: 7px 16px; border-radius: 7px; font-size: 12px; font-weight: 600;
    cursor: pointer; border: none; background: none; color: var(--text2);
    transition: all 0.15s; font-family: var(--font);
  }
  .tab.active { background: var(--surface); color: var(--text); box-shadow: 0 1px 4px rgba(0,0,0,0.3); }

  /* Asset card for employee view */
  .asset-mini-card {
    display: flex; align-items: center; gap: 12px;
    padding: 12px; background: var(--surface2); border-radius: 10px;
    border: 1px solid var(--border); margin-bottom: 8px;
  }
  .asset-icon-box {
    width: 36px; height: 36px; border-radius: 8px;
    background: linear-gradient(135deg, rgba(79,142,247,0.2), rgba(108,99,255,0.2));
    display: flex; align-items: center; justify-content: center; font-size: 16px; flex-shrink: 0;
  }
  .asset-mini-name { font-size: 12px; font-weight: 600; }
  .asset-mini-sub { font-size: 10px; color: var(--text3); margin-top: 1px; }

  /* Print receipt */
  .receipt {
    background: white; color: #1a1a2e; border-radius: 12px;
    padding: 32px; font-family: var(--font); max-width: 640px; margin: 0 auto;
  }
  .receipt-header { display: flex; justify-content: space-between; margin-bottom: 24px; }
  .receipt-title { font-size: 20px; font-weight: 800; color: #1a1a2e; }
  .receipt-id { font-size: 12px; color: #666; font-family: var(--mono); }
  .receipt-divider { border: none; border-top: 1px dashed #ddd; margin: 16px 0; }
  .receipt-table { width: 100%; border-collapse: collapse; font-size: 12px; }
  .receipt-table th { text-align: left; padding: 8px 12px; background: #f5f7fa; font-size: 10px; text-transform: uppercase; letter-spacing: 0.5px; }
  .receipt-table td { padding: 10px 12px; border-bottom: 1px solid #f0f0f0; }
  .receipt-footer { margin-top: 32px; display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }
  .receipt-sign { text-align: center; }
  .receipt-sign-line { border-top: 1px solid #333; padding-top: 8px; font-size: 11px; color: #666; margin-top: 40px; }
  .receipt-sign-title { font-weight: 700; font-size: 12px; }

  /* Tooltip-style info */
  .info-row { display: flex; gap: 8px; align-items: baseline; margin-bottom: 10px; }
  .info-label { font-size: 11px; color: var(--text3); min-width: 120px; }
  .info-value { font-size: 12px; font-weight: 500; }

  /* Asset category icons */
  .cat-laptop::before { content: '💻'; }
  .cat-monitor::before { content: '🖥️'; }
  .cat-mobile::before { content: '📱'; }
  .cat-peripheral::before { content: '⌨️'; }
  .cat-phone::before { content: '☎️'; }
  .cat-printer::before { content: '🖨️'; }
  .cat-other::before { content: '📦'; }

  .price { font-family: var(--mono); font-size: 11px; }

  /* Multi asset assignment tag list */
  .asset-tag {
    display: inline-flex; align-items: center; gap: 5px; background: var(--surface3);
    border: 1px solid var(--border2); border-radius: 6px; padding: 4px 8px;
    font-size: 11px; font-weight: 500; margin: 3px;
  }
  .asset-tag .remove { cursor: pointer; color: var(--danger); margin-left: 2px; font-size: 12px; }

  /* Flow steps */
  .flow-steps { display: flex; align-items: center; gap: 0; margin-bottom: 24px; }
  .flow-step {
    display: flex; align-items: center; gap: 8px; flex: 1;
  }
  .flow-dot {
    width: 28px; height: 28px; border-radius: 50%; border: 2px solid var(--border2);
    display: flex; align-items: center; justify-content: center;
    font-size: 11px; font-weight: 700; color: var(--text3); flex-shrink: 0;
  }
  .flow-dot.done { background: var(--success); border-color: var(--success); color: white; }
  .flow-dot.active { background: var(--accent); border-color: var(--accent); color: white; }
  .flow-line { flex: 1; height: 1px; background: var(--border); }
  .flow-label { font-size: 10px; color: var(--text3); margin-top: 4px; }

  @media print {
    .app { display: none; }
    .print-area { display: block !important; }
  }

  ::-webkit-scrollbar { width: 4px; height: 4px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: var(--border2); border-radius: 2px; }

  .empty-state { text-align: center; padding: 40px; color: var(--text3); }
  .empty-icon { font-size: 36px; margin-bottom: 12px; }
  .empty-text { font-size: 13px; font-weight: 600; }
  .empty-sub { font-size: 11px; margin-top: 4px; }

  .filter-bar { display: flex; align-items: center; gap: 8px; margin-bottom: 16px; flex-wrap: wrap; }
  .filter-btn {
    padding: 5px 12px; border-radius: 20px; font-size: 11px; font-weight: 600;
    cursor: pointer; border: 1px solid var(--border); background: none; color: var(--text2);
    transition: all 0.15s; font-family: var(--font);
  }
  .filter-btn.active { background: var(--accent); border-color: var(--accent); color: white; }

  .section-divider { border: none; border-top: 1px solid var(--border); margin: 20px 0; }
`;

// ─── HELPER FUNCTIONS ─────────────────────────────────────────────────────
const fmtPrice = (n) => n ? new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(n) : '-';
const fmtDate = (d) => d ? new Date(d).toLocaleDateString('vi-VN') : '-';
const getEmp = (id) => MOCK_EMPLOYEES.find(e => e.id === id);
const getAsset = (id) => MOCK_ASSETS.find(a => a.id === id);
const catIcon = (cat) => {
  const m = { Laptop: '💻', Monitor: '🖥️', Mobile: '📱', Peripheral: '⌨️', Phone: '☎️', Printer: '🖨️' };
  return m[cat] || '📦';
};

// ─── COMPONENTS ───────────────────────────────────────────────────────────

function Badge({ status }) {
  const map = {
    available: ['badge-available', 'Sẵn sàng'],
    assigned: ['badge-assigned', 'Đã cấp phát'],
    maintenance: ['badge-maintenance', 'Bảo trì'],
    retired: ['badge-retired', 'Thanh lý'],
    pending: ['badge-pending', 'Chờ duyệt'],
    approved: ['badge-approved', 'Đã duyệt'],
    draft: ['badge-draft', 'Nháp'],
    active: ['badge-active', 'Đang dùng'],
    rejected: ['badge-retired', 'Từ chối'],
  };
  const [cls, label] = map[status] || ['badge-draft', status];
  return <span className={`badge ${cls}`}><span className="dot" />{label}</span>;
}

function Modal({ title, size = 'md', onClose, children, footer }) {
  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className={`modal modal-${size}`}>
        <div className="modal-header">
          <div>
            <div className="modal-title">{title}</div>
          </div>
          <button className="btn-close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}

// ─── PRINT RECEIPT ────────────────────────────────────────────────────────
function PrintReceiptModal({ assignment, employee, assets, onClose }) {
  const now = new Date().toLocaleDateString('vi-VN');
  const receiptId = `BG-${Date.now().toString().slice(-6)}`;

  const handlePrint = () => {
    const printWin = window.open('', '_blank');
    const html = `<!DOCTYPE html>
<html><head><title>Phiếu Bàn Giao - ${receiptId}</title>
<style>
  body { font-family: 'Segoe UI', sans-serif; color: #1a1a1a; padding: 32px; max-width: 700px; margin: 0 auto; }
  h1 { font-size: 22px; font-weight: 800; text-align: center; margin-bottom: 4px; }
  .sub { text-align: center; font-size: 12px; color: #666; margin-bottom: 24px; }
  .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 20px; background: #f8f9fb; padding: 16px; border-radius: 8px; }
  .info-item label { font-size: 10px; text-transform: uppercase; color: #888; font-weight: 600; display: block; margin-bottom: 3px; }
  .info-item span { font-size: 13px; font-weight: 600; }
  table { width: 100%; border-collapse: collapse; }
  th { background: #f0f2f5; padding: 10px 12px; text-align: left; font-size: 10px; text-transform: uppercase; letter-spacing: 0.5px; color: #555; }
  td { padding: 12px; border-bottom: 1px solid #eee; font-size: 12px; }
  .mono { font-family: monospace; font-size: 11px; }
  .sign-area { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-top: 40px; }
  .sign-box { text-align: center; }
  .sign-title { font-weight: 700; font-size: 13px; margin-bottom: 4px; }
  .sign-note { font-size: 11px; color: #666; margin-bottom: 50px; }
  .sign-line { border-top: 1px solid #333; padding-top: 6px; font-size: 11px; color: #888; }
  hr { border: none; border-top: 1px dashed #ccc; margin: 20px 0; }
  .total-row td { font-weight: 700; background: #f8f9fb; }
  @media print { body { padding: 20px; } }
</style></head>
<body>
<h1>PHIẾU BÀN GIAO TÀI SẢN CNTT</h1>
<p class="sub">Số phiếu: ${receiptId} &nbsp;|&nbsp; Ngày: ${now}</p>
<div class="info-grid">
  <div class="info-item"><label>Người nhận</label><span>${employee.name}</span></div>
  <div class="info-item"><label>Phòng ban</label><span>${employee.department}</span></div>
  <div class="info-item"><label>Chức vụ</label><span>${employee.position}</span></div>
  <div class="info-item"><label>Email</label><span>${employee.email}</span></div>
  <div class="info-item"><label>Ngày bàn giao</label><span>${now}</span></div>
  <div class="info-item"><label>Người bàn giao</label><span>Phòng IT</span></div>
</div>
<hr>
<table>
  <thead><tr>
    <th>#</th><th>Tên thiết bị</th><th>Loại</th><th>Hãng / Model</th><th>Serial</th><th>Tình trạng</th><th>Giá trị</th>
  </tr></thead>
  <tbody>
  ${assets.map((a, i) => `<tr>
    <td>${i + 1}</td>
    <td><strong>${a.name}</strong></td>
    <td>${a.category}</td>
    <td>${a.brand} ${a.model}</td>
    <td class="mono">${a.serial}</td>
    <td>${a.condition === 'good' ? 'Tốt' : a.condition === 'fair' ? 'Khá' : 'Cũ'}</td>
    <td>${fmtPrice(a.purchase_price)}</td>
  </tr>`).join('')}
  <tr class="total-row">
    <td colspan="6" style="text-align:right">Tổng giá trị bàn giao:</td>
    <td><strong>${fmtPrice(assets.reduce((s, a) => s + (a.purchase_price || 0), 0))}</strong></td>
  </tr>
  </tbody>
</table>
<p style="font-size:11px;color:#888;margin-top:12px">* Người nhận có trách nhiệm bảo quản và sử dụng tài sản đúng mục đích. Khi có hỏng hóc cần thông báo ngay cho phòng IT.</p>
<div class="sign-area">
  <div class="sign-box">
    <p class="sign-title">Người giao</p>
    <p class="sign-note">(Ký, ghi rõ họ tên)</p>
    <div class="sign-line">Phòng IT</div>
  </div>
  <div class="sign-box">
    <p class="sign-title">Người nhận</p>
    <p class="sign-note">(Ký, ghi rõ họ tên)</p>
    <div class="sign-line">${employee.name}</div>
  </div>
</div>
</body></html>`;
    printWin.document.write(html);
    printWin.document.close();
    printWin.print();
  };

  return (
    <Modal title="Xem trước Phiếu Bàn Giao" size="lg" onClose={onClose}
      footer={<>
        <button className="btn btn-secondary" onClick={onClose}>Đóng</button>
        <button className="btn btn-primary" onClick={handlePrint}>🖨️ In phiếu</button>
      </>}>
      <div style={{ background: 'white', borderRadius: 12, padding: 28, color: '#1a1a1a' }}>
        <div style={{ textAlign: 'center', marginBottom: 20 }}>
          <div style={{ fontSize: 20, fontWeight: 800, color: '#1a1a2e' }}>PHIẾU BÀN GIAO TÀI SẢN CNTT</div>
          <div style={{ fontSize: 12, color: '#888', marginTop: 4 }}>Số: {receiptId} | Ngày: {now}</div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, background: '#f8f9fb', padding: 16, borderRadius: 8, marginBottom: 16 }}>
          {[['Người nhận', employee.name], ['Phòng ban', employee.department], ['Chức vụ', employee.position], ['Email', employee.email], ['Ngày bàn giao', now], ['Người bàn giao', 'Phòng IT']].map(([l, v]) => (
            <div key={l}><div style={{ fontSize: 10, textTransform: 'uppercase', color: '#888', fontWeight: 600, marginBottom: 3 }}>{l}</div><div style={{ fontSize: 13, fontWeight: 600 }}>{v}</div></div>
          ))}
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
          <thead><tr style={{ background: '#f0f2f5' }}>
            {['#', 'Thiết bị', 'Loại', 'Serial', 'Tình trạng', 'Giá trị'].map(h => (
              <th key={h} style={{ padding: '8px 10px', textAlign: 'left', fontSize: 10, textTransform: 'uppercase', color: '#555' }}>{h}</th>
            ))}
          </tr></thead>
          <tbody>
            {assets.map((a, i) => (
              <tr key={a.id}><td style={{ padding: '10px', borderBottom: '1px solid #eee' }}>{i + 1}</td><td style={{ padding: '10px', borderBottom: '1px solid #eee', fontWeight: 600 }}>{a.name}</td><td style={{ padding: '10px', borderBottom: '1px solid #eee' }}>{a.category}</td><td style={{ padding: '10px', borderBottom: '1px solid #eee', fontFamily: 'monospace', fontSize: 10 }}>{a.serial}</td><td style={{ padding: '10px', borderBottom: '1px solid #eee' }}>Tốt</td><td style={{ padding: '10px', borderBottom: '1px solid #eee', fontWeight: 600 }}>{fmtPrice(a.purchase_price)}</td></tr>
            ))}
            <tr><td colSpan={5} style={{ padding: '10px', textAlign: 'right', fontWeight: 700, background: '#f8f9fb' }}>Tổng giá trị:</td><td style={{ padding: '10px', fontWeight: 800, background: '#f8f9fb', color: '#1a56db' }}>{fmtPrice(assets.reduce((s, a) => s + (a.purchase_price || 0), 0))}</td></tr>
          </tbody>
        </table>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 40, marginTop: 32, textAlign: 'center' }}>
          {[['Người giao', 'Phòng IT'], ['Người nhận', employee.name]].map(([t, n]) => (
            <div key={t}><div style={{ fontWeight: 700, fontSize: 13 }}>{t}</div><div style={{ fontSize: 11, color: '#888', marginBottom: 40 }}>(Ký, ghi rõ họ tên)</div><div style={{ borderTop: '1px solid #333', paddingTop: 6, fontSize: 11, color: '#888' }}>{n}</div></div>
          ))}
        </div>
      </div>
    </Modal>
  );
}

// ─── ASSIGN MODAL ─────────────────────────────────────────────────────────
function AssignModal({ onClose, onSuccess }) {
  const [step, setStep] = useState(1);
  const [empId, setEmpId] = useState('');
  const [selectedAssets, setSelectedAssets] = useState([]);
  const [note, setNote] = useState('');
  const [showReceipt, setShowReceipt] = useState(false);

  const emp = getEmp(empId);
  const availableAssets = MOCK_ASSETS.filter(a => a.status === 'available');

  const toggleAsset = (id) => {
    setSelectedAssets(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const chosenAssets = selectedAssets.map(getAsset).filter(Boolean);

  if (showReceipt && emp) {
    return <PrintReceiptModal assignment={{}} employee={emp} assets={chosenAssets} onClose={() => { setShowReceipt(false); onClose(); }} />;
  }

  return (
    <Modal title="Cấp phát tài sản cho nhân sự" size="lg" onClose={onClose}
      footer={<>
        {step > 1 && <button className="btn btn-secondary" onClick={() => setStep(s => s - 1)}>← Quay lại</button>}
        <button className="btn btn-ghost" onClick={onClose}>Hủy</button>
        {step === 1 && <button className="btn btn-primary" disabled={!empId} onClick={() => setStep(2)}>Tiếp theo →</button>}
        {step === 2 && <button className="btn btn-primary" disabled={selectedAssets.length === 0} onClick={() => setStep(3)}>Tiếp theo →</button>}
        {step === 3 && <button className="btn btn-success" onClick={() => setShowReceipt(true)}>✅ Xác nhận & In phiếu</button>}
      </>}>

      {/* Steps */}
      <div className="flow-steps" style={{ marginBottom: 24 }}>
        {[['1', 'Chọn nhân sự'], ['2', 'Chọn tài sản'], ['3', 'Xác nhận']].map(([n, label], i) => (
          <div key={n} className="flow-step">
            {i > 0 && <div className="flow-line" style={{ background: step > i ? 'var(--success)' : undefined }} />}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <div className={`flow-dot ${step > Number(n) ? 'done' : step === Number(n) ? 'active' : ''}`}>{step > Number(n) ? '✓' : n}</div>
              <div className="flow-label">{label}</div>
            </div>
          </div>
        ))}
      </div>

      {step === 1 && (
        <div>
          <div className="form-group">
            <label className="form-label">Chọn nhân viên</label>
            <select className="form-select" value={empId} onChange={e => setEmpId(e.target.value)}>
              <option value="">-- Chọn nhân viên --</option>
              {MOCK_EMPLOYEES.map(e => <option key={e.id} value={e.id}>{e.name} — {e.department}</option>)}
            </select>
          </div>
          {emp && (
            <div style={{ background: 'var(--surface2)', borderRadius: 10, padding: 16, border: '1px solid var(--border2)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'linear-gradient(135deg,#4F8EF7,#6C63FF)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, color: 'white', fontSize: 14 }}>{emp.avatar}</div>
                <div>
                  <div style={{ fontWeight: 700 }}>{emp.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--text3)' }}>{emp.position} · {emp.department}</div>
                  <div style={{ fontSize: 11, color: 'var(--text3)' }}>{emp.email}</div>
                </div>
              </div>
              {/* Existing assets */}
              <div style={{ marginTop: 12 }}>
                <div style={{ fontSize: 11, color: 'var(--text3)', marginBottom: 6 }}>Tài sản đang sở hữu:</div>
                {MOCK_ASSETS.filter(a => a.assigned_to === emp.id).length === 0
                  ? <div style={{ fontSize: 11, color: 'var(--text3)', fontStyle: 'italic' }}>Chưa có tài sản nào</div>
                  : MOCK_ASSETS.filter(a => a.assigned_to === emp.id).map(a => (
                    <div key={a.id} className="asset-mini-card" style={{ marginBottom: 6 }}>
                      <div className="asset-icon-box">{catIcon(a.category)}</div>
                      <div><div className="asset-mini-name">{a.name}</div><div className="asset-mini-sub">{a.serial}</div></div>
                      <Badge status="assigned" />
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>
      )}

      {step === 2 && (
        <div>
          <div style={{ fontSize: 12, color: 'var(--text2)', marginBottom: 12 }}>Chọn một hoặc nhiều tài sản để cấp phát cho <strong>{emp?.name}</strong>:</div>
          {selectedAssets.length > 0 && (
            <div style={{ marginBottom: 12 }}>
              {chosenAssets.map(a => <span key={a.id} className="asset-tag">{catIcon(a.category)} {a.name} <span className="remove" onClick={() => toggleAsset(a.id)}>×</span></span>)}
            </div>
          )}
          <div style={{ maxHeight: 320, overflowY: 'auto' }}>
            {availableAssets.map(a => (
              <div key={a.id} onClick={() => toggleAsset(a.id)} style={{ cursor: 'pointer' }}>
                <div className="asset-mini-card" style={{ borderColor: selectedAssets.includes(a.id) ? 'var(--accent)' : undefined, background: selectedAssets.includes(a.id) ? 'rgba(79,142,247,0.08)' : undefined }}>
                  <div style={{ width: 18, height: 18, borderRadius: 4, border: `2px solid ${selectedAssets.includes(a.id) ? 'var(--accent)' : 'var(--border2)'}`, background: selectedAssets.includes(a.id) ? 'var(--accent)' : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    {selectedAssets.includes(a.id) && <span style={{ color: 'white', fontSize: 11 }}>✓</span>}
                  </div>
                  <div className="asset-icon-box">{catIcon(a.category)}</div>
                  <div style={{ flex: 1 }}>
                    <div className="asset-mini-name">{a.name}</div>
                    <div className="asset-mini-sub">{a.brand} · {a.serial}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div className="price" style={{ fontSize: 11 }}>{fmtPrice(a.purchase_price)}</div>
                    <Badge status="available" />
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="form-group" style={{ marginTop: 12 }}>
            <label className="form-label">Ghi chú</label>
            <textarea className="form-textarea" value={note} onChange={e => setNote(e.target.value)} placeholder="Lý do cấp phát, điều kiện đặc biệt..." />
          </div>
        </div>
      )}

      {step === 3 && emp && (
        <div>
          <div style={{ background: 'var(--surface2)', borderRadius: 10, padding: 16, marginBottom: 16 }}>
            <div style={{ fontSize: 11, color: 'var(--text3)', marginBottom: 8, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Nhân viên nhận</div>
            <div style={{ fontWeight: 700, fontSize: 14 }}>{emp.name}</div>
            <div style={{ fontSize: 12, color: 'var(--text3)' }}>{emp.position} · {emp.department}</div>
          </div>
          <div style={{ fontSize: 11, color: 'var(--text3)', marginBottom: 8, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Tài sản bàn giao ({chosenAssets.length} thiết bị)</div>
          {chosenAssets.map((a, i) => (
            <div key={a.id} className="asset-mini-card">
              <div style={{ width: 20, fontSize: 12, color: 'var(--text3)', fontWeight: 700 }}>{i + 1}</div>
              <div className="asset-icon-box">{catIcon(a.category)}</div>
              <div style={{ flex: 1 }}>
                <div className="asset-mini-name">{a.name}</div>
                <div className="asset-mini-sub">{a.serial}</div>
              </div>
              <div className="price">{fmtPrice(a.purchase_price)}</div>
            </div>
          ))}
          <div style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: 8, padding: '10px 14px', marginTop: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontWeight: 600, fontSize: 13 }}>Tổng giá trị bàn giao</div>
            <div style={{ fontWeight: 800, fontSize: 15, color: 'var(--success)' }}>{fmtPrice(chosenAssets.reduce((s, a) => s + (a.purchase_price || 0), 0))}</div>
          </div>
          {note && <div style={{ marginTop: 12, fontSize: 12, color: 'var(--text2)' }}><strong>Ghi chú:</strong> {note}</div>}
        </div>
      )}
    </Modal>
  );
}

// ─── PURCHASE REQUEST MODAL ───────────────────────────────────────────────
function PurchaseModal({ onClose }) {
  const [items, setItems] = useState([{ name: '', qty: 1, est_price: 0 }]);
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const addItem = () => setItems(prev => [...prev, { name: '', qty: 1, est_price: 0 }]);
  const updateItem = (i, k, v) => setItems(prev => prev.map((item, idx) => idx === i ? { ...item, [k]: v } : item));
  const removeItem = (i) => setItems(prev => prev.filter((_, idx) => idx !== i));
  const total = items.reduce((s, i) => s + (Number(i.qty) * Number(i.est_price)), 0);

  if (submitted) {
    return (
      <Modal title="" size="sm" onClose={onClose} footer={<button className="btn btn-primary" onClick={onClose}>Xong</button>}>
        <div style={{ textAlign: 'center', padding: '20px 0' }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>✅</div>
          <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 8 }}>Đã gửi yêu cầu!</div>
          <div style={{ fontSize: 13, color: 'var(--text2)' }}>Yêu cầu mua sắm đã được tạo và đang chờ phê duyệt.</div>
        </div>
      </Modal>
    );
  }

  return (
    <Modal title="Tạo yêu cầu mua thiết bị" size="lg" onClose={onClose}
      footer={<>
        <button className="btn btn-ghost" onClick={onClose}>Hủy</button>
        <button className="btn btn-secondary" onClick={() => setSubmitted(true)}>Lưu nháp</button>
        <button className="btn btn-primary" disabled={!title || items.every(i => !i.name)} onClick={() => setSubmitted(true)}>📤 Gửi yêu cầu</button>
      </>}>
      <div className="form-group">
        <label className="form-label">Tiêu đề yêu cầu *</label>
        <input className="form-input" value={title} onChange={e => setTitle(e.target.value)} placeholder="VD: Mua laptop cho team QA Q2/2025" />
      </div>
      <div style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <label className="form-label" style={{ margin: 0 }}>Danh sách thiết bị</label>
          <button className="btn btn-sm btn-secondary" onClick={addItem}>+ Thêm dòng</button>
        </div>
        {items.map((item, i) => (
          <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr 60px 140px 28px', gap: 8, marginBottom: 8, alignItems: 'center' }}>
            <input className="form-input" value={item.name} onChange={e => updateItem(i, 'name', e.target.value)} placeholder="Tên thiết bị / model" />
            <input className="form-input" type="number" value={item.qty} onChange={e => updateItem(i, 'qty', e.target.value)} min={1} style={{ textAlign: 'center' }} />
            <input className="form-input" type="number" value={item.est_price} onChange={e => updateItem(i, 'est_price', e.target.value)} placeholder="Giá ước tính" />
            <button className="btn btn-sm" onClick={() => removeItem(i)} style={{ padding: '5px 8px', color: 'var(--danger)', background: 'rgba(239,68,68,0.1)' }}>×</button>
          </div>
        ))}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 60px 140px 28px', gap: 8, fontSize: 10, color: 'var(--text3)', padding: '0 2px' }}>
          <span>Tên thiết bị</span><span style={{ textAlign: 'center' }}>SL</span><span>Đơn giá (VNĐ)</span><span></span>
        </div>
      </div>
      {total > 0 && (
        <div style={{ background: 'var(--surface2)', borderRadius: 8, padding: '10px 14px', marginBottom: 12, display: 'flex', justifyContent: 'space-between', border: '1px solid var(--border)' }}>
          <span style={{ fontSize: 12, color: 'var(--text2)' }}>Tổng dự kiến</span>
          <span style={{ fontWeight: 700, fontFamily: 'var(--mono)', fontSize: 13 }}>{fmtPrice(total)}</span>
        </div>
      )}
      <div className="form-group">
        <label className="form-label">Lý do / Ghi chú</label>
        <textarea className="form-textarea" value={note} onChange={e => setNote(e.target.value)} placeholder="Mô tả lý do mua, ưu tiên, yêu cầu kỹ thuật..." />
      </div>
    </Modal>
  );
}

// ─── ASSET DETAIL MODAL ───────────────────────────────────────────────────
function AssetDetailModal({ asset, onClose }) {
  const emp = asset.assigned_to ? getEmp(asset.assigned_to) : null;
  const history = MOCK_ASSIGNMENTS.filter(a => a.asset_id === asset.id);

  return (
    <Modal title={asset.name} size="md" onClose={onClose}
      footer={<button className="btn btn-secondary" onClick={onClose}>Đóng</button>}>
      <div style={{ display: 'flex', gap: 16, marginBottom: 20 }}>
        <div style={{ width: 64, height: 64, borderRadius: 12, background: 'linear-gradient(135deg,rgba(79,142,247,0.15),rgba(108,99,255,0.15))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32, flexShrink: 0 }}>{catIcon(asset.category)}</div>
        <div>
          <div style={{ fontSize: 16, fontWeight: 800 }}>{asset.name}</div>
          <div style={{ fontSize: 12, color: 'var(--text2)', marginTop: 2 }}>{asset.brand} · {asset.model}</div>
          <div style={{ marginTop: 6 }}><Badge status={asset.status} /></div>
        </div>
      </div>
      <hr className="section-divider" />
      {[
        ['ID Tài sản', asset.id],
        ['Danh mục', asset.category],
        ['Serial Number', asset.serial],
        ['Ngày mua', fmtDate(asset.purchase_date)],
        ['Giá mua', fmtPrice(asset.purchase_price)],
        ['Bảo hành đến', fmtDate(asset.warranty_expiry)],
        ['Tình trạng', asset.condition === 'good' ? 'Tốt' : 'Khá'],
      ].map(([l, v]) => (
        <div key={l} className="info-row">
          <span className="info-label">{l}</span>
          <span className="info-value" style={{ fontFamily: l === 'Serial Number' || l === 'ID Tài sản' ? 'var(--mono)' : undefined, fontSize: l === 'Serial Number' ? 11 : undefined }}>{v}</span>
        </div>
      ))}
      {emp && <>
        <hr className="section-divider" />
        <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text3)', marginBottom: 10 }}>Người đang sử dụng</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: 'var(--surface2)', borderRadius: 8, padding: 12, border: '1px solid var(--border)' }}>
          <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'linear-gradient(135deg,#4F8EF7,#6C63FF)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, color: 'white', fontSize: 12 }}>{emp.avatar}</div>
          <div><div style={{ fontWeight: 600, fontSize: 13 }}>{emp.name}</div><div style={{ fontSize: 11, color: 'var(--text3)' }}>{emp.position} · {emp.department}</div></div>
        </div>
      </>}
      {history.length > 0 && <>
        <hr className="section-divider" />
        <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text3)', marginBottom: 10 }}>Lịch sử bàn giao</div>
        {history.map(h => {
          const e = getEmp(h.employee_id);
          return <div key={h.id} className="info-row" style={{ alignItems: 'center' }}>
            <span className="info-label">{fmtDate(h.assigned_date)}</span>
            <span className="info-value">{e?.name} <Badge status={h.status} /></span>
          </div>;
        })}
      </>}
    </Modal>
  );
}

// ─── PAGES ────────────────────────────────────────────────────────────────

function DashboardPage({ onNavigate }) {
  const total = MOCK_ASSETS.length;
  const available = MOCK_ASSETS.filter(a => a.status === 'available').length;
  const assigned = MOCK_ASSETS.filter(a => a.status === 'assigned').length;
  const maintenance = MOCK_ASSETS.filter(a => a.status === 'maintenance').length;
  const pendingPR = MOCK_PURCHASE_REQUESTS.filter(p => p.status === 'pending').length;

  return (
    <div>
      <div className="stats-grid">
        <div className="stat-card blue"><div className="stat-icon">🖥️</div><div className="stat-label">Tổng tài sản</div><div className="stat-num">{total}</div></div>
        <div className="stat-card green"><div className="stat-icon">✅</div><div className="stat-label">Đang sử dụng</div><div className="stat-num">{assigned}</div></div>
        <div className="stat-card yellow"><div className="stat-icon">📦</div><div className="stat-label">Sẵn sàng cấp</div><div className="stat-num">{available}</div></div>
        <div className="stat-card red"><div className="stat-icon">🔧</div><div className="stat-label">Bảo trì</div><div className="stat-num">{maintenance}</div></div>
      </div>

      <div className="grid-2" style={{ gap: 16 }}>
        <div className="card">
          <div className="card-header">
            <div><div className="card-title">Tài sản gần đây</div><div className="card-sub">Cập nhật mới nhất</div></div>
            <button className="btn btn-sm btn-ghost" onClick={() => onNavigate('assets')}>Xem tất cả</button>
          </div>
          {MOCK_ASSETS.slice(0, 4).map(a => (
            <div key={a.id} className="asset-mini-card">
              <div className="asset-icon-box">{catIcon(a.category)}</div>
              <div style={{ flex: 1 }}>
                <div className="asset-mini-name">{a.name}</div>
                <div className="asset-mini-sub">{a.brand} · {a.serial?.slice(0, 12)}</div>
              </div>
              <Badge status={a.status} />
            </div>
          ))}
        </div>

        <div className="card">
          <div className="card-header">
            <div><div className="card-title">Yêu cầu mua sắm</div><div className="card-sub">{pendingPR} đang chờ duyệt</div></div>
            <button className="btn btn-sm btn-ghost" onClick={() => onNavigate('purchase')}>Xem tất cả</button>
          </div>
          {MOCK_PURCHASE_REQUESTS.map(pr => (
            <div key={pr.id} style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 12, fontWeight: 600 }}>{pr.title}</div>
                <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 2 }}>{fmtDate(pr.created_at)} · {fmtPrice(pr.total)}</div>
              </div>
              <Badge status={pr.status} />
            </div>
          ))}
        </div>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <div className="card-header">
          <div><div className="card-title">Nhân sự & Tài sản</div><div className="card-sub">Trạng thái cấp phát hiện tại</div></div>
          <button className="btn btn-sm btn-primary" onClick={() => onNavigate('assign')}>+ Cấp phát mới</button>
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Nhân viên</th><th>Phòng ban</th><th>Thiết bị đang dùng</th><th>Tổng giá trị</th></tr></thead>
            <tbody>
              {MOCK_EMPLOYEES.slice(0, 4).map(e => {
                const empAssets = MOCK_ASSETS.filter(a => a.assigned_to === e.id);
                const totalVal = empAssets.reduce((s, a) => s + (a.purchase_price || 0), 0);
                return (
                  <tr key={e.id}>
                    <td><div className="emp-chip"><div className="emp-av">{e.avatar}</div><span className="emp-name">{e.name}</span></div></td>
                    <td style={{ color: 'var(--text2)', fontSize: 12 }}>{e.department}</td>
                    <td>
                      {empAssets.length === 0
                        ? <span style={{ color: 'var(--text3)', fontSize: 11 }}>Chưa có</span>
                        : empAssets.map(a => <span key={a.id} className="asset-tag">{catIcon(a.category)} {a.name}</span>)}
                    </td>
                    <td className="price">{totalVal > 0 ? fmtPrice(totalVal) : '-'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function AssetsPage() {
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [showDetail, setShowDetail] = useState(null);

  const filtered = MOCK_ASSETS.filter(a =>
    (filter === 'all' || a.status === filter) &&
    (a.name.toLowerCase().includes(search.toLowerCase()) || a.serial?.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div>
      <div className="filter-bar">
        {[['all', 'Tất cả'], ['available', 'Sẵn sàng'], ['assigned', 'Đã cấp phát'], ['maintenance', 'Bảo trì']].map(([v, l]) => (
          <button key={v} className={`filter-btn ${filter === v ? 'active' : ''}`} onClick={() => setFilter(v)}>{l}</button>
        ))}
        <div style={{ marginLeft: 'auto' }}>
          <div className="search-bar">
            <span style={{ color: 'var(--text3)' }}>🔍</span>
            <input placeholder="Tìm theo tên, serial..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
        </div>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead><tr><th>Thiết bị</th><th>Loại</th><th>Serial</th><th>Ngày mua</th><th>Giá trị</th><th>Trạng thái</th><th>Người dùng</th><th></th></tr></thead>
            <tbody>
              {filtered.map(a => {
                const emp = a.assigned_to ? getEmp(a.assigned_to) : null;
                return (
                  <tr key={a.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{ width: 28, height: 28, borderRadius: 6, background: 'var(--surface3)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13 }}>{catIcon(a.category)}</div>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: 12 }}>{a.name}</div>
                          <div style={{ fontSize: 10, color: 'var(--text3)' }}>{a.brand}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ color: 'var(--text2)', fontSize: 11 }}>{a.category}</td>
                    <td><span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--text2)' }}>{a.serial}</span></td>
                    <td style={{ fontSize: 11, color: 'var(--text2)' }}>{fmtDate(a.purchase_date)}</td>
                    <td className="price">{fmtPrice(a.purchase_price)}</td>
                    <td><Badge status={a.status} /></td>
                    <td>{emp ? <div className="emp-chip"><div className="emp-av">{emp.avatar}</div><span className="emp-name">{emp.name}</span></div> : <span style={{ color: 'var(--text3)', fontSize: 11 }}>—</span>}</td>
                    <td><button className="btn btn-sm btn-ghost" onClick={() => setShowDetail(a)}>Chi tiết</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      {showDetail && <AssetDetailModal asset={showDetail} onClose={() => setShowDetail(null)} />}
    </div>
  );
}

function PurchasePage() {
  const [showCreate, setShowCreate] = useState(false);
  const [filter, setFilter] = useState('all');

  const filtered = MOCK_PURCHASE_REQUESTS.filter(p => filter === 'all' || p.status === filter);

  return (
    <div>
      <div className="filter-bar">
        {[['all', 'Tất cả'], ['draft', 'Nháp'], ['pending', 'Chờ duyệt'], ['approved', 'Đã duyệt']].map(([v, l]) => (
          <button key={v} className={`filter-btn ${filter === v ? 'active' : ''}`} onClick={() => setFilter(v)}>{l}</button>
        ))}
        <button className="btn btn-primary" style={{ marginLeft: 'auto' }} onClick={() => setShowCreate(true)}>+ Tạo yêu cầu mua</button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {filtered.map(pr => (
          <div key={pr.id} className="card" style={{ padding: '16px 20px' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16 }}>
              <div style={{ width: 40, height: 40, borderRadius: 10, background: 'linear-gradient(135deg,rgba(79,142,247,0.15),rgba(108,99,255,0.15))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, flexShrink: 0 }}>🛒</div>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <span style={{ fontWeight: 700, fontSize: 13 }}>{pr.title}</span>
                  <Badge status={pr.status} />
                  <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--text3)' }}>{pr.id}</span>
                </div>
                <div style={{ marginTop: 8, display: 'flex', gap: 16 }}>
                  <span style={{ fontSize: 11, color: 'var(--text3)' }}>📅 {fmtDate(pr.created_at)}</span>
                  <span style={{ fontSize: 11, color: 'var(--text3)' }}>👤 {pr.requester}</span>
                  <span style={{ fontSize: 11, color: 'var(--text2)', fontWeight: 600 }}>{fmtPrice(pr.total)}</span>
                </div>
                <div style={{ marginTop: 10, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {pr.items.map((item, i) => (
                    <span key={i} className="asset-tag">📦 {item.name} × {item.qty}</span>
                  ))}
                </div>
                {pr.note && <div style={{ marginTop: 8, fontSize: 11, color: 'var(--text2)', fontStyle: 'italic' }}>"{pr.note}"</div>}
              </div>
              <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
                {pr.status === 'pending' && <>
                  <button className="btn btn-sm btn-success">✓ Duyệt</button>
                  <button className="btn btn-sm" style={{ background: 'rgba(239,68,68,0.1)', color: 'var(--danger)' }}>✗ Từ chối</button>
                </>}
                {pr.status === 'draft' && <button className="btn btn-sm btn-primary">📤 Gửi duyệt</button>}
                {pr.status === 'approved' && <button className="btn btn-sm btn-secondary">🏷️ Nhập kho</button>}
              </div>
            </div>
          </div>
        ))}
      </div>

      {showCreate && <PurchaseModal onClose={() => setShowCreate(false)} />}
    </div>
  );
}

function AssignPage() {
  const [showAssign, setShowAssign] = useState(false);
  const [showReceipt, setShowReceipt] = useState(null);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <div></div>
        <button className="btn btn-primary" onClick={() => setShowAssign(true)}>+ Cấp phát tài sản</button>
      </div>

      <div className="card">
        <div className="card-header">
          <div><div className="card-title">Danh sách cấp phát</div><div className="card-sub">Theo nhân viên</div></div>
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Nhân viên</th><th>Phòng ban</th><th>Tài sản</th><th>Ngày cấp</th><th>Tổng giá trị</th><th></th></tr></thead>
            <tbody>
              {MOCK_EMPLOYEES.map(e => {
                const assets = MOCK_ASSETS.filter(a => a.assigned_to === e.id);
                if (assets.length === 0) return null;
                return (
                  <tr key={e.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'linear-gradient(135deg,#4F8EF7,#6C63FF)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, color: 'white', fontSize: 11 }}>{e.avatar}</div>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: 12 }}>{e.name}</div>
                          <div style={{ fontSize: 10, color: 'var(--text3)' }}>{e.position}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ fontSize: 11, color: 'var(--text2)' }}>{e.department}</td>
                    <td>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                        {assets.map(a => <span key={a.id} className="asset-tag">{catIcon(a.category)} {a.name}</span>)}
                      </div>
                    </td>
                    <td style={{ fontSize: 11, color: 'var(--text2)' }}>
                      {MOCK_ASSIGNMENTS.filter(as => as.employee_id === e.id).map(as => fmtDate(as.assigned_date))[0] || '-'}
                    </td>
                    <td className="price">{fmtPrice(assets.reduce((s, a) => s + (a.purchase_price || 0), 0))}</td>
                    <td>
                      <button className="btn btn-sm btn-secondary" onClick={() => setShowReceipt({ emp: e, assets })}>🖨️ In phiếu</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {showAssign && <AssignModal onClose={() => setShowAssign(false)} />}
      {showReceipt && <PrintReceiptModal employee={showReceipt.emp} assets={showReceipt.assets} assignment={{}} onClose={() => setShowReceipt(null)} />}
    </div>
  );
}

function EmployeePage() {
  const [selected, setSelected] = useState(null);
  const [showReceipt, setShowReceipt] = useState(null);

  return (
    <div>
      <div className="grid-2" style={{ gap: 16 }}>
        <div className="card" style={{ padding: 0 }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)' }}>
            <div className="card-title">Danh sách nhân sự</div>
            <div className="card-sub">{MOCK_EMPLOYEES.length} nhân viên</div>
          </div>
          {MOCK_EMPLOYEES.map(e => {
            const assets = MOCK_ASSETS.filter(a => a.assigned_to === e.id);
            return (
              <div key={e.id} onClick={() => setSelected(e)} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 20px', cursor: 'pointer', borderBottom: '1px solid var(--border)', background: selected?.id === e.id ? 'rgba(79,142,247,0.06)' : undefined, borderLeft: selected?.id === e.id ? '2px solid var(--accent)' : '2px solid transparent' }}>
                <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'linear-gradient(135deg,#4F8EF7,#6C63FF)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, color: 'white', fontSize: 12, flexShrink: 0 }}>{e.avatar}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 12 }}>{e.name}</div>
                  <div style={{ fontSize: 10, color: 'var(--text3)' }}>{e.department} · {e.position}</div>
                </div>
                <div style={{ background: 'var(--surface3)', borderRadius: 12, padding: '2px 8px', fontSize: 11, fontWeight: 600 }}>{assets.length} thiết bị</div>
              </div>
            );
          })}
        </div>

        <div>
          {selected ? (
            <div className="card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
                <div style={{ width: 50, height: 50, borderRadius: '50%', background: 'linear-gradient(135deg,#4F8EF7,#6C63FF)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, color: 'white', fontSize: 15 }}>{selected.avatar}</div>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 15 }}>{selected.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--text2)' }}>{selected.position} · {selected.department}</div>
                  <div style={{ fontSize: 11, color: 'var(--text3)' }}>{selected.email}</div>
                </div>
              </div>
              <hr className="section-divider" />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text3)' }}>Tài sản đang sở hữu</div>
                {MOCK_ASSETS.filter(a => a.assigned_to === selected.id).length > 0 && (
                  <button className="btn btn-sm btn-secondary" onClick={() => setShowReceipt({ emp: selected, assets: MOCK_ASSETS.filter(a => a.assigned_to === selected.id) })}>🖨️ In phiếu</button>
                )}
              </div>
              {MOCK_ASSETS.filter(a => a.assigned_to === selected.id).length === 0 ? (
                <div className="empty-state"><div className="empty-icon">📦</div><div className="empty-text">Chưa có tài sản</div><div className="empty-sub">Nhân viên này chưa được cấp phát thiết bị nào</div></div>
              ) : (
                MOCK_ASSETS.filter(a => a.assigned_to === selected.id).map(a => (
                  <div key={a.id} className="asset-mini-card">
                    <div className="asset-icon-box">{catIcon(a.category)}</div>
                    <div style={{ flex: 1 }}>
                      <div className="asset-mini-name">{a.name}</div>
                      <div className="asset-mini-sub">{a.brand} · {a.model}</div>
                      <div className="asset-mini-sub">{a.serial}</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div className="price" style={{ marginBottom: 4 }}>{fmtPrice(a.purchase_price)}</div>
                      <Badge status="assigned" />
                    </div>
                  </div>
                ))
              )}
              <hr className="section-divider" />
              <div style={{ display: 'flex', justify: 'space-between', fontSize: 12 }}>
                <span style={{ color: 'var(--text2)' }}>Tổng giá trị tài sản</span>
                <span style={{ fontWeight: 800, fontFamily: 'var(--mono)', marginLeft: 'auto' }}>
                  {fmtPrice(MOCK_ASSETS.filter(a => a.assigned_to === selected.id).reduce((s, a) => s + (a.purchase_price || 0), 0))}
                </span>
              </div>
            </div>
          ) : (
            <div className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 300 }}>
              <div className="empty-state"><div className="empty-icon">👤</div><div className="empty-text">Chọn nhân viên</div><div className="empty-sub">Click vào một nhân viên để xem chi tiết tài sản</div></div>
            </div>
          )}
        </div>
      </div>

      {showReceipt && <PrintReceiptModal employee={showReceipt.emp} assets={showReceipt.assets} assignment={{}} onClose={() => setShowReceipt(null)} />}
    </div>
  );
}

// ─── SCHEMA PAGE ─────────────────────────────────────────────────────────
function SchemaPage() {
  const schema = `-- SUPABASE SCHEMA: IT Asset Management
-- Run this in Supabase SQL Editor

create table employees (
  id text primary key default 'EMP' || lpad(nextval('emp_seq')::text, 4, '0'),
  name text not null,
  department text,
  position text,
  email text unique,
  avatar text,
  active boolean default true,
  created_at timestamptz default now()
);

create table assets (
  id text primary key default 'A' || lpad(nextval('asset_seq')::text, 4, '0'),
  name text not null,
  category text,            -- Laptop | Monitor | Mobile | Peripheral | Phone | Printer
  brand text,
  model text,
  serial text unique,
  purchase_date date,
  purchase_price numeric,
  purchase_request_id text references purchase_requests(id),
  status text default 'available',  -- available | assigned | maintenance | retired
  assigned_to text references employees(id),
  condition text default 'good',    -- good | fair | poor
  warranty_expiry date,
  note text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table purchase_requests (
  id text primary key default 'PR' || lpad(nextval('pr_seq')::text, 4, '0'),
  title text not null,
  requester text,
  department text,
  items jsonb,              -- [{name, qty, est_price, spec}]
  status text default 'draft',  -- draft | pending | approved | rejected | purchased
  total numeric,
  note text,
  created_at timestamptz default now(),
  approved_at timestamptz,
  approved_by text references employees(id),
  purchased_at timestamptz
);

create table assignments (
  id text primary key default 'AS' || lpad(nextval('as_seq')::text, 4, '0'),
  asset_id text not null references assets(id),
  employee_id text not null references employees(id),
  assigned_date date default current_date,
  assigned_by text,
  note text,
  status text default 'active',    -- active | returned
  return_date date,
  return_note text,
  created_at timestamptz default now()
);

-- Row Level Security
alter table assets enable row level security;
alter table assignments enable row level security;
alter table purchase_requests enable row level security;

-- Indexes
create index on assets(status);
create index on assets(assigned_to);
create index on assignments(employee_id);
create index on assignments(asset_id);`;

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <div><div className="card-title">Supabase Database Schema</div><div className="card-sub">Copy và chạy trong Supabase SQL Editor</div></div>
          <button className="btn btn-sm btn-secondary" onClick={() => navigator.clipboard.writeText(schema)}>📋 Copy</button>
        </div>
        <pre style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--text2)', background: 'var(--surface2)', padding: 16, borderRadius: 8, overflowX: 'auto', lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>
          {schema}
        </pre>
      </div>
    </div>
  );
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────
export default function App() {
  const [page, setPage] = useState('dashboard');
  const [showAssign, setShowAssign] = useState(false);

  const pages = {
    dashboard: { label: 'Dashboard', icon: '⬛', title: 'Dashboard', sub: 'Tổng quan hệ thống quản lý tài sản IT' },
    assets: { label: 'Tài sản', icon: '💻', title: 'Quản lý Tài sản', sub: 'Danh sách toàn bộ thiết bị CNTT' },
    purchase: { label: 'Mua sắm', icon: '🛒', title: 'Yêu cầu Mua sắm', sub: 'IT tạo và quản lý yêu cầu mua thiết bị', badge: MOCK_PURCHASE_REQUESTS.filter(p => p.status === 'pending').length },
    assign: { label: 'Cấp phát', icon: '📋', title: 'Cấp phát Tài sản', sub: 'Bàn giao thiết bị cho nhân sự' },
    employees: { label: 'Nhân sự', icon: '👥', title: 'Nhân sự & Tài sản', sub: 'Xem tài sản theo từng nhân viên' },
    schema: { label: 'DB Schema', icon: '🗄️', title: 'Supabase Schema', sub: 'Cấu trúc cơ sở dữ liệu' },
  };

  const current = pages[page];

  return (
    <>
      <style>{css}</style>
      <div className="app">
        {/* Sidebar */}
        <div className="sidebar">
          <div className="sidebar-logo">
            <div className="logo-icon">⚙️</div>
            <div>
              <div className="logo-text">IT Asset Hub</div>
              <div className="logo-sub">v2.0 · Supabase</div>
            </div>
          </div>
          <nav className="sidebar-nav">
            <div className="nav-section-label">Tổng quan</div>
            {['dashboard'].map(k => (
              <button key={k} className={`nav-item ${page === k ? 'active' : ''}`} onClick={() => setPage(k)}>
                <span className="icon">{pages[k].icon}</span>{pages[k].label}
              </button>
            ))}
            <div className="nav-section-label" style={{ marginTop: 8 }}>Quản lý</div>
            {['assets', 'purchase', 'assign', 'employees'].map(k => (
              <button key={k} className={`nav-item ${page === k ? 'active' : ''}`} onClick={() => setPage(k)}>
                <span className="icon">{pages[k].icon}</span>{pages[k].label}
                {pages[k].badge > 0 && <span className="nav-badge">{pages[k].badge}</span>}
              </button>
            ))}
            <div className="nav-section-label" style={{ marginTop: 8 }}>Hệ thống</div>
            {['schema'].map(k => (
              <button key={k} className={`nav-item ${page === k ? 'active' : ''}`} onClick={() => setPage(k)}>
                <span className="icon">{pages[k].icon}</span>{pages[k].label}
              </button>
            ))}
          </nav>
          <div className="sidebar-footer">
            <div className="user-card">
              <div className="user-avatar">IT</div>
              <div><div className="user-name">IT Department</div><div className="user-role">Admin</div></div>
            </div>
          </div>
        </div>

        {/* Main */}
        <div className="main">
          <div className="topbar">
            <div>
              <div className="page-title">{current.title}</div>
              <div className="page-sub">{current.sub}</div>
            </div>
            <div className="topbar-right">
              {page !== 'assign' && <button className="btn btn-primary" onClick={() => setShowAssign(true)}>+ Cấp phát</button>}
            </div>
          </div>
          <div className="content">
            {page === 'dashboard' && <DashboardPage onNavigate={setPage} />}
            {page === 'assets' && <AssetsPage />}
            {page === 'purchase' && <PurchasePage />}
            {page === 'assign' && <AssignPage />}
            {page === 'employees' && <EmployeePage />}
            {page === 'schema' && <SchemaPage />}
          </div>
        </div>
      </div>

      {showAssign && <AssignModal onClose={() => setShowAssign(false)} />}
    </>
  );
}
