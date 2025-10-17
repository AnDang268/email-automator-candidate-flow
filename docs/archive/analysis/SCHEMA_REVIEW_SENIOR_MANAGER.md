# 🎯 Database Schema Review - Senior Manager Perspective
**Date:** 2025-09-30
**Reviewer Role:** Senior IT Manager / Asset Manager
**Goal:** Identify missing columns to avoid future schema changes

---

## 📋 Review Methodology

### Business Requirements (Senior Manager View):
1. **Financial Tracking**: Budget, depreciation, cost center
2. **Compliance**: Audit trails, warranty, insurance, legal
3. **Lifecycle Management**: Full asset/contract lifecycle
4. **Risk Management**: SLA, penalties, critical dependencies
5. **Reporting**: Analytics, KPIs, dashboards
6. **Integration**: External systems, APIs, sync
7. **Approval Workflows**: Multi-level approvals
8. **Performance Tracking**: Metrics, reviews, ratings

---

## 1️⃣ CONTRACTS TABLE - Missing Columns

### Current Schema Review:
✅ Has: contract_number, title, type, counterparty, dates, value, payment
✅ Has: admin access (username/password)
✅ Has: alert system (days_until_expiry, alert_status)

### 🔴 CRITICAL MISSING:

#### Financial & Budget:
- `budget_code` VARCHAR(50) - Link to accounting system
- `cost_center` VARCHAR(50) - Department budget allocation
- `annual_budget_allocated` DECIMAL(15,2)
- `actual_spend_ytd` DECIMAL(15,2) - Year to date spend
- `estimated_total_cost` DECIMAL(15,2) - Total contract lifetime cost
- `payment_method` VARCHAR(20) - Bank transfer, credit card, etc
- `bank_account_used` VARCHAR(50)
- `tax_rate` DECIMAL(5,2) - VAT/GST
- `tax_amount` DECIMAL(15,2)

#### Compliance & Legal:
- `contract_owner` UUID - Person responsible (not just created_by)
- `legal_review_status` VARCHAR(20) - Pending, approved, rejected
- `legal_reviewer` UUID - Who approved legally
- `legal_review_date` DATE
- `compliance_requirements` TEXT[] - List of compliance needs
- `insurance_required` BOOLEAN
- `insurance_policy_number` VARCHAR(50)
- `insurance_expiry` DATE
- `contract_template_id` UUID - Standard template used
- `deviations_from_template` TEXT - Legal deviations noted

#### Performance & SLA:
- `sla_terms` TEXT - Service Level Agreement details
- `sla_response_time` INTEGER - Hours
- `sla_resolution_time` INTEGER - Hours
- `sla_uptime_percentage` DECIMAL(5,2) - 99.9%
- `penalty_clause` TEXT - What happens if breach
- `performance_bonus_clause` TEXT
- `last_performance_review_date` DATE
- `performance_rating` INTEGER - 1-5 stars
- `issues_reported_count` INTEGER
- `issues_resolved_count` INTEGER

#### Risk & Dependencies:
- `risk_level` VARCHAR(20) - Low, medium, high, critical
- `business_criticality` VARCHAR(20) - Can we operate without it?
- `backup_vendor` TEXT - Alternative supplier
- `exit_strategy` TEXT - How to migrate away
- `dependencies` TEXT[] - What depends on this contract
- `single_point_of_failure` BOOLEAN

#### Approval & Workflow:
- `approval_workflow_id` UUID
- `approval_status` VARCHAR(20) - Draft, pending, approved
- `approved_by` UUID[]
- `approval_date` DATE
- `rejection_reason` TEXT
- `requires_board_approval` BOOLEAN

#### Notifications & Stakeholders:
- `notification_email_list` TEXT[]
- `stakeholders` UUID[] - All people who need to know
- `cc_on_renewal` TEXT[]
- `escalation_contact` UUID

#### Documentation:
- `signed_contract_url` TEXT - Link to signed PDF
- `amendment_urls` TEXT[] - All amendments
- `invoice_urls` TEXT[]
- `correspondence_folder_url` TEXT

---

## 2️⃣ USER_RESOURCES TABLE - Missing Columns

### Current Schema Review:
✅ Has: employee info, resource info, access info, dates
✅ Has: SIM card fields, device fields

### 🔴 CRITICAL MISSING:

#### Handover & Lifecycle:
- `allocation_approval_by` UUID - Manager who approved
- `allocation_approval_date` DATE
- `handover_checklist_completed` BOOLEAN
- `handover_document_url` TEXT
- `training_required` BOOLEAN
- `training_completed_date` DATE
- `user_acknowledgment_signed` BOOLEAN
- `user_signature_url` TEXT

#### Financial:
- `monthly_cost` DECIMAL(10,2) - License cost per month
- `annual_cost` DECIMAL(10,2)
- `cost_center` VARCHAR(50)
- `billable_to_client` BOOLEAN
- `client_name` TEXT

#### Compliance:
- `data_classification` VARCHAR(20) - Public, internal, confidential
- `gdpr_relevant` BOOLEAN
- `data_retention_period` INTEGER - Days
- `last_access_review_date` DATE
- `access_review_frequency` INTEGER - Days
- `compliance_tags` TEXT[]

#### Security:
- `mfa_enabled` BOOLEAN
- `last_password_change` DATE
- `password_expiry_date` DATE
- `security_questions_set` BOOLEAN
- `vpn_required` BOOLEAN
- `ip_restriction` TEXT[]
- `access_from_mobile` BOOLEAN

#### Usage Tracking:
- `last_used_date` TIMESTAMP
- `usage_frequency` VARCHAR(20) - Daily, weekly, monthly
- `concurrent_users_allowed` INTEGER
- `actual_concurrent_users` INTEGER
- `license_utilization_percentage` DECIMAL(5,2)

#### Integration:
- `sso_enabled` BOOLEAN
- `sso_provider` VARCHAR(50)
- `ad_sync_enabled` BOOLEAN
- `external_id` VARCHAR(100) - ID in external system
- `sync_status` VARCHAR(20)
- `last_sync_date` TIMESTAMP

---

## 3️⃣ BASIC_ASSETS TABLE - Missing Columns

### Current Schema Review:
✅ Has: asset code, name, category, department, assignment
✅ Has: technical specs (CPU, RAM, etc)
✅ Has: purchase info, warranty

### 🔴 CRITICAL MISSING:

#### Financial & Depreciation:
- `book_value` DECIMAL(15,2) - Current accounting value
- `salvage_value` DECIMAL(15,2) - End of life value
- `depreciation_method` VARCHAR(20) - Straight line, declining
- `depreciation_rate` DECIMAL(5,2) - % per year
- `accumulated_depreciation` DECIMAL(15,2)
- `last_depreciation_date` DATE
- `cost_center` VARCHAR(50)
- `capitalized` BOOLEAN - Is it a capital asset?
- `asset_tag_number` VARCHAR(50) - Physical tag on asset

#### Maintenance & Service:
- `maintenance_schedule` VARCHAR(20) - Monthly, quarterly, annual
- `last_maintenance_date` DATE
- `next_maintenance_date` DATE
- `maintenance_contract_id` UUID - Link to contract
- `service_provider` TEXT
- `service_contact_number` VARCHAR(20)
- `maintenance_cost_ytd` DECIMAL(10,2)
- `total_maintenance_cost` DECIMAL(10,2) - Lifetime

#### Lifecycle & Disposal:
- `expected_useful_life` INTEGER - Years
- `actual_age` INTEGER - Years since purchase
- `replacement_due_date` DATE
- `replacement_budget_allocated` DECIMAL(15,2)
- `disposal_method` VARCHAR(50) - Sell, recycle, destroy
- `disposal_date` DATE
- `disposal_value` DECIMAL(10,2)
- `disposal_certificate_url` TEXT
- `data_wiping_certificate_url` TEXT

#### Insurance & Risk:
- `insured` BOOLEAN
- `insurance_policy_number` VARCHAR(50)
- `insurance_value` DECIMAL(15,2)
- `last_insurance_claim_date` DATE
- `theft_reported` BOOLEAN
- `theft_report_number` VARCHAR(50)
- `recovery_date` DATE

#### Location Tracking:
- `building` VARCHAR(50)
- `floor` VARCHAR(20)
- `room` VARCHAR(20)
- `desk_number` VARCHAR(20)
- `gps_coordinates` VARCHAR(50) - For mobile assets
- `last_location_update` TIMESTAMP
- `location_history` JSONB - Track movements

#### Performance & Quality:
- `performance_rating` INTEGER - 1-5
- `reliability_rating` INTEGER - 1-5
- `downtime_hours_ytd` DECIMAL(10,2)
- `incident_count` INTEGER
- `last_incident_date` DATE

#### Software & Licensing (for computers):
- `os_license_key` TEXT
- `office_license_key` TEXT
- `antivirus_installed` BOOLEAN
- `antivirus_expiry` DATE
- `last_security_scan` DATE
- `compliance_scan_status` VARCHAR(20)

#### Energy & Environment:
- `power_consumption_watts` INTEGER
- `energy_rating` VARCHAR(10) - Energy star rating
- `carbon_footprint` DECIMAL(10,2)
- `recyclable` BOOLEAN

---

## 4️⃣ NETWORK_DEVICES TABLE - Missing Columns

### 🔴 CRITICAL MISSING:

#### Network Performance:
- `bandwidth_capacity` VARCHAR(20) - 1Gbps, 10Gbps
- `current_bandwidth_usage` DECIMAL(5,2) - Percentage
- `latency_ms` INTEGER
- `packet_loss_percentage` DECIMAL(5,2)
- `uptime_percentage` DECIMAL(5,2)
- `last_outage_date` TIMESTAMP
- `total_downtime_hours_ytd` DECIMAL(10,2)

#### Security:
- `firewall_rules_count` INTEGER
- `last_security_audit` DATE
- `vulnerabilities_count` INTEGER
- `last_penetration_test` DATE
- `security_compliance_status` VARCHAR(20)
- `encrypted_traffic` BOOLEAN

#### Monitoring:
- `monitoring_tool` VARCHAR(50) - Nagios, Zabbix, etc
- `monitoring_enabled` BOOLEAN
- `alert_threshold_cpu` INTEGER
- `alert_threshold_memory` INTEGER
- `alert_emails` TEXT[]
- `snmp_enabled` BOOLEAN
- `snmp_community_string` TEXT

#### Configuration:
- `config_backup_url` TEXT
- `last_config_backup` TIMESTAMP
- `config_change_log` JSONB
- `vlan_configuration` JSONB
- `routing_table_snapshot` TEXT

---

## 📊 PRIORITY RECOMMENDATIONS

### 🔴 HIGH PRIORITY (Implement Now):
1. **Financial columns**: cost_center, budget tracking for all tables
2. **Compliance**: approval workflows, legal review status
3. **Lifecycle**: depreciation, disposal tracking
4. **Performance**: SLA tracking, performance ratings

### 🟡 MEDIUM PRIORITY (Next Quarter):
1. **Integration**: External system IDs, sync status
2. **Security**: MFA tracking, access reviews
3. **Insurance**: Policy tracking across all assets

### 🟢 LOW PRIORITY (Future):
1. **Advanced analytics**: ML predictions, trend analysis
2. **IoT integration**: Real-time sensor data
3. **Environmental**: Carbon footprint tracking

---

## 🎯 NEXT STEPS

1. **Create migration** adding critical missing columns
2. **Update import scripts** to populate new columns
3. **Update UI** to display/edit new fields
4. **Create reports** utilizing new columns
5. **Train team** on new fields

---

**Estimated Additional Columns:**
- Contracts: +35 columns
- User Resources: +25 columns
- Basic Assets: +40 columns
- Network Devices: +20 columns

**Total: ~120 new columns across 4 tables**
