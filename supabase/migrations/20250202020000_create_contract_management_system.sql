-- ============================================================================
-- CONTRACT MANAGEMENT SYSTEM - INTEGRATED WITH ASSET MANAGEMENT
-- ============================================================================
-- This migration creates a comprehensive contract management system that
-- integrates with the asset management system for complete lifecycle tracking.

-- ============================================================================
-- 1. CONTRACT-RELATED ENUMS
-- ============================================================================

-- Contract types
CREATE TYPE contract_type_enum AS ENUM (
    'PROCUREMENT',        -- Hợp đồng mua sắm
    'MAINTENANCE',        -- Hợp đồng bảo trì
    'WARRANTY',           -- Hợp đồng bảo hành
    'SERVICE',            -- Hợp đồng dịch vụ
    'LEASING',            -- Hợp đồng thuê/leasing
    'SUPPORT',            -- Hợp đồng hỗ trợ kỹ thuật
    'INSURANCE',          -- Hợp đồng bảo hiểm
    'CONSULTING',         -- Hợp đồng tư vấn
    'OTHER'               -- Loại khác
);

-- Contract status
CREATE TYPE contract_status_enum AS ENUM (
    'DRAFT',              -- Bản nháp
    'REVIEW',             -- Đang xem xét
    'APPROVED',           -- Đã phê duyệt
    'SIGNED',             -- Đã ký
    'ACTIVE',             -- Đang hiệu lực
    'SUSPENDED',          -- Tạm ngưng
    'EXPIRED',            -- Hết hạn
    'TERMINATED',         -- Chấm dứt
    'CANCELLED'           -- Hủy bỏ
);

-- Payment terms
CREATE TYPE payment_terms_enum AS ENUM (
    'PREPAID',            -- Trả trước
    'NET_30',             -- Thanh toán trong 30 ngày
    'NET_60',             -- Thanh toán trong 60 ngày
    'MONTHLY',            -- Hàng tháng
    'QUARTERLY',          -- Hàng quý
    'ANNUALLY',           -- Hàng năm
    'ON_DELIVERY',        -- Khi giao hàng
    'MILESTONE_BASED',    -- Theo milestone
    'CUSTOM'              -- Tùy chỉnh
);

-- Contract priority
CREATE TYPE contract_priority_enum AS ENUM (
    'LOW',
    'MEDIUM',
    'HIGH',
    'CRITICAL'
);

-- ============================================================================
-- 2. MAIN CONTRACTS TABLE
-- ============================================================================

CREATE TABLE public.contracts (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    
    -- Contract Identification
    contract_number VARCHAR(50) UNIQUE NOT NULL,
    contract_title TEXT NOT NULL,
    contract_type contract_type_enum NOT NULL,
    category TEXT,                            -- Sub-category within type
    
    -- Parties Information
    company_name TEXT DEFAULT 'Kiến Thành Tín',
    counterparty_name TEXT NOT NULL,          -- Tên đối tác/nhà cung cấp
    counterparty_contact_person TEXT,
    counterparty_email TEXT,
    counterparty_phone TEXT,
    counterparty_address TEXT,
    counterparty_tax_code TEXT,
    
    -- Contract Details
    description TEXT,
    scope_of_work TEXT,                       -- Phạm vi công việc
    deliverables TEXT,                        -- Sản phẩm/dịch vụ cung cấp
    
    -- Financial Information
    contract_value DECIMAL(15,2),
    currency VARCHAR(3) DEFAULT 'VND',
    payment_terms payment_terms_enum DEFAULT 'NET_30',
    payment_schedule JSONB DEFAULT '[]',      -- [{"due_date": "2024-01-15", "amount": 1000000, "description": "First payment"}]
    
    -- Timeline
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    duration_months INTEGER GENERATED ALWAYS AS (
        EXTRACT(MONTH FROM (end_date - start_date)) + 
        EXTRACT(YEAR FROM (end_date - start_date)) * 12
    ) STORED,
    
    -- Renewal Information
    auto_renewal BOOLEAN DEFAULT false,
    renewal_period_months INTEGER,
    renewal_notice_days INTEGER DEFAULT 30,
    renewal_terms TEXT,
    
    -- Management Information
    department department_enum NOT NULL,
    responsible_person UUID REFERENCES public.profiles(id),
    contract_manager UUID REFERENCES public.profiles(id),
    budget_code TEXT,
    cost_center TEXT,
    
    -- Status & Workflow
    status contract_status_enum DEFAULT 'DRAFT',
    priority contract_priority_enum DEFAULT 'MEDIUM',
    approval_workflow JSONB DEFAULT '[]',     -- [{"step": 1, "approver": "manager", "status": "pending"}]
    
    -- Legal & Compliance
    legal_review_required BOOLEAN DEFAULT false,
    legal_reviewed_by UUID REFERENCES public.profiles(id),
    legal_review_date DATE,
    compliance_requirements TEXT[],
    risk_assessment TEXT,
    
    -- Performance Tracking
    performance_metrics JSONB DEFAULT '{}',   -- KPIs and targets
    sla_terms JSONB DEFAULT '{}',            -- Service Level Agreements
    penalty_clauses TEXT,
    bonus_clauses TEXT,
    
    -- Document Management
    contract_documents JSONB DEFAULT '[]',    -- URLs to contract files
    amendments JSONB DEFAULT '[]',            -- Contract amendments
    related_contracts UUID[],                 -- Related contract IDs
    
    -- Integration with Assets
    related_assets UUID[],                    -- Assets covered by this contract
    asset_categories TEXT[],                  -- Asset categories this contract covers
    
    -- Notifications & Alerts
    reminder_dates JSONB DEFAULT '[]',        -- Important reminder dates
    escalation_rules JSONB DEFAULT '{}',      -- Escalation rules for issues
    
    -- Financial Tracking
    total_paid DECIMAL(15,2) DEFAULT 0,
    outstanding_amount DECIMAL(15,2) DEFAULT 0,
    last_payment_date DATE,
    next_payment_due DATE,
    
    -- Metadata
    tags TEXT[],
    notes TEXT,
    external_contract_id TEXT,                -- ID in external systems
    
    -- Audit Trail
    created_by UUID REFERENCES public.profiles(id),
    updated_by UUID REFERENCES public.profiles(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- ============================================================================
-- 3. CONTRACT ASSETS RELATIONSHIP TABLE
-- ============================================================================

CREATE TABLE public.contract_assets (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    contract_id UUID REFERENCES public.contracts(id) ON DELETE CASCADE,
    asset_id UUID REFERENCES public.assets(id) ON DELETE CASCADE,
    
    -- Relationship details
    relationship_type TEXT NOT NULL,          -- PURCHASE, MAINTENANCE, WARRANTY, LEASING
    coverage_start_date DATE,
    coverage_end_date DATE,
    
    -- Service details
    service_level TEXT,                       -- Basic, Standard, Premium
    included_services TEXT[],                 -- List of included services
    excluded_services TEXT[],                 -- List of excluded services
    
    -- Financial
    allocated_amount DECIMAL(10,2),           -- Amount allocated for this asset
    usage_based_pricing BOOLEAN DEFAULT false,
    
    -- Terms specific to this asset
    specific_terms TEXT,
    sla_requirements JSONB DEFAULT '{}',
    
    -- Status
    is_active BOOLEAN DEFAULT true,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    
    -- Ensure unique relationship per contract-asset-type
    UNIQUE(contract_id, asset_id, relationship_type)
);

-- ============================================================================
-- 4. CONTRACT PAYMENTS TRACKING
-- ============================================================================

CREATE TABLE public.contract_payments (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    contract_id UUID REFERENCES public.contracts(id) ON DELETE CASCADE,
    
    -- Payment Information
    payment_number INTEGER NOT NULL,          -- Sequential payment number
    invoice_number TEXT,
    invoice_date DATE,
    
    -- Amount Details
    amount_due DECIMAL(10,2) NOT NULL,
    amount_paid DECIMAL(10,2) DEFAULT 0,
    currency VARCHAR(3) DEFAULT 'VND',
    
    -- Timeline
    due_date DATE NOT NULL,
    paid_date DATE,
    
    -- Payment Details
    payment_method TEXT,                      -- BANK_TRANSFER, CASH, CHECK, CREDIT_CARD
    payment_reference TEXT,                   -- Transaction reference
    payment_notes TEXT,
    
    -- Status
    status TEXT DEFAULT 'PENDING',            -- PENDING, PAID, OVERDUE, CANCELLED
    
    -- Late fees and penalties
    late_fee_amount DECIMAL(10,2) DEFAULT 0,
    penalty_amount DECIMAL(10,2) DEFAULT 0,
    discount_amount DECIMAL(10,2) DEFAULT 0,
    
    -- Documentation
    invoice_document_url TEXT,
    payment_proof_url TEXT,
    
    -- Audit
    created_by UUID REFERENCES public.profiles(id),
    updated_by UUID REFERENCES public.profiles(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- ============================================================================
-- 5. CONTRACT PERFORMANCE TRACKING
-- ============================================================================

CREATE TABLE public.contract_performance (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    contract_id UUID REFERENCES public.contracts(id) ON DELETE CASCADE,
    
    -- Performance Period
    performance_period_start DATE NOT NULL,
    performance_period_end DATE NOT NULL,
    
    -- KPI Tracking
    kpi_metrics JSONB DEFAULT '{}',           -- {"uptime": 99.5, "response_time": 2.5}
    sla_compliance_score DECIMAL(5,2),        -- 0-100 percentage
    
    -- Service Quality
    service_quality_rating INTEGER CHECK (service_quality_rating >= 1 AND service_quality_rating <= 5),
    customer_satisfaction INTEGER CHECK (customer_satisfaction >= 1 AND customer_satisfaction <= 5),
    
    -- Issues and Resolutions
    issues_reported INTEGER DEFAULT 0,
    issues_resolved INTEGER DEFAULT 0,
    average_resolution_time_hours DECIMAL(8,2),
    
    -- Financial Performance
    budget_utilization_percentage DECIMAL(5,2),
    cost_savings_achieved DECIMAL(10,2) DEFAULT 0,
    penalty_incurred DECIMAL(10,2) DEFAULT 0,
    bonus_earned DECIMAL(10,2) DEFAULT 0,
    
    -- Comments and Notes
    performance_summary TEXT,
    improvement_recommendations TEXT,
    vendor_feedback TEXT,
    
    -- Review Information
    reviewed_by UUID REFERENCES public.profiles(id),
    review_date DATE,
    next_review_date DATE,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- ============================================================================
-- 6. CONTRACT RENEWALS TRACKING
-- ============================================================================

CREATE TABLE public.contract_renewals (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    contract_id UUID REFERENCES public.contracts(id) ON DELETE CASCADE,
    
    -- Renewal Information
    renewal_number INTEGER NOT NULL,          -- 1st renewal, 2nd renewal, etc.
    original_end_date DATE NOT NULL,
    new_end_date DATE NOT NULL,
    
    -- Terms Changes
    value_change DECIMAL(15,2) DEFAULT 0,     -- Change in contract value
    value_change_percentage DECIMAL(5,2),
    terms_changes TEXT,                       -- Description of changed terms
    
    -- Renewal Process
    renewal_initiated_date DATE DEFAULT CURRENT_DATE,
    renewal_approved_date DATE,
    renewal_signed_date DATE,
    
    -- Decision Making
    renewal_reason TEXT,
    alternative_vendors_considered TEXT[],
    cost_comparison JSONB DEFAULT '{}',
    
    -- Approval
    approved_by UUID REFERENCES public.profiles(id),
    approval_notes TEXT,
    
    -- Status
    status TEXT DEFAULT 'PENDING',            -- PENDING, APPROVED, REJECTED, COMPLETED
    
    created_by UUID REFERENCES public.profiles(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- ============================================================================
-- 7. ENHANCED ASSET TABLE (Add contract relationships)
-- ============================================================================

-- Add contract-related columns to existing assets table
ALTER TABLE public.assets 
ADD COLUMN IF NOT EXISTS purchase_contract_id UUID REFERENCES public.contracts(id),
ADD COLUMN IF NOT EXISTS maintenance_contract_id UUID REFERENCES public.contracts(id),
ADD COLUMN IF NOT EXISTS warranty_contract_id UUID REFERENCES public.contracts(id),
ADD COLUMN IF NOT EXISTS leasing_contract_id UUID REFERENCES public.contracts(id);

-- Add indexes for contract relationships
CREATE INDEX IF NOT EXISTS idx_assets_purchase_contract ON public.assets(purchase_contract_id);
CREATE INDEX IF NOT EXISTS idx_assets_maintenance_contract ON public.assets(maintenance_contract_id);
CREATE INDEX IF NOT EXISTS idx_assets_warranty_contract ON public.assets(warranty_contract_id);

-- ============================================================================
-- 8. COMPREHENSIVE ANALYTICS VIEW
-- ============================================================================

CREATE OR REPLACE VIEW public.contract_asset_analytics AS
SELECT 
    c.id as contract_id,
    c.contract_number,
    c.contract_title,
    c.contract_type,
    c.counterparty_name,
    c.contract_value,
    c.start_date,
    c.end_date,
    c.status as contract_status,
    c.department,
    
    -- Contract Timeline
    EXTRACT(days FROM (c.end_date - CURRENT_DATE)) as days_until_expiry,
    EXTRACT(days FROM (CURRENT_DATE - c.start_date)) as days_active,
    
    -- Related Assets Count
    COALESCE(array_length(c.related_assets, 1), 0) as related_assets_count,
    
    -- Asset Values (for procurement contracts)
    COALESCE(SUM(a.purchase_price), 0) as total_asset_value,
    COALESCE(AVG(a.purchase_price), 0) as avg_asset_value,
    
    -- Maintenance Statistics (for maintenance contracts)
    COALESCE(COUNT(mr.id), 0) as total_maintenance_events,
    COALESCE(SUM(mr.total_cost), 0) as total_maintenance_cost,
    COALESCE(AVG(mr.total_cost), 0) as avg_maintenance_cost,
    
    -- Warranty Statistics (for warranty contracts)
    COALESCE(COUNT(wc.id), 0) as total_warranty_claims,
    COALESCE(COUNT(CASE WHEN wc.status = 'COMPLETED' THEN 1 END), 0) as successful_claims,
    COALESCE(SUM(wc.actual_amount_saved), 0) as total_warranty_savings,
    
    -- Payment Status
    COALESCE(SUM(cp.amount_paid), 0) as total_paid,
    COALESCE(SUM(cp.amount_due) - SUM(cp.amount_paid), 0) as outstanding_amount,
    
    -- Performance Metrics
    COALESCE(AVG(perf.sla_compliance_score), 0) as avg_sla_compliance,
    COALESCE(AVG(perf.customer_satisfaction), 0) as avg_customer_satisfaction,
    
    -- Contract Health Score (0-100)
    CASE 
        WHEN c.status = 'ACTIVE' THEN
            CASE 
                WHEN EXTRACT(days FROM (c.end_date - CURRENT_DATE)) < 30 THEN 20  -- Expiring soon
                WHEN COALESCE(SUM(cp.amount_due) - SUM(cp.amount_paid), 0) > 0 THEN 40  -- Outstanding payments
                WHEN COALESCE(AVG(perf.sla_compliance_score), 100) < 80 THEN 60  -- Poor SLA compliance
                WHEN COALESCE(AVG(perf.customer_satisfaction), 5) < 3 THEN 60  -- Poor satisfaction
                ELSE 100  -- Healthy contract
            END
        WHEN c.status = 'EXPIRED' THEN 0
        WHEN c.status = 'TERMINATED' THEN 0
        ELSE 50  -- Other statuses
    END as contract_health_score

FROM public.contracts c
LEFT JOIN public.assets a ON a.id = ANY(c.related_assets)
LEFT JOIN public.maintenance_records mr ON mr.asset_id = a.id AND mr.status = 'COMPLETED'
LEFT JOIN public.warranty_claims wc ON wc.asset_id = a.id
LEFT JOIN public.contract_payments cp ON cp.contract_id = c.id
LEFT JOIN public.contract_performance perf ON perf.contract_id = c.id
GROUP BY 
    c.id, c.contract_number, c.contract_title, c.contract_type, 
    c.counterparty_name, c.contract_value, c.start_date, c.end_date, 
    c.status, c.department;

-- ============================================================================
-- 9. CONTRACT ALERTS AND NOTIFICATIONS
-- ============================================================================

CREATE TABLE public.contract_alerts (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    contract_id UUID REFERENCES public.contracts(id) ON DELETE CASCADE,
    
    -- Alert Information
    alert_type TEXT NOT NULL,                 -- EXPIRY, RENEWAL, PAYMENT, PERFORMANCE, COMPLIANCE
    alert_title TEXT NOT NULL,
    alert_description TEXT,
    
    -- Timing
    alert_date DATE NOT NULL,
    days_before_event INTEGER,
    
    -- Recipients
    recipients UUID[],                        -- User IDs to notify
    recipient_emails TEXT[],                  -- Additional email addresses
    
    -- Status
    status TEXT DEFAULT 'PENDING',            -- PENDING, SENT, ACKNOWLEDGED, DISMISSED
    sent_at TIMESTAMP WITH TIME ZONE,
    acknowledged_at TIMESTAMP WITH TIME ZONE,
    acknowledged_by UUID REFERENCES public.profiles(id),
    
    -- Escalation
    escalation_level INTEGER DEFAULT 1,
    escalation_rules JSONB DEFAULT '{}',
    
    -- Metadata
    alert_data JSONB DEFAULT '{}',            -- Additional alert-specific data
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- ============================================================================
-- 10. VENDOR/SUPPLIER MANAGEMENT
-- ============================================================================

CREATE TABLE public.vendors (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    
    -- Basic Information
    vendor_code VARCHAR(20) UNIQUE NOT NULL,
    vendor_name TEXT NOT NULL,
    vendor_type TEXT,                         -- SUPPLIER, SERVICE_PROVIDER, CONTRACTOR
    
    -- Contact Information
    primary_contact_person TEXT,
    primary_email TEXT,
    primary_phone TEXT,
    address TEXT,
    city TEXT,
    country TEXT DEFAULT 'Vietnam',
    
    -- Business Information
    tax_code TEXT,
    business_license TEXT,
    website TEXT,
    
    -- Categories and Capabilities
    service_categories TEXT[],                -- What services/products they provide
    specializations TEXT[],                   -- Their areas of expertise
    certifications TEXT[],                    -- Industry certifications
    
    -- Performance Metrics
    overall_rating DECIMAL(3,2) DEFAULT 0,   -- 0-5 rating
    total_contracts INTEGER DEFAULT 0,
    active_contracts INTEGER DEFAULT 0,
    total_contract_value DECIMAL(15,2) DEFAULT 0,
    
    -- Financial Information
    payment_terms payment_terms_enum DEFAULT 'NET_30',
    credit_limit DECIMAL(15,2),
    current_outstanding DECIMAL(15,2) DEFAULT 0,
    
    -- Status
    status TEXT DEFAULT 'ACTIVE',             -- ACTIVE, INACTIVE, BLACKLISTED
    approval_status TEXT DEFAULT 'APPROVED',  -- PENDING, APPROVED, REJECTED
    
    -- Compliance
    insurance_expiry DATE,
    license_expiry DATE,
    last_audit_date DATE,
    next_audit_due DATE,
    
    -- Notes and History
    notes TEXT,
    onboarding_date DATE DEFAULT CURRENT_DATE,
    
    created_by UUID REFERENCES public.profiles(id),
    updated_by UUID REFERENCES public.profiles(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- ============================================================================
-- 11. INDEXES FOR PERFORMANCE
-- ============================================================================

-- Contracts table indexes
CREATE INDEX IF NOT EXISTS idx_contracts_number ON public.contracts(contract_number);
CREATE INDEX IF NOT EXISTS idx_contracts_type ON public.contracts(contract_type);
CREATE INDEX IF NOT EXISTS idx_contracts_status ON public.contracts(status);
CREATE INDEX IF NOT EXISTS idx_contracts_department ON public.contracts(department);
CREATE INDEX IF NOT EXISTS idx_contracts_counterparty ON public.contracts(counterparty_name);
CREATE INDEX IF NOT EXISTS idx_contracts_end_date ON public.contracts(end_date);
CREATE INDEX IF NOT EXISTS idx_contracts_responsible_person ON public.contracts(responsible_person);

-- Contract assets relationship indexes
CREATE INDEX IF NOT EXISTS idx_contract_assets_contract ON public.contract_assets(contract_id);
CREATE INDEX IF NOT EXISTS idx_contract_assets_asset ON public.contract_assets(asset_id);
CREATE INDEX IF NOT EXISTS idx_contract_assets_type ON public.contract_assets(relationship_type);

-- Contract payments indexes
CREATE INDEX IF NOT EXISTS idx_contract_payments_contract ON public.contract_payments(contract_id);
CREATE INDEX IF NOT EXISTS idx_contract_payments_due_date ON public.contract_payments(due_date);
CREATE INDEX IF NOT EXISTS idx_contract_payments_status ON public.contract_payments(status);

-- Vendors indexes
CREATE INDEX IF NOT EXISTS idx_vendors_code ON public.vendors(vendor_code);
CREATE INDEX IF NOT EXISTS idx_vendors_name ON public.vendors(vendor_name);
CREATE INDEX IF NOT EXISTS idx_vendors_type ON public.vendors(vendor_type);

-- ============================================================================
-- 12. FUNCTIONS FOR CONTRACT MANAGEMENT
-- ============================================================================

-- Function to auto-generate contract numbers
CREATE OR REPLACE FUNCTION public.generate_contract_number(
    contract_type contract_type_enum,
    department department_enum
) RETURNS TEXT AS $$
DECLARE
    type_prefix TEXT;
    dept_code TEXT;
    year_code TEXT;
    sequence_num INTEGER;
    contract_number TEXT;
BEGIN
    -- Get type prefix
    type_prefix := CASE contract_type
        WHEN 'PROCUREMENT' THEN 'PR'
        WHEN 'MAINTENANCE' THEN 'MT'
        WHEN 'WARRANTY' THEN 'WR'
        WHEN 'SERVICE' THEN 'SV'
        WHEN 'LEASING' THEN 'LS'
        WHEN 'SUPPORT' THEN 'SP'
        WHEN 'INSURANCE' THEN 'IN'
        ELSE 'CT'
    END;
    
    -- Get department code
    dept_code := CASE department
        WHEN 'IT' THEN 'IT'
        WHEN 'HR' THEN 'HR'
        WHEN 'SALES' THEN 'SL'
        WHEN 'OPERATIONS' THEN 'OP'
        WHEN 'FINANCE' THEN 'FN'
        ELSE 'GN'
    END;
    
    -- Get year code
    year_code := EXTRACT(YEAR FROM CURRENT_DATE)::TEXT;
    
    -- Get next sequence number for this type/year
    SELECT COALESCE(MAX(
        CAST(RIGHT(contract_number, 3) AS INTEGER)
    ), 0) + 1 INTO sequence_num
    FROM public.contracts 
    WHERE contract_number LIKE type_prefix || dept_code || year_code || '%';
    
    -- Format final contract number
    contract_number := type_prefix || dept_code || year_code || LPAD(sequence_num::TEXT, 3, '0');
    
    RETURN contract_number;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check contract expiry and create alerts
CREATE OR REPLACE FUNCTION public.check_contract_expiry_alerts()
RETURNS INTEGER AS $$
DECLARE
    contract_record RECORD;
    alert_count INTEGER := 0;
BEGIN
    -- Check contracts expiring in 30, 60, 90 days
    FOR contract_record IN 
        SELECT * FROM public.contracts 
        WHERE status = 'ACTIVE' 
        AND end_date BETWEEN CURRENT_DATE AND (CURRENT_DATE + INTERVAL '90 days')
    LOOP
        -- Create alerts for different time periods
        IF contract_record.end_date <= (CURRENT_DATE + INTERVAL '30 days') THEN
            INSERT INTO public.contract_alerts (
                contract_id, alert_type, alert_title, alert_description,
                alert_date, days_before_event, recipients
            ) VALUES (
                contract_record.id,
                'EXPIRY',
                'Hợp đồng sắp hết hạn - ' || contract_record.contract_title,
                'Hợp đồng ' || contract_record.contract_number || ' sẽ hết hạn vào ' || contract_record.end_date,
                contract_record.end_date,
                EXTRACT(days FROM (contract_record.end_date - CURRENT_DATE))::INTEGER,
                ARRAY[contract_record.responsible_person, contract_record.contract_manager]
            )
            ON CONFLICT DO NOTHING;
            
            alert_count := alert_count + 1;
        END IF;
    END LOOP;
    
    RETURN alert_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- 13. RLS POLICIES FOR CONTRACTS
-- ============================================================================

-- Enable RLS
ALTER TABLE public.contracts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contract_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contract_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contract_performance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contract_renewals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contract_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendors ENABLE ROW LEVEL SECURITY;

-- Contracts policies
CREATE POLICY "contracts_view_policy" ON public.contracts FOR SELECT USING (
    (auth.jwt() ->> 'role') = 'service_role' OR
    (auth.uid() IS NOT NULL AND (
        responsible_person = auth.uid() OR
        contract_manager = auth.uid() OR
        (SELECT role FROM public.profiles WHERE id = auth.uid()) IN ('admin', 'hr_admin', 'finance_admin')
    ))
);

CREATE POLICY "contracts_insert_policy" ON public.contracts FOR INSERT WITH CHECK (
    (auth.jwt() ->> 'role') = 'service_role' OR
    (auth.uid() IS NOT NULL AND (
        (SELECT role FROM public.profiles WHERE id = auth.uid()) IN ('admin', 'hr_admin', 'finance_admin')
    ))
);

-- Contract assets policies
CREATE POLICY "contract_assets_view_policy" ON public.contract_assets FOR SELECT USING (
    (auth.jwt() ->> 'role') = 'service_role' OR
    (auth.uid() IS NOT NULL AND (
        EXISTS (
            SELECT 1 FROM public.contracts c 
            WHERE c.id = contract_id AND (
                c.responsible_person = auth.uid() OR
                c.contract_manager = auth.uid() OR
                (SELECT role FROM public.profiles WHERE id = auth.uid()) IN ('admin', 'hr_admin')
            )
        )
    ))
);

-- Vendors policies
CREATE POLICY "vendors_view_policy" ON public.vendors FOR SELECT USING (
    (auth.jwt() ->> 'role') = 'service_role' OR
    (auth.uid() IS NOT NULL)  -- All authenticated users can view vendors
);

-- ============================================================================
-- 14. SAMPLE DATA FOR TESTING
-- ============================================================================

-- Insert sample vendors
INSERT INTO public.vendors (vendor_code, vendor_name, vendor_type, primary_contact_person, primary_email, service_categories) VALUES
('VN001', 'FPT Shop', 'SUPPLIER', 'Nguyễn Văn X', 'contact@fptshop.com.vn', ARRAY['IT_EQUIPMENT', 'ELECTRONICS']),
('VN002', 'Canon Vietnam', 'SUPPLIER', 'Trần Thị Y', 'support@canon.com.vn', ARRAY['OFFICE_EQUIPMENT', 'PRINTING']),
('VN003', 'Daikin Vietnam', 'SUPPLIER', 'Lê Văn Z', 'service@daikin.com.vn', ARRAY['HVAC', 'MAINTENANCE']),
('VN004', 'Honda Vietnam', 'SUPPLIER', 'Phạm Thị A', 'sales@honda.com.vn', ARRAY['VEHICLES', 'MAINTENANCE'])
ON CONFLICT (vendor_code) DO NOTHING;

-- Insert sample contracts (linked to vendors)
INSERT INTO public.contracts (
    contract_number, contract_title, contract_type, counterparty_name,
    contract_value, start_date, end_date, department, status,
    description, responsible_person
) VALUES
(
    'PRIT2024001', 
    'Hợp đồng mua laptop cho phòng IT', 
    'PROCUREMENT', 
    'FPT Shop',
    150000000, 
    '2024-01-01', 
    '2024-12-31', 
    'IT', 
    'ACTIVE',
    'Cung cấp laptop MacBook Pro cho nhân viên IT',
    (SELECT id FROM public.profiles WHERE email LIKE '%admin%' LIMIT 1)
),
(
    'MTOP2024001', 
    'Hợp đồng bảo trì thiết bị văn phòng', 
    'MAINTENANCE', 
    'Canon Vietnam',
    24000000, 
    '2024-01-01', 
    '2024-12-31', 
    'OPERATIONS', 
    'ACTIVE',
    'Bảo trì định kỳ máy photocopy và máy in',
    (SELECT id FROM public.profiles WHERE email LIKE '%admin%' LIMIT 1)
),
(
    'SVOP2024001', 
    'Hợp đồng bảo trì điều hòa', 
    'SERVICE', 
    'Daikin Vietnam',
    36000000, 
    '2024-01-01', 
    '2025-12-31', 
    'OPERATIONS', 
    'ACTIVE',
    'Bảo trì và vệ sinh hệ thống điều hòa toàn tòa nhà',
    (SELECT id FROM public.profiles WHERE email LIKE '%admin%' LIMIT 1)
)
ON CONFLICT (contract_number) DO NOTHING;

-- ============================================================================
-- 15. COMMENTS AND DOCUMENTATION
-- ============================================================================

COMMENT ON TABLE public.contracts IS 'Comprehensive contract management for all types of agreements';
COMMENT ON TABLE public.contract_assets IS 'Links contracts to specific assets they cover';
COMMENT ON TABLE public.contract_payments IS 'Tracks payment schedule and history for contracts';
COMMENT ON TABLE public.contract_performance IS 'Monitors contract performance and SLA compliance';
COMMENT ON TABLE public.contract_renewals IS 'Tracks contract renewal history and decisions';
COMMENT ON TABLE public.vendors IS 'Master data for all vendors and suppliers';

-- Grant permissions
GRANT SELECT, INSERT, UPDATE ON public.contracts TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.contract_assets TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.contract_payments TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.contract_performance TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.contract_renewals TO authenticated;
GRANT SELECT ON public.contract_alerts TO authenticated;
GRANT SELECT ON public.vendors TO authenticated;

GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO authenticated;