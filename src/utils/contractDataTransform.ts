/**
 * Contract Data Transformation Utilities
 * Transforms Google Sheets contract data to database format
 */

export interface GoogleSheetsContractRow {
  STT: string;
  'Nội dung': string;
  'Nhà cung cấp': string;
  'Thời hạn': string;
  'Trạng thái': string;
  'Note ': string;
}

export interface TransformedContract {
  contract_number: string;
  contract_title: string;
  description: string;
  contract_type: 'SERVICE' | 'PURCHASE' | 'MAINTENANCE' | 'LEASE' | 'SUPPORT' | 'OTHER';
  counterparty_name: string;
  counterparty_contact: string;
  department: string;
  location: string;
  status: 'DRAFT' | 'ACTIVE' | 'EXPIRED' | 'CANCELLED' | 'COMPLETED';
  contract_value: number | null;
  currency: string;
  start_date: string | null;
  end_date: string | null;
  payment_terms: string | null;
  payment_schedule: 'MONTHLY' | 'QUARTERLY' | 'YEARLY' | 'ONE_TIME' | 'OTHER' | null;
  auto_renewal: boolean;
  renewal_period: number | null;
  terms_conditions: string | null;
  notes: string | null;
}

/**
 * Transforms Google Sheets row to contract format
 */
export function transformGoogleSheetsToContract(row: GoogleSheetsContractRow, index: number): TransformedContract {
  // Parse expiry date
  let endDate: string | null = null;
  if (row['Thời hạn']) {
    try {
      const parts = row['Thời hạn'].split('/');
      if (parts.length === 3) {
        const [day, month, year] = parts;
        endDate = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
      }
    } catch (error) {
      console.warn('Could not parse date:', row['Thời hạn']);
    }
  }

  // Determine contract type based on content
  const content = row['Nội dung'].toLowerCase();
  let contractType: TransformedContract['contract_type'] = 'OTHER';

  if (content.includes('domain') || content.includes('hosting') || content.includes('website')) {
    contractType = 'SERVICE';
  } else if (content.includes('maintenance') || content.includes('bảo trì')) {
    contractType = 'MAINTENANCE';
  } else if (content.includes('purchase') || content.includes('mua')) {
    contractType = 'PURCHASE';
  } else if (content.includes('support') || content.includes('hỗ trợ')) {
    contractType = 'SUPPORT';
  }

  // Determine status
  let status: TransformedContract['status'] = 'ACTIVE';
  const statusText = row['Trạng thái']?.toLowerCase() || '';

  if (statusText.includes('expired') || statusText.includes('hết hạn')) {
    status = 'EXPIRED';
  } else if (statusText.includes('cancelled') || statusText.includes('hủy')) {
    status = 'CANCELLED';
  } else if (statusText.includes('draft') || statusText.includes('nháp')) {
    status = 'DRAFT';
  } else if (statusText.includes('completed') || statusText.includes('hoàn thành')) {
    status = 'COMPLETED';
  }

  // Clean sensitive information from notes
  let cleanNotes = row['Note '] || '';

  // Remove passwords, IPs, and other sensitive data patterns
  cleanNotes = cleanNotes
    .replace(/password:\s*[^\s\n]+/gi, 'password: [PROTECTED]')
    .replace(/pass:\s*[^\s\n]+/gi, 'pass: [PROTECTED]')
    .replace(/mật khẩu:\s*[^\s\n]+/gi, 'mật khẩu: [PROTECTED]')
    .replace(/\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/g, '[IP_PROTECTED]')
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[EMAIL_PROTECTED]');

  return {
    contract_number: `CTR-${String(index + 1).padStart(3, '0')}`,
    contract_title: row['Nội dung'].split('\n')[0].trim(),
    description: row['Nội dung'],
    contract_type: contractType,
    counterparty_name: row['Nhà cung cấp'] || 'Unknown Vendor',
    counterparty_contact: '',
    department: 'IT',
    location: 'Hà Nội',
    status: status,
    contract_value: null,
    currency: 'VND',
    start_date: null,
    end_date: endDate,
    payment_terms: null,
    payment_schedule: null,
    auto_renewal: endDate ? true : false,
    renewal_period: endDate ? 12 : null,
    terms_conditions: null,
    notes: cleanNotes
  };
}

/**
 * Parse CSV content to contract objects
 */
export function parseCSVToContracts(csvContent: string): TransformedContract[] {
  const lines = csvContent.split('\n');
  const headers = lines[0].split(',');
  const contracts: TransformedContract[] = [];

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    // Parse CSV row (handle quoted fields)
    const values = line.split(',').map(val => val.replace(/^"|"$/g, '').trim());

    if (values.length >= 6) {
      const row: GoogleSheetsContractRow = {
        STT: values[0] || '',
        'Nội dung': values[1] || '',
        'Nhà cung cấp': values[2] || '',
        'Thời hạn': values[3] || '',
        'Trạng thái': values[4] || '',
        'Note ': values[5] || ''
      };

      // Only process rows with actual content
      if (row['Nội dung'] && row['Nội dung'] !== 'Nội dung') {
        contracts.push(transformGoogleSheetsToContract(row, contracts.length));
      }
    }
  }

  return contracts;
}