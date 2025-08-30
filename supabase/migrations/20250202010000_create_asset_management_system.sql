-- ============================================================================
-- ASSET MANAGEMENT SYSTEM - COMPLETE DATABASE SCHEMA
-- ============================================================================
-- This migration creates a comprehensive asset management system with detailed
-- maintenance and warranty tracking capabilities.

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- 1. CREATE ENUMS FOR STANDARDIZATION
-- ============================================================================

-- Asset categories
CREATE TYPE asset_category_enum AS ENUM (
    'HARDWARE',           -- Laptop, desktop, server, network equipment
    'SOFTWARE',           -- Licenses, subscriptions, applications
    'FURNITURE',          -- Desk, chair, cabinet, shelf
    'OFFICE_EQUIPMENT',   -- Printer, scanner, projector, phone
    'VEHICLE',            -- Car, motorcycle, truck, forklift
    'MACHINERY',          -- Production machines, tools
    'SECURITY',           -- Camera, access control, alarm
    'APPLIANCE',          -- Air conditioner, refrigerator, microwave
    'OTHER'               -- Miscellaneous items
);

-- Department enum
CREATE TYPE department_enum AS ENUM (
    'IT',
    'HR', 
    'SALES',
    'MARKETING',
    'OPERATIONS',
    'FINANCE',
    'LEGAL',
    'ADMIN',
    'PRODUCTION',
    'SECURITY',
    'MAINTENANCE'
);

-- Asset status
CREATE TYPE asset_status_enum AS ENUM (
    'ACTIVE',             -- In use
    'MAINTENANCE',        -- Under maintenance
    'RETIRED',            -- No longer in use
    'LOST',               -- Missing/stolen
    'DAMAGED',            -- Damaged beyond repair
    'DISPOSED',           -- Properly disposed
    'TRANSFERRED',        -- Moved to another location/dept
    'RESERVED'            -- Reserved for future use
);

-- Asset condition
CREATE TYPE asset_condition_enum AS ENUM (
    'NEW',                -- Brand new
    'EXCELLENT',          -- Like new
    'GOOD',               -- Minor wear
    'FAIR',               -- Noticeable wear but functional
    'POOR',               -- Significant wear, needs attention
    'BROKEN'              -- Not functional
);

-- Maintenance types
CREATE TYPE maintenance_type_enum AS ENUM (
    'PREVENTIVE',         -- Scheduled maintenance
    'CORRECTIVE',         -- Fix specific issues
    'EMERGENCY',          -- Urgent repairs
    'WARRANTY',           -- Warranty repairs
    'UPGRADE',            -- Hardware/software upgrades
    'INSPECTION',         -- Regular inspections
    'CALIBRATION',        -- For measuring equipment
    'CLEANING'            -- Deep cleaning/servicing
);

-- Maintenance status
CREATE TYPE maintenance_status_enum AS ENUM (
    'REPORTED',           -- Issue reported
    'ACKNOWLEDGED',       -- Issue acknowledged by team
    'SCHEDULED',          -- Maintenance scheduled
    'IN_PROGRESS',        -- Currently being worked on
    'COMPLETED',          -- Successfully completed
    'CANCELLED',          -- Cancelled for some reason
    'ON_HOLD'             -- Temporarily paused
);

-- Priority levels
CREATE TYPE priority_enum AS ENUM (
    'LOW',
    'MEDIUM', 
    'HIGH',
    'CRITICAL'
);

-- Warranty types
CREATE TYPE warranty_type_enum AS ENUM (
    'MANUFACTURER',       -- Original manufacturer warranty
    'EXTENDED',           -- Extended warranty purchased
    'SERVICE_CONTRACT',   -- Service maintenance contract
    'INSURANCE',          -- Insurance coverage
    'VENDOR_SUPPORT'      -- Vendor support agreement
);

-- Warranty claim status
CREATE TYPE warranty_claim_status_enum AS ENUM (
    'SUBMITTED',          -- Claim submitted
    'UNDER_REVIEW',       -- Being reviewed by provider
    'APPROVED',           -- Claim approved
    'REJECTED',           -- Claim rejected
    'COMPLETED',          -- Work completed
    'CANCELLED'           -- Claim cancelled
);

-- Resolution types
CREATE TYPE resolution_type_enum AS ENUM (
    'REPAIR',             -- Fixed the issue
    'REPLACE',            -- Replaced with new/refurbished
    'REFUND',             -- Money refunded
    'PARTIAL_COVERAGE',   -- Partial coverage provided
    'NO_COVERAGE'         -- Not covered by warranty
);

-- ============================================================================
-- 2. MAIN ASSETS TABLE
-- ============================================================================

CREATE TABLE public.assets (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    
    -- Basic Asset Information
    asset_code VARCHAR(50) UNIQUE NOT NULL,
    asset_name TEXT NOT NULL,
    description TEXT,
    category asset_category_enum NOT NULL,
    subcategory TEXT,
    
    -- Location & Assignment
    department department_enum NOT NULL,
    location TEXT,
    building TEXT,
    floor TEXT,
    room TEXT,
    assigned_to UUID REFERENCES public.profiles(id),
    assigned_date DATE,
    
    -- Purchase Information
    purchase_date DATE,
    purchase_price DECIMAL(15,2),
    purchase_currency VARCHAR(3) DEFAULT 'VND',
    supplier TEXT,
    purchase_order_number TEXT,
    invoice_number TEXT,
    vendor_contact_info JSONB DEFAULT '{}',
    
    -- Technical Specifications
    manufacturer TEXT,
    model TEXT,
    serial_number TEXT,
    part_number TEXT,
    specifications JSONB DEFAULT '{}',        -- CPU, RAM, Storage, etc.
    technical_docs JSONB DEFAULT '[]',        -- URLs to manuals, specs
    
    -- Warranty Information
    warranty_start_date DATE,
    warranty_end_date DATE,
    warranty_provider TEXT,
    warranty_terms TEXT,
    warranty_contact_info JSONB DEFAULT '{}',
    extended_warranty BOOLEAN DEFAULT false,
    warranty_cost DECIMAL(10,2),
    
    -- Status & Condition
    status asset_status_enum DEFAULT 'ACTIVE',
    condition asset_condition_enum DEFAULT 'GOOD',
    last_inspection_date DATE,
    next_inspection_due DATE,
    
    -- Financial Information
    depreciation_method TEXT DEFAULT 'STRAIGHT_LINE',
    depreciation_years INTEGER DEFAULT 5,
    current_book_value DECIMAL(15,2),
    residual_value DECIMAL(15,2),
    
    -- Calculated Fields (Updated by triggers)
    total_maintenance_cost DECIMAL(15,2) DEFAULT 0,
    total_repairs INTEGER DEFAULT 0,
    total_warranty_claims INTEGER DEFAULT 0,
    successful_warranty_claims INTEGER DEFAULT 0,
    last_maintenance_date DATE,
    next_maintenance_due DATE,
    reliability_score DECIMAL(3,2) DEFAULT 1.00,  -- 0.00 to 1.00
    
    -- Import & Integration
    imported_from TEXT,
    import_batch_id UUID,
    external_asset_id TEXT,                   -- ID in external systems
    sync_status TEXT DEFAULT 'MANUAL',        -- MANUAL, AUTO_SYNC, PENDING_SYNC
    last_sync_date TIMESTAMP WITH TIME ZONE,
    
    -- Metadata
    tags TEXT[],
    notes TEXT,
    attachments JSONB DEFAULT '[]',           -- Photos, documents
    
    -- Audit Trail
    created_by UUID REFERENCES public.profiles(id),
    updated_by UUID REFERENCES public.profiles(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- ============================================================================
-- 3. MAINTENANCE RECORDS TABLE
-- ============================================================================

CREATE TABLE public.maintenance_records (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    asset_id UUID REFERENCES public.assets(id) ON DELETE CASCADE,
    
    -- Maintenance Classification
    maintenance_type maintenance_type_enum NOT NULL,
    priority priority_enum DEFAULT 'MEDIUM',
    severity TEXT,                            -- User-defined severity description
    
    -- Issue Information
    issue_title TEXT NOT NULL,
    issue_description TEXT,
    symptoms TEXT,                            -- What was observed
    root_cause TEXT,                          -- Analysis of root cause
    solution_applied TEXT,                    -- What was done to fix
    
    -- Scheduling & Timeline
    reported_date TIMESTAMP WITH TIME ZONE DEFAULT now(),
    reported_by UUID REFERENCES public.profiles(id),
    acknowledged_date TIMESTAMP WITH TIME ZONE,
    acknowledged_by UUID REFERENCES public.profiles(id),
    scheduled_date TIMESTAMP WITH TIME ZONE,
    started_date TIMESTAMP WITH TIME ZONE,
    completed_date TIMESTAMP WITH TIME ZONE,
    
    -- Duration Tracking
    estimated_duration_hours DECIMAL(5,2),
    actual_duration_hours DECIMAL(5,2),
    downtime_hours DECIMAL(5,2),             -- How long asset was unavailable
    
    -- Cost Breakdown
    labor_cost DECIMAL(10,2) DEFAULT 0,
    labor_hours DECIMAL(5,2) DEFAULT 0,
    hourly_rate DECIMAL(8,2),
    parts_cost DECIMAL(10,2) DEFAULT 0,
    external_service_cost DECIMAL(10,2) DEFAULT 0,
    travel_cost DECIMAL(10,2) DEFAULT 0,
    other_costs DECIMAL(10,2) DEFAULT 0,
    total_cost DECIMAL(10,2) GENERATED ALWAYS AS (
        labor_cost + parts_cost + external_service_cost + travel_cost + other_costs
    ) STORED,
    
    -- Service Provider Information
    service_provider TEXT,
    service_provider_type TEXT,               -- INTERNAL, EXTERNAL, VENDOR
    technician_name TEXT,
    technician_contact TEXT,
    technician_certification TEXT,
    
    -- Parts & Materials Used
    parts_used JSONB DEFAULT '[]',            -- [{"name": "RAM 8GB", "part_number": "ABC123", "cost": 100, "warranty_months": 12, "supplier": "Kingston"}]
    materials_used JSONB DEFAULT '[]',        -- [{"name": "Thermal paste", "quantity": "1 tube", "cost": 50}]
    tools_used TEXT[],                        -- Tools required for maintenance
    
    -- Documentation & Evidence
    work_order_number TEXT,
    purchase_order_number TEXT,               -- For parts purchased
    invoice_number TEXT,
    warranty_claim_number TEXT,               -- If covered by warranty
    
    attachments JSONB DEFAULT '[]',           -- General attachments
    before_photos JSONB DEFAULT '[]',         -- Photos before maintenance
    during_photos JSONB DEFAULT '[]',         -- Photos during work
    after_photos JSONB DEFAULT '[]',          -- Photos after completion
    invoices JSONB DEFAULT '[]',              -- Invoice documents
    reports JSONB DEFAULT '[]',               -- Technical reports
    
    -- Quality Assessment
    before_condition asset_condition_enum,
    after_condition asset_condition_enum,
    performance_before INTEGER CHECK (performance_before >= 1 AND performance_before <= 10),
    performance_after INTEGER CHECK (performance_after >= 1 AND performance_after <= 10),
    customer_satisfaction INTEGER CHECK (customer_satisfaction >= 1 AND customer_satisfaction <= 5),
    
    -- Follow-up & Future Actions
    follow_up_required BOOLEAN DEFAULT false,
    follow_up_date DATE,
    follow_up_description TEXT,
    preventive_recommendations TEXT,
    next_maintenance_suggestion DATE,
    
    -- Compliance & Safety
    safety_protocols_followed BOOLEAN DEFAULT true,
    environmental_impact TEXT,
    compliance_notes TEXT,
    
    -- Status & Workflow
    status maintenance_status_enum DEFAULT 'REPORTED',
    approval_required BOOLEAN DEFAULT false,
    approved_by UUID REFERENCES public.profiles(id),
    approval_date TIMESTAMP WITH TIME ZONE,
    
    -- Integration
    external_ticket_id TEXT,                  -- ID in external ticketing system
    related_maintenance_ids UUID[],           -- Related maintenance records
    
    -- Audit Trail
    created_by UUID REFERENCES public.profiles(id),
    updated_by UUID REFERENCES public.profiles(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- ============================================================================
-- 4. WARRANTY CLAIMS TABLE
-- ============================================================================

CREATE TABLE public.warranty_claims (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    asset_id UUID REFERENCES public.assets(id) ON DELETE CASCADE,
    maintenance_record_id UUID REFERENCES public.maintenance_records(id),
    
    -- Claim Identification
    claim_number TEXT UNIQUE,                 -- Internal claim tracking number
    external_claim_number TEXT,               -- Warranty provider's claim number
    warranty_type warranty_type_enum NOT NULL,
    
    -- Claim Details
    claim_reason TEXT NOT NULL,
    issue_description TEXT NOT NULL,
    failure_analysis TEXT,
    
    -- Important Dates
    issue_occurred_date DATE,
    claim_submitted_date DATE DEFAULT CURRENT_DATE,
    claim_acknowledged_date DATE,
    claim_approved_date DATE,
    work_started_date DATE,
    claim_completed_date DATE,
    
    -- Financial Information
    claimed_amount DECIMAL(10,2),
    approved_amount DECIMAL(10,2),
    actual_amount_saved DECIMAL(10,2),
    deductible_amount DECIMAL(10,2) DEFAULT 0,
    
    -- Warranty Provider Information
    warranty_provider TEXT NOT NULL,
    provider_contact_person TEXT,
    provider_contact_email TEXT,
    provider_contact_phone TEXT,
    service_center_location TEXT,
    
    -- Claim Process Tracking
    status warranty_claim_status_enum DEFAULT 'SUBMITTED',
    rejection_reason TEXT,
    appeal_submitted BOOLEAN DEFAULT false,
    appeal_outcome TEXT,
    
    -- Resolution Information
    resolution_type resolution_type_enum,
    resolution_description TEXT,
    replacement_asset_id UUID REFERENCES public.assets(id),
    replacement_details JSONB DEFAULT '{}',
    
    -- Documentation
    claim_documents JSONB DEFAULT '[]',       -- Proof of purchase, photos, etc.
    correspondence JSONB DEFAULT '[]',        -- Email exchanges with provider
    technical_reports JSONB DEFAULT '[]',     -- Technical assessment reports
    
    -- Quality & Satisfaction
    provider_response_time_days INTEGER,
    resolution_time_days INTEGER,
    claim_satisfaction_rating INTEGER CHECK (claim_satisfaction_rating >= 1 AND claim_satisfaction_rating <= 5),
    would_use_provider_again BOOLEAN,
    
    -- Follow-up
    follow_up_required BOOLEAN DEFAULT false,
    follow_up_date DATE,
    follow_up_notes TEXT,
    
    -- Integration
    external_case_id TEXT,                    -- ID in warranty provider's system
    
    -- Audit Trail
    created_by UUID REFERENCES public.profiles(id),
    updated_by UUID REFERENCES public.profiles(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- ============================================================================
-- 5. IMPORT BATCHES TRACKING
-- ============================================================================

CREATE TABLE public.asset_import_batches (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    
    -- Import Source Information
    source_type TEXT NOT NULL,                -- GOOGLE_SHEETS, EXCEL, CSV, API
    source_name TEXT,                         -- Filename or sheet name
    source_url TEXT,                          -- Google Sheets URL or file path
    
    -- Import Configuration
    column_mapping JSONB DEFAULT '{}',        -- How columns were mapped
    validation_rules JSONB DEFAULT '{}',      -- Validation rules applied
    import_settings JSONB DEFAULT '{}',       -- Other import settings
    
    -- Import Statistics
    total_rows INTEGER DEFAULT 0,
    successful_imports INTEGER DEFAULT 0,
    failed_imports INTEGER DEFAULT 0,
    duplicate_skipped INTEGER DEFAULT 0,
    warnings_count INTEGER DEFAULT 0,
    
    -- Files & Reports
    original_file_url TEXT,
    error_report_url TEXT,
    success_report_url TEXT,
    
    -- Processing Information
    import_started_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    import_completed_at TIMESTAMP WITH TIME ZONE,
    processing_time_seconds INTEGER,
    
    -- Status
    status TEXT DEFAULT 'PROCESSING',         -- PROCESSING, COMPLETED, FAILED, CANCELLED
    error_message TEXT,
    
    -- Audit
    imported_by UUID REFERENCES public.profiles(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- ============================================================================
-- 6. ASSET PERFORMANCE ANALYTICS VIEW
-- ============================================================================

CREATE OR REPLACE VIEW public.asset_performance_analytics AS
SELECT 
    a.id,
    a.asset_code,
    a.asset_name,
    a.category,
    a.department,
    a.status,
    a.condition,
    a.purchase_date,
    a.purchase_price,
    a.assigned_to,
    
    -- Age Calculations
    EXTRACT(days FROM (CURRENT_DATE - a.purchase_date)) as age_in_days,
    EXTRACT(years FROM (CURRENT_DATE - a.purchase_date)) as age_in_years,
    
    -- Maintenance Statistics
    COALESCE(COUNT(mr.id), 0) as total_maintenance_count,
    COALESCE(COUNT(CASE WHEN mr.maintenance_type = 'PREVENTIVE' THEN 1 END), 0) as preventive_count,
    COALESCE(COUNT(CASE WHEN mr.maintenance_type = 'CORRECTIVE' THEN 1 END), 0) as corrective_count,
    COALESCE(COUNT(CASE WHEN mr.maintenance_type = 'EMERGENCY' THEN 1 END), 0) as emergency_count,
    COALESCE(COUNT(CASE WHEN mr.maintenance_type = 'WARRANTY' THEN 1 END), 0) as warranty_repairs_count,
    
    -- Cost Analysis
    COALESCE(SUM(mr.total_cost), 0) as total_maintenance_cost,
    COALESCE(AVG(mr.total_cost), 0) as average_repair_cost,
    COALESCE(MAX(mr.total_cost), 0) as most_expensive_repair,
    CASE 
        WHEN a.purchase_price > 0 AND a.purchase_price IS NOT NULL 
        THEN ROUND((COALESCE(SUM(mr.total_cost), 0) / a.purchase_price * 100), 2)
        ELSE 0 
    END as maintenance_cost_ratio_percentage,
    
    -- Time Analysis
    COALESCE(AVG(EXTRACT(days FROM (mr.completed_date - mr.reported_date))), 0) as avg_repair_days,
    COALESCE(SUM(mr.downtime_hours), 0) as total_downtime_hours,
    COALESCE(AVG(mr.downtime_hours), 0) as avg_downtime_per_incident,
    MAX(mr.completed_date) as last_maintenance_date,
    MIN(mr.reported_date) as first_maintenance_date,
    
    -- Warranty Statistics
    COALESCE(COUNT(wc.id), 0) as total_warranty_claims,
    COALESCE(COUNT(CASE WHEN wc.status = 'COMPLETED' THEN 1 END), 0) as successful_warranty_claims,
    COALESCE(COUNT(CASE WHEN wc.status = 'REJECTED' THEN 1 END), 0) as rejected_warranty_claims,
    COALESCE(SUM(wc.actual_amount_saved), 0) as total_warranty_savings,
    COALESCE(AVG(wc.provider_response_time_days), 0) as avg_warranty_response_time,
    
    -- Performance Indicators
    CASE 
        WHEN COALESCE(COUNT(mr.id), 0) = 0 THEN 'EXCELLENT'
        WHEN COALESCE(COUNT(mr.id), 0) <= 2 THEN 'GOOD'
        WHEN COALESCE(COUNT(mr.id), 0) <= 5 THEN 'FAIR'
        WHEN COALESCE(COUNT(mr.id), 0) <= 10 THEN 'POOR'
        ELSE 'CRITICAL'
    END as reliability_rating,
    
    -- Cost Effectiveness
    CASE 
        WHEN a.purchase_price IS NULL OR a.purchase_price = 0 THEN 'UNKNOWN'
        WHEN (COALESCE(SUM(mr.total_cost), 0) / NULLIF(a.purchase_price, 0)) < 0.1 THEN 'EXCELLENT'
        WHEN (COALESCE(SUM(mr.total_cost), 0) / NULLIF(a.purchase_price, 0)) < 0.3 THEN 'GOOD'
        WHEN (COALESCE(SUM(mr.total_cost), 0) / NULLIF(a.purchase_price, 0)) < 0.5 THEN 'FAIR'
        ELSE 'POOR'
    END as cost_effectiveness_rating,
    
    -- Warranty Utilization
    CASE 
        WHEN a.warranty_end_date IS NULL THEN 'NO_WARRANTY'
        WHEN a.warranty_end_date < CURRENT_DATE THEN 'EXPIRED'
        WHEN COALESCE(COUNT(wc.id), 0) = 0 THEN 'UNUSED'
        WHEN (COALESCE(COUNT(CASE WHEN wc.status = 'COMPLETED' THEN 1 END), 0)::DECIMAL / NULLIF(COUNT(wc.id), 0)) >= 0.8 THEN 'EXCELLENT'
        WHEN (COALESCE(COUNT(CASE WHEN wc.status = 'COMPLETED' THEN 1 END), 0)::DECIMAL / NULLIF(COUNT(wc.id), 0)) >= 0.6 THEN 'GOOD'
        ELSE 'POOR'
    END as warranty_utilization_rating,
    
    -- Current Status Indicators
    CASE 
        WHEN a.warranty_end_date IS NOT NULL AND a.warranty_end_date > CURRENT_DATE THEN true
        ELSE false
    END as warranty_active,
    
    CASE 
        WHEN a.warranty_end_date IS NOT NULL AND a.warranty_end_date BETWEEN CURRENT_DATE AND (CURRENT_DATE + INTERVAL '30 days') THEN true
        ELSE false
    END as warranty_expiring_soon,
    
    -- Next Maintenance Prediction (Simple rule-based)
    CASE 
        WHEN MAX(mr.completed_date) IS NULL THEN (a.purchase_date + INTERVAL '6 months')
        ELSE (MAX(mr.completed_date) + INTERVAL '6 months')
    END as predicted_next_maintenance_date

FROM public.assets a
LEFT JOIN public.maintenance_records mr ON a.id = mr.asset_id AND mr.status = 'COMPLETED'
LEFT JOIN public.warranty_claims wc ON a.id = wc.asset_id
GROUP BY 
    a.id, a.asset_code, a.asset_name, a.category, a.department, a.status, 
    a.condition, a.purchase_date, a.purchase_price, a.assigned_to, a.warranty_end_date;

-- ============================================================================
-- 7. INDEXES FOR PERFORMANCE
-- ============================================================================

-- Assets table indexes
CREATE INDEX IF NOT EXISTS idx_assets_asset_code ON public.assets(asset_code);
CREATE INDEX IF NOT EXISTS idx_assets_category ON public.assets(category);
CREATE INDEX IF NOT EXISTS idx_assets_department ON public.assets(department);
CREATE INDEX IF NOT EXISTS idx_assets_status ON public.assets(status);
CREATE INDEX IF NOT EXISTS idx_assets_assigned_to ON public.assets(assigned_to);
CREATE INDEX IF NOT EXISTS idx_assets_warranty_end_date ON public.assets(warranty_end_date);
CREATE INDEX IF NOT EXISTS idx_assets_next_maintenance_due ON public.assets(next_maintenance_due);

-- Maintenance records indexes
CREATE INDEX IF NOT EXISTS idx_maintenance_asset_id ON public.maintenance_records(asset_id);
CREATE INDEX IF NOT EXISTS idx_maintenance_type ON public.maintenance_records(maintenance_type);
CREATE INDEX IF NOT EXISTS idx_maintenance_status ON public.maintenance_records(status);
CREATE INDEX IF NOT EXISTS idx_maintenance_reported_date ON public.maintenance_records(reported_date);
CREATE INDEX IF NOT EXISTS idx_maintenance_completed_date ON public.maintenance_records(completed_date);

-- Warranty claims indexes
CREATE INDEX IF NOT EXISTS idx_warranty_claims_asset_id ON public.warranty_claims(asset_id);
CREATE INDEX IF NOT EXISTS idx_warranty_claims_status ON public.warranty_claims(status);
CREATE INDEX IF NOT EXISTS idx_warranty_claims_submitted_date ON public.warranty_claims(claim_submitted_date);

-- Composite indexes for common queries
CREATE INDEX IF NOT EXISTS idx_assets_dept_status ON public.assets(department, status);
CREATE INDEX IF NOT EXISTS idx_maintenance_asset_type ON public.maintenance_records(asset_id, maintenance_type);

-- ============================================================================
-- 8. TRIGGERS FOR AUTOMATIC UPDATES
-- ============================================================================

-- Function to update asset statistics when maintenance records change
CREATE OR REPLACE FUNCTION public.update_asset_maintenance_stats()
RETURNS TRIGGER AS $$
BEGIN
    -- Update asset statistics when maintenance record is inserted/updated/deleted
    UPDATE public.assets 
    SET 
        total_repairs = (
            SELECT COUNT(*) 
            FROM public.maintenance_records 
            WHERE asset_id = COALESCE(NEW.asset_id, OLD.asset_id) 
            AND status = 'COMPLETED'
        ),
        total_maintenance_cost = (
            SELECT COALESCE(SUM(total_cost), 0) 
            FROM public.maintenance_records 
            WHERE asset_id = COALESCE(NEW.asset_id, OLD.asset_id) 
            AND status = 'COMPLETED'
        ),
        last_maintenance_date = (
            SELECT MAX(completed_date) 
            FROM public.maintenance_records 
            WHERE asset_id = COALESCE(NEW.asset_id, OLD.asset_id) 
            AND status = 'COMPLETED'
        ),
        updated_at = now()
    WHERE id = COALESCE(NEW.asset_id, OLD.asset_id);
    
    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to update asset warranty statistics
CREATE OR REPLACE FUNCTION public.update_asset_warranty_stats()
RETURNS TRIGGER AS $$
BEGIN
    -- Update warranty statistics when warranty claim changes
    UPDATE public.assets 
    SET 
        total_warranty_claims = (
            SELECT COUNT(*) 
            FROM public.warranty_claims 
            WHERE asset_id = COALESCE(NEW.asset_id, OLD.asset_id)
        ),
        successful_warranty_claims = (
            SELECT COUNT(*) 
            FROM public.warranty_claims 
            WHERE asset_id = COALESCE(NEW.asset_id, OLD.asset_id) 
            AND status = 'COMPLETED'
        ),
        updated_at = now()
    WHERE id = COALESCE(NEW.asset_id, OLD.asset_id);
    
    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create triggers
DROP TRIGGER IF EXISTS trigger_update_asset_maintenance_stats ON public.maintenance_records;
CREATE TRIGGER trigger_update_asset_maintenance_stats
    AFTER INSERT OR UPDATE OR DELETE ON public.maintenance_records
    FOR EACH ROW
    EXECUTE FUNCTION public.update_asset_maintenance_stats();

DROP TRIGGER IF EXISTS trigger_update_asset_warranty_stats ON public.warranty_claims;
CREATE TRIGGER trigger_update_asset_warranty_stats
    AFTER INSERT OR UPDATE OR DELETE ON public.warranty_claims
    FOR EACH ROW
    EXECUTE FUNCTION public.update_asset_warranty_stats();

-- ============================================================================
-- 9. RLS POLICIES
-- ============================================================================

-- Enable RLS on all tables
ALTER TABLE public.assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.maintenance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.warranty_claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.asset_import_batches ENABLE ROW LEVEL SECURITY;

-- Assets policies
CREATE POLICY "assets_view_policy" ON public.assets FOR SELECT USING (
    -- Service role has full access
    (auth.jwt() ->> 'role') = 'service_role' OR
    -- Authenticated users can view assets in their department or assigned to them
    (auth.uid() IS NOT NULL AND (
        department::text = (SELECT role FROM public.profiles WHERE id = auth.uid()) OR
        assigned_to = auth.uid() OR
        -- Admin and HR can view all
        (SELECT role FROM public.profiles WHERE id = auth.uid()) IN ('admin', 'hr_admin')
    ))
);

CREATE POLICY "assets_insert_policy" ON public.assets FOR INSERT WITH CHECK (
    (auth.jwt() ->> 'role') = 'service_role' OR
    (auth.uid() IS NOT NULL AND (
        (SELECT role FROM public.profiles WHERE id = auth.uid()) IN ('admin', 'hr_admin', 'hr_staff')
    ))
);

CREATE POLICY "assets_update_policy" ON public.assets FOR UPDATE USING (
    (auth.jwt() ->> 'role') = 'service_role' OR
    (auth.uid() IS NOT NULL AND (
        assigned_to = auth.uid() OR
        (SELECT role FROM public.profiles WHERE id = auth.uid()) IN ('admin', 'hr_admin', 'hr_staff')
    ))
);

-- Maintenance records policies
CREATE POLICY "maintenance_view_policy" ON public.maintenance_records FOR SELECT USING (
    (auth.jwt() ->> 'role') = 'service_role' OR
    (auth.uid() IS NOT NULL AND (
        created_by = auth.uid() OR
        reported_by = auth.uid() OR
        EXISTS (
            SELECT 1 FROM public.assets a 
            WHERE a.id = asset_id AND (
                a.assigned_to = auth.uid() OR
                (SELECT role FROM public.profiles WHERE id = auth.uid()) IN ('admin', 'hr_admin')
            )
        )
    ))
);

CREATE POLICY "maintenance_insert_policy" ON public.maintenance_records FOR INSERT WITH CHECK (
    (auth.jwt() ->> 'role') = 'service_role' OR
    (auth.uid() IS NOT NULL)
);

-- Warranty claims policies  
CREATE POLICY "warranty_claims_view_policy" ON public.warranty_claims FOR SELECT USING (
    (auth.jwt() ->> 'role') = 'service_role' OR
    (auth.uid() IS NOT NULL AND (
        created_by = auth.uid() OR
        EXISTS (
            SELECT 1 FROM public.assets a 
            WHERE a.id = asset_id AND (
                a.assigned_to = auth.uid() OR
                (SELECT role FROM public.profiles WHERE id = auth.uid()) IN ('admin', 'hr_admin')
            )
        )
    ))
);

-- Import batches policies
CREATE POLICY "import_batches_view_policy" ON public.asset_import_batches FOR SELECT USING (
    (auth.jwt() ->> 'role') = 'service_role' OR
    (auth.uid() IS NOT NULL AND (
        imported_by = auth.uid() OR
        (SELECT role FROM public.profiles WHERE id = auth.uid()) IN ('admin', 'hr_admin')
    ))
);

-- ============================================================================
-- 10. FUNCTIONS FOR ASSET MANAGEMENT
-- ============================================================================

-- Function to calculate asset depreciation
CREATE OR REPLACE FUNCTION public.calculate_asset_depreciation(
    asset_id UUID
) RETURNS DECIMAL AS $$
DECLARE
    asset_record RECORD;
    years_owned DECIMAL;
    depreciation_rate DECIMAL;
    current_value DECIMAL;
BEGIN
    SELECT * INTO asset_record FROM public.assets WHERE id = asset_id;
    
    IF NOT FOUND OR asset_record.purchase_price IS NULL THEN
        RETURN 0;
    END IF;
    
    years_owned := EXTRACT(days FROM (CURRENT_DATE - asset_record.purchase_date)) / 365.0;
    depreciation_rate := 1.0 / COALESCE(asset_record.depreciation_years, 5);
    
    current_value := asset_record.purchase_price * GREATEST(0, 1 - (years_owned * depreciation_rate));
    
    RETURN current_value;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get maintenance summary for an asset
CREATE OR REPLACE FUNCTION public.get_asset_maintenance_summary(
    asset_id UUID
) RETURNS TABLE (
    total_incidents INTEGER,
    total_cost DECIMAL,
    avg_cost DECIMAL,
    last_maintenance DATE,
    reliability_score DECIMAL,
    recommendation TEXT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        COALESCE(COUNT(mr.id)::INTEGER, 0) as total_incidents,
        COALESCE(SUM(mr.total_cost), 0) as total_cost,
        COALESCE(AVG(mr.total_cost), 0) as avg_cost,
        MAX(mr.completed_date) as last_maintenance,
        CASE 
            WHEN COUNT(mr.id) = 0 THEN 1.00
            WHEN COUNT(mr.id) <= 2 THEN 0.90
            WHEN COUNT(mr.id) <= 5 THEN 0.70
            ELSE 0.50
        END as reliability_score,
        CASE 
            WHEN COUNT(mr.id) = 0 THEN 'Asset performing well'
            WHEN COUNT(mr.id) <= 2 THEN 'Good performance, continue monitoring'
            WHEN COUNT(mr.id) <= 5 THEN 'Consider preventive maintenance'
            ELSE 'Recommend replacement or major overhaul'
        END as recommendation
    FROM public.maintenance_records mr
    WHERE mr.asset_id = get_asset_maintenance_summary.asset_id
    AND mr.status = 'COMPLETED';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- 11. SAMPLE DATA & COMMENTS
-- ============================================================================

-- Add table comments
COMMENT ON TABLE public.assets IS 'Comprehensive asset management with maintenance and warranty tracking';
COMMENT ON TABLE public.maintenance_records IS 'Detailed maintenance history for each asset';
COMMENT ON TABLE public.warranty_claims IS 'Warranty claims tracking with provider information';
COMMENT ON TABLE public.asset_import_batches IS 'Import batch tracking for data migration and updates';

-- Add column comments for important fields
COMMENT ON COLUMN public.assets.reliability_score IS 'Calculated reliability score (0.00-1.00) based on maintenance history';
COMMENT ON COLUMN public.maintenance_records.downtime_hours IS 'Hours the asset was unavailable due to this maintenance';
COMMENT ON COLUMN public.warranty_claims.actual_amount_saved IS 'Actual money saved through warranty coverage';

-- Grant permissions
GRANT SELECT, INSERT, UPDATE ON public.assets TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.maintenance_records TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.warranty_claims TO authenticated;
GRANT SELECT, INSERT ON public.asset_import_batches TO authenticated;

-- Grant usage on sequences
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO authenticated;
