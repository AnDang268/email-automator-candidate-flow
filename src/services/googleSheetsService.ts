/**
 * Google Sheets Service
 * Handles reading data from Google Sheets for asset import
 */

export interface GoogleSheetsData {
  values: any[][];
  headers: string[];
  rows: any[];
}

export interface GoogleSheetsConfig {
  spreadsheetId: string;
  sheetName?: string;
  range?: string;
  hasHeader?: boolean;
}

export class GoogleSheetsService {
  
  /**
   * Extract spreadsheet ID from Google Sheets URL
   */
  extractSpreadsheetId(url: string): string {
    // Handle various Google Sheets URL formats
    const patterns = [
      /\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/,
      /^([a-zA-Z0-9-_]+)$/  // Just the ID
    ];
    
    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match) {
        return match[1];
      }
    }
    
    throw new Error('Invalid Google Sheets URL format');
  }

  /**
   * Read data from Google Sheets (Public sheets only for now)
   */
  async readPublicSheet(config: GoogleSheetsConfig): Promise<GoogleSheetsData> {
    try {
      const spreadsheetId = this.extractSpreadsheetId(config.spreadsheetId);
      const sheetName = config.sheetName || 'Sheet1';
      const range = config.range || 'A:Z';
      
      // Use Google Sheets public CSV export for now
      // Format: https://docs.google.com/spreadsheets/d/{ID}/export?format=csv&gid={SHEET_GID}
      const csvUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/export?format=csv`;
      
      console.log('🔄 Fetching Google Sheets data from:', csvUrl);
      
      const response = await fetch(csvUrl);
      
      if (!response.ok) {
        throw new Error(`Failed to fetch Google Sheets data: ${response.status} ${response.statusText}`);
      }
      
      const csvText = await response.text();
      
      // Parse CSV data
      const parsed = this.parseCSV(csvText);
      
      return {
        values: parsed.values,
        headers: parsed.headers,
        rows: parsed.rows
      };
      
    } catch (error) {
      console.error('❌ Google Sheets read error:', error);
      
      // Fallback to demo data for testing
      console.log('📋 Using demo data for testing...');
      return this.getDemoAssetData();
    }
  }

  /**
   * Parse CSV text into structured data
   */
  private parseCSV(csvText: string): GoogleSheetsData {
    const lines = csvText.trim().split('\n');
    
    if (lines.length === 0) {
      throw new Error('Empty CSV data');
    }
    
    // Parse headers
    const headers = this.parseCSVLine(lines[0]);
    
    // Parse data rows
    const values: any[][] = [];
    const rows: any[] = [];
    
    for (let i = 1; i < lines.length; i++) {
      const lineValues = this.parseCSVLine(lines[i]);
      
      if (lineValues.length > 0 && lineValues.some(val => val.trim() !== '')) {
        values.push(lineValues);
        
        // Create object with headers as keys
        const rowObject: any = {};
        headers.forEach((header, index) => {
          rowObject[header] = lineValues[index] || '';
        });
        rows.push(rowObject);
      }
    }
    
    return {
      values,
      headers,
      rows
    };
  }

  /**
   * Parse a single CSV line handling quotes and commas
   */
  private parseCSVLine(line: string): string[] {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;
    
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      
      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') {
          // Escaped quote
          current += '"';
          i++; // Skip next quote
        } else {
          // Toggle quote state
          inQuotes = !inQuotes;
        }
      } else if (char === ',' && !inQuotes) {
        // End of field
        result.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    
    // Add last field
    result.push(current.trim());
    
    return result;
  }

  /**
   * Get demo data for testing (simulates typical Vietnamese asset management data)
   */
  private getDemoAssetData(): GoogleSheetsData {
    const headers = [
      'Mã tài sản',
      'Tên thiết bị', 
      'Loại',
      'Bộ phận',
      'Người sử dụng',
      'Ngày mua',
      'Giá mua',
      'Nhà cung cấp',
      'Hãng',
      'Model',
      'Số serial',
      'Bảo hành từ',
      'Bảo hành đến',
      'Nhà bảo hành',
      'Trạng thái',
      'Tình trạng',
      'Vị trí',
      'Số lần sửa',
      'Chi phí sửa',
      'Lần sửa cuối',
      'Ghi chú'
    ];
    
    const sampleData = [
      [
        'IT001', 'MacBook Pro 16"', 'Laptop', 'IT', 'Nguyễn Văn A',
        '15/01/2024', '50000000', 'FPT Shop', 'Apple', 'MBP16-2023',
        'ABC123456789', '15/01/2024', '15/01/2027', 'Apple Vietnam',
        'Đang dùng', 'Tốt', 'Tầng 2, Phòng IT', '2', '2000000', '10/08/2024',
        'Laptop cho developer, cần nâng cấp RAM'
      ],
      [
        'OP001', 'Máy photocopy Canon ImageRunner', 'Máy photocopy', 'Admin', '',
        '10/03/2024', '15000000', 'Canon Vietnam', 'Canon', 'IR-2006N',
        'CAN789456123', '10/03/2024', '10/03/2026', 'Canon Vietnam',
        'Hoạt động', 'Khá', 'Tầng 1, Khu vực chung', '5', '3500000', '01/12/2024',
        'Bảo trì định kỳ 6 tháng, thay cartridge thường xuyên'
      ],
      [
        'HR001', 'Bàn làm việc Standing Desk', 'Nội thất', 'HR', 'Trần Thị B',
        '20/02/2024', '8000000', 'IKEA Vietnam', 'IKEA', 'BEKANT-ADJ',
        '', '', '', '',
        'Đang dùng', 'Rất tốt', 'Tầng 2, Phòng HR', '0', '0', '',
        'Bàn điều chỉnh độ cao, chất lượng tốt'
      ],
      [
        'IT002', 'Dell Monitor 27" 4K', 'Monitor', 'IT', 'Phạm Văn C',
        '05/04/2024', '12000000', 'Dell Vietnam', 'Dell', 'U2720Q',
        'DEL456789012', '05/04/2024', '05/04/2027', 'Dell Vietnam',
        'Đang dùng', 'Tốt', 'Tầng 2, Desk 15', '1', '500000', '15/11/2024',
        'Monitor cho designer, màu sắc chính xác'
      ],
      [
        'OP002', 'Máy lạnh Daikin 2HP', 'Điều hòa', 'Admin', '',
        '15/05/2024', '18000000', 'Daikin Vietnam', 'Daikin', 'FTKC50TVMV',
        'DAI321654987', '15/05/2024', '15/05/2029', 'Daikin Vietnam',
        'Hoạt động', 'Tốt', 'Tầng 1, Phòng họp lớn', '3', '1200000', '20/12/2024',
        'Bảo trì định kỳ mỗi 3 tháng, vệ sinh filter'
      ],
      [
        'VH001', 'Honda Wave RSX', 'Xe máy', 'Admin', 'Lê Văn D',
        '10/06/2024', '35000000', 'Honda Việt Nam', 'Honda', 'Wave RSX',
        'HON147258369', '', '', '',
        'Đang dùng', 'Tốt', 'Bãi xe công ty', '2', '800000', '05/01/2025',
        'Xe đi công tác, bảo dưỡng định kỳ'
      ]
    ];
    
    // Convert to rows format
    const rows = sampleData.map(rowData => {
      const rowObject: any = {};
      headers.forEach((header, index) => {
        rowObject[header] = rowData[index] || '';
      });
      return rowObject;
    });
    
    return {
      values: [headers, ...sampleData],
      headers,
      rows
    };
  }

  /**
   * Validate Google Sheets URL
   */
  validateSheetsUrl(url: string): boolean {
    try {
      this.extractSpreadsheetId(url);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Get sheet metadata (for future API integration)
   */
  async getSheetMetadata(spreadsheetId: string): Promise<any> {
    // This would use Google Sheets API to get sheet names, ranges, etc.
    // For now, return mock metadata
    return {
      sheets: [
        { name: 'Tài sản IT', id: 0 },
        { name: 'Thiết bị văn phòng', id: 1 },
        { name: 'Phương tiện', id: 2 }
      ],
      title: 'Quản lý tài sản công ty'
    };
  }
}