import { supabase } from '@/integrations/supabase/client';

export interface MisaConfig {
  app_id: string;
  access_code: string;
  org_code: string;
  base_url: string;
}

/**
 * Service để đồng bộ dữ liệu từ MISA AMIS Kế Toán
 */
export const MisaIntegrationService = {
  
  /**
   * Lấy cấu hình MISA từ Database app_config
   */
  async getConfig(): Promise<MisaConfig | null> {
    const keys = [
      'MISA_AMIS_ACT_APP_ID', 
      'MISA_AMIS_ACT_ACCESS_CODE', 
      'MISA_AMIS_ACT_ORG_CODE', 
      'MISA_AMIS_ACT_BASE_URL'
    ];
    
    const { data, error } = await supabase
      .from('app_config')
      .select('key, value, encrypted_value, is_encrypted')
      .in('key', keys)
      .eq('is_active', true);
    
    if (error || !data || data.length === 0) return null;

    const config: any = {};
    data.forEach(item => {
      // Prefer plain value for MISA keys to avoid accidental ciphertext issues
      const val = item.value || item.encrypted_value;
      if (val) {
        if (item.key === 'MISA_AMIS_ACT_APP_ID') config.MISA_AMIS_ACT_APP_ID = val;
        if (item.key === 'MISA_AMIS_ACT_ACCESS_CODE') config.MISA_AMIS_ACT_ACCESS_CODE = val;
        if (item.key === 'MISA_AMIS_ACT_ORG_CODE') config.MISA_AMIS_ACT_ORG_CODE = val;
        if (item.key === 'MISA_AMIS_ACT_BASE_URL') config.MISA_AMIS_ACT_BASE_URL = val;
      }
    });


    if (!config.MISA_AMIS_ACT_BASE_URL) return null;

    return {
      app_id: config.MISA_AMIS_ACT_APP_ID,
      access_code: config.MISA_AMIS_ACT_ACCESS_CODE,
      org_code: config.MISA_AMIS_ACT_ORG_CODE,
      base_url: config.MISA_AMIS_ACT_BASE_URL
    };
  },


  /**
   * Đồng bộ Danh mục thông qua Supabase Edge Function (Bypass CSP/CORS)
   */
  async invokeSync(entity: string) {
    const { data, error } = await supabase.functions.invoke('misa-sync', {
      body: { entity }
    });
    
    if (error) {
      console.error(`Lỗi gọi Edge Function sync ${entity}:`, error);
      throw error;
    }
    
    if (!data.success) {
      throw new Error(data.error || `Lỗi đồng bộ ${entity}`);
    }
    
    return data;
  },

  async syncCustomers() { return this.invokeSync('customers'); },
  async syncProducts() { return this.invokeSync('products'); },
  async syncGroups() { return this.invokeSync('product-groups'); },
  async syncUnits() { return this.invokeSync('units'); },
  async syncCustomerGroups() { return this.invokeSync('customer-groups'); },
  async syncWarehouses() { return this.invokeSync('warehouses'); }
};
