/**
 * Unified Import Configurations - One config per table
 * Templates are consolidated by database table
 */

import { ImportConfig } from "@/components/ImportExport/types";

// ============================================
// BASIC_ASSETS - Unified Config
// ============================================
export const basicAssetsImportConfig: ImportConfig = {
  tableName: "assets",
  templateName: "Assets (All Types)",
  columns: [
    // Core fields (required for all asset types)
    {
      csvHeader: "Category",
      dbField: "category",
      required: true,
      type: "enum",
      enumValues: [
        "COMPUTER",
        "MOBILE",
        "PRINTER",
        "SERVER",
        "CAMERA",
        "MEETING_EQUIPMENT",
        "NETWORK_DEVICE",
        "OTHER",
      ],
    },
    {
      csvHeader: "Asset Code",
      dbField: "asset_code",
      required: false, // Auto-generated if empty
      type: "string",
      transform: (value, row, index) => {
        if (value) return value;
        // Auto-generate based on category
        const category = row["Category"];
        const prefix: Record<string, string> = {
          COMPUTER: "LAPTOP",
          MOBILE: "MOBILE",
          PRINTER: "PRINTER",
          SERVER: "SERVER",
          CAMERA: "CAM",
          MEETING_EQUIPMENT: "MEET",
          NETWORK_DEVICE: "NET",
          OTHER: "ASSET",
        };
        return `${prefix[category] || "ASSET"}-${String(index + 1).padStart(3, "0")}`;
      },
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
        "PLANNED",
      ],
      transform: (value) => value || "ACTIVE",
    },
    {
      csvHeader: "Condition",
      dbField: "condition",
      required: false,
      type: "enum",
      enumValues: ["NEW", "EXCELLENT", "GOOD", "FAIR", "POOR", "BROKEN"],
      transform: (value) => value || "GOOD",
    },

    // Hardware specs (for COMPUTER, MOBILE)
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

    // Network (for NETWORK_DEVICE, PRINTER)
    {
      csvHeader: "IP Address",
      dbField: "ip_address",
      required: false,
      type: "string",
    },
    {
      csvHeader: "MAC Address",
      dbField: "mac_address",
      required: false,
      type: "string",
    },

    // Financial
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
      csvHeader: "Monthly Cost",
      dbField: "monthly_cost",
      required: false,
      type: "number",
    },

    // Other
    {
      csvHeader: "Notes",
      dbField: "notes",
      required: false,
      type: "string",
    },
  ],
};

// ============================================
// USER_RESOURCES - Unified Config
// ============================================
export const userResourcesImportConfig: ImportConfig = {
  tableName: "user_resources",
  templateName: "User Resources (All Types)",
  columns: [
    // Core fields
    {
      csvHeader: "Resource Type",
      dbField: "resource_type",
      required: true,
      type: "enum",
      enumValues: ["EMAIL_ACCOUNT", "SIM_CARD", "SOFTWARE_LICENSE"],
    },
    {
      csvHeader: "Resource Name",
      dbField: "resource_name",
      required: true,
      type: "string",
    },
    {
      csvHeader: "Employee ID",
      dbField: "employee_id",
      required: true,
      type: "string",
    },
    {
      csvHeader: "Employee Name",
      dbField: "temp_employee_name",
      required: false,
      type: "string",
      transform: (val) => {
        // We handle this via joins in UI, but keep for logging if needed
        return val;
      },
    },
    {
      csvHeader: "Department",
      dbField: "temp_department",
      required: false,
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

    // Email/Account fields
    {
      csvHeader: "Username",
      dbField: "username",
      required: false,
      type: "string",
    },
    {
      csvHeader: "Email",
      dbField: "email_assigned",
      required: false,
      type: "string",
    },
    {
      csvHeader: "Password",
      dbField: "password",
      required: false,
      type: "string",
    },
    {
      csvHeader: "Recovery Email",
      dbField: "recovery_email",
      required: false,
      type: "string",
    },

    // SIM Card fields
    {
      csvHeader: "Phone Number",
      dbField: "phone_number",
      required: false,
      type: "string",
      validate: (value) => {
        if (!value) return null;
        const phoneRegex = /^[0-9]{10,11}$/;
        return phoneRegex.test(value.replace(/\s/g, ""))
          ? null
          : "Invalid phone number";
      },
    },
    {
      csvHeader: "Carrier",
      dbField: "carrier",
      required: false,
      type: "string",
    },
    {
      csvHeader: "Data Plan",
      dbField: "data_plan",
      required: false,
      type: "string",
    },

    // Software License fields
    {
      csvHeader: "License Key",
      dbField: "license_key",
      required: false,
      type: "string",
    },
    {
      csvHeader: "Software Version",
      dbField: "software_version",
      required: false,
      type: "string",
    },

    // Common fields
    {
      csvHeader: "Allocated Date",
      dbField: "allocated_date",
      required: false,
      type: "date",
      transform: (value) => value || new Date().toISOString().split("T")[0],
    },
    {
      csvHeader: "Expiry Date",
      dbField: "expiry_date",
      required: false,
      type: "date",
    },
    {
      csvHeader: "Status",
      dbField: "status",
      required: false,
      type: "enum",
      enumValues: ["ACTIVE", "INACTIVE", "EXPIRED", "REVOKED", "PENDING"],
      transform: (value) => value || "ACTIVE",
    },
    {
      csvHeader: "Monthly Cost",
      dbField: "monthly_cost",
      required: false,
      type: "number",
    },
    {
      csvHeader: "Notes",
      dbField: "notes",
      required: false,
      type: "string",
    },
  ],
};

// ============================================
// CONTRACTS - Unified Config
// ============================================
export const contractsImportConfig: ImportConfig = {
  tableName: "contracts",
  templateName: "Contracts (All Types)",
  columns: [
    // Core fields
    {
      csvHeader: "Contract Type",
      dbField: "contract_type",
      required: true,
      type: "enum",
      enumValues: [
        "SERVICE",
        "DOMAIN",
        "PURCHASE",
        "MAINTENANCE",
        "LEASE",
        "SUPPORT",
        "HOSTING",
      ],
    },
    {
      csvHeader: "Contract Number",
      dbField: "contract_number",
      required: false,
      type: "string",
      transform: (value, row, index) => {
        if (value) return value;
        const type = row["Contract Type"];
        const prefix =
          type === "DOMAIN" ? "DOM" : type === "SERVICE" ? "SW" : "CT";
        return `${prefix}-${String(index + 1).padStart(3, "0")}`;
      },
    },
    {
      csvHeader: "Contract Title",
      dbField: "contract_title",
      required: true,
      type: "string",
    },
    {
      csvHeader: "Counterparty Name",
      dbField: "counterparty_name",
      required: true,
      type: "string",
    },
    {
      csvHeader: "Department",
      dbField: "department",
      required: false,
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
      transform: (value) => value || "IT",
    },

    // Dates
    {
      csvHeader: "Start Date",
      dbField: "start_date",
      required: false,
      type: "date",
    },
    {
      csvHeader: "End Date",
      dbField: "end_date",
      required: false,
      type: "date",
    },

    // Financial
    {
      csvHeader: "Contract Value",
      dbField: "contract_value",
      required: false,
      type: "number",
    },
    {
      csvHeader: "Payment Schedule",
      dbField: "payment_schedule",
      required: false,
      type: "enum",
      enumValues: ["MONTHLY", "QUARTERLY", "YEARLY", "ONE_TIME"],
    },

    // Access details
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

    // Domain-specific
    {
      csvHeader: "DNS Servers",
      dbField: "dns_servers",
      required: false,
      type: "string",
      transform: (value) => {
        if (!value) return null;
        // Convert comma-separated string to array
        return value.split(",").map((s: string) => s.trim());
      },
    },

    // Status
    {
      csvHeader: "Status",
      dbField: "status",
      required: false,
      type: "enum",
      enumValues: [
        "DRAFT",
        "ACTIVE",
        "EXPIRED",
        "CANCELLED",
        "COMPLETED",
        "PENDING_RENEWAL",
      ],
      transform: (value) => value || "ACTIVE",
    },
    {
      csvHeader: "Auto Renewal",
      dbField: "auto_renewal",
      required: false,
      type: "boolean",
      transform: (value) =>
        value === "Yes" || value === "TRUE" || value === "1",
    },
    {
      csvHeader: "Notes",
      dbField: "notes",
      required: false,
      type: "string",
    },
  ],
};

// Export all configs
export const unifiedImportConfigs = {
  assets: basicAssetsImportConfig,
  user_resources: userResourcesImportConfig,
  contracts: contractsImportConfig,
};
