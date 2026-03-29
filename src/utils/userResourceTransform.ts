/**
 * userResourceTransform.ts
 * Utilities for parsing CSV data into UserResource objects and generating print forms.
 */

export interface TransformedUserResource {
    user_id?: string;
    employee_id?: string;
    employee_name?: string; // For logging/errors
    resource_type: string;
    resource_name: string;
    username?: string;
    access_url?: string;
    access_level?: string;
    license_key?: string;
    allocated_date?: string;
    expiry_date?: string;
    status: string;
    monthly_cost?: number;
    annual_cost?: number;
    handover_status?: string;
    handover_to_user_id?: string;
    handover_date?: string;
    handover_notes?: string;
    notes?: string;
    details?: Record<string, any>;

    // Raw fields for mapping
    [key: string]: any;
}

/**
 * Parse CSV content string to TransformedUserResource array
 */
export const parseCSVToUserResources = (csvContent: string): TransformedUserResource[] => {
    const lines = csvContent.split('\n');
    if (lines.length < 2) return [];

    const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
    const results: TransformedUserResource[] = [];

    for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;

        // Simple CSV parser manual (handle quotes)
        const row: string[] = [];
        let inQuote = false;
        let currentVal = '';

        for (let j = 0; j < line.length; j++) {
            const char = line[j];
            if (char === '"') {
                inQuote = !inQuote;
            } else if (char === ',' && !inQuote) {
                row.push(currentVal.replace(/^"|"$/g, '').trim());
                currentVal = '';
            } else {
                currentVal += char;
            }
        }
        row.push(currentVal.replace(/^"|"$/g, '').trim());

        if (row.length < 2) continue; // Skip empty rows

        const resource: any = {};
        headers.forEach((header, index) => {
            if (index < row.length) {
                resource[header] = row[index];
            }
        });

        // Transform strict fields
        // Transform to schema-compliant object
        const transformed: any = {
            employee_id: resource['employee_id'] || resource['user_id'] || '',
            user_id: resource['user_id'] || resource['employee_id'] || '',
            resource_type: mapResourceType(resource['resource_type']),
            resource_name: resource['resource_name'] || 'Unnamed Resource',
            username: resource['username'],
            access_url: resource['access_url'],
            access_level: resource['access_level'],
            license_key: resource['license_key'],
            allocated_date: formatDate(resource['allocated_date']),
            expiry_date: formatDate(resource['expiry_date']),
            status: mapStatus(resource['status']),
            monthly_cost: parseNumber(resource['monthly_cost']),
            annual_cost: parseNumber(resource['annual_cost']),
            handover_status: mapHandoverStatus(resource['handover_status']),
            handover_to_user_id: resource['handover_to_user_id'],
            handover_date: formatDate(resource['handover_date']),
            handover_notes: resource['handover_notes'],
            notes: resource['notes'],
            details: {
                employee_name: resource['employee_name'] || '',
                department: resource['department'] || '',
                position: resource['position'] || ''
            }
        };

        // Populate additional details for specific types
        if (transformed.resource_type === 'EMAIL_ACCOUNT') {
            transformed.details = {
                ...transformed.details,
                email_address: resource['email_assigned'] || resource['username'],
                provider: 'Google' // Default
            };
        }

        results.push(transformed);
    }

    return results;
};

// Helper to format date dd/mm/yyyy to yyyy-mm-dd
const formatDate = (dateStr?: string): string | undefined => {
    if (!dateStr) return undefined;
    if (dateStr.includes('/')) {
        const parts = dateStr.split('/');
        if (parts.length === 3) {
            // Assume dd/mm/yyyy
            return `${parts[2]}-${parts[1]}-${parts[0]}`;
        }
    }
    // Check if valid date
    if (!isNaN(Date.parse(dateStr))) return new Date(dateStr).toISOString().split('T')[0];
    return undefined;
};

const parseNumber = (str?: string): number | undefined => {
    if (!str) return undefined;
    const num = parseFloat(str.replace(/,/g, ''));
    return isNaN(num) ? undefined : num;
};

const mapResourceType = (type?: string): string => {
    const validTypes = ['EMAIL_ACCOUNT', 'SYSTEM_ACCESS', 'SOFTWARE_LICENSE', 'VPN_ACCESS', 'CLOUD_SERVICE', 'DATABASE_ACCESS', 'APPLICATION_ACCESS', 'OTHER'];
    const up = type?.toUpperCase() || 'OTHER';
    return validTypes.includes(up) ? up : 'OTHER';
};

const mapStatus = (status?: string): string => {
    const valid = ['ACTIVE', 'INACTIVE', 'EXPIRED', 'REVOKED', 'PENDING'];
    const up = status?.toUpperCase() || 'ACTIVE';
    return valid.includes(up) ? up : 'ACTIVE';
};

const mapHandoverStatus = (status?: string): string => {
    const valid = ['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED', 'NA'];
    const up = status?.toUpperCase() || 'NOT_STARTED';
    return valid.includes(up) ? up : 'NOT_STARTED';
};


/**
 * Generate Handover Form HTML
 */
export const generateHandoverForm = (resource: any): string => {
    const date = new Date().toLocaleDateString('vi-VN');

    return `
    <!DOCTYPE html>
    <html lang="vi">
    <head>
        <meta charset="UTF-8">
        <title>Biên bản bàn giao tài nguyên</title>
        <style>
            body { font-family: 'Times New Roman', serif; line-height: 1.5; padding: 40px; }
            .header { text-align: center; margin-bottom: 30px; }
            .header h1 { margin: 0; font-size: 18pt; text-transform: uppercase; }
            .header h2 { margin: 5px 0; font-size: 14pt; font-weight: normal; }
            .content { margin-bottom: 30px; }
            table { width: 100%; border-collapse: collapse; margin-top: 15px; }
            th, td { border: 1px solid #000; padding: 8px; text-align: left; }
            th { background-color: #f0f0f0; }
            .signature-section { display: flex; justify-content: space-between; margin-top: 50px; }
            .signature-box { text-align: center; width: 40%; }
        </style>
    </head>
    <body>
        <div class="header">
            <h1>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</h1>
            <h2>Độc lập - Tự do - Hạnh phúc</h2>
            <hr style="width: 30%; margin: 10px auto;">
            <br>
            <h1>BIÊN BẢN BÀN GIAO TÀI NGUYÊN CNTT</h1>
        </div>

        <div class="content">
            <p>Hôm nay, ngày ${date}, tại văn phòng công ty, chúng tôi gồm:</p>
            
            <h3>BÊN GIAO (Bên A):</h3>
            <p><strong>Đại diện bộ phận IT</strong></p>
            
            <h3>BÊN NHẬN (Bên B):</h3>
            <p>Họ tên: <strong>${resource.profiles?.full_name || resource.employee_name || '....................'}</strong></p>
            <p>Mã nhân viên: ${resource.employee_id || resource.user_id || '....................'}</p>
            <p>Bộ phận: ${resource.profiles?.department || '....................'}</p>

            <h3>NỘI DUNG BÀN GIAO:</h3>
            <table>
                <thead>
                    <tr>
                        <th>STT</th>
                        <th>Loại tài nguyên</th>
                        <th>Tên tài nguyên / Chi tiết</th>
                        <th>Thông tin truy cập / License</th>
                        <th>Tình trạng</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td>1</td>
                        <td>${resource.resource_type}</td>
                        <td>${resource.resource_name}</td>
                        <td>
                             ${resource.username ? `User: ${resource.username}<br>` : ''}
                             ${resource.access_url ? `URL: ${resource.access_url}<br>` : ''}
                             ${resource.license_key ? `Key: ${resource.license_key}` : ''}
                        </td>
                        <td>${resource.status}</td>
                    </tr>
                </tbody>
            </table>
            
            <p style="margin-top: 15px;">
                <strong>Ghi chú:</strong> ${resource.notes || 'Không có'}
            </p>

            <p>Bên B cam kết sử dụng tài nguyên đúng mục đích công việc và tuân thủ các quy định về an toàn thông tin của công ty. Bên B chịu trách nhiệm bảo mật thông tin tài khoản được cấp.</p>
        </div>

        <div class="signature-section">
            <div class="signature-box">
                <strong>BÊN GIAO</strong><br>
                (Ký, ghi rõ họ tên)<br>
                <br><br><br><br>
                __________________
            </div>
            <div class="signature-box">
                <strong>BÊN NHẬN</strong><br>
                (Ký, ghi rõ họ tên)<br>
                <br><br><br><br>
                __________________
            </div>
        </div>
    </body>
    </html>
    `;
};
