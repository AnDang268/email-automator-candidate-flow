/**
 * Import Configurations for all tables
 */

import { ImportConfig } from "@/components/ImportExport/types";

// Asset code counters
let laptopCounter = 1;
let mobileCounter = 1;
let printerCounter = 1;
const cameraCounter = 1;

// ============================================
// BASIC ASSETS CONFIGS
// ============================================

export const laptopImportConfig: ImportConfig = {
  tableName: "assets",
  templateName: "Laptops",
  columns: [
    {
      csvHeader: "Asset Code",
      dbField: "asset_code",
      required: false, // Auto-generate if empty
      type: "string",
    },
    {
      csvHeader: "Asset Name",
      dbField: "asset_name",
      required: true,
      type: "string",
    },
    {
      csvHeader: "Department",
      dbField: "department",
      required: true,
      type: "enum",
      enumValues: [
        "Sales",
        "IT",
        "HR",
        "Marketing",
        "Accounting",
        "Purchasing",
        "Warehouse",
        "BOD",
      ],
    },
    {
      csvHeader: "Assigned To",
      dbField: "assigned_to",
      required: false,
      type: "string",
    },
    {
      csvHeader: "Manufacturer",
      dbField: "manufacturer",
      required: false,
      type: "string",
    },
    {
      csvHeader: "Model",
      dbField: "model",
      required: false,
      type: "string",
    },
    {
      csvHeader: "Serial Number",
      dbField: "serial_number",
      required: false,
      type: "string",
    },
    {
      csvHeader: "CPU",
      dbField: "cpu",
      required: false,
      type: "string",
    },
    {
      csvHeader: "RAM",
      dbField: "ram",
      required: false,
      type: "string",
    },
    {
      csvHeader: "Storage",
      dbField: "storage",
      required: false,
      type: "string",
    },
    {
      csvHeader: "OS",
      dbField: "os",
      required: false,
      type: "string",
    },
    {
      csvHeader: "Status",
      dbField: "status",
      required: false,
      type: "enum",
      enumValues: [
        "ACTIVE",
        "MAINTENANCE",
        "RETIRED",
        "LOST",
        "DAMAGED",
        "IN_STOCK",
      ],
    },
    {
      csvHeader: "Condition",
      dbField: "condition",
      required: false,
      type: "enum",
      enumValues: ["NEW", "EXCELLENT", "GOOD", "FAIR", "POOR", "BROKEN"],
    },
    {
      csvHeader: "Purchase Date",
      dbField: "purchase_date",
      required: false,
      type: "date",
    },
    {
      csvHeader: "Purchase Price",
      dbField: "purchase_price",
      required: false,
      type: "number",
    },
    {
      csvHeader: "Supplier",
      dbField: "supplier",
      required: false,
      type: "string",
    },
    {
      csvHeader: "Warranty End Date",
      dbField: "warranty_end_date",
      required: false,
      type: "date",
    },
    {
      csvHeader: "Notes",
      dbField: "notes",
      required: false,
      type: "string",
    },
  ],
  generateCode: (index) => `LAPTOP-${String(laptopCounter++).padStart(3, "0")}`,
  exampleData: {
    asset_code: "LAPTOP-001",
    asset_name: "Lenovo Thinkpad T450",
    department: "Sales",
    employee_id: "Nguyễn Văn A",
    manufacturer: "Lenovo",
    model: "Thinkpad T450",
    serial_number: "LT450-2024-001",
    cpu: "Core i5 5300U @ 2.30Ghz",
    ram: "8GB",
    storage: "256GB SSD",
    os: "Windows 11",
    status: "ACTIVE",
    condition: "GOOD",
    purchase_date: "2024-01-15",
    purchase_price: 15000000,
    supplier: "FPT Shop",
    warranty_end_date: "2026-01-15",
    notes: "Thay pin mới 2024",
  },
};

// Add category and subcategory to all asset imports
const addAssetMetadata = (
  config: ImportConfig,
  category: string,
  subcategory?: string,
): ImportConfig => ({
  ...config,
  columns: config.columns.map((col) => ({
    ...col,
    transform: (value) => {
      // Add category/subcategory during import
      return value;
    },
  })),
});

export const mobileImportConfig: ImportConfig = {
  tableName: "assets",
  templateName: "Mobiles",
  columns: [
    {
      csvHeader: "Asset Code",
      dbField: "asset_code",
      required: false,
      type: "string",
    },
    {
      csvHeader: "Asset Name",
      dbField: "asset_name",
      required: true,
      type: "string",
    },
    {
      csvHeader: "Department",
      dbField: "department",
      required: true,
      type: "enum",
      enumValues: [
        "Sales",
        "IT",
        "HR",
        "Marketing",
        "Accounting",
        "Purchasing",
        "Warehouse",
        "BOD",
      ],
    },
    {
      csvHeader: "Assigned To",
      dbField: "employee_id",
      required: false,
      type: "string",
    },
    {
      csvHeader: "Manufacturer",
      dbField: "manufacturer",
      required: false,
      type: "string",
    },
    { csvHeader: "Model", dbField: "model", required: false, type: "string" },
    {
      csvHeader: "RAM/Storage",
      dbField: "ram",
      required: false,
      type: "string",
      transform: (value) => value?.split("/")[0],
    },
    {
      csvHeader: "Storage",
      dbField: "storage",
      required: false,
      type: "string",
      transform: (value, row) => row["RAM/Storage"]?.split("/")[1],
    },
    { csvHeader: "Color", dbField: "color", required: false, type: "string" },
    { csvHeader: "IMEI", dbField: "imei", required: false, type: "string" },
    {
      csvHeader: "Phone Number",
      dbField: "phone_number",
      required: false,
      type: "string",
    },
    {
      csvHeader: "Status",
      dbField: "status",
      required: false,
      type: "enum",
      enumValues: [
        "ACTIVE",
        "MAINTENANCE",
        "RETIRED",
        "LOST",
        "DAMAGED",
        "IN_STOCK",
      ],
    },
    {
      csvHeader: "Condition",
      dbField: "condition",
      required: false,
      type: "enum",
      enumValues: ["NEW", "EXCELLENT", "GOOD", "FAIR", "POOR"],
    },
    {
      csvHeader: "Purchase Date",
      dbField: "purchase_date",
      required: false,
      type: "date",
    },
    {
      csvHeader: "Purchase Price",
      dbField: "purchase_price",
      required: false,
      type: "number",
    },
    { csvHeader: "Notes", dbField: "notes", required: false, type: "string" },
  ],
  generateCode: (index) => `MOBILE-${String(mobileCounter++).padStart(3, "0")}`,
  exampleData: {
    asset_code: "MOBILE-001",
    asset_name: "Vivo Y02T",
    department: "Sales",
    employee_id: "Nguyễn Văn B",
    manufacturer: "Vivo",
    model: "Y02T",
    "RAM/Storage": "4GB/64GB",
    color: "xanh tím",
    status: "ACTIVE",
    condition: "GOOD",
    purchase_date: "2024-02-01",
    purchase_price: 3000000,
    notes: "",
  },
};

export const printerImportConfig: ImportConfig = {
  tableName: "assets",
  templateName: "Printers",
  columns: [
    {
      csvHeader: "Asset Code",
      dbField: "asset_code",
      required: false,
      type: "string",
    },
    {
      csvHeader: "Asset Name",
      dbField: "asset_name",
      required: true,
      type: "string",
    },
    {
      csvHeader: "Department",
      dbField: "department",
      required: true,
      type: "enum",
      enumValues: [
        "Sales",
        "IT",
        "HR",
        "Marketing",
        "Accounting",
        "Purchasing",
        "Warehouse",
        "BOD",
        "Văn phòng",
        "Kho",
      ],
    },
    {
      csvHeader: "Location",
      dbField: "location",
      required: false,
      type: "string",
    },
    {
      csvHeader: "Assigned To",
      dbField: "employee_id",
      required: false,
      type: "string",
    },
    {
      csvHeader: "Manufacturer",
      dbField: "manufacturer",
      required: false,
      type: "string",
    },
    { csvHeader: "Model", dbField: "model", required: false, type: "string" },
    {
      csvHeader: "IP Address",
      dbField: "ip_address",
      required: false,
      type: "string",
    },
    {
      csvHeader: "Print Type",
      dbField: "subcategory",
      required: false,
      type: "enum",
      enumValues: ["LASER", "INKJET", "MULTIFUNCTION"],
    },
    {
      csvHeader: "Status",
      dbField: "status",
      required: false,
      type: "enum",
      enumValues: ["ACTIVE", "MAINTENANCE", "RETIRED"],
    },
    {
      csvHeader: "Condition",
      dbField: "condition",
      required: false,
      type: "enum",
      enumValues: ["NEW", "EXCELLENT", "GOOD", "FAIR", "POOR"],
    },
    {
      csvHeader: "Purchase Date",
      dbField: "purchase_date",
      required: false,
      type: "date",
    },
    { csvHeader: "Notes", dbField: "notes", required: false, type: "string" },
  ],
  generateCode: (index) =>
    `PRINTER-${String(printerCounter++).padStart(3, "0")}`,
  exampleData: {
    asset_code: "PRINTER-001",
    asset_name: "Canon 6710",
    department: "Văn phòng",
    location: "Văn phòng tầng 2",
    manufacturer: "Canon",
    model: "6710",
    ip_address: "192.168.11.159",
    subcategory: "MULTIFUNCTION",
    status: "ACTIVE",
    condition: "GOOD",
    notes: "Máy nội địa Nhật",
  },
};

// ============================================
// USER RESOURCES CONFIGS
// ============================================

let empCounter = 1;

export const simCardImportConfig: ImportConfig = {
  tableName: "user_resources",
  templateName: "SIM_Cards",
  columns: [
    {
      csvHeader: "Employee ID",
      dbField: "employee_id",
      required: false,
      type: "string",
    },
    {
      csvHeader: "Employee Name",
      dbField: "employee_name",
      required: true,
      type: "string",
    },
    {
      csvHeader: "Department",
      dbField: "department",
      required: true,
      type: "enum",
      enumValues: [
        "Sales",
        "IT",
        "HR",
        "Marketing",
        "Accounting",
        "Purchasing",
        "Warehouse",
        "BOD",
      ],
    },
    {
      csvHeader: "Position",
      dbField: "position",
      required: false,
      type: "string",
    },
    {
      csvHeader: "Phone Number",
      dbField: "phone_number",
      required: true,
      type: "string",
      validate: (value) => {
        if (!/^[0-9]{10,11}$/.test(value.replace(/\s/g, ""))) {
          return "Invalid phone number format";
        }
        return null;
      },
    },
    {
      csvHeader: "Carrier",
      dbField: "carrier",
      required: false,
      type: "enum",
      enumValues: ["Viettel", "Vinaphone", "Mobiphone", "VNPT"],
    },
    {
      csvHeader: "Data Plan",
      dbField: "data_plan",
      required: false,
      type: "string",
    },
    {
      csvHeader: "Monthly Cost",
      dbField: "monthly_cost",
      required: false,
      type: "number",
    },
    {
      csvHeader: "Annual Cost",
      dbField: "annual_cost",
      required: false,
      type: "number",
    },
    {
      csvHeader: "Status",
      dbField: "status",
      required: false,
      type: "enum",
      enumValues: ["ACTIVE", "INACTIVE", "EXPIRED", "SUSPENDED"],
    },
    {
      csvHeader: "Allocated Date",
      dbField: "allocated_date",
      required: false,
      type: "date",
    },
    {
      csvHeader: "Expiry Date",
      dbField: "expiry_date",
      required: false,
      type: "date",
    },
    { csvHeader: "Notes", dbField: "notes", required: false, type: "string" },
  ],
  generateCode: (index) => `EMP-SIM-${String(empCounter++).padStart(3, "0")}`,
  exampleData: {
    employee_id: "EMP-SIM-001",
    employee_name: "Nguyễn Văn A",
    department: "Sales",
    position: "Sales Executive",
    phone_number: "0971809780",
    carrier: "Viettel",
    data_plan: "150k/tháng",
    monthly_cost: 150000,
    annual_cost: 1800000,
    status: "ACTIVE",
    allocated_date: "2024-01-01",
    expiry_date: "2025-12-31",
    notes: "",
  },
};

export const emailAccountImportConfig: ImportConfig = {
  tableName: "user_resources",
  templateName: "Email_Accounts",
  columns: [
    {
      csvHeader: "Employee ID",
      dbField: "employee_id",
      required: false,
      type: "string",
    },
    {
      csvHeader: "Employee Name",
      dbField: "employee_name",
      required: true,
      type: "string",
    },
    {
      csvHeader: "Department",
      dbField: "department",
      required: true,
      type: "enum",
      enumValues: [
        "Sales",
        "IT",
        "HR",
        "Marketing",
        "Accounting",
        "Purchasing",
        "Warehouse",
        "BOD",
      ],
    },
    {
      csvHeader: "Email Address",
      dbField: "email_assigned",
      required: true,
      type: "string",
      validate: (value) => {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
          return "Invalid email format";
        }
        return null;
      },
    },
    {
      csvHeader: "Password",
      dbField: "password",
      required: false,
      type: "string",
    },
    {
      csvHeader: "Recovery Email",
      dbField: "backup_contact",
      required: false,
      type: "string",
    },
    {
      csvHeader: "Registered Phone",
      dbField: "phone_number",
      required: false,
      type: "string",
    },
    {
      csvHeader: "Status",
      dbField: "status",
      required: false,
      type: "enum",
      enumValues: ["ACTIVE", "INACTIVE", "SUSPENDED"],
    },
    {
      csvHeader: "Allocated Date",
      dbField: "allocated_date",
      required: false,
      type: "date",
    },
    { csvHeader: "Notes", dbField: "notes", required: false, type: "string" },
  ],
  generateCode: (index) => `EMP-EMAIL-${String(empCounter++).padStart(3, "0")}`,
  exampleData: {
    employee_id: "EMP-EMAIL-001",
    employee_name: "Nguyễn Văn A",
    department: "IT",
    email_assigned: "nguyenvana@company.com",
    password: "***",
    status: "ACTIVE",
    allocated_date: "2024-01-01",
    notes: "",
  },
};

// ============================================
// CONTRACTS CONFIGS
// ============================================

let contractCounter = 1;

export const softwareContractImportConfig: ImportConfig = {
  tableName: "contracts",
  templateName: "Software_Contracts",
  columns: [
    {
      csvHeader: "Contract Number",
      dbField: "contract_number",
      required: false,
      type: "string",
    },
    {
      csvHeader: "Contract Title",
      dbField: "contract_title",
      required: true,
      type: "string",
    },
    {
      csvHeader: "Contract Type",
      dbField: "contract_type",
      required: false,
      type: "enum",
      enumValues: ["SERVICE", "SOFTWARE", "MAINTENANCE", "SUPPORT", "OTHER"],
    },
    {
      csvHeader: "Vendor",
      dbField: "counterparty_name",
      required: true,
      type: "string",
    },
    {
      csvHeader: "Contract Value",
      dbField: "contract_value",
      required: false,
      type: "number",
    },
    {
      csvHeader: "Currency",
      dbField: "currency",
      required: false,
      type: "enum",
      enumValues: ["VND", "USD", "EUR"],
    },
    {
      csvHeader: "Start Date",
      dbField: "start_date",
      required: false,
      type: "date",
    },
    {
      csvHeader: "End Date",
      dbField: "end_date",
      required: true,
      type: "date",
    },
    {
      csvHeader: "Auto Renewal",
      dbField: "auto_renewal",
      required: false,
      type: "boolean",
    },
    {
      csvHeader: "Admin URL",
      dbField: "admin_url",
      required: false,
      type: "string",
    },
    {
      csvHeader: "Admin Username",
      dbField: "admin_username",
      required: false,
      type: "string",
    },
    {
      csvHeader: "Admin Password",
      dbField: "admin_password",
      required: false,
      type: "string",
    },
    {
      csvHeader: "Status",
      dbField: "status",
      required: false,
      type: "enum",
      enumValues: ["DRAFT", "ACTIVE", "EXPIRED", "CANCELLED"],
    },
    {
      csvHeader: "Department",
      dbField: "department",
      required: false,
      type: "string",
    },
    { csvHeader: "Notes", dbField: "notes", required: false, type: "string" },
  ],
  generateCode: (index) =>
    `SW-${Date.now()}-${String(contractCounter++).padStart(3, "0")}`,
  exampleData: {
    contract_number: "SW-2024-001",
    contract_title: "Google Workspace Subscription",
    contract_type: "SERVICE",
    counterparty_name: "Google",
    contract_value: 1200000,
    currency: "VND",
    start_date: "2024-01-01",
    end_date: "2025-12-31",
    auto_renewal: true,
    admin_url: "admin.google.com",
    admin_username: "admin@company.com",
    status: "ACTIVE",
    department: "IT",
    notes: "12 users",
  },
};

export const domainContractImportConfig: ImportConfig = {
  tableName: "contracts",
  templateName: "Domain_Contracts",
  columns: [
    {
      csvHeader: "Contract Number",
      dbField: "contract_number",
      required: false,
      type: "string",
    },
    {
      csvHeader: "Domain Name",
      dbField: "contract_title",
      required: true,
      type: "string",
    },
    {
      csvHeader: "Registrar",
      dbField: "counterparty_name",
      required: true,
      type: "string",
    },
    {
      csvHeader: "Start Date",
      dbField: "start_date",
      required: false,
      type: "date",
    },
    {
      csvHeader: "End Date",
      dbField: "end_date",
      required: true,
      type: "date",
    },
    {
      csvHeader: "Renewal Cost",
      dbField: "contract_value",
      required: false,
      type: "number",
    },
    {
      csvHeader: "Auto Renewal",
      dbField: "auto_renewal",
      required: false,
      type: "boolean",
    },
    {
      csvHeader: "DNS Servers",
      dbField: "dns_config",
      required: false,
      type: "string",
    },
    {
      csvHeader: "IP Addresses",
      dbField: "ip_addresses",
      required: false,
      type: "string",
    },
    {
      csvHeader: "Admin URL",
      dbField: "admin_url",
      required: false,
      type: "string",
    },
    {
      csvHeader: "Admin Username",
      dbField: "admin_username",
      required: false,
      type: "string",
    },
    {
      csvHeader: "Status",
      dbField: "status",
      required: false,
      type: "enum",
      enumValues: ["ACTIVE", "EXPIRED", "CANCELLED"],
    },
    { csvHeader: "Notes", dbField: "notes", required: false, type: "string" },
  ],
  generateCode: (index) =>
    `DOMAIN-${Date.now()}-${String(contractCounter++).padStart(3, "0")}`,
  exampleData: {
    contract_number: "DOMAIN-2024-001",
    contract_title: "company.com",
    counterparty_name: "Mắt Bão",
    start_date: "2024-01-01",
    end_date: "2026-01-01",
    contract_value: 500000,
    auto_renewal: false,
    status: "ACTIVE",
    notes: "",
  },
};
