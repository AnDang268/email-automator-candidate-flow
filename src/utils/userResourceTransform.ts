/**
 * User Resource Data Transformation Utilities
 * Transforms Google Sheets user resource data to database format
 */

export interface GoogleSheetsUserResourceRow {
  employee_id: string;
  employee_name: string;
  department: string;
  position: string;
  manager_name: string;
  resource_type: string;
  resource_name: string;
  username: string;
  email_assigned: string;
  access_level: string;
  device_serial: string;
  license_key: string;
  allocated_date: string;
  expiry_date: string;
  status: string;
  monthly_cost: string;
  annual_cost: string;
  handover_status: string;
  handover_to_employee_name: string;
  handover_date: string;
  it_support_contact: string;
  notes: string;
}

export interface TransformedUserResource {
  employee_id: string;
  employee_name: string;
  department: string;
  position: string;
  manager_name: string;
  resource_type: 'EMAIL_ACCOUNT' | 'SYSTEM_ACCESS' | 'SOFTWARE_LICENSE' | 'HARDWARE_DEVICE' | 'NETWORK_ACCESS' | 'CLOUD_SERVICE' | 'APPLICATION_ACCESS' | 'DATABASE_ACCESS' | 'OTHER';
  resource_name: string;
  resource_description: string;
  username: string;
  email_assigned: string;
  access_level: 'read' | 'write' | 'admin' | 'full' | 'limited';
  permissions: string[];
  device_serial: string;
  license_key: string;
  software_version: string;
  installation_date: string | null;
  allocated_date: string;
  expiry_date: string | null;
  status: 'ACTIVE' | 'INACTIVE' | 'EXPIRED' | 'REVOKED' | 'PENDING';
  handover_status: 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED' | 'NA';
  handover_to_employee_id: string;
  handover_to_employee_name: string;
  handover_date: string | null;
  handover_notes: string;
  it_support_contact: string;
  documentation_url: string;
  backup_contact: string;
  monthly_cost: number | null;
  annual_cost: number | null;
  currency: string;
  cost_center: string;
  notes: string;
}

/**
 * Map resource type from sheet to enum
 */
function mapResourceType(type: string): TransformedUserResource['resource_type'] {
  const typeUpper = type.toUpperCase();
  const typeMap: Record<string, TransformedUserResource['resource_type']> = {
    'EMAIL': 'EMAIL_ACCOUNT',
    'EMAIL_ACCOUNT': 'EMAIL_ACCOUNT',
    'SYSTEM': 'SYSTEM_ACCESS',
    'SYSTEM_ACCESS': 'SYSTEM_ACCESS',
    'SOFTWARE': 'SOFTWARE_LICENSE',
    'SOFTWARE_LICENSE': 'SOFTWARE_LICENSE',
    'LICENSE': 'SOFTWARE_LICENSE',
    'HARDWARE': 'HARDWARE_DEVICE',
    'HARDWARE_DEVICE': 'HARDWARE_DEVICE',
    'DEVICE': 'HARDWARE_DEVICE',
    'NETWORK': 'NETWORK_ACCESS',
    'NETWORK_ACCESS': 'NETWORK_ACCESS',
    'CLOUD': 'CLOUD_SERVICE',
    'CLOUD_SERVICE': 'CLOUD_SERVICE',
    'APPLICATION': 'APPLICATION_ACCESS',
    'APPLICATION_ACCESS': 'APPLICATION_ACCESS',
    'APP': 'APPLICATION_ACCESS',
    'DATABASE': 'DATABASE_ACCESS',
    'DATABASE_ACCESS': 'DATABASE_ACCESS',
    'DB': 'DATABASE_ACCESS'
  };

  return typeMap[typeUpper] || 'OTHER';
}

/**
 * Map access level from sheet to enum
 */
function mapAccessLevel(level: string): TransformedUserResource['access_level'] {
  const levelLower = level.toLowerCase();
  const levelMap: Record<string, TransformedUserResource['access_level']> = {
    'read': 'read',
    'only_read': 'read',
    'readonly': 'read',
    'write': 'write',
    'read_write': 'write',
    'readwrite': 'write',
    'admin': 'admin',
    'administrator': 'admin',
    'full': 'full',
    'full_access': 'full',
    'limited': 'limited',
    'restrict': 'limited'
  };

  return levelMap[levelLower] || 'read';
}

/**
 * Map status from sheet to enum
 */
function mapStatus(status: string): TransformedUserResource['status'] {
  const statusUpper = status.toUpperCase();
  const statusMap: Record<string, TransformedUserResource['status']> = {
    'ACTIVE': 'ACTIVE',
    'HOẠT_ĐỘNG': 'ACTIVE',
    'ĐANG_HOẠT_ĐỘNG': 'ACTIVE',
    'INACTIVE': 'INACTIVE',
    'KHÔNG_HOẠT_ĐỘNG': 'INACTIVE',
    'EXPIRED': 'EXPIRED',
    'HẾT_HẠN': 'EXPIRED',
    'REVOKED': 'REVOKED',
    'THU_HỒI': 'REVOKED',
    'PENDING': 'PENDING',
    'CHỜ_XỬ_LÝ': 'PENDING'
  };

  return statusMap[statusUpper] || 'ACTIVE';
}

/**
 * Map handover status from sheet to enum
 */
function mapHandoverStatus(status: string): TransformedUserResource['handover_status'] {
  const statusUpper = status.toUpperCase();
  const handoverMap: Record<string, TransformedUserResource['handover_status']> = {
    'NOT_STARTED': 'NOT_STARTED',
    'CHƯA_BẮT_ĐẦU': 'NOT_STARTED',
    'IN_PROGRESS': 'IN_PROGRESS',
    'ĐANG_THỰC_HIỆN': 'IN_PROGRESS',
    'COMPLETED': 'COMPLETED',
    'HOÀN_THÀNH': 'COMPLETED',
    'NA': 'NA',
    'KHÔNG_ÁP_DỤNG': 'NA'
  };

  return handoverMap[statusUpper] || 'NOT_STARTED';
}

/**
 * Parse date string from various formats
 */
function parseDate(dateStr: string): string | null {
  if (!dateStr || dateStr.trim() === '') return null;

  try {
    // Try DD/MM/YYYY format first
    if (dateStr.includes('/')) {
      const parts = dateStr.split('/');
      if (parts.length === 3) {
        const [day, month, year] = parts;
        return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
      }
    }

    // Try YYYY-MM-DD format
    if (dateStr.includes('-')) {
      const date = new Date(dateStr);
      if (!isNaN(date.getTime())) {
        return dateStr;
      }
    }

    return null;
  } catch (error) {
    console.warn('Could not parse date:', dateStr);
    return null;
  }
}

/**
 * Transforms Google Sheets row to user resource format
 */
export function transformGoogleSheetsToUserResource(row: GoogleSheetsUserResourceRow): TransformedUserResource {
  return {
    employee_id: row.employee_id || '',
    employee_name: row.employee_name || '',
    department: row.department || '',
    position: row.position || '',
    manager_name: row.manager_name || '',
    resource_type: mapResourceType(row.resource_type || 'OTHER'),
    resource_name: row.resource_name || '',
    resource_description: `${row.resource_name} - Allocated to ${row.employee_name}`,
    username: row.username || '',
    email_assigned: row.email_assigned || '',
    access_level: mapAccessLevel(row.access_level || 'read'),
    permissions: [],
    device_serial: row.device_serial || '',
    license_key: row.license_key || '',
    software_version: '',
    installation_date: null,
    allocated_date: parseDate(row.allocated_date) || new Date().toISOString().split('T')[0],
    expiry_date: parseDate(row.expiry_date),
    status: mapStatus(row.status || 'ACTIVE'),
    handover_status: mapHandoverStatus(row.handover_status || 'NOT_STARTED'),
    handover_to_employee_id: '',
    handover_to_employee_name: row.handover_to_employee_name || '',
    handover_date: parseDate(row.handover_date),
    handover_notes: '',
    it_support_contact: row.it_support_contact || '',
    documentation_url: '',
    backup_contact: '',
    monthly_cost: parseFloat(row.monthly_cost) || null,
    annual_cost: parseFloat(row.annual_cost) || null,
    currency: 'VND',
    cost_center: '',
    notes: row.notes || ''
  };
}

/**
 * Parse CSV content to user resource objects
 */
export function parseCSVToUserResources(csvContent: string): TransformedUserResource[] {
  const lines = csvContent.split('\n').filter(line => line.trim());
  if (lines.length === 0) return [];

  const headers = lines[0].split(',').map(h => h.trim());
  const resources: TransformedUserResource[] = [];

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    // Parse CSV row (handle quoted fields)
    const values = [];
    let current = '';
    let inQuotes = false;

    for (let j = 0; j < line.length; j++) {
      const char = line[j];
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === ',' && !inQuotes) {
        values.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    values.push(current.trim()); // Add the last value

    if (values.length >= headers.length) {
      const row: GoogleSheetsUserResourceRow = {
        employee_id: values[0] || '',
        employee_name: values[1] || '',
        department: values[2] || '',
        position: values[3] || '',
        manager_name: values[4] || '',
        resource_type: values[5] || '',
        resource_name: values[6] || '',
        username: values[7] || '',
        email_assigned: values[8] || '',
        access_level: values[9] || '',
        device_serial: values[10] || '',
        license_key: values[11] || '',
        allocated_date: values[12] || '',
        expiry_date: values[13] || '',
        status: values[14] || '',
        monthly_cost: values[15] || '',
        annual_cost: values[16] || '',
        handover_status: values[17] || '',
        handover_to_employee_name: values[18] || '',
        handover_date: values[19] || '',
        it_support_contact: values[20] || '',
        notes: values[21] || ''
      };

      // Only process rows with actual content
      if (row.employee_id && row.employee_name && row.resource_name) {
        resources.push(transformGoogleSheetsToUserResource(row));
      }
    }
  }

  return resources;
}

/**
 * Generate handover form content for printing
 */
export function generateHandoverForm(resource: any): string {
  const today = new Date().toLocaleDateString('vi-VN');

  return `
    <html>
      <head>
        <title>Biên bản bàn giao tài nguyên - ${resource.resource_name}</title>
        <style>
          body {
            font-family: 'Times New Roman', serif;
            margin: 30px;
            line-height: 1.6;
            color: #333;
          }
          .header {
            text-align: center;
            margin-bottom: 30px;
            border-bottom: 2px solid #333;
            padding-bottom: 20px;
          }
          .title {
            font-size: 24px;
            font-weight: bold;
            text-transform: uppercase;
            margin-bottom: 10px;
          }
          .subtitle {
            font-size: 16px;
            margin-bottom: 5px;
          }
          .content {
            margin: 20px 0;
          }
          .section {
            margin: 25px 0;
            page-break-inside: avoid;
          }
          .section-title {
            font-weight: bold;
            font-size: 16px;
            border-bottom: 1px solid #666;
            margin-bottom: 15px;
            padding-bottom: 5px;
          }
          .info-row {
            margin: 10px 0;
            display: flex;
            justify-content: space-between;
          }
          .info-label {
            font-weight: bold;
            min-width: 180px;
          }
          .info-value {
            flex: 1;
            border-bottom: 1px dotted #999;
            padding-left: 10px;
            min-height: 20px;
          }
          .signature-section {
            margin-top: 50px;
            display: flex;
            justify-content: space-between;
          }
          .signature-box {
            text-align: center;
            min-width: 200px;
          }
          .signature-line {
            border-bottom: 1px solid #333;
            margin: 40px 0 10px 0;
            height: 1px;
          }
          .date-section {
            text-align: right;
            margin: 30px 0;
            font-style: italic;
          }
          .checkbox {
            margin-right: 8px;
          }
          .checklist {
            margin: 15px 0;
          }
          .checklist-item {
            margin: 8px 0;
            display: flex;
            align-items: center;
          }
          @media print {
            body { margin: 15px; }
            .no-print { display: none; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="title">BIÊN BẢN BÀN GIAO TÀI NGUYÊN</div>
          <div class="subtitle">HANDOVER DOCUMENT FOR IT RESOURCES</div>
          <div class="subtitle">Số: RSC-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 9999) + 1).padStart(4, '0')}</div>
        </div>

        <div class="date-section">
          Ngày lập: ${today}
        </div>

        <div class="content">
          <div class="section">
            <div class="section-title">I. THÔNG TIN NHÂN VIÊN HIỆN TẠI</div>
            <div class="info-row">
              <span class="info-label">Mã nhân viên:</span>
              <span class="info-value">${resource.employee_id || ''}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Họ và tên:</span>
              <span class="info-value">${resource.employee_name || ''}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Phòng ban:</span>
              <span class="info-value">${resource.department || ''}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Chức vụ:</span>
              <span class="info-value">${resource.position || ''}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Quản lý trực tiếp:</span>
              <span class="info-value">${resource.manager_name || ''}</span>
            </div>
          </div>

          <div class="section">
            <div class="section-title">II. THÔNG TIN TÀI NGUYÊN BÀN GIAO</div>
            <div class="info-row">
              <span class="info-label">Tên tài nguyên:</span>
              <span class="info-value">${resource.resource_name || ''}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Loại tài nguyên:</span>
              <span class="info-value">${resource.resource_type || ''}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Tên đăng nhập:</span>
              <span class="info-value">${resource.username || ''}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Email được cấp:</span>
              <span class="info-value">${resource.email_assigned || ''}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Serial thiết bị:</span>
              <span class="info-value">${resource.device_serial || ''}</span>
            </div>
            <div class="info-row">
              <span class="info-label">License Key:</span>
              <span class="info-value">${resource.license_key || ''}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Ngày cấp phát:</span>
              <span class="info-value">${resource.allocated_date ? new Date(resource.allocated_date).toLocaleDateString('vi-VN') : ''}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Ngày hết hạn:</span>
              <span class="info-value">${resource.expiry_date ? new Date(resource.expiry_date).toLocaleDateString('vi-VN') : 'Không có'}</span>
            </div>
          </div>

          <div class="section">
            <div class="section-title">III. THÔNG TIN NGƯỜI NHẬN BÀN GIAO</div>
            <div class="info-row">
              <span class="info-label">Mã nhân viên:</span>
              <span class="info-value">${resource.handover_to_employee_id || ''}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Họ và tên:</span>
              <span class="info-value">${resource.handover_to_employee_name || ''}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Phòng ban:</span>
              <span class="info-value"></span>
            </div>
            <div class="info-row">
              <span class="info-label">Chức vụ:</span>
              <span class="info-value"></span>
            </div>
            <div class="info-row">
              <span class="info-label">Ngày bàn giao:</span>
              <span class="info-value">${resource.handover_date ? new Date(resource.handover_date).toLocaleDateString('vi-VN') : ''}</span>
            </div>
          </div>

          <div class="section">
            <div class="section-title">IV. KIỂM TRA VÀ XÁC NHẬN</div>
            <div class="checklist">
              <div class="checklist-item">
                <input type="checkbox" class="checkbox"> Tài khoản truy cập hoạt động bình thường
              </div>
              <div class="checklist-item">
                <input type="checkbox" class="checkbox"> Thiết bị phần cứng (nếu có) trong tình trạng tốt
              </div>
              <div class="checklist-item">
                <input type="checkbox" class="checkbox"> Phần mềm/License hoạt động bình thường
              </div>
              <div class="checklist-item">
                <input type="checkbox" class="checkbox"> Đã thay đổi mật khẩu và cấu hình bảo mật
              </div>
              <div class="checklist-item">
                <input type="checkbox" class="checkbox"> Đã hướng dẫn người nhận sử dụng
              </div>
              <div class="checklist-item">
                <input type="checkbox" class="checkbox"> Đã cung cấp tài liệu hướng dẫn
              </div>
            </div>
          </div>

          <div class="section">
            <div class="section-title">V. GHI CHÚ BỔ SUNG</div>
            <div style="min-height: 80px; border: 1px solid #999; padding: 10px; margin: 10px 0;">
              ${resource.handover_notes || ''}
            </div>
          </div>

          <div class="section">
            <div class="section-title">VI. LIÊN HỆ HỖ TRỢ</div>
            <div class="info-row">
              <span class="info-label">IT Support:</span>
              <span class="info-value">${resource.it_support_contact || ''}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Tài liệu hướng dẫn:</span>
              <span class="info-value">${resource.documentation_url || ''}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Liên hệ dự phòng:</span>
              <span class="info-value">${resource.backup_contact || ''}</span>
            </div>
          </div>

          <div class="signature-section">
            <div class="signature-box">
              <div><strong>NGƯỜI BÀN GIAO</strong></div>
              <div>(Ký, ghi rõ họ tên)</div>
              <div class="signature-line"></div>
              <div>${resource.employee_name || ''}</div>
            </div>
            <div class="signature-box">
              <div><strong>NGƯỜI NHẬN BÀN GIAO</strong></div>
              <div>(Ký, ghi rõ họ tên)</div>
              <div class="signature-line"></div>
              <div>${resource.handover_to_employee_name || ''}</div>
            </div>
            <div class="signature-box">
              <div><strong>XÁC NHẬN IT</strong></div>
              <div>(Ký, ghi rõ họ tên)</div>
              <div class="signature-line"></div>
              <div></div>
            </div>
          </div>
        </div>

        <div class="no-print" style="margin-top: 30px; text-align: center;">
          <button onclick="window.print()" style="padding: 10px 20px; font-size: 16px; background: #007bff; color: white; border: none; border-radius: 4px; cursor: pointer;">
            In biên bản
          </button>
          <button onclick="window.close()" style="padding: 10px 20px; font-size: 16px; background: #6c757d; color: white; border: none; border-radius: 4px; cursor: pointer; margin-left: 10px;">
            Đóng
          </button>
        </div>
      </body>
    </html>
  `;
}