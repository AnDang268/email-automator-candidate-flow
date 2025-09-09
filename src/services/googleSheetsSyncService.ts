/**
 * 📊 Google Sheets Sync Service
 * 
 * Service để đồng bộ dữ liệu từ Google Sheets vào database
 * Migrate từ localStorage sang database-driven approach
 */

import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/utils/logger';

export interface GoogleSheetsSyncConfig {
  id: string;
  name: string;
  sync_type: 'network_infrastructure' | 'basic_assets' | 'contracts_services' | 'asset_maintenance' | 'network_devices' | 'custom';
  sheet_url: string;
  sheet_id?: string;
  range_name: string;
  column_mappings: Record<string, string>;
  sync_options: Record<string, any>;
}

export interface SheetDataRow {
  [key: string]: any;
}

export interface SyncResult {
  success: boolean;
  records_processed: number;
  records_inserted: number;
  records_updated: number;
  records_skipped: number;
  error_message?: string;
  sync_summary: Record<string, any>;
}

export class GoogleSheetsSyncService {
  
  /**
   * Get active sync configurations by type
   */
  static async getActiveConfigs(syncType?: string): Promise<GoogleSheetsSyncConfig[]> {
    try {
      const query = supabase
        .from('google_sheets_configs')
        .select('*')
        .eq('is_active', true);
      
      if (syncType) {
        query.eq('sync_type', syncType);
      }
      
      const { data, error } = await query;
      
      if (error) throw error;
      
      return data || [];
    } catch (error) {
      logger.error('Failed to get sync configs:', error);
      throw error;
    }
  }

  /**
   * Read data from Google Sheets using public sharing link
   */
  static async readGoogleSheet(config: GoogleSheetsSyncConfig): Promise<SheetDataRow[]> {
    try {
      logger.info(`🔄 Reading Google Sheet: ${config.name}`);
      
      // Extract sheet ID from URL if not provided
      let sheetId = config.sheet_id;
      if (!sheetId && config.sheet_url) {
        const urlMatch = config.sheet_url.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
        if (urlMatch) {
          sheetId = urlMatch[1];
        }
      }
      
      if (!sheetId) {
        throw new Error('Cannot extract sheet ID from URL');
      }
      
      // Build CSV export URL
      const csvUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv`;
      
      logger.info(`📊 Fetching data from: ${csvUrl}`);
      
      // Fetch data
      const response = await fetch(csvUrl);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const csvText = await response.text();
      
      // Parse CSV
      const rows = this.parseCSV(csvText);
      
      if (rows.length === 0) {
        logger.warn('No data found in Google Sheet');
        return [];
      }
      
      // Map columns according to configuration
      const mappedData = this.mapColumns(rows, config.column_mappings, config.sync_options);
      
      logger.info(`✅ Successfully read ${mappedData.length} records from Google Sheet`);
      
      return mappedData;
      
    } catch (error) {
      logger.error(`❌ Failed to read Google Sheet ${config.name}:`, error);
      throw error;
    }
  }

  /**
   * Parse CSV text into rows
   */
  private static parseCSV(csvText: string): string[][] {
    const rows: string[][] = [];
    const lines = csvText.split('\n');
    
    for (const line of lines) {
      if (line.trim() === '') continue;
      
      // Simple CSV parsing (handles basic cases)
      const row = line.split(',').map(cell => 
        cell.replace(/^"(.*)"$/, '$1').trim()
      );
      
      rows.push(row);
    }
    
    return rows;
  }

  /**
   * Map CSV columns to database fields
   */
  private static mapColumns(
    rows: string[][],
    columnMappings: Record<string, string>,
    syncOptions: Record<string, any>
  ): SheetDataRow[] {
    if (rows.length === 0) return [];
    
    const skipHeaderRows = syncOptions.skip_header_rows || 1;
    const dataRows = rows.slice(skipHeaderRows);
    
    const mappedData: SheetDataRow[] = [];
    
    for (const row of dataRows) {
      if (row.every(cell => !cell || cell.trim() === '')) {
        continue; // Skip empty rows
      }
      
      const mappedRow: SheetDataRow = {};
      
      // Map columns according to configuration
      for (const [fieldName, columnLetter] of Object.entries(columnMappings)) {
        const columnIndex = this.columnLetterToIndex(columnLetter);
        if (columnIndex < row.length) {
          const value = row[columnIndex]?.trim();
          if (value) {
            mappedRow[fieldName] = value;
          }
        }
      }
      
      // Add timestamp
      mappedRow.synced_at = new Date().toISOString();
      
      if (Object.keys(mappedRow).length > 1) { // More than just synced_at
        mappedData.push(mappedRow);
      }
    }
    
    return mappedData;
  }

  /**
   * Convert column letter (A, B, C, etc.) to index (0, 1, 2, etc.)
   */
  private static columnLetterToIndex(letter: string): number {
    return letter.toUpperCase().charCodeAt(0) - 'A'.charCodeAt(0);
  }

  /**
   * Sync assets data to database
   */
  static async syncAssetsData(data: SheetDataRow[]): Promise<SyncResult> {
    let processed = 0;
    let inserted = 0;
    let updated = 0;
    let skipped = 0;
    const errors: string[] = [];

    try {
      for (const row of data) {
        processed++;
        
        try {
          // Validate required fields
          if (!row.asset_name || !row.category) {
            skipped++;
            errors.push(`Row ${processed}: Missing required fields (asset_name, category)`);
            continue;
          }
          
          // Prepare asset data
          const assetData = {
            asset_code: row.asset_code || `AST-${Date.now()}-${processed}`,
            asset_name: row.asset_name,
            description: row.description,
            category: this.mapCategory(row.category),
            department: this.mapDepartment(row.department) || 'ADMIN',
            location: row.location,
            status: this.mapStatus(row.status) || 'ACTIVE',
            condition: this.mapCondition(row.condition) || 'GOOD',
            purchase_date: row.purchase_date ? new Date(row.purchase_date).toISOString().split('T')[0] : null,
            purchase_price: row.purchase_price ? parseFloat(row.purchase_price) : null,
            manufacturer: row.manufacturer,
            model: row.model,
            serial_number: row.serial_number,
            notes: `Imported from Google Sheets. ${row.notes || ''}`.trim(),
          };

          // Check if asset already exists
          const { data: existing, error: selectError } = await supabase
            .from('assets')
            .select('id')
            .eq('asset_code', assetData.asset_code)
            .single();

          if (selectError && selectError.code !== 'PGRST116') {
            throw selectError;
          }

          if (existing) {
            // Update existing asset
            const { error: updateError } = await supabase
              .from('assets')
              .update({
                ...assetData,
                updated_at: new Date().toISOString(),
              })
              .eq('id', existing.id);

            if (updateError) throw updateError;
            updated++;
            
          } else {
            // Insert new asset
            const { error: insertError } = await supabase
              .from('assets')
              .insert([{
                ...assetData,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
              }]);

            if (insertError) throw insertError;
            inserted++;
          }
          
        } catch (rowError) {
          skipped++;
          errors.push(`Row ${processed}: ${rowError.message}`);
          logger.error(`Error processing row ${processed}:`, rowError);
        }
      }

      const result: SyncResult = {
        success: errors.length === 0,
        records_processed: processed,
        records_inserted: inserted,
        records_updated: updated,
        records_skipped: skipped,
        error_message: errors.length > 0 ? errors.join('; ') : undefined,
        sync_summary: {
          total_records: data.length,
          successful_operations: inserted + updated,
          failed_operations: skipped,
          errors: errors,
        }
      };

      logger.info(`📊 Sync completed: ${inserted} inserted, ${updated} updated, ${skipped} skipped`);
      return result;

    } catch (error) {
      logger.error('Fatal error during sync:', error);
      return {
        success: false,
        records_processed: processed,
        records_inserted: inserted,
        records_updated: updated,
        records_skipped: skipped,
        error_message: error.message,
        sync_summary: {
          fatal_error: true,
          error_details: error.message,
        }
      };
    }
  }

  /**
   * Map string values to enum values
   */
  private static mapCategory(category: string): string {
    const categoryMap: Record<string, string> = {
      'hardware': 'HARDWARE',
      'máy tính': 'HARDWARE',
      'laptop': 'HARDWARE',
      'software': 'SOFTWARE',
      'phần mềm': 'SOFTWARE',
      'furniture': 'FURNITURE',
      'nội thất': 'FURNITURE',
      'office': 'OFFICE_EQUIPMENT',
      'văn phòng': 'OFFICE_EQUIPMENT',
      'vehicle': 'VEHICLE',
      'xe': 'VEHICLE',
      'security': 'SECURITY',
      'bảo mật': 'SECURITY',
    };
    
    const key = category?.toLowerCase() || '';
    return categoryMap[key] || 'OTHER';
  }

  private static mapDepartment(department: string): string {
    const deptMap: Record<string, string> = {
      'it': 'IT',
      'công nghệ': 'IT',
      'hr': 'HR',
      'nhân sự': 'HR',
      'sales': 'SALES',
      'bán hàng': 'SALES',
      'marketing': 'MARKETING',
      'operations': 'OPERATIONS',
      'vận hành': 'OPERATIONS',
      'finance': 'FINANCE',
      'tài chính': 'FINANCE',
      'admin': 'ADMIN',
      'hành chính': 'ADMIN',
    };
    
    const key = department?.toLowerCase() || '';
    return deptMap[key] || 'ADMIN';
  }

  private static mapStatus(status: string): string {
    const statusMap: Record<string, string> = {
      'active': 'ACTIVE',
      'hoạt động': 'ACTIVE',
      'maintenance': 'MAINTENANCE',
      'bảo trì': 'MAINTENANCE',
      'retired': 'RETIRED',
      'hết hạn': 'RETIRED',
      'lost': 'LOST',
      'mất': 'LOST',
      'damaged': 'DAMAGED',
      'hỏng': 'DAMAGED',
    };
    
    const key = status?.toLowerCase() || '';
    return statusMap[key] || 'ACTIVE';
  }

  private static mapCondition(condition: string): string {
    const condMap: Record<string, string> = {
      'new': 'NEW',
      'mới': 'NEW',
      'excellent': 'EXCELLENT',
      'xuất sắc': 'EXCELLENT',
      'good': 'GOOD',
      'tốt': 'GOOD',
      'fair': 'FAIR',
      'khá': 'FAIR',
      'poor': 'POOR',
      'kém': 'POOR',
      'broken': 'BROKEN',
      'hỏng': 'BROKEN',
    };
    
    const key = condition?.toLowerCase() || '';
    return condMap[key] || 'GOOD';
  }

  /**
   * Full sync process for assets
   */
  static async syncAssets(): Promise<SyncResult> {
    try {
      logger.info('🔄 Starting assets sync from Google Sheets...');
      
      // Get active asset configs
      const configs = await this.getActiveConfigs('basic_assets');
      
      if (configs.length === 0) {
        logger.warn('No active Google Sheets configs found for basic_assets');
        return {
          success: false,
          records_processed: 0,
          records_inserted: 0,
          records_updated: 0,
          records_skipped: 0,
          error_message: 'No active configurations found',
          sync_summary: { no_configs: true }
        };
      }

      const totalResult: SyncResult = {
        success: true,
        records_processed: 0,
        records_inserted: 0,
        records_updated: 0,
        records_skipped: 0,
        sync_summary: {}
      };

      // Process each config
      for (const config of configs) {
        try {
          const sheetData = await this.readGoogleSheet(config);
          const syncResult = await this.syncAssetsData(sheetData);

          // Aggregate results
          totalResult.records_processed += syncResult.records_processed;
          totalResult.records_inserted += syncResult.records_inserted;
          totalResult.records_updated += syncResult.records_updated;
          totalResult.records_skipped += syncResult.records_skipped;
          
          if (!syncResult.success) {
            totalResult.success = false;
            totalResult.error_message = (totalResult.error_message || '') + 
              `Config ${config.name}: ${syncResult.error_message}; `;
          }

          // Update sync status in database
          await supabase.rpc('update_google_sheets_sync_status', {
            p_config_id: config.id,
            p_status: syncResult.success ? 'completed' : 'failed',
            p_records_synced: syncResult.records_inserted + syncResult.records_updated,
            p_error_message: syncResult.error_message
          });

        } catch (configError) {
          logger.error(`Error processing config ${config.name}:`, configError);
          totalResult.success = false;
          totalResult.error_message = (totalResult.error_message || '') + 
            `Config ${config.name}: ${configError.message}; `;
        }
      }

      logger.info(`✅ Assets sync completed: ${totalResult.records_inserted} inserted, ${totalResult.records_updated} updated`);
      
      return totalResult;

    } catch (error) {
      logger.error('Fatal error during assets sync:', error);
      throw error;
    }
  }
}

export default GoogleSheetsSyncService;