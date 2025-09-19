-- ============================================================================
-- INSERT ADDITIONAL POSITIONS DATA
-- ============================================================================
-- Run this AFTER creating the main tables from 20250919120000_create_positions_ascii.sql

-- Insert additional positions based on the provided list
INSERT INTO public.positions (
    position_code, position_name, description, department_id,
    hr_contact_id, status, priority, job_type
)
SELECT
    position_code,
    position_name,
    'Vi tri tuyen dung tai ' || position_name,
    CASE
        WHEN position_name LIKE '%Marketing%' OR position_name LIKE '%Content%' THEN 3 -- Sales Department
        WHEN position_name LIKE '%Ke toan%' THEN 2 -- HR Department (or create Accounting dept)
        WHEN position_name LIKE '%Cong nghe%' OR position_name LIKE '%QA%' OR position_name LIKE '%Ky thuat%' THEN 1 -- IT Department
        WHEN position_name LIKE '%Nhan su%' THEN 2 -- HR Department
        WHEN position_name LIKE '%Kinh doanh%' THEN 3 -- Sales Department
        ELSE 3 -- Default to Sales Department
    END as department_id,
    (SELECT id FROM public.company_contacts WHERE employee_code = 'HR001') as hr_contact_id,
    'active',
    2, -- Normal priority
    'full_time'
FROM (VALUES
    ('MARKETING_001', 'Content Marketing'),
    ('MARKETING_002', 'Marketing production'),
    ('MARKETING_003', 'NV Marketing'),
    ('ACCOUNTING_001', 'Ke toan'),
    ('ACCOUNTING_002', 'Ke toan thue'),
    ('ACCOUNTING_003', 'Ke toan tong hop'),
    ('PROCUREMENT_001', 'Nhan vien thu mua'),
    ('IT_002', 'NV Cong nghe'),
    ('WAREHOUSE_001', 'Thu kho'),
    ('LOGISTICS_001', 'NV Giao nhan'),
    ('WAREHOUSE_002', 'NV Kho'),
    ('DRIVER_001', 'NV Lai xe'),
    ('SALES_001', 'NV Kinh doanh (online)'),
    ('SALES_002', 'NV Kinh doanh'),
    ('SALES_003', 'NV Kinh doanh Ky thuat'),
    ('TECH_001', 'NV Ky thuat'),
    ('HR_002', 'NV Nhan su hanh chinh'),
    ('QA_001', 'NV QA'),
    ('SUPPORT_001', 'NV Tap vu'),
    ('PROCUREMENT_002', 'NV Thu mua')
) AS new_positions(position_code, position_name)
ON CONFLICT (position_code) DO NOTHING;

-- Update position descriptions with more detail
UPDATE public.positions SET
    description = CASE position_code
        WHEN 'MARKETING_001' THEN 'Tao noi dung marketing, quan ly social media, viet bai PR'
        WHEN 'MARKETING_002' THEN 'San xuat noi dung marketing, thiet ke quang cao, video marketing'
        WHEN 'MARKETING_003' THEN 'Thuc hien cac hoat dong marketing, ho tro team marketing'
        WHEN 'ACCOUNTING_001' THEN 'Xu ly cac giao dich ke toan hang ngay, bao cao tai chinh'
        WHEN 'ACCOUNTING_002' THEN 'Xu ly cac van de thue, khai bao thue, tuyet toan thue'
        WHEN 'ACCOUNTING_003' THEN 'Ke toan tong hop, lap bao cao tai chinh, quan ly so sach'
        WHEN 'PROCUREMENT_001' THEN 'Thu mua nguyen vat lieu, dam phan gia ca, quan ly nha cung cap'
        WHEN 'IT_002' THEN 'Phat trien va bao tri he thong cong nghe thong tin'
        WHEN 'WAREHOUSE_001' THEN 'Quan ly kho hang, kiem soat ton kho, xuat nhap kho'
        WHEN 'LOGISTICS_001' THEN 'Giao nhan hang hoa, lien he khach hang, xu ly don hang'
        WHEN 'WAREHOUSE_002' THEN 'Ho tro cong viec kho bai, sap xep hang hoa'
        WHEN 'DRIVER_001' THEN 'Lai xe giao hang, van chuyen hang hoa den khach hang'
        WHEN 'SALES_001' THEN 'Kinh doanh online, quan ly kenh ban hang truc tuyen'
        WHEN 'SALES_002' THEN 'Tim kiem khach hang moi, cham soc khach hang hien tai'
        WHEN 'SALES_003' THEN 'Tu van ky thuat cho khach hang, ho tro ban hang chuyen mon'
        WHEN 'TECH_001' THEN 'Ho tro ky thuat, sua chua, bao tri thiet bi'
        WHEN 'HR_002' THEN 'Quan ly nhan su, hanh chinh van phong, to chuc su kien'
        WHEN 'QA_001' THEN 'Kiem tra chat luong san pham, dam bao tieu chuan'
        WHEN 'SUPPORT_001' THEN 'Ho tro cac cong viec tap vu, ve sinh van phong'
        WHEN 'PROCUREMENT_002' THEN 'Thu mua thiet bi, vat tu van phong, ho tro procurement'
        ELSE description
    END
WHERE position_code IN (
    'MARKETING_001', 'MARKETING_002', 'MARKETING_003',
    'ACCOUNTING_001', 'ACCOUNTING_002', 'ACCOUNTING_003',
    'PROCUREMENT_001', 'IT_002', 'WAREHOUSE_001',
    'LOGISTICS_001', 'WAREHOUSE_002', 'DRIVER_001',
    'SALES_001', 'SALES_002', 'SALES_003',
    'TECH_001', 'HR_002', 'QA_001',
    'SUPPORT_001', 'PROCUREMENT_002'
);

-- Update salary ranges for different position types
UPDATE public.positions SET
    salary_range_min = CASE
        WHEN position_name LIKE '%Marketing%' OR position_name LIKE '%Content%' THEN 12000000
        WHEN position_name LIKE '%Ke toan%' THEN 10000000
        WHEN position_name LIKE '%Cong nghe%' OR position_name LIKE '%QA%' THEN 15000000
        WHEN position_name LIKE '%Kinh doanh%' THEN 8000000
        WHEN position_name LIKE '%Ky thuat%' THEN 12000000
        WHEN position_name LIKE '%Thu mua%' THEN 10000000
        WHEN position_name LIKE '%Lai xe%' THEN 7000000
        WHEN position_name LIKE '%Kho%' OR position_name LIKE '%Giao nhan%' THEN 6000000
        ELSE 6000000
    END,
    salary_range_max = CASE
        WHEN position_name LIKE '%Marketing%' OR position_name LIKE '%Content%' THEN 20000000
        WHEN position_name LIKE '%Ke toan%' THEN 18000000
        WHEN position_name LIKE '%Cong nghe%' OR position_name LIKE '%QA%' THEN 25000000
        WHEN position_name LIKE '%Kinh doanh%' THEN 15000000
        WHEN position_name LIKE '%Ky thuat%' THEN 20000000
        WHEN position_name LIKE '%Thu mua%' THEN 15000000
        WHEN position_name LIKE '%Lai xe%' THEN 10000000
        WHEN position_name LIKE '%Kho%' OR position_name LIKE '%Giao nhan%' THEN 9000000
        ELSE 9000000
    END
WHERE position_code LIKE 'MARKETING_%'
   OR position_code LIKE 'ACCOUNTING_%'
   OR position_code LIKE 'PROCUREMENT_%'
   OR position_code LIKE 'IT_002'
   OR position_code LIKE 'WAREHOUSE_%'
   OR position_code LIKE 'LOGISTICS_%'
   OR position_code LIKE 'DRIVER_%'
   OR position_code LIKE 'SALES_%'
   OR position_code LIKE 'TECH_%'
   OR position_code LIKE 'HR_002'
   OR position_code LIKE 'QA_%'
   OR position_code LIKE 'SUPPORT_%';

-- Set appropriate interviewer for each department
UPDATE public.positions SET
    interviewer_id = CASE
        WHEN department_id = 1 THEN (SELECT id FROM public.company_contacts WHERE employee_code = 'IT001') -- IT positions
        ELSE (SELECT id FROM public.company_contacts WHERE employee_code = 'HR001') -- Others interviewed by HR
    END
WHERE interviewer_id IS NULL;

-- Update work locations based on position type
UPDATE public.positions SET
    work_location = CASE
        WHEN position_name LIKE '%online%' THEN 'Van phong hoac remote'
        WHEN position_name LIKE '%Lai xe%' OR position_name LIKE '%Giao nhan%' THEN 'Van phong va di chuyen'
        WHEN position_name LIKE '%Kho%' THEN 'Khu vuc kho hang'
        ELSE 'Van phong cong ty'
    END,
    is_remote_allowed = CASE
        WHEN position_name LIKE '%online%' OR position_name LIKE '%Marketing%' OR position_name LIKE '%Content%' THEN true
        ELSE false
    END
WHERE position_code LIKE 'MARKETING_%'
   OR position_code LIKE 'ACCOUNTING_%'
   OR position_code LIKE 'PROCUREMENT_%'
   OR position_code LIKE 'IT_002'
   OR position_code LIKE 'WAREHOUSE_%'
   OR position_code LIKE 'LOGISTICS_%'
   OR position_code LIKE 'DRIVER_%'
   OR position_code LIKE 'SALES_%'
   OR position_code LIKE 'TECH_%'
   OR position_code LIKE 'HR_002'
   OR position_code LIKE 'QA_%'
   OR position_code LIKE 'SUPPORT_%';

-- Show all positions after insert
SELECT
    position_code,
    position_name,
    d.name as department_name,
    status,
    priority,
    salary_range_min,
    salary_range_max,
    work_location
FROM public.positions p
LEFT JOIN public.departments d ON p.department_id = d.id
ORDER BY p.department_id, p.position_name;