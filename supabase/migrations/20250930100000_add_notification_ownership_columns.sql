-- ============================================================================
-- Add Notification & Ownership Columns for Email Alerts
-- Created: 2025-09-30
-- Purpose: Enable automated email notifications for contract/asset expiry
-- Requirement: System needs to know WHO to notify when something expires
-- ============================================================================

-- ========== CONTRACTS TABLE ==========
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS contract_owner UUID REFERENCES auth.users(id);
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS contract_owner_email TEXT;
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS contract_owner_name TEXT;
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS primary_contact_person TEXT;
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS primary_contact_email TEXT;
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS primary_contact_phone TEXT;

-- Department manager who should be notified
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS department_manager UUID REFERENCES auth.users(id);
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS department_manager_email TEXT;

-- Multi-recipient notifications
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS notification_recipients TEXT[]; -- Email list for alerts
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS cc_recipients TEXT[]; -- CC list
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS escalation_recipients TEXT[]; -- Escalation if no action

-- Notification preferences
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS notify_before_days INTEGER DEFAULT 30; -- Alert X days before expiry
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS notification_frequency VARCHAR(20) DEFAULT 'WEEKLY'; -- DAILY, WEEKLY, MONTHLY
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS last_notification_sent_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS notification_count INTEGER DEFAULT 0;
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS notification_enabled BOOLEAN DEFAULT true;

-- Approval workflow for renewals
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS renewal_approver UUID REFERENCES auth.users(id);
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS renewal_approver_email TEXT;
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS requires_approval BOOLEAN DEFAULT false;
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS approval_status VARCHAR(20) DEFAULT 'PENDING';

COMMENT ON COLUMN contracts.contract_owner IS 'Person responsible for this contract (gets all notifications)';
COMMENT ON COLUMN contracts.notification_recipients IS 'Additional emails to notify about expiry/renewals';
COMMENT ON COLUMN contracts.department_manager IS 'Manager who approves renewals/changes';


-- ========== USER_RESOURCES TABLE ==========
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS resource_owner UUID REFERENCES auth.users(id);
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS resource_owner_email TEXT;

-- Manager for approval/handover
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS manager_id UUID REFERENCES auth.users(id);
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS manager_email TEXT;

-- HR/IT contact for employee lifecycle
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS hr_contact TEXT; -- HR person managing this employee
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS it_contact TEXT; -- IT support person
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS notification_recipients TEXT[];

-- Handover notifications
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS notify_on_allocation BOOLEAN DEFAULT true;
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS notify_on_return BOOLEAN DEFAULT true;
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS notify_on_expiry BOOLEAN DEFAULT true;
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS expiry_notification_days INTEGER DEFAULT 14; -- Alert 14 days before expiry
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS last_notification_sent_at TIMESTAMP WITH TIME ZONE;

-- Exit process (when employee leaves)
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS exit_notification_sent BOOLEAN DEFAULT false;
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS exit_checklist_completed BOOLEAN DEFAULT false;
ALTER TABLE user_resources ADD COLUMN IF NOT EXISTS exit_approved_by UUID REFERENCES auth.users(id);

COMMENT ON COLUMN user_resources.manager_id IS 'Direct manager who approves allocation/return';
COMMENT ON COLUMN user_resources.resource_owner IS 'IT person managing this resource';


-- ========== BASIC_ASSETS TABLE ==========
ALTER TABLE basic_assets ADD COLUMN IF NOT EXISTS asset_owner UUID REFERENCES auth.users(id);
ALTER TABLE basic_assets ADD COLUMN IF NOT EXISTS asset_owner_email TEXT;
ALTER TABLE basic_assets ADD COLUMN IF NOT EXISTS asset_owner_name TEXT;

-- Department manager
ALTER TABLE basic_assets ADD COLUMN IF NOT EXISTS department_manager UUID REFERENCES auth.users(id);
ALTER TABLE basic_assets ADD COLUMN IF NOT EXISTS department_manager_email TEXT;

-- IT/Asset manager
ALTER TABLE basic_assets ADD COLUMN IF NOT EXISTS asset_custodian UUID REFERENCES auth.users(id); -- Person physically managing asset
ALTER TABLE basic_assets ADD COLUMN IF NOT EXISTS asset_custodian_email TEXT;

-- Notification settings
ALTER TABLE basic_assets ADD COLUMN IF NOT EXISTS notification_recipients TEXT[];
ALTER TABLE basic_assets ADD COLUMN IF NOT EXISTS maintenance_notification_enabled BOOLEAN DEFAULT true;
ALTER TABLE basic_assets ADD COLUMN IF NOT EXISTS warranty_notification_enabled BOOLEAN DEFAULT true;
ALTER TABLE basic_assets ADD COLUMN IF NOT EXISTS notify_before_warranty_expiry_days INTEGER DEFAULT 30;
ALTER TABLE basic_assets ADD COLUMN IF NOT EXISTS notify_before_maintenance_days INTEGER DEFAULT 7;
ALTER TABLE basic_assets ADD COLUMN IF NOT EXISTS last_notification_sent_at TIMESTAMP WITH TIME ZONE;

COMMENT ON COLUMN basic_assets.asset_owner IS 'Person/Department owning this asset (budget owner)';
COMMENT ON COLUMN basic_assets.asset_custodian IS 'Person physically managing/maintaining asset';


-- ========== NETWORK_DEVICES TABLE ==========
ALTER TABLE network_devices ADD COLUMN IF NOT EXISTS device_owner UUID REFERENCES auth.users(id);
ALTER TABLE network_devices ADD COLUMN IF NOT EXISTS device_owner_email TEXT;

-- IT Network team
ALTER TABLE network_devices ADD COLUMN IF NOT EXISTS network_admin UUID REFERENCES auth.users(id);
ALTER TABLE network_devices ADD COLUMN IF NOT EXISTS network_admin_email TEXT;
ALTER TABLE network_devices ADD COLUMN IF NOT EXISTS backup_admin UUID REFERENCES auth.users(id);

-- Alerts for critical devices
ALTER TABLE network_devices ADD COLUMN IF NOT EXISTS critical_device BOOLEAN DEFAULT false;
ALTER TABLE network_devices ADD COLUMN IF NOT EXISTS alert_recipients TEXT[]; -- For outage alerts
ALTER TABLE network_devices ADD COLUMN IF NOT EXISTS sms_alert_enabled BOOLEAN DEFAULT false;
ALTER TABLE network_devices ADD COLUMN IF NOT EXISTS sms_alert_numbers TEXT[];
ALTER TABLE network_devices ADD COLUMN IF NOT EXISTS alert_on_downtime BOOLEAN DEFAULT true;
ALTER TABLE network_devices ADD COLUMN IF NOT EXISTS alert_on_high_usage BOOLEAN DEFAULT false;
ALTER TABLE network_devices ADD COLUMN IF NOT EXISTS last_alert_sent_at TIMESTAMP WITH TIME ZONE;

COMMENT ON COLUMN network_devices.network_admin IS 'Primary IT person managing this device';
COMMENT ON COLUMN network_devices.alert_recipients IS 'Emails to notify on device issues';


-- ========== CREATE INDEXES FOR PERFORMANCE ==========
CREATE INDEX IF NOT EXISTS idx_contracts_owner ON contracts(contract_owner);
CREATE INDEX IF NOT EXISTS idx_contracts_dept_manager ON contracts(department_manager);
CREATE INDEX IF NOT EXISTS idx_contracts_notification_enabled ON contracts(notification_enabled) WHERE notification_enabled = true;

CREATE INDEX IF NOT EXISTS idx_user_resources_manager ON user_resources(manager_id);
CREATE INDEX IF NOT EXISTS idx_user_resources_owner ON user_resources(resource_owner);

CREATE INDEX IF NOT EXISTS idx_basic_assets_owner ON basic_assets(asset_owner);
CREATE INDEX IF NOT EXISTS idx_basic_assets_custodian ON basic_assets(asset_custodian);

CREATE INDEX IF NOT EXISTS idx_network_devices_admin ON network_devices(network_admin);
CREATE INDEX IF NOT EXISTS idx_network_devices_critical ON network_devices(critical_device) WHERE critical_device = true;


-- ========== CREATE VIEW FOR EMAIL NOTIFICATIONS ==========

-- View: Contracts expiring soon (need to send emails)
-- Using SECURITY INVOKER to enforce RLS policies of the querying user
CREATE OR REPLACE VIEW contracts_expiring_soon
WITH (security_invoker=true) AS
SELECT
    c.id,
    c.contract_number,
    c.contract_title,
    c.counterparty_name,
    c.end_date,
    c.days_until_expiry,
    c.contract_owner,
    c.contract_owner_email,
    c.contract_owner_name,
    c.department,
    c.department_manager_email,
    c.notification_recipients,
    c.notify_before_days,
    c.last_notification_sent_at,
    c.notification_enabled,
    u.email as owner_user_email,
    u.raw_user_meta_data->>'full_name' as owner_full_name
FROM contracts c
LEFT JOIN auth.users u ON c.contract_owner = u.id
WHERE
    c.status = 'ACTIVE'
    AND c.notification_enabled = true
    AND c.days_until_expiry IS NOT NULL
    AND c.days_until_expiry <= c.notify_before_days
    AND c.days_until_expiry > 0
ORDER BY c.days_until_expiry ASC;

COMMENT ON VIEW contracts_expiring_soon IS 'Contracts that need expiry notifications sent';


-- View: Assets with warranty expiring
-- Using SECURITY INVOKER to enforce RLS policies of the querying user
CREATE OR REPLACE VIEW assets_warranty_expiring
WITH (security_invoker=true) AS
SELECT
    a.id,
    a.asset_code,
    a.asset_name,
    a.category,
    a.warranty_expiry,
    a.assigned_to,
    a.department,
    a.asset_owner,
    a.asset_owner_email,
    a.asset_custodian_email,
    a.notification_recipients,
    a.notify_before_warranty_expiry_days,
    EXTRACT(DAY FROM (a.warranty_expiry - CURRENT_DATE)) as days_until_warranty_expiry
FROM basic_assets a
WHERE
    a.warranty_expiry IS NOT NULL
    AND a.warranty_notification_enabled = true
    AND a.warranty_expiry > CURRENT_DATE
    AND a.warranty_expiry <= CURRENT_DATE + (a.notify_before_warranty_expiry_days || ' days')::INTERVAL
ORDER BY a.warranty_expiry ASC;

COMMENT ON VIEW assets_warranty_expiring IS 'Assets with warranty expiring soon';


-- ========== NOTIFICATION LOG TABLE (Track sent emails) ==========
CREATE TABLE IF NOT EXISTS notification_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- What was notified
    entity_type VARCHAR(50) NOT NULL, -- 'contract', 'asset', 'user_resource', 'network_device'
    entity_id UUID NOT NULL,
    entity_reference TEXT, -- contract_number, asset_code, etc

    -- Notification details
    notification_type VARCHAR(50) NOT NULL, -- 'EXPIRY_WARNING', 'RENEWAL_REMINDER', 'MAINTENANCE_DUE'
    notification_subject TEXT,
    notification_body TEXT,

    -- Recipients
    recipients TEXT[] NOT NULL, -- Who received the email
    cc_recipients TEXT[],

    -- Status
    sent_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    status VARCHAR(20) DEFAULT 'SENT', -- SENT, FAILED, BOUNCED
    error_message TEXT,

    -- Response tracking
    email_opened BOOLEAN DEFAULT false,
    email_opened_at TIMESTAMP WITH TIME ZONE,
    action_taken BOOLEAN DEFAULT false, -- Did they respond/renew?
    action_taken_at TIMESTAMP WITH TIME ZONE,

    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_notification_logs_entity ON notification_logs(entity_type, entity_id);
CREATE INDEX idx_notification_logs_sent_at ON notification_logs(sent_at DESC);
CREATE INDEX idx_notification_logs_status ON notification_logs(status);

COMMENT ON TABLE notification_logs IS 'Track all email notifications sent by the system';


-- ========== SAMPLE DATA UPDATE (Add notification fields to existing data) ==========
-- This will be run after import to set default values

-- Set IT department manager as default contract owner for existing contracts
-- (You can update this later with actual owners)
COMMENT ON TABLE contracts IS 'Updated with notification and ownership tracking for automated alerts';
