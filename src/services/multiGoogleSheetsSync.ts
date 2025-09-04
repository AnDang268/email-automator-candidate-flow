/**
 * 🔄 Multi Google Sheets Synchronization Service
 * 
 * Orchestrates synchronization from multiple Google Sheets
 * to various database tables based on configuration
 */

import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/utils/logger';
import { googleSheetsService } from './googleSheetsService';
import { 
  GoogleSheetsConfig, 
  GoogleSheetsSyncType, 
  googleSheetsConfigService,
  SyncResult 
} from './googleSheetsConfigService';

export interface MultiSyncResult {
  totalConfigs: number;
  successfulSyncs: number;
  failedSyncs: number;
  totalRecordsProcessed: number;
  totalRecordsInserted: number;
  totalRecordsUpdated: number;
  syncResults: Array<{
    configName: string;
    configType: GoogleSheetsSyncType;
    result: SyncResult;
  }>;
  errors: string[];
}

class MultiGoogleSheetsSyncService {
  private readonly COMPONENT_NAME = 'MultiGoogleSheetsSyncService';

  /**
   * Sync all active configurations
   */
  async syncAllActiveConfigs(): Promise<MultiSyncResult> {
    try {
      logger.info('Starting multi-sheet sync for all active configurations', {}, this.COMPONENT_NAME);
      
      const configs = await googleSheetsConfigService.getActiveConfigsByType();
      
      if (configs.length === 0) {
        logger.warn('No active Google Sheets configurations found', {}, this.COMPONENT_NAME);
        return {
          totalConfigs: 0,
          successfulSyncs: 0,
          failedSyncs: 0,
          totalRecordsProcessed: 0,
          totalRecordsInserted: 0,
          totalRecordsUpdated: 0,
          syncResults: [],
          errors: ['No active configurations found']
        };
      }

      const multiResult: MultiSyncResult = {
        totalConfigs: configs.length,
        successfulSyncs: 0,
        failedSyncs: 0,
        totalRecordsProcessed: 0,
        totalRecordsInserted: 0,
        totalRecordsUpdated: 0,
        syncResults: [],
        errors: []
      };

      // Process each configuration
      for (const config of configs) {
        try {
          logger.info(`Syncing configuration: ${config.name}`, { 
            type: config.sync_type,
            sheetId: config.sheet_id 
          }, this.COMPONENT_NAME);
          
          const result = await this.syncSingleConfig(config);
          
          multiResult.syncResults.push({
            configName: config.name,
            configType: config.sync_type,
            result
          });

          if (result.success) {
            multiResult.successfulSyncs++;
          } else {
            multiResult.failedSyncs++;
            multiResult.errors.push(`${config.name}: ${result.errors.join(', ')}`);
          }

          multiResult.totalRecordsProcessed += result.recordsProcessed;
          multiResult.totalRecordsInserted += result.recordsInserted;
          multiResult.totalRecordsUpdated += result.recordsUpdated;

        } catch (error) {
          multiResult.failedSyncs++;
          const errorMsg = `Configuration "${config.name}" failed: ${error}`;
          multiResult.errors.push(errorMsg);
          logger.error('Failed to sync configuration', { 
            error, 
            configName: config.name,
            configType: config.sync_type 
          }, this.COMPONENT_NAME);
        }
      }

      logger.info('Multi-sheet sync completed', {
        totalConfigs: multiResult.totalConfigs,
        successful: multiResult.successfulSyncs,
        failed: multiResult.failedSyncs,
        recordsProcessed: multiResult.totalRecordsProcessed
      }, this.COMPONENT_NAME);

      return multiResult;
    } catch (error) {
      logger.error('Error in syncAllActiveConfigs', { error }, this.COMPONENT_NAME);
      throw error;
    }
  }

  /**
   * Sync configurations of a specific type
   */
  async syncByType(syncType: GoogleSheetsSyncType): Promise<MultiSyncResult> {
    try {
      logger.info(`Starting sync for type: ${syncType}`, {}, this.COMPONENT_NAME);
      
      const configs = await googleSheetsConfigService.getActiveConfigsByType(syncType);
      
      if (configs.length === 0) {
        logger.warn(`No active configurations found for type: ${syncType}`, {}, this.COMPONENT_NAME);
        return {
          totalConfigs: 0,
          successfulSyncs: 0,
          failedSyncs: 0,
          totalRecordsProcessed: 0,
          totalRecordsInserted: 0,
          totalRecordsUpdated: 0,
          syncResults: [],
          errors: [`No active configurations found for type: ${syncType}`]
        };
      }

      const multiResult: MultiSyncResult = {
        totalConfigs: configs.length,
        successfulSyncs: 0,
        failedSyncs: 0,
        totalRecordsProcessed: 0,
        totalRecordsInserted: 0,
        totalRecordsUpdated: 0,
        syncResults: [],
        errors: []
      };

      for (const config of configs) {
        try {
          const result = await this.syncSingleConfig(config);
          
          multiResult.syncResults.push({
            configName: config.name,
            configType: config.sync_type,
            result
          });

          if (result.success) {
            multiResult.successfulSyncs++;
          } else {
            multiResult.failedSyncs++;
            multiResult.errors.push(`${config.name}: ${result.errors.join(', ')}`);
          }

          multiResult.totalRecordsProcessed += result.recordsProcessed;
          multiResult.totalRecordsInserted += result.recordsInserted;
          multiResult.totalRecordsUpdated += result.recordsUpdated;

        } catch (error) {
          multiResult.failedSyncs++;
          multiResult.errors.push(`${config.name}: ${error}`);
        }
      }

      return multiResult;
    } catch (error) {
      logger.error('Error in syncByType', { error, syncType }, this.COMPONENT_NAME);
      throw error;
    }
  }

  /**
   * Sync a single configuration
   */
  private async syncSingleConfig(config: GoogleSheetsConfig): Promise<SyncResult> {
    try {
      if (!config.sheet_id) {
        throw new Error('Sheet ID not found in configuration');
      }

      // Get data from Google Sheets
      const sheetResult = await googleSheetsService.getSheetData(
        config.sheet_id,
        config.range_name
      );

      if (!sheetResult.success || !sheetResult.data) {
        throw new Error(sheetResult.error || 'Failed to fetch sheet data');
      }

      // Skip header rows if specified
      const skipRows = config.sync_options?.skip_header_rows || 1;
      const dataRows = sheetResult.data.slice(skipRows);

      // Process data based on sync type
      return await this.processDataByType(config, dataRows);

    } catch (error) {
      logger.error('Error syncing single config', { 
        error, 
        configName: config.name 
      }, this.COMPONENT_NAME);
      
      return {
        success: false,
        recordsProcessed: 0,
        recordsInserted: 0,
        recordsUpdated: 0,
        recordsSkipped: 0,
        errors: [String(error)],
        warnings: []
      };
    }
  }

  /**
   * Process data based on configuration type
   */
  private async processDataByType(
    config: GoogleSheetsConfig,
    dataRows: any[][]
  ): Promise<SyncResult> {
    const result: SyncResult = {
      success: true,
      recordsProcessed: dataRows.length,
      recordsInserted: 0,
      recordsUpdated: 0,
      recordsSkipped: 0,
      errors: [],
      warnings: []
    };

    try {
      switch (config.sync_type) {
        case 'network_infrastructure':
          return await this.syncNetworkInfrastructure(config, dataRows);
          
        case 'basic_assets':
          return await this.syncBasicAssets(config, dataRows);
          
        case 'contracts_services':
          return await this.syncContractsServices(config, dataRows);
          
        case 'network_devices':
          return await this.syncNetworkDevices(config, dataRows);
          
        default:
          throw new Error(`Unsupported sync type: ${config.sync_type}`);
      }
    } catch (error) {
      result.success = false;
      result.errors.push(String(error));
      return result;
    }
  }

  /**
   * Sync network infrastructure data
   */
  private async syncNetworkInfrastructure(
    config: GoogleSheetsConfig,
    dataRows: any[][]
  ): Promise<SyncResult> {
    const result: SyncResult = {
      success: true,
      recordsProcessed: dataRows.length,
      recordsInserted: 0,
      recordsUpdated: 0,
      recordsSkipped: 0,
      errors: [],
      warnings: []
    };

    for (const row of dataRows) {
      try {
        const mappings = config.column_mappings;
        
        // Skip empty rows
        if (!row || row.every(cell => !cell || cell.toString().trim() === '')) {
          result.recordsSkipped++;
          continue;
        }

        const networkDevice = {
          location: this.getCellValue(row, mappings.location),
          ip_address: this.getCellValue(row, mappings.ip_address),
          device_type: this.getCellValue(row, mappings.device_type)?.toUpperCase(),
          isp_provider: this.getCellValue(row, mappings.isp_provider),
          service_package: this.getCellValue(row, mappings.service_package),
          monthly_cost: this.parseNumber(this.getCellValue(row, mappings.monthly_cost)),
          status: this.getCellValue(row, mappings.status)?.toUpperCase() || 'ACTIVE',
          notes: this.getCellValue(row, mappings.notes)
        };

        if (!networkDevice.location) {
          result.recordsSkipped++;
          result.warnings.push(`Skipped row: missing location`);
          continue;
        }

        // Upsert to database
        const { data, error } = await supabase
          .from('network_infrastructure')
          .upsert(networkDevice, { onConflict: 'location' })
          .select()
          .single();

        if (error) {
          result.errors.push(`Row error: ${error.message}`);
        } else {
          // Check if it was an insert or update by looking at created vs updated timestamps
          result.recordsInserted++;
        }

      } catch (rowError) {
        result.errors.push(`Row processing error: ${rowError}`);
      }
    }

    result.success = result.errors.length === 0;
    return result;
  }

  /**
   * Sync basic assets data
   */
  private async syncBasicAssets(
    config: GoogleSheetsConfig,
    dataRows: any[][]
  ): Promise<SyncResult> {
    const result: SyncResult = {
      success: true,
      recordsProcessed: dataRows.length,
      recordsInserted: 0,
      recordsUpdated: 0,
      recordsSkipped: 0,
      errors: [],
      warnings: []
    };

    for (const row of dataRows) {
      try {
        const mappings = config.column_mappings;
        
        if (!row || row.every(cell => !cell || cell.toString().trim() === '')) {
          result.recordsSkipped++;
          continue;
        }

        const asset = {
          asset_name: this.getCellValue(row, mappings.asset_name),
          category: this.getCellValue(row, mappings.category),
          location: this.getCellValue(row, mappings.location),
          purchase_date: this.parseDate(this.getCellValue(row, mappings.purchase_date)),
          purchase_cost: this.parseNumber(this.getCellValue(row, mappings.purchase_cost)),
          warranty_end: this.parseDate(this.getCellValue(row, mappings.warranty_end)),
          status: this.getCellValue(row, mappings.status)?.toUpperCase() || 'ACTIVE',
          notes: this.getCellValue(row, mappings.notes)
        };

        if (!asset.asset_name) {
          result.recordsSkipped++;
          result.warnings.push(`Skipped row: missing asset name`);
          continue;
        }

        const { data, error } = await supabase
          .from('basic_assets')
          .upsert(asset, { onConflict: 'asset_name' })
          .select()
          .single();

        if (error) {
          result.errors.push(`Asset error: ${error.message}`);
        } else {
          result.recordsInserted++;
        }

      } catch (rowError) {
        result.errors.push(`Asset row error: ${rowError}`);
      }
    }

    result.success = result.errors.length === 0;
    return result;
  }

  /**
   * Sync contracts and services data
   */
  private async syncContractsServices(
    config: GoogleSheetsConfig,
    dataRows: any[][]
  ): Promise<SyncResult> {
    const result: SyncResult = {
      success: true,
      recordsProcessed: dataRows.length,
      recordsInserted: 0,
      recordsUpdated: 0,
      recordsSkipped: 0,
      errors: [],
      warnings: []
    };

    for (const row of dataRows) {
      try {
        const mappings = config.column_mappings;
        
        if (!row || row.every(cell => !cell || cell.toString().trim() === '')) {
          result.recordsSkipped++;
          continue;
        }

        const contract = {
          contract_name: this.getCellValue(row, mappings.contract_name),
          vendor: this.getCellValue(row, mappings.vendor),
          service_type: this.getCellValue(row, mappings.service_type),
          start_date: this.parseDate(this.getCellValue(row, mappings.start_date)),
          end_date: this.parseDate(this.getCellValue(row, mappings.end_date)),
          monthly_cost: this.parseNumber(this.getCellValue(row, mappings.monthly_cost)),
          status: this.getCellValue(row, mappings.status)?.toUpperCase() || 'ACTIVE',
          notes: this.getCellValue(row, mappings.notes)
        };

        if (!contract.contract_name) {
          result.recordsSkipped++;
          result.warnings.push(`Skipped row: missing contract name`);
          continue;
        }

        const { data, error } = await supabase
          .from('contracts_services')
          .upsert(contract, { onConflict: 'contract_name' })
          .select()
          .single();

        if (error) {
          result.errors.push(`Contract error: ${error.message}`);
        } else {
          result.recordsInserted++;
        }

      } catch (rowError) {
        result.errors.push(`Contract row error: ${rowError}`);
      }
    }

    result.success = result.errors.length === 0;
    return result;
  }

  /**
   * Sync network devices data
   */
  private async syncNetworkDevices(
    config: GoogleSheetsConfig,
    dataRows: any[][]
  ): Promise<SyncResult> {
    // This would be similar to network infrastructure but for more specific device data
    // For now, redirect to network infrastructure
    return await this.syncNetworkInfrastructure(config, dataRows);
  }

  /**
   * Helper function to get cell value by column mapping
   */
  private getCellValue(row: any[], columnMapping: string | undefined): string | undefined {
    if (!columnMapping || !row) return undefined;
    
    // Convert column letter to index (A=0, B=1, etc.)
    const columnIndex = columnMapping.charCodeAt(0) - 65;
    return row[columnIndex]?.toString()?.trim() || undefined;
  }

  /**
   * Helper function to parse number values
   */
  private parseNumber(value: string | undefined): number | undefined {
    if (!value) return undefined;
    const num = parseFloat(value.replace(/[^0-9.-]/g, ''));
    return isNaN(num) ? undefined : num;
  }

  /**
   * Helper function to parse date values
   */
  private parseDate(value: string | undefined): string | undefined {
    if (!value) return undefined;
    
    try {
      // Try to parse common date formats
      const date = new Date(value);
      if (!isNaN(date.getTime())) {
        return date.toISOString().split('T')[0]; // Return YYYY-MM-DD format
      }
    } catch {
      // Ignore parse errors
    }
    
    return undefined;
  }

  /**
   * Schedule automatic sync for all active configurations
   */
  async scheduleAutoSync(): Promise<void> {
    try {
      logger.info('Starting scheduled auto-sync', {}, this.COMPONENT_NAME);
      
      const result = await this.syncAllActiveConfigs();
      
      logger.info('Scheduled auto-sync completed', {
        successful: result.successfulSyncs,
        failed: result.failedSyncs,
        totalRecords: result.totalRecordsProcessed
      }, this.COMPONENT_NAME);
      
    } catch (error) {
      logger.error('Error in scheduled auto-sync', { error }, this.COMPONENT_NAME);
    }
  }
}

// Export singleton instance
export const multiGoogleSheetsSyncService = new MultiGoogleSheetsSyncService();