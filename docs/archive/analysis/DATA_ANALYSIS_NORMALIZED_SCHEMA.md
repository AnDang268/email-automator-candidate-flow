# 🏗️ Database Schema Analysis - Normalized Design

**Date:** 2025-10-01
**Purpose:** Analyze Excel data and design CHUẨN database schema
**Approach:** Entity-Relationship Analysis → Normalization → Clean Schema

---

## 📊 Current Problem: Schema KHÔNG chuẩn

### ❌ Issues with Current Design:

#### 1. **contracts table = Mixing nhiều entity types**
```sql
CREATE TABLE contracts (
  -- Core contract fields
  contract_number, contract_title,

  -- Internet-specific (chỉ 1 loại contract dùng)
  wifi_ssid, wifi_password, router_model,

  -- Email-specific (chỉ 1 loại khác dùng)
  assigned_user, recovery_email,

  -- Domain-specific (chỉ 1 loại khác dùng)
  dns_servers, ssl_certificate_expiry
);
```

**Vấn đề:** Sparse matrix - Nhiều columns NULL cho mỗi row!

#### 2. **basic_assets table = Mixing 8 loại assets khác nhau**
```sql
CREATE TABLE basic_assets (
  -- Core asset fields
  asset_code, asset_name,

  -- Computer-specific
  cpu, ram, storage,

  -- Mobile-specific
  imei, phone_number, color,

  -- Camera-specific
  app_name, rtsp_url,

  -- Printer-specific
  toner_model, is_network_printer
);
```

**Vấn đề:** Không thể enforce constraints! (Computer MUST have CPU, Mobile MUST have IMEI)

#### 3. **user_resources table = Mixing email, SIM, cloud, licenses**

**Vấn đề:** Tương tự!

---

## 🔍 Step 1: Phân tích Data - Identify TRUE Entities

### Đọc lại 15 sheets Excel:

#### **Group 1: SERVICE CONTRACTS** (Internet, Email providers, Cloud, Software)
```
Sheet 0: Internet, vien thong
Sheet 1: Email Tflexvn
Sheet 5: Misa Amis (Software)
Sheet 6: Workspace (Google Workspace)
```

**Thực chất là:** Subscription-based services
**Common attributes:** provider, monthly_cost, renewal_date, credentials

#### **Group 2: DOMAIN REGISTRATIONS**
```
Sheet 4: Website Domain
```

**Thực chất là:** Domain names (different lifecycle than services)
**Common attributes:** domain_name, registrar, dns, ssl_certificate

#### **Group 3: PHYSICAL ASSETS** (Hardware owned by company)
```
Sheet 2: Server
Sheet 8: Laptops, PC
Sheet 9: Mobiles
Sheet 11: Thiet bi phong hop
Sheet 12: Printers
Sheet 13: Camera
Sheet 14: An Mua thiet bi (Other equipment)
```

**Thực chất là:** Physical assets with warranty, depreciation
**Common attributes:** serial_number, purchase_date, warranty, location

#### **Group 4: DIGITAL ASSETS/ACCOUNTS**
```
Sheet 3: Tai san so (Digital assets like Canva, Adobe accounts)
Sheet 7: Email KTT (Email accounts assigned to employees)
```

**Thực chất là:** Digital credentials/licenses
**Common attributes:** username, password, assigned_to

#### **Group 5: TELECOM RESOURCES**
```
Sheet 10: SIMs
```

**Thực chất là:** SIM cards with phone plans
**Common attributes:** phone_number, carrier, data_plan

---

## 🎯 Step 2: Design Normalized Schema

### **Core Principle: Separate by Business Domain**

---

### 🔷 DOMAIN 1: SERVICE SUBSCRIPTIONS

```sql
-- Parent table: Service subscriptions (recurring contracts)
CREATE TABLE service_subscriptions (
  id UUID PRIMARY KEY,
  subscription_code VARCHAR(50) UNIQUE NOT NULL,
  service_name VARCHAR(255) NOT NULL,
  service_type VARCHAR(50) NOT NULL, -- INTERNET, EMAIL_HOSTING, CLOUD_STORAGE, SOFTWARE_LICENSE
  provider_name VARCHAR(255) NOT NULL,

  -- Billing
  billing_cycle VARCHAR(20), -- MONTHLY, YEARLY
  monthly_cost DECIMAL(15,2),
  annual_cost DECIMAL(15,2),
  currency VARCHAR(10) DEFAULT 'VND',

  -- Lifecycle
  start_date DATE NOT NULL,
  end_date DATE,
  auto_renewal BOOLEAN DEFAULT false,
  status VARCHAR(20), -- ACTIVE, EXPIRED, CANCELLED

  -- Ownership
  department VARCHAR(50),
  owner_id UUID REFERENCES auth.users(id),

  -- Common
  notes TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Child table: Internet subscriptions (type-specific details)
CREATE TABLE internet_subscriptions (
  id UUID PRIMARY KEY,
  subscription_id UUID REFERENCES service_subscriptions(id) ON DELETE CASCADE,

  -- Internet-specific
  bandwidth_mbps INTEGER,
  static_ip BOOLEAN,
  ip_addresses TEXT[],

  -- Router/Modem
  router_model VARCHAR(100),
  router_serial VARCHAR(100),
  router_admin_url TEXT,
  router_username VARCHAR(100),
  router_password TEXT, -- encrypted

  -- WiFi
  wifi_ssid VARCHAR(100),
  wifi_password TEXT, -- encrypted
  wifi_security_type VARCHAR(20), -- WPA2, WPA3

  -- Location
  installation_location VARCHAR(255),

  UNIQUE(subscription_id)
);

-- Child table: Cloud subscriptions (Google Workspace, Office365, etc)
CREATE TABLE cloud_subscriptions (
  id UUID PRIMARY KEY,
  subscription_id UUID REFERENCES service_subscriptions(id) ON DELETE CASCADE,

  -- Cloud-specific
  storage_quota_gb INTEGER,
  user_seats INTEGER,
  current_users_count INTEGER,

  -- Admin
  admin_email VARCHAR(255),
  admin_panel_url TEXT,

  UNIQUE(subscription_id)
);

-- Child table: Software licenses
CREATE TABLE software_licenses (
  id UUID PRIMARY KEY,
  subscription_id UUID REFERENCES service_subscriptions(id) ON DELETE CASCADE,

  -- License info
  license_key TEXT, -- encrypted
  license_type VARCHAR(50), -- PERPETUAL, SUBSCRIPTION, TRIAL
  concurrent_users INTEGER,

  -- Modules (for systems like MISA)
  modules_enabled JSONB, -- {"accounting": true, "crm": true, ...}

  UNIQUE(subscription_id)
);

COMMENT ON TABLE service_subscriptions IS 'Recurring service contracts (Internet, Cloud, Software)';
```

**Benefits:**
- ✅ Parent table = Common fields for ALL subscriptions
- ✅ Child tables = Type-specific details only
- ✅ No sparse data
- ✅ Can enforce NOT NULL constraints on child tables
- ✅ Easy to query: JOIN when need details, parent only for overview

---

### 🔷 DOMAIN 2: DOMAIN NAMES

```sql
CREATE TABLE domain_registrations (
  id UUID PRIMARY KEY,
  domain_name VARCHAR(255) UNIQUE NOT NULL,

  -- Registrar
  registrar_name VARCHAR(255) NOT NULL,
  registrar_account_email VARCHAR(255),
  registrar_login_url TEXT,

  -- DNS
  nameservers TEXT[],
  dns_provider VARCHAR(100),
  dns_records JSONB, -- Store DNS records

  -- SSL/TLS
  ssl_certificate_provider VARCHAR(100),
  ssl_certificate_type VARCHAR(50), -- FREE, PAID, WILDCARD
  ssl_expiry_date DATE,
  ssl_auto_renewal BOOLEAN,

  -- Registration dates
  registration_date DATE NOT NULL,
  expiry_date DATE NOT NULL,
  auto_renewal BOOLEAN DEFAULT true,

  -- Ownership
  department VARCHAR(50),
  technical_contact_id UUID REFERENCES auth.users(id),

  -- Status
  status VARCHAR(20), -- ACTIVE, EXPIRED, TRANSFERRED, CANCELLED

  notes TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

COMMENT ON TABLE domain_registrations IS 'Domain names registered by company';
```

**Why separate from subscriptions?**
- Different lifecycle (registration vs subscription)
- Different attributes (DNS, SSL vs bandwidth, users)
- Different business rules (transfer, WHOIS, etc)

---

### 🔷 DOMAIN 3: PHYSICAL ASSETS (Hardware)

```sql
-- Parent table: All physical assets
CREATE TABLE physical_assets (
  id UUID PRIMARY KEY,
  asset_code VARCHAR(50) UNIQUE NOT NULL,
  asset_category VARCHAR(50) NOT NULL, -- SERVER, COMPUTER, MOBILE, PRINTER, CAMERA, MEETING_EQUIPMENT, OTHER
  asset_type VARCHAR(100), -- Desktop, Laptop, Smartphone, etc

  -- Basic info
  manufacturer VARCHAR(100),
  model VARCHAR(100),
  serial_number VARCHAR(100) UNIQUE,

  -- Purchase
  purchase_date DATE,
  purchase_price DECIMAL(15,2),
  supplier VARCHAR(255),
  invoice_number VARCHAR(100),

  -- Warranty
  warranty_months INTEGER,
  warranty_end_date DATE,
  warranty_provider VARCHAR(255),

  -- Lifecycle
  status VARCHAR(20), -- NEW, IN_USE, IN_REPAIR, RETIRED, DISPOSED
  condition_rating INTEGER, -- 1-5

  -- Location & Assignment
  current_location VARCHAR(255),
  assigned_to_user_id UUID REFERENCES auth.users(id),
  assigned_to_employee_name VARCHAR(255),
  assigned_date DATE,
  department VARCHAR(50),

  -- Depreciation
  depreciation_method VARCHAR(50),
  useful_life_years INTEGER,
  residual_value DECIMAL(15,2),

  notes TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Child: Computers (Laptops, Desktops)
CREATE TABLE computer_assets (
  id UUID PRIMARY KEY,
  asset_id UUID REFERENCES physical_assets(id) ON DELETE CASCADE,

  -- Hardware specs
  cpu_brand VARCHAR(50),
  cpu_model VARCHAR(100),
  cpu_cores INTEGER,
  ram_gb INTEGER,
  storage_type VARCHAR(20), -- SSD, HDD, NVME
  storage_capacity_gb INTEGER,
  gpu_model VARCHAR(100),
  screen_size_inches DECIMAL(4,2),

  -- Software
  operating_system VARCHAR(100),
  os_license_key TEXT, -- encrypted
  installed_software TEXT[],

  -- Network
  hostname VARCHAR(100),
  ip_address INET,
  mac_address MACADDR,

  -- Battery (for laptops)
  has_battery BOOLEAN,
  battery_health_percent INTEGER,

  UNIQUE(asset_id)
);

-- Child: Mobile devices (Phones, Tablets)
CREATE TABLE mobile_assets (
  id UUID PRIMARY KEY,
  asset_id UUID REFERENCES physical_assets(id) ON DELETE CASCADE,

  -- Device info
  imei VARCHAR(20) UNIQUE,
  imei2 VARCHAR(20), -- Dual SIM
  color VARCHAR(50),
  storage_capacity_gb INTEGER,

  -- SIM (link to telecom_resources)
  primary_sim_id UUID REFERENCES telecom_resources(id),
  secondary_sim_id UUID REFERENCES telecom_resources(id),

  -- MDM (Mobile Device Management)
  mdm_enrolled BOOLEAN DEFAULT false,
  mdm_profile_name VARCHAR(100),

  -- Lock status
  is_locked BOOLEAN,
  icloud_account VARCHAR(255), -- For iPhones
  google_account VARCHAR(255), -- For Android

  UNIQUE(asset_id)
);

-- Child: Servers
CREATE TABLE server_assets (
  id UUID PRIMARY KEY,
  asset_id UUID REFERENCES physical_assets(id) ON DELETE CASCADE,

  -- Server specs
  cpu_sockets INTEGER,
  total_cpu_cores INTEGER,
  total_ram_gb INTEGER,
  storage_configuration JSONB, -- RAID info

  -- Network
  hostname VARCHAR(100) UNIQUE,
  ip_addresses INET[],
  mac_addresses MACADDR[],

  -- OS & Software
  operating_system VARCHAR(100),
  installed_services TEXT[],

  -- Remote access
  remote_access_method VARCHAR(50), -- SSH, RDP, IPMI
  remote_access_port INTEGER,
  admin_username VARCHAR(100),
  admin_password TEXT, -- encrypted

  -- Virtualization
  is_virtual_machine BOOLEAN DEFAULT false,
  hypervisor VARCHAR(100),
  host_server_id UUID REFERENCES server_assets(id),

  UNIQUE(asset_id)
);

-- Child: Printers
CREATE TABLE printer_assets (
  id UUID PRIMARY KEY,
  asset_id UUID REFERENCES physical_assets(id) ON DELETE CASCADE,

  -- Printer type
  printer_type VARCHAR(50), -- LASER, INKJET, DOT_MATRIX
  capabilities TEXT[], -- PRINT, SCAN, COPY, FAX
  color_capable BOOLEAN,

  -- Network
  is_network_printer BOOLEAN,
  ip_address INET,
  network_name VARCHAR(100),

  -- Consumables
  toner_model VARCHAR(100),
  drum_model VARCHAR(100),
  estimated_pages_per_toner INTEGER,

  -- Usage tracking
  total_pages_printed INTEGER,
  last_maintenance_date DATE,

  UNIQUE(asset_id)
);

-- Child: Camera/Surveillance
CREATE TABLE camera_assets (
  id UUID PRIMARY KEY,
  asset_id UUID REFERENCES physical_assets(id) ON DELETE CASCADE,

  -- Camera specs
  resolution VARCHAR(20), -- 1080p, 4K
  has_night_vision BOOLEAN,
  has_audio BOOLEAN,
  ptz_capable BOOLEAN, -- Pan-Tilt-Zoom

  -- Network
  ip_address INET,
  rtsp_url TEXT,
  web_interface_url TEXT,
  admin_username VARCHAR(100),
  admin_password TEXT, -- encrypted

  -- Recording
  recording_enabled BOOLEAN,
  storage_type VARCHAR(50), -- LOCAL, NVR, CLOUD
  cloud_service_name VARCHAR(100),
  cloud_app_name VARCHAR(100), -- Hik-Connect, etc

  -- Installation
  installation_location VARCHAR(255),
  viewing_angle_degrees INTEGER,

  UNIQUE(asset_id)
);

-- Child: Meeting Equipment
CREATE TABLE meeting_equipment_assets (
  id UUID PRIMARY KEY,
  asset_id UUID REFERENCES physical_assets(id) ON DELETE CASCADE,

  -- Equipment type
  equipment_type VARCHAR(50), -- TV, PROJECTOR, SPEAKER, MICROPHONE, WHITEBOARD

  -- Connectivity
  connectivity_types TEXT[], -- HDMI, USB, Bluetooth, WiFi, AirPlay

  -- Room assignment
  assigned_room VARCHAR(100),
  is_portable BOOLEAN DEFAULT false,

  UNIQUE(asset_id)
);
```

**Benefits:**
- ✅ Parent-child pattern again
- ✅ Type-specific constraints (Computer MUST have CPU, Mobile MUST have IMEI)
- ✅ Clean queries: Only JOIN child when needed
- ✅ Easy to add new asset types (just add new child table)

---

### 🔷 DOMAIN 4: DIGITAL CREDENTIALS (Accounts, Licenses)

```sql
CREATE TABLE digital_credentials (
  id UUID PRIMARY KEY,
  credential_code VARCHAR(50) UNIQUE NOT NULL,
  credential_type VARCHAR(50) NOT NULL, -- EMAIL_ACCOUNT, DIGITAL_TOOL, SOFTWARE_ACCOUNT
  service_name VARCHAR(255) NOT NULL, -- Gmail, Canva, Adobe, etc

  -- Account info
  username VARCHAR(255),
  email VARCHAR(255),
  password TEXT, -- encrypted

  -- Security
  two_factor_enabled BOOLEAN DEFAULT false,
  recovery_email VARCHAR(255),
  recovery_phone VARCHAR(20),
  security_questions_set BOOLEAN DEFAULT false,

  -- Assignment
  assigned_to_employee_id VARCHAR(50),
  assigned_to_employee_name VARCHAR(255),
  assigned_date DATE,
  department VARCHAR(50),

  -- License (if applicable)
  license_key TEXT, -- encrypted
  license_type VARCHAR(50), -- FREE, BASIC, PRO, ENTERPRISE
  license_seats INTEGER,

  -- Lifecycle
  activation_date DATE,
  expiry_date DATE,
  status VARCHAR(20), -- ACTIVE, EXPIRED, SUSPENDED, REVOKED

  -- Storage (for cloud services)
  storage_quota_gb INTEGER,
  storage_used_gb DECIMAL(10,2),

  notes TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

COMMENT ON TABLE digital_credentials IS 'Digital accounts and tool licenses assigned to employees';
```

**Examples:**
- Canva Pro account
- Adobe Creative Cloud license
- Company email accounts (@kienthanhtin.com)
- Figma seats

---

### 🔷 DOMAIN 5: TELECOM RESOURCES (SIMs, Phone Numbers)

```sql
CREATE TABLE telecom_resources (
  id UUID PRIMARY KEY,
  resource_code VARCHAR(50) UNIQUE NOT NULL,
  resource_type VARCHAR(50) NOT NULL, -- SIM_CARD, LANDLINE, VOIP

  -- Phone number
  phone_number VARCHAR(20) UNIQUE NOT NULL,
  formatted_number VARCHAR(30), -- +84 123 456 789

  -- SIM specific
  sim_serial VARCHAR(50),
  puk_code VARCHAR(20), -- encrypted

  -- Carrier
  carrier_name VARCHAR(100) NOT NULL, -- Viettel, Vinaphone, Mobifone
  network_type VARCHAR(20), -- 4G, 5G

  -- Plan
  plan_type VARCHAR(50), -- PREPAID, POSTPAID
  plan_name VARCHAR(100),
  monthly_cost DECIMAL(10,2),
  data_quota_gb INTEGER,
  voice_minutes INTEGER,
  sms_quota INTEGER,

  -- Features
  roaming_enabled BOOLEAN DEFAULT false,
  international_calling BOOLEAN DEFAULT false,

  -- Assignment
  assigned_to_employee_id VARCHAR(50),
  assigned_to_employee_name VARCHAR(255),
  assigned_date DATE,
  department VARCHAR(50),

  -- Device link (if in mobile device)
  installed_in_device_id UUID REFERENCES mobile_assets(id),

  -- Lifecycle
  activation_date DATE,
  expiry_date DATE,
  status VARCHAR(20), -- ACTIVE, SUSPENDED, CANCELLED, LOST

  notes TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

COMMENT ON TABLE telecom_resources IS 'SIM cards and phone numbers managed by company';
```

---

## 📊 Step 3: Schema Comparison

### ❌ OLD SCHEMA (Current - Not Normalized):

```
contracts (1 table)
  → Mixes: Internet, Email, Domain, Software
  → 40+ columns, nhiều NULL values
  → Không enforce type-specific constraints

basic_assets (1 table)
  → Mixes: Server, Computer, Mobile, Printer, Camera
  → 50+ columns, nhiều NULL values
  → Không enforce type-specific constraints

user_resources (1 table)
  → Mixes: Email accounts, SIMs, Cloud, Licenses
  → 40+ columns, nhiều NULL values
```

**Total:** 3 tables, ~130 columns, sparse data

---

### ✅ NEW SCHEMA (Normalized):

```
SERVICE SUBSCRIPTIONS:
├── service_subscriptions (parent)
├── internet_subscriptions (child)
├── cloud_subscriptions (child)
└── software_licenses (child)

DOMAINS:
└── domain_registrations

PHYSICAL ASSETS:
├── physical_assets (parent)
├── computer_assets (child)
├── mobile_assets (child)
├── server_assets (child)
├── printer_assets (child)
├── camera_assets (child)
└── meeting_equipment_assets (child)

DIGITAL:
└── digital_credentials

TELECOM:
└── telecom_resources
```

**Total:** 15 tables (cleaner, normalized, enforceable)

**Benefits:**
- ✅ No sparse data
- ✅ Enforced constraints
- ✅ Clear separation of concerns
- ✅ Easy to add new types (new child table)
- ✅ Better query performance (smaller indexes)

---

## 🔗 Step 4: Relationships

```sql
-- Mobile device có SIM
mobile_assets.primary_sim_id → telecom_resources.id

-- Service subscription có thể link to contract
service_subscriptions.related_contract_id → (old contracts table if needed)

-- Asset được mua từ supplier
physical_assets.supplier_id → suppliers.id (new table)

-- Credential assigned to employee
digital_credentials.assigned_to_employee_id → employees.id (new table)
```

---

## 📋 Step 5: Migration Plan

### **Phase 1: Create New Schema (Parallel)**
- Create 15 new tables
- Don't drop old tables yet
- Both coexist

### **Phase 2: Migrate Data**
```sql
-- Example: Migrate Internet subscriptions
INSERT INTO service_subscriptions (...)
SELECT contract_number, contract_title, ...
FROM contracts
WHERE contract_type = 'SERVICE' AND wifi_ssid IS NOT NULL;

INSERT INTO internet_subscriptions (...)
SELECT id, wifi_ssid, wifi_password, router_model, ...
FROM contracts
WHERE contract_type = 'SERVICE' AND wifi_ssid IS NOT NULL;
```

### **Phase 3: Update Application Code**
- Point to new tables
- Update queries
- Update forms/screens

### **Phase 4: Deprecate Old Tables**
- Archive old tables
- Drop after verification

---

## 🎯 Benefits of New Schema:

### 1. **Data Integrity**
```sql
-- Can enforce: Computer MUST have CPU
ALTER TABLE computer_assets ALTER COLUMN cpu_model SET NOT NULL;

-- Can enforce: Mobile MUST have IMEI
ALTER TABLE mobile_assets ALTER COLUMN imei SET NOT NULL;
```

### 2. **Clean Import/Export**
```csv
-- computers_template.csv (chỉ relevant columns!)
asset_code, manufacturer, model, cpu_model, ram_gb, storage_gb

-- mobiles_template.csv
asset_code, manufacturer, model, imei, color, phone_number

-- internet_subscriptions_template.csv
subscription_code, provider, bandwidth, wifi_ssid, router_model
```

### 3. **Flexible Queries**
```sql
-- Get all subscriptions (overview)
SELECT * FROM service_subscriptions;

-- Get Internet details when needed
SELECT s.*, i.*
FROM service_subscriptions s
LEFT JOIN internet_subscriptions i ON i.subscription_id = s.id
WHERE s.service_type = 'INTERNET';

-- Get all assets (overview)
SELECT * FROM physical_assets;

-- Get computer details when needed
SELECT a.*, c.*
FROM physical_assets a
LEFT JOIN computer_assets c ON c.asset_id = a.id
WHERE a.asset_category = 'COMPUTER';
```

---

## ❓ Next Steps:

**Bạn muốn tôi:**

1. **Implement new schema?** → Create migration SQL với 15 tables mới
2. **Migrate data script?** → SQL để copy data từ old → new schema
3. **Review & adjust?** → Bạn feedback, tôi adjust schema
4. **Keep current schema?** → Just improve current tables

Chọn option nào?
