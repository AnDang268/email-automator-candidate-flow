-- =========================================================
-- Schema Supabase cho BSC / KPI báo cáo quý
-- Chạy trong Supabase SQL Editor. An toàn để chạy lại (IF NOT EXISTS).
-- =========================================================

-- 1. Phòng ban / cấp báo cáo (mỗi sheet BSC gốc = 1 department, "CTY" là cấp công ty)
create table if not exists departments (
  id           uuid primary key default gen_random_uuid(),
  code         text unique not null,          -- vd 'CTY', 'IT', 'SALES', 'KETOAN'
  name         text not null,                 -- vd 'Công ty', 'Phòng IT'
  created_at   timestamptz default now()
);

-- 2. Viễn cảnh BSC (cố định 4 giá trị, để giữ đúng thứ tự hiển thị)
create table if not exists bsc_perspectives (
  id           smallint primary key,
  name         text not null,
  sort_order   smallint not null
);

insert into bsc_perspectives (id, name, sort_order) values
  (1, 'Tài chính', 1),
  (2, 'Khách hàng', 2),
  (3, 'Quy trình nội bộ', 3),
  (4, 'Học hỏi & Phát triển', 4)
on conflict (id) do nothing;

-- 3. Khung KPI (định nghĩa 1 lần/năm, không chứa số liệu thực tế)
create table if not exists kpis (
  id              uuid primary key default gen_random_uuid(),
  department_id   uuid references departments(id) on delete cascade,
  perspective_id  smallint references bsc_perspectives(id),
  stt             int,                        -- số thứ tự trong sheet gốc
  objective       text not null,              -- Mục tiêu cụ thể
  kpi_name        text not null,              -- Tên KPI
  formula         text,                       -- Công thức đo
  unit            text,                       -- ĐVT: %, Tỷ đồng, Số lượng, Ứng dụng...
  weight          numeric(4,3) not null default 0,   -- Tỷ trọng, 0-1
  direction       text not null default 'higher_better'
                    check (direction in ('higher_better','lower_better','binary')),
  target_year     numeric,
  target_q1       numeric,
  target_q2       numeric,
  target_q3       numeric,
  target_q4       numeric,
  responsible     text,                       -- Trách nhiệm
  note            text,                       -- Ghi chú
  year            int not null default extract(year from now()),
  created_at      timestamptz default now()
);

-- 4. Kết quả thực tế theo quý (nhập tay / import từ web form / API)
create table if not exists kpi_actuals (
  id            uuid primary key default gen_random_uuid(),
  kpi_id        uuid references kpis(id) on delete cascade,
  period        text not null check (period in ('Q1','Q2','Q3','Q4','YEAR')),
  year          int not null,
  actual_value  numeric,
  comment       text,
  updated_by    text,
  updated_at    timestamptz default now(),
  unique (kpi_id, period, year)
);

-- 5. View tính % hoàn thành + điểm quy đổi theo tỷ trọng cho từng KPI/kỳ
create or replace view v_kpi_scorecard as
select
  k.id                as kpi_id,
  d.code              as department_code,
  d.name              as department_name,
  p.name              as perspective_name,
  p.sort_order,
  k.objective,
  k.kpi_name,
  k.unit,
  k.weight,
  k.direction,
  a.period,
  a.year,
  case a.period
    when 'Q1' then k.target_q1
    when 'Q2' then k.target_q2
    when 'Q3' then k.target_q3
    when 'Q4' then k.target_q4
    when 'YEAR' then k.target_year
  end as target_value,
  a.actual_value,
  case
    when a.actual_value is null then null
    when (case a.period
            when 'Q1' then k.target_q1 when 'Q2' then k.target_q2
            when 'Q3' then k.target_q3 when 'Q4' then k.target_q4
            when 'YEAR' then k.target_year end) is null then null
    when k.direction = 'lower_better' and a.actual_value != 0 then
      round( (case a.period when 'Q1' then k.target_q1 when 'Q2' then k.target_q2
              when 'Q3' then k.target_q3 when 'Q4' then k.target_q4
              when 'YEAR' then k.target_year end) / a.actual_value * 100, 1)
    when k.direction = 'binary' then
      case when a.actual_value >= (case a.period when 'Q1' then k.target_q1 when 'Q2' then k.target_q2
              when 'Q3' then k.target_q3 when 'Q4' then k.target_q4
              when 'YEAR' then k.target_year end) then 100 else 0 end
    else
      round( a.actual_value / nullif((case a.period when 'Q1' then k.target_q1 when 'Q2' then k.target_q2
              when 'Q3' then k.target_q3 when 'Q4' then k.target_q4
              when 'YEAR' then k.target_year end),0) * 100, 1)
  end as pct_completion,
  a.comment
from kpis k
join departments d on d.id = k.department_id
join bsc_perspectives p on p.id = k.perspective_id
left join kpi_actuals a on a.kpi_id = k.id;

-- Điểm quy đổi = pct_completion (cap 100) * weight -- tính ở tầng ứng dụng/BI
-- vì cách cap/không cap có thể khác nhau theo yêu cầu ban giám đốc.

-- =========================================================
-- Ví dụ insert nhanh (đối chiếu ví dụ IT trong bsc_data_model.md)
-- =========================================================
-- insert into departments (code, name) values ('IT', 'Phòng IT');
-- insert into kpis (department_id, perspective_id, stt, objective, kpi_name, unit,
--   weight, direction, target_year, responsible)
-- select id, 1, 1, 'Kiểm soát hiệu quả chi phí IT', 'Chi phí ngoài ngân sách IT', '%',
--   0.05, 'lower_better', 0.05, 'IT'
-- from departments where code = 'IT';
