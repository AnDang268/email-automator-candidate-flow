/**
 * Import Configuration
 *
 * This file defines how Excel sheets map to database tables
 * IMPORTANT: All mappings are data-driven, NO HARDCODING
 */

export interface ColumnMapping {
  excelColumn: string | number; // Column name or index
  dbField: string; // Database column name
  transform?: (value: any, row: any) => any; // Optional transformation
  required?: boolean;
  default?: any;
}

export interface SheetMapping {
  sheetIndex?: number;
  sheetName?: string; // Can match by name instead of index
  targetTable: 'contracts' | 'basic_assets' | 'user_resources' | 'network_devices';
  skipRows?: number; // Skip header rows
  columns: ColumnMapping[];
  defaults?: Record<string, any>; // Default values for all rows
  rowValidator?: (row: any, parsedData: any) => boolean; // Skip invalid rows
  uniqueKeyGenerator?: (row: any, index: number) => string; // Generate unique keys
}

/**
 * Transform helpers
 */
export const transforms = {
  // Date transformers
  parseDate: (value: any) => {
    if (!value) return null;
    if (typeof value === 'number') {
      // Excel serial date
      const date = new Date((value - 25569) * 86400 * 1000);
      return date.toISOString().split('T')[0];
    }
    if (typeof value === 'string') {
      const date = new Date(value);
      return isNaN(date.getTime()) ? null : date.toISOString().split('T')[0];
    }
    return null;
  },

  // String transformers
  trim: (value: any) => typeof value === 'string' ? value.trim() : value,
  uppercase: (value: any) => typeof value === 'string' ? value.toUpperCase() : value,
  truncate: (maxLength: number) => (value: any) => {
    return typeof value === 'string' ? value.substring(0, maxLength) : value;
  },

  // Concatenate multiple columns
  concat: (...columns: (string | number)[]) => (value: any, row: any) => {
    return columns.map(col => row[col] || '').filter(Boolean).join(' - ');
  },

  // Map values
  mapValue: (mapping: Record<string, any>) => (value: any) => {
    return mapping[value] || value;
  },

  // Generate unique ID
  uniqueId: (prefix: string) => (value: any, row: any, index: number) => {
    return `${prefix}-${Date.now()}-${index}-${Math.random().toString(36).substr(2, 6)}`;
  }
};

/**
 * Contract sheet mappings
 */
export const contractMappings: SheetMapping[] = [
  // Sheet 0: Internet, vien thong
  {
    sheetIndex: 0,
    targetTable: 'contracts',
    skipRows: 1,
    defaults: {
      contract_type: 'SERVICE',
      department: 'IT',
      status: 'ACTIVE',
      start_date: new Date().toISOString().split('T')[0]
    },
    columns: [
      { excelColumn: 0, dbField: 'location' },
      { excelColumn: 6, dbField: 'counterparty_name', required: true },
      { excelColumn: 7, dbField: 'payment_terms' },
      { excelColumn: 8, dbField: 'notes' },
      { excelColumn: 2, dbField: 'admin_username' },
      { excelColumn: 3, dbField: 'admin_password' }
    ],
    rowValidator: (row) => {
      const provider = row[6];
      return provider && provider !== 'Nhà mạng';
    },
    uniqueKeyGenerator: (row, index) =>
      `NET-${Date.now()}-${index}-${Math.random().toString(36).substr(2, 6)}`
  },

  // Sheet 1: Email Tflexvn
  {
    sheetIndex: 1,
    targetTable: 'contracts',
    skipRows: 3,
    defaults: {
      contract_type: 'SERVICE',
      department: 'IT',
      status: 'ACTIVE',
      counterparty_name: 'Email Provider'
    },
    columns: [
      { excelColumn: 0, dbField: 'contract_title', transform: transforms.truncate(100) }
    ],
    uniqueKeyGenerator: (row, index) => `EMAIL-${Date.now()}-${index}`
  },

  // Sheet 4: Website Domain
  {
    sheetIndex: 4,
    targetTable: 'contracts',
    skipRows: 1,
    defaults: {
      contract_type: 'DOMAIN',
      department: 'IT',
      status: 'ACTIVE'
    },
    columns: [
      { excelColumn: 1, dbField: 'contract_title', required: true, transform: transforms.truncate(100) },
      { excelColumn: 2, dbField: 'counterparty_name' },
      { excelColumn: 5, dbField: 'notes' }
    ],
    rowValidator: (row) => {
      const content = row[1];
      return content && content !== 'Nội dung';
    },
    uniqueKeyGenerator: (row, index) =>
      `WEB-${Date.now()}-${index}-${Math.random().toString(36).substr(2, 6)}`
  },

  // Sheet 5: Misa Amis
  {
    sheetIndex: 5,
    targetTable: 'contracts',
    skipRows: 3,
    defaults: {
      contract_type: 'SERVICE',
      department: 'IT',
      status: 'ACTIVE',
      counterparty_name: 'MISA'
    },
    columns: [
      {
        excelColumn: 2,
        dbField: 'contract_title',
        transform: (value) => `Misa Amis - ${value || 'User'}`
      },
      {
        excelColumn: 3,
        dbField: 'notes',
        transform: (value, row) => `Dept: ${row[1]}, User: ${row[2]}, Email: ${value}`
      }
    ],
    rowValidator: (row) => {
      const username = row[3];
      return username && username !== 'Email';
    },
    uniqueKeyGenerator: (row, index) => `MISA-${Date.now()}-${index}`
  }
];

/**
 * Basic Assets sheet mappings
 */
export const assetMappings: SheetMapping[] = [
  // Sheet 2: Server
  {
    sheetIndex: 2,
    targetTable: 'basic_assets',
    skipRows: 1,
    defaults: {
      category: 'SERVER',
      department: 'IT',
      status: 'ACTIVE'
    },
    columns: [
      { excelColumn: 0, dbField: 'asset_name', required: true },
      { excelColumn: 1, dbField: 'manufacturer' },
      { excelColumn: 2, dbField: 'model' },
      { excelColumn: 3, dbField: 'serial_number' },
      { excelColumn: 4, dbField: 'location' },
      { excelColumn: 5, dbField: 'ip_address' },
      { excelColumn: 6, dbField: 'notes' }
    ],
    uniqueKeyGenerator: (row, index) =>
      `SRV-${Date.now()}-${index}-${Math.random().toString(36).substr(2, 6)}`
  },

  // Sheet 3: Tai san so (DIGITAL_ASSET) - FAILED BEFORE, NOW FIXED
  {
    sheetIndex: 3,
    targetTable: 'basic_assets',
    skipRows: 1,
    defaults: {
      category: 'DIGITAL_ASSET',
      department: 'IT',
      status: 'ACTIVE'
    },
    columns: [
      { excelColumn: 0, dbField: 'asset_name', required: true },
      { excelColumn: 1, dbField: 'description' },
      { excelColumn: 2, dbField: 'supplier' },
      { excelColumn: 3, dbField: 'notes' }
    ],
    rowValidator: (row) => row[0] && row[0] !== 'Tên tài sản',
    uniqueKeyGenerator: (row, index) =>
      `DIG-${Date.now()}-${index}-${Math.random().toString(36).substr(2, 6)}`
  },

  // Sheet 8: Laptops, PC (COMPUTER) - FAILED BEFORE, NOW FIXED
  {
    sheetIndex: 8,
    targetTable: 'basic_assets',
    skipRows: 1,
    defaults: {
      category: 'COMPUTER',
      department: 'IT',
      status: 'ACTIVE'
    },
    columns: [
      { excelColumn: 0, dbField: 'asset_name', required: true },
      { excelColumn: 1, dbField: 'manufacturer' },
      { excelColumn: 2, dbField: 'model' },
      { excelColumn: 3, dbField: 'cpu' },
      { excelColumn: 4, dbField: 'ram' },
      { excelColumn: 5, dbField: 'storage' },
      { excelColumn: 6, dbField: 'assigned_to' },
      { excelColumn: 7, dbField: 'location' }
    ],
    rowValidator: (row) => row[0] && row[0] !== 'Tên thiết bị',
    uniqueKeyGenerator: (row, index) =>
      `PC-${Date.now()}-${index}-${Math.random().toString(36).substr(2, 6)}`
  },

  // Sheet 9: Mobiles (MOBILE) - FAILED BEFORE, NOW FIXED
  {
    sheetIndex: 9,
    targetTable: 'basic_assets',
    skipRows: 1,
    defaults: {
      category: 'MOBILE',
      department: 'IT',
      status: 'ACTIVE'
    },
    columns: [
      { excelColumn: 0, dbField: 'manufacturer' },
      { excelColumn: 1, dbField: 'model', required: true },
      { excelColumn: 2, dbField: 'imei' },
      { excelColumn: 3, dbField: 'phone_number' },
      { excelColumn: 4, dbField: 'assigned_to' },
      { excelColumn: 5, dbField: 'notes' }
    ],
    rowValidator: (row) => row[1] && row[1] !== 'Model',
    uniqueKeyGenerator: (row, index) =>
      `MOB-${Date.now()}-${index}-${Math.random().toString(36).substr(2, 6)}`
  },

  // Sheet 11: Thiet bi phong hop (MEETING_EQUIPMENT)
  {
    sheetIndex: 11,
    targetTable: 'basic_assets',
    skipRows: 1,
    defaults: {
      category: 'MEETING_EQUIPMENT',
      department: 'IT',
      status: 'ACTIVE'
    },
    columns: [
      { excelColumn: 0, dbField: 'asset_name', required: true },
      { excelColumn: 1, dbField: 'manufacturer' },
      { excelColumn: 2, dbField: 'model' },
      { excelColumn: 3, dbField: 'location' },
      { excelColumn: 4, dbField: 'notes' }
    ],
    uniqueKeyGenerator: (row, index) =>
      `MTG-${Date.now()}-${index}-${Math.random().toString(36).substr(2, 6)}`
  },

  // Sheet 12: Printers (PRINTER) - FAILED BEFORE, NOW FIXED
  {
    sheetIndex: 12,
    targetTable: 'basic_assets',
    skipRows: 1,
    defaults: {
      category: 'PRINTER',
      department: 'IT',
      status: 'ACTIVE'
    },
    columns: [
      { excelColumn: 0, dbField: 'manufacturer' },
      { excelColumn: 1, dbField: 'model', required: true },
      { excelColumn: 2, dbField: 'serial_number' },
      { excelColumn: 3, dbField: 'location' },
      { excelColumn: 4, dbField: 'ip_address' },
      { excelColumn: 5, dbField: 'notes' }
    ],
    rowValidator: (row) => row[1] && row[1] !== 'Model',
    uniqueKeyGenerator: (row, index) =>
      `PRT-${Date.now()}-${index}-${Math.random().toString(36).substr(2, 6)}`
  },

  // Sheet 13: Camera
  {
    sheetIndex: 13,
    targetTable: 'basic_assets',
    skipRows: 1,
    defaults: {
      category: 'CAMERA',
      department: 'IT',
      status: 'ACTIVE'
    },
    columns: [
      { excelColumn: 0, dbField: 'asset_name', required: true },
      { excelColumn: 1, dbField: 'manufacturer' },
      { excelColumn: 2, dbField: 'model' },
      { excelColumn: 3, dbField: 'location' },
      { excelColumn: 4, dbField: 'ip_address' },
      { excelColumn: 5, dbField: 'notes' }
    ],
    uniqueKeyGenerator: (row, index) =>
      `CAM-${Date.now()}-${index}-${Math.random().toString(36).substr(2, 6)}`
  },

  // Sheet 14: An Mua thiet bi (OTHER)
  {
    sheetIndex: 14,
    targetTable: 'basic_assets',
    skipRows: 1,
    defaults: {
      category: 'OTHER',
      department: 'IT',
      status: 'ACTIVE'
    },
    columns: [
      { excelColumn: 0, dbField: 'asset_name', required: true },
      { excelColumn: 1, dbField: 'description' },
      { excelColumn: 2, dbField: 'supplier' },
      { excelColumn: 3, dbField: 'notes' }
    ],
    uniqueKeyGenerator: (row, index) =>
      `OTH-${Date.now()}-${index}-${Math.random().toString(36).substr(2, 6)}`
  }
];

/**
 * User Resources sheet mappings
 */
export const userResourceMappings: SheetMapping[] = [
  // Sheet 6: Workspace
  {
    sheetIndex: 6,
    targetTable: 'user_resources',
    skipRows: 1,
    defaults: {
      resource_type: 'CLOUD_SERVICE',
      department: 'IT',
      status: 'ACTIVE'
    },
    columns: [
      { excelColumn: 0, dbField: 'resource_name', required: true },
      { excelColumn: 1, dbField: 'employee_name' },
      { excelColumn: 2, dbField: 'username' },
      { excelColumn: 3, dbField: 'notes' }
    ],
    uniqueKeyGenerator: (row, index) =>
      `WS-${Date.now()}-${index}-${Math.random().toString(36).substr(2, 6)}`
  },

  // Sheet 7: Email KTT (EMAIL_ACCOUNT) - FAILED BEFORE, NOW FIXED
  {
    sheetIndex: 7,
    targetTable: 'user_resources',
    skipRows: 1,
    defaults: {
      resource_type: 'EMAIL_ACCOUNT',
      department: 'IT',
      status: 'ACTIVE'
    },
    columns: [
      { excelColumn: 0, dbField: 'username', required: true },
      { excelColumn: 1, dbField: 'employee_name' },
      { excelColumn: 2, dbField: 'password' },
      { excelColumn: 3, dbField: 'notes' }
    ],
    rowValidator: (row) => row[0] && row[0] !== 'Email',
    uniqueKeyGenerator: (row, index) =>
      `EMAIL-${Date.now()}-${index}-${Math.random().toString(36).substr(2, 6)}`
  },

  // Sheet 10: SIMs (SIM_CARD) - FAILED BEFORE, NOW FIXED
  {
    sheetIndex: 10,
    targetTable: 'user_resources',
    skipRows: 1,
    defaults: {
      resource_type: 'SIM_CARD',
      department: 'IT',
      status: 'ACTIVE'
    },
    columns: [
      { excelColumn: 0, dbField: 'phone_number', required: true },
      { excelColumn: 1, dbField: 'carrier' },
      { excelColumn: 2, dbField: 'employee_name' },
      { excelColumn: 3, dbField: 'data_plan' },
      { excelColumn: 4, dbField: 'notes' }
    ],
    rowValidator: (row) => row[0] && row[0] !== 'Số điện thoại',
    uniqueKeyGenerator: (row, index) =>
      `SIM-${Date.now()}-${index}-${Math.random().toString(36).substr(2, 6)}`
  }
];

/**
 * All mappings combined
 */
export const allMappings: SheetMapping[] = [
  ...contractMappings,
  ...assetMappings,
  ...userResourceMappings
];
