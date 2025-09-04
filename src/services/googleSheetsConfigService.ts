/**
 * 📊 Google Sheets Configuration Management Service
 * 
 * Manages multiple Google Sheets connections for different asset types
 * with sync scheduling, error handling, and audit logging
 */

import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/utils/logger';

export type GoogleSheetsSyncType = 
  | 'network_infrastructure'
  | 'basic_assets' 
  | 'contracts_services'
  | 'asset_maintenance'
  | 'network_devices'
  | 'custom';

export interface GoogleSheetsConfig {
  id: string;
  name: string;
  description?: string;
  sync_type: GoogleSheetsSyncType;
  sheet_url: string;
  sheet_id?: string;
  range_name: string;
  is_active: boolean;
  sync_frequency_minutes: number;
  last_sync_at?: string;
  last_sync_status?: string;
  last_sync_error?: string;
  records_synced: number;
  column_mappings: Record<string, string>;
  sync_options: Record<string, any>;
  created_at?: string;
  updated_at?: string;
}

export interface GoogleSheetsSyncHistory {
  id: string;
  config_id: string;
  sync_started_at: string;
  sync_completed_at?: string;
  status: 'started' | 'completed' | 'failed' | 'partial';
  records_processed: number;
  records_inserted: number;
  records_updated: number;
  records_skipped: number;
  error_message?: string;
  sync_summary: Record<string, any>;
  triggered_by: 'manual' | 'scheduled' | 'webhook';
}

export interface SyncResult {
  success: boolean;
  recordsProcessed: number;
  recordsInserted: number;
  recordsUpdated: number;
  recordsSkipped: number;
  errors: string[];
  warnings: string[];
}

class GoogleSheetsConfigService {
  private readonly COMPONENT_NAME = 'GoogleSheetsConfigService';

  /**
   * Get all Google Sheets configurations
   */
  async getAllConfigs(): Promise<GoogleSheetsConfig[]> {
    try {
      logger.debug('Fetching all Google Sheets configurations', {}, this.COMPONENT_NAME);
      
      const { data, error } = await supabase
        .from('google_sheets_configs')
        .select('*')
        .order('name');

      if (error) {
        logger.error('Failed to fetch Google Sheets configurations', { error }, this.COMPONENT_NAME);
        throw error;
      }

      logger.info(`Fetched ${data?.length || 0} Google Sheets configurations`, {}, this.COMPONENT_NAME);
      return data || [];
    } catch (error) {
      logger.error('Error in getAllConfigs', { error }, this.COMPONENT_NAME);
      throw error;
    }
  }

  /**
   * Get active configurations by sync type
   */
  async getActiveConfigsByType(syncType?: GoogleSheetsSyncType): Promise<GoogleSheetsConfig[]> {
    try {
      logger.debug('Fetching active Google Sheets configurations by type', { syncType }, this.COMPONENT_NAME);
      
      const { data, error } = await supabase
        .rpc('get_active_google_sheets_configs', { 
          p_sync_type: syncType || null 
        });

      if (error) {
        logger.error('Failed to fetch active configurations', { error, syncType }, this.COMPONENT_NAME);
        throw error;
      }

      logger.info(`Fetched ${data?.length || 0} active configurations for type: ${syncType || 'all'}`, {}, this.COMPONENT_NAME);
      return data || [];
    } catch (error) {
      logger.error('Error in getActiveConfigsByType', { error, syncType }, this.COMPONENT_NAME);
      throw error;
    }
  }

  /**
   * Create or update a Google Sheets configuration
   */
  async saveConfig(config: Partial<GoogleSheetsConfig>): Promise<GoogleSheetsConfig> {
    try {
      logger.debug('Saving Google Sheets configuration', { configId: config.id, name: config.name }, this.COMPONENT_NAME);
      
      const configData = {
        ...config,
        sheet_id: this.extractSheetIdFromUrl(config.sheet_url || ''),
        updated_at: new Date().toISOString()
      };

      let result;
      if (config.id) {
        // Update existing config
        const { data, error } = await supabase
          .from('google_sheets_configs')
          .update(configData)
          .eq('id', config.id)
          .select()
          .single();
        
        if (error) throw error;
        result = data;
        logger.info(`Updated Google Sheets configuration: ${config.name}`, { id: config.id }, this.COMPONENT_NAME);
      } else {
        // Create new config
        const { data, error } = await supabase
          .from('google_sheets_configs')
          .insert(configData)
          .select()
          .single();
        
        if (error) throw error;
        result = data;
        logger.info(`Created new Google Sheets configuration: ${config.name}`, { id: result.id }, this.COMPONENT_NAME);
      }

      return result;
    } catch (error) {
      logger.error('Error saving Google Sheets configuration', { error, config }, this.COMPONENT_NAME);
      throw error;
    }
  }

  /**
   * Delete a Google Sheets configuration
   */
  async deleteConfig(id: string): Promise<void> {
    try {
      logger.debug('Deleting Google Sheets configuration', { id }, this.COMPONENT_NAME);
      
      const { error } = await supabase
        .from('google_sheets_configs')
        .delete()
        .eq('id', id);

      if (error) {
        logger.error('Failed to delete Google Sheets configuration', { error, id }, this.COMPONENT_NAME);
        throw error;
      }

      logger.info('Deleted Google Sheets configuration', { id }, this.COMPONENT_NAME);
    } catch (error) {
      logger.error('Error in deleteConfig', { error, id }, this.COMPONENT_NAME);
      throw error;
    }
  }

  /**
   * Test connection to a Google Sheet
   */
  async testConnection(config: Partial<GoogleSheetsConfig>): Promise<{ success: boolean; message: string; preview?: any[] }> {
    try {
      logger.debug('Testing Google Sheets connection', { name: config.name }, this.COMPONENT_NAME);
      
      const sheetId = config.sheet_id || this.extractSheetIdFromUrl(config.sheet_url || '');
      if (!sheetId) {
        return { success: false, message: 'Invalid Google Sheets URL' };
      }

      // Import the Google Sheets service dynamically
      const { googleSheetsService } = await import('./googleSheetsService');
      
      const testResult = await googleSheetsService.testSheetAccess(sheetId, config.range_name || 'A1:Z10');
      
      if (testResult.success) {
        logger.info('Google Sheets connection test successful', { name: config.name }, this.COMPONENT_NAME);
        return {
          success: true,
          message: 'Connection successful',
          preview: testResult.data?.slice(0, 5) // First 5 rows for preview
        };
      } else {
        logger.warn('Google Sheets connection test failed', { name: config.name, error: testResult.error }, this.COMPONENT_NAME);
        return { success: false, message: testResult.error || 'Connection failed' };
      }
    } catch (error) {
      logger.error('Error testing Google Sheets connection', { error, config }, this.COMPONENT_NAME);
      return { success: false, message: `Connection error: ${error}` };
    }
  }

  /**
   * Trigger manual sync for a configuration
   */
  async triggerSync(configId: string): Promise<SyncResult> {
    try {
      logger.info('Triggering manual sync', { configId }, this.COMPONENT_NAME);
      
      // Get the configuration
      const { data: config, error: configError } = await supabase
        .from('google_sheets_configs')
        .select('*')
        .eq('id', configId)
        .single();

      if (configError || !config) {
        throw new Error('Configuration not found');
      }

      if (!config.is_active) {
        throw new Error('Configuration is not active');
      }

      // Create sync history record
      const { data: syncHistory, error: historyError } = await supabase
        .from('google_sheets_sync_history')
        .insert({
          config_id: configId,
          status: 'started',
          triggered_by: 'manual'
        })
        .select()
        .single();

      if (historyError) throw historyError;

      let syncResult: SyncResult;
      try {
        // Perform the actual sync based on sync type
        syncResult = await this.performSync(config);
        
        // Update sync history with success
        await supabase
          .from('google_sheets_sync_history')
          .update({
            sync_completed_at: new Date().toISOString(),
            status: syncResult.success ? 'completed' : 'failed',
            records_processed: syncResult.recordsProcessed,
            records_inserted: syncResult.recordsInserted,
            records_updated: syncResult.recordsUpdated,
            records_skipped: syncResult.recordsSkipped,
            error_message: syncResult.errors.length > 0 ? syncResult.errors.join('; ') : null,
            sync_summary: {
              warnings: syncResult.warnings,
              completion_time: new Date().toISOString()
            }
          })
          .eq('id', syncHistory.id);

        // Update configuration status
        await supabase.rpc('update_google_sheets_sync_status', {
          p_config_id: configId,
          p_status: syncResult.success ? 'completed' : 'failed',
          p_records_synced: syncResult.recordsInserted + syncResult.recordsUpdated,
          p_error_message: syncResult.errors.length > 0 ? syncResult.errors.join('; ') : null
        });

        logger.info('Manual sync completed', { 
          configId, 
          success: syncResult.success,
          recordsProcessed: syncResult.recordsProcessed 
        }, this.COMPONENT_NAME);

      } catch (syncError) {
        // Update sync history with failure
        await supabase
          .from('google_sheets_sync_history')
          .update({
            sync_completed_at: new Date().toISOString(),
            status: 'failed',
            error_message: String(syncError)
          })
          .eq('id', syncHistory.id);

        // Update configuration status
        await supabase.rpc('update_google_sheets_sync_status', {
          p_config_id: configId,
          p_status: 'failed',
          p_error_message: String(syncError)
        });

        throw syncError;
      }

      return syncResult;
    } catch (error) {
      logger.error('Error in triggerSync', { error, configId }, this.COMPONENT_NAME);
      throw error;
    }
  }

  /**
   * Get sync history for a configuration
   */
  async getSyncHistory(configId?: string, limit: number = 50): Promise<GoogleSheetsSyncHistory[]> {
    try {
      logger.debug('Fetching sync history', { configId, limit }, this.COMPONENT_NAME);
      
      let query = supabase
        .from('google_sheets_sync_history')
        .select(`
          *,
          google_sheets_configs!inner(name, sync_type)
        `)
        .order('sync_started_at', { ascending: false })
        .limit(limit);

      if (configId) {
        query = query.eq('config_id', configId);
      }

      const { data, error } = await query;

      if (error) {
        logger.error('Failed to fetch sync history', { error }, this.COMPONENT_NAME);
        throw error;
      }

      return data || [];
    } catch (error) {
      logger.error('Error in getSyncHistory', { error }, this.COMPONENT_NAME);
      throw error;
    }
  }

  /**
   * Extract Sheet ID from Google Sheets URL
   */
  private extractSheetIdFromUrl(url: string): string | null {
    try {
      const match = url.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
      return match ? match[1] : null;
    } catch (error) {
      logger.warn('Failed to extract sheet ID from URL', { url }, this.COMPONENT_NAME);
      return null;
    }
  }

  /**
   * Perform sync based on configuration type
   */
  private async performSync(config: GoogleSheetsConfig): Promise<SyncResult> {
    try {
      // Import the specific sync service based on type
      let syncService;
      switch (config.sync_type) {
        case 'network_infrastructure':
          syncService = await import('./networkInfrastructureImportService');
          return await syncService.syncFromGoogleSheets(config);
          
        case 'basic_assets':
          syncService = await import('./assetImportService');
          return await syncService.syncFromGoogleSheets(config);
          
        case 'contracts_services':
          // Create contract sync service
          return await this.syncContractsFromSheet(config);
          
        default:
          throw new Error(`Unsupported sync type: ${config.sync_type}`);
      }
    } catch (error) {
      logger.error('Error performing sync', { error, configType: config.sync_type }, this.COMPONENT_NAME);
      throw error;
    }
  }

  /**
   * Sync contracts from Google Sheets (placeholder for contract sync)
   */
  private async syncContractsFromSheet(config: GoogleSheetsConfig): Promise<SyncResult> {
    // This would be implemented with the contracts sync logic
    logger.info('Contract sync not yet implemented', { config: config.name }, this.COMPONENT_NAME);
    return {
      success: true,
      recordsProcessed: 0,
      recordsInserted: 0,
      recordsUpdated: 0,
      recordsSkipped: 0,
      errors: [],
      warnings: ['Contract sync not yet implemented']
    };
  }

  /**
   * Get sync type options for UI
   */
  getSyncTypeOptions(): Array<{ value: GoogleSheetsSyncType; label: string; description: string }> {
    return [
      {
        value: 'network_infrastructure',
        label: 'Network Infrastructure',
        description: 'ISP connections, network devices, and infrastructure'
      },
      {
        value: 'basic_assets',
        label: 'Basic Assets',
        description: 'Company equipment, computers, and asset inventory'
      },
      {
        value: 'contracts_services',
        label: 'Contracts & Services',
        description: 'Service contracts, maintenance agreements, vendors'
      },
      {
        value: 'asset_maintenance',
        label: 'Asset Maintenance',
        description: 'Maintenance schedules, repairs, and service history'
      },
      {
        value: 'network_devices',
        label: 'Network Devices',
        description: 'Routers, switches, access points, and network hardware'
      },
      {
        value: 'custom',
        label: 'Custom',
        description: 'Custom data sync configuration'
      }
    ];
  }
}

// Export singleton instance
export const googleSheetsConfigService = new GoogleSheetsConfigService();