/**
 * Network Infrastructure Import Service
 * Handles importing network and IT infrastructure data from Google Sheets
 */

import { supabase } from '@/integrations/supabase/client';
import { GoogleSheetsService } from './googleSheetsService';

// Types for network infrastructure
export interface NetworkInfrastructureData {
  id?: string;
  location?: string;
  ip_address?: string;
  admin_username?: string;
  admin_password?: string;
  wifi_name?: string;
  wifi_password?: string;
  isp_provider?: string;          // Nhà mạng
  service_package?: string;       // Gói cước
  notes?: string;
  
  // Additional fields for asset management
  device_type?: string;           // Router, Switch, Modem, Access Point
  device_model?: string;
  installation_date?: string;
  contract_info?: string;
  monthly_cost?: number;
  status?: string;                // ACTIVE, MAINTENANCE, RETIRED
}

export interface NetworkImportResult {
  success: boolean;
  imported_count: number;
  failed_count: number;
  errors: Array<{
    row: number;
    field: string;
    value: any;
    error: string;
  }>;
  summary: {
    total_rows: number;
    successful_imports: number;
    failed_imports: number;
    duplicate_skipped: number;
    warnings: string[];
  };
}

export class NetworkInfrastructureImportService {
  private googleSheetsService: GoogleSheetsService;
  
  constructor() {
    this.googleSheetsService = new GoogleSheetsService();
  }

  /**
   * Import network infrastructure from your Google Sheets
   */
  async importFromGoogleSheets(sheetUrl: string): Promise<NetworkImportResult> {
    try {
      console.log('🔄 Importing network infrastructure from Google Sheets...');
      
      // Read data from your actual Google Sheets
      const sheetsData = await this.googleSheetsService.readPublicSheet({
        spreadsheetId: sheetUrl,
        hasHeader: true
      });
      
      console.log(`📊 Found ${sheetsData.rows.length} rows with columns: ${sheetsData.headers.join(', ')}`);
      
      // Process the data
      return await this.processNetworkData(sheetsData.rows);
      
    } catch (error) {
      console.error('❌ Network infrastructure import error:', error);
      return {
        success: false,
        imported_count: 0,
        failed_count: 0,
        errors: [{ row: 0, field: 'general', value: '', error: error.message }],
        summary: {
          total_rows: 0,
          successful_imports: 0,
          failed_imports: 0,
          duplicate_skipped: 0,
          warnings: [error.message]
        }
      };
    }
  }

  /**
   * Process network infrastructure data
   */
  private async processNetworkData(rawData: any[]): Promise<NetworkImportResult> {
    const errors: Array<{row: number; field: string; value: any; error: string}> = [];
    const warnings: string[] = [];
    let successCount = 0;
    let failCount = 0;
    let duplicateCount = 0;
    
    console.log('🔄 Processing network infrastructure data...');
    
    // Process each row
    for (let i = 0; i < rawData.length; i++) {
      try {
        const row = rawData[i];
        console.log(`Processing row ${i + 1}:`, row);
        
        // Map your Google Sheets columns to our data structure
        const mappedData = this.mapNetworkData(row);
        
        // Validate data
        const validation = this.validateNetworkData(mappedData);
        if (!validation.isValid) {
          validation.errors.forEach(error => {
            errors.push({ row: i + 1, field: error.field, value: error.value, error: error.message });
          });
          failCount++;
          continue;
        }
        
        // Check for duplicates (based on IP or location)
        const duplicate = await this.checkNetworkDuplicate(mappedData);
        if (duplicate) {
          duplicateCount++;
          warnings.push(`Row ${i + 1}: Duplicate entry for ${mappedData.location || mappedData.ip_address}`);
          continue;
        }
        
        // Convert to asset format for storage
        const assetData = this.convertToAssetFormat(mappedData);
        
        // Insert as network infrastructure asset
        const { error: insertError } = await supabase
          .from('assets')
          .insert([assetData]);
        
        if (insertError) {
          errors.push({ row: i + 1, field: 'database', value: '', error: insertError.message });
          failCount++;
        } else {
          successCount++;
        }
        
      } catch (error) {
        errors.push({ row: i + 1, field: 'processing', value: '', error: error.message });
        failCount++;
      }
    }
    
    return {
      success: successCount > 0,
      imported_count: successCount,
      failed_count: failCount,
      errors,
      summary: {
        total_rows: rawData.length,
        successful_imports: successCount,
        failed_imports: failCount,
        duplicate_skipped: duplicateCount,
        warnings
      }
    };
  }

  /**
   * Map your Google Sheets columns to network infrastructure data
   */
  private mapNetworkData(row: any): NetworkInfrastructureData {
    // Based on the columns from your sheet:
    // ,IP,Username Admin,Pass Admin,Wifi,Pass Wifi,Nhà mạng,Gói cước,Ghi chú
    
    return {
      location: row[''] || row['Location'] || 'Unknown Location',  // First empty column seems to be location
      ip_address: row['IP'] || row['ip'] || '',
      admin_username: row['Username Admin'] || row['username'] || '',
      admin_password: row['Pass Admin'] || row['password'] || '',
      wifi_name: row['Wifi'] || row['wifi'] || '',
      wifi_password: row['Pass Wifi'] || row['wifi_password'] || '',
      isp_provider: row['Nhà mạng'] || row['isp'] || '',
      service_package: row['Gói cước'] || row['package'] || '',
      notes: row['Ghi chú'] || row['notes'] || '',
      
      // Inferred fields
      device_type: this.inferDeviceType(row),
      status: 'ACTIVE'
    };
  }

  /**
   * Infer device type from the data
   */
  private inferDeviceType(row: any): string {
    const notes = (row['Ghi chú'] || '').toLowerCase();
    const location = (row[''] || '').toLowerCase();
    
    if (notes.includes('modem') || location.includes('modem')) return 'MODEM';
    if (notes.includes('router') || location.includes('router')) return 'ROUTER';
    if (notes.includes('switch') || location.includes('switch')) return 'SWITCH';
    if (notes.includes('access point') || notes.includes('ap')) return 'ACCESS_POINT';
    if (row['Wifi'] && row['Pass Wifi']) return 'WIFI_ROUTER';
    
    return 'NETWORK_DEVICE';
  }

  /**
   * Validate network infrastructure data
   */
  private validateNetworkData(data: NetworkInfrastructureData): { 
    isValid: boolean; 
    errors: Array<{field: string; value: any; message: string}> 
  } {
    const errors: Array<{field: string; value: any; message: string}> = [];
    
    // At least location or IP should be provided
    if (!data.location && !data.ip_address) {
      errors.push({ 
        field: 'location_ip', 
        value: '', 
        message: 'Cần có ít nhất Location hoặc IP address' 
      });
    }
    
    // Validate IP format if provided
    if (data.ip_address && !this.isValidIP(data.ip_address)) {
      errors.push({ 
        field: 'ip_address', 
        value: data.ip_address, 
        message: 'IP address không hợp lệ' 
      });
    }
    
    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Check for duplicate network entries
   */
  private async checkNetworkDuplicate(data: NetworkInfrastructureData): Promise<boolean> {
    if (!data.ip_address && !data.location) return false;
    
    // Check for duplicate IP or location
    const { data: existing, error } = await supabase
      .from('assets')
      .select('id')
      .or(`specifications->>ip_address.eq.${data.ip_address},location.eq.${data.location}`)
      .limit(1);
    
    if (error) {
      console.error('Error checking duplicates:', error);
      return false;
    }
    
    return existing && existing.length > 0;
  }

  /**
   * Convert network data to asset format for storage
   */
  private convertToAssetFormat(data: NetworkInfrastructureData): any {
    return {
      asset_code: this.generateNetworkAssetCode(data),
      asset_name: this.generateAssetName(data),
      category: 'HARDWARE',
      subcategory: 'NETWORK_INFRASTRUCTURE',
      department: 'IT',
      location: data.location || 'Network Infrastructure',
      
      // Store network-specific data in specifications
      specifications: {
        ip_address: data.ip_address,
        admin_username: data.admin_username,
        admin_password: data.admin_password,
        wifi_name: data.wifi_name,
        wifi_password: data.wifi_password,
        isp_provider: data.isp_provider,
        service_package: data.service_package,
        device_type: data.device_type
      },
      
      status: data.status || 'ACTIVE',
      condition: 'GOOD',
      notes: data.notes,
      
      // Metadata
      imported_from: 'GOOGLE_SHEETS',
      tags: ['network', 'infrastructure', data.device_type?.toLowerCase()].filter(Boolean),
      
      created_at: new Date().toISOString()
    };
  }

  /**
   * Generate asset code for network devices
   */
  private generateNetworkAssetCode(data: NetworkInfrastructureData): string {
    const deviceCode = this.getDeviceTypeCode(data.device_type || 'NETWORK_DEVICE');
    const locationCode = this.getLocationCode(data.location || '');
    const timestamp = Date.now().toString().slice(-4);
    
    return `NET${deviceCode}${locationCode}${timestamp}`;
  }

  /**
   * Generate descriptive asset name
   */
  private generateAssetName(data: NetworkInfrastructureData): string {
    const parts = [];
    
    if (data.location) parts.push(data.location);
    if (data.device_type) parts.push(data.device_type);
    if (data.isp_provider) parts.push(`(${data.isp_provider})`);
    if (data.ip_address) parts.push(`[${data.ip_address}]`);
    
    return parts.join(' ') || 'Network Device';
  }

  /**
   * Get device type code for asset code generation
   */
  private getDeviceTypeCode(deviceType: string): string {
    const codes: { [key: string]: string } = {
      'MODEM': 'MD',
      'ROUTER': 'RT',
      'SWITCH': 'SW',
      'ACCESS_POINT': 'AP',
      'WIFI_ROUTER': 'WF',
      'NETWORK_DEVICE': 'ND'
    };
    
    return codes[deviceType] || 'ND';
  }

  /**
   * Get location code for asset code generation
   */
  private getLocationCode(location: string): string {
    if (!location) return 'XX';
    
    const locationLower = location.toLowerCase();
    
    if (locationLower.includes('văn phòng') || locationLower.includes('office')) return 'VP';
    if (locationLower.includes('tầng 1') || locationLower.includes('floor 1')) return 'T1';
    if (locationLower.includes('tầng 2') || locationLower.includes('floor 2')) return 'T2';
    if (locationLower.includes('server') || locationLower.includes('data center')) return 'DC';
    
    // Use first 2 characters of location
    return location.substring(0, 2).toUpperCase();
  }

  /**
   * Validate IP address format
   */
  private isValidIP(ip: string): boolean {
    const ipRegex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
    return ipRegex.test(ip);
  }

  /**
   * Get suggested column mapping for your sheet structure
   */
  getSuggestedMapping(): { [sourceColumn: string]: string } {
    return {
      '': 'location',                    // First column (location)
      'IP': 'ip_address',
      'Username Admin': 'admin_username',
      'Pass Admin': 'admin_password', 
      'Wifi': 'wifi_name',
      'Pass Wifi': 'wifi_password',
      'Nhà mạng': 'isp_provider',
      'Gói cước': 'service_package',
      'Ghi chú': 'notes'
    };
  }

  /**
   * Analyze your current Google Sheets structure
   */
  async analyzeCurrentStructure(sheetUrl: string): Promise<{
    columns: string[];
    sampleData: any[];
    recommendations: string[];
  }> {
    try {
      const sheetsData = await this.googleSheetsService.readPublicSheet({
        spreadsheetId: sheetUrl,
        hasHeader: true
      });
      
      const recommendations = [
        '📊 Phát hiện dữ liệu hạ tầng mạng và IT',
        '🔗 Có thể mở rộng thành hệ thống quản lý tài sản IT toàn diện',
        '📋 Đề xuất thêm các cột: Device Model, Installation Date, Monthly Cost',
        '🔒 Cần bảo mật thông tin password và network credentials',
        '📈 Có thể tracking uptime, bandwidth usage, maintenance schedule'
      ];
      
      return {
        columns: sheetsData.headers,
        sampleData: sheetsData.rows.slice(0, 3),
        recommendations
      };
      
    } catch (error) {
      throw new Error(`Cannot analyze sheet structure: ${error.message}`);
    }
  }
}