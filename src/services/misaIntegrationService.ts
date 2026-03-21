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
      'misa_amis_act_app_id', 
      'misa_amis_act_access_code', 
      'misa_amis_act_org_code', 
      'misa_amis_act_base_url'
    ];
    
    const { data, error } = await supabase
      .from('app_config')
      .select('*')
      .in('key', keys)
      .eq('is_active', true);
    
    if (error || !data || data.length === 0) return null;

    const config: any = {};
    data.forEach(item => {
      const val = item.is_encrypted ? item.encrypted_value : item.value;
      if (val) {
        if (item.key === 'misa_amis_act_app_id') config.MISA_AMIS_ACT_APP_ID = val;
        if (item.key === 'misa_amis_act_access_code') config.MISA_AMIS_ACT_ACCESS_CODE = val;
        if (item.key === 'misa_amis_act_org_code') config.MISA_AMIS_ACT_ORG_CODE = val;
        if (item.key === 'misa_amis_act_base_url') config.MISA_AMIS_ACT_BASE_URL = val;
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
   * Đồng bộ Khách hàng (Account Object) từ MISA
   */
  async syncCustomers() {
    const config = await this.getConfig();
    if (!config) throw new Error("Vui lòng cấu hình tham số MISA AMIS trong System Admin trước.");

    try {
      // Gọi API MISA Lấy danh mục đối tượng (Khách hàng/NCC)
      const url = `${config.base_url}/api/v1/account_object`; 
      
      // LƯU Ý: Frontend gọi trực tiếp có thể dính lỗi CORS.
      // Trong môi trường Production, hàm này nên gọi vào Supabase Edge Function 
      // hoặc '/api/misa/sync' của Next.js để nó đứng trung gian gọi qua MISA.
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'X-MISA-AppID': config.app_id,
          'X-MISA-AccessCode': config.access_code,
          'X-MISA-OrgCode': config.org_code
        }
      });
      
      if (!response.ok) {
        throw new Error(`MISA API lỗi: ${response.statusText}`);
      }

      const misaData = await response.json();
      
      // TODO: Map misaData vào Supabase bảng dim_customers
      // const parsedCustomers = misaData.Data.map(c => ({...}))
      // await supabase.from('dim_customers').upsert(parsedCustomers)
      
      return misaData;
    } catch (error) {
      console.error("Lỗi đồng bộ khách hàng MISA:", error);
      throw error;
    }
  },

  /**
   * Đồng bộ Hàng hóa/Vật tư (Inventory Item) từ MISA
   */
  async syncProducts() {
    const config = await this.getConfig();
    if (!config) throw new Error("Vui lòng cấu hình tham số MISA AMIS trong System Admin trước.");

    try {
      // Gọi API MISA lấy danh mục vật tư
      const url = `${config.base_url}/api/v1/inventory_item`; 
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'X-MISA-AppID': config.app_id,
          'X-MISA-AccessCode': config.access_code,
          'X-MISA-OrgCode': config.org_code
        }
      });

      if (!response.ok) throw new Error(`MISA API lỗi: ${response.statusText}`);

      const misaData = await response.json();
      
      // TODO: Map misaData vào Supabase bảng dim_products
      // const parsedProducts = misaData.Data.map(p => ({...}))
      // await supabase.from('dim_products').upsert(parsedProducts)

      return misaData;
    } catch (error) {
       console.error("Lỗi đồng bộ vật tư MISA:", error);
       throw error;
    }
  },

  /**
   * Đồng bộ Nhóm Vật tư (Inventory Item Category) từ MISA
   */
  async syncGroups() {
    const config = await this.getConfig();
    if (!config) throw new Error("Vui lòng cấu hình tham số MISA AMIS trong System Admin trước.");

    try {
      const url = `${config.base_url}/api/v1/inventory_item_category`; 
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'X-MISA-AppID': config.app_id,
          'X-MISA-AccessCode': config.access_code,
          'X-MISA-OrgCode': config.org_code
        }
      });

      if (!response.ok) throw new Error(`MISA API lỗi: ${response.statusText}`);

      const misaData = await response.json();
      
      // TODO: Map misaData vào Supabase bảng dim_product_groups
      return misaData;
    } catch (error) {
       console.error("Lỗi đồng bộ nhóm vật tư MISA:", error);
       throw error;
    }
  },

  /**
   * Đồng bộ Đơn vị tính (Unit) từ MISA
   */
  async syncUnits() {
    const config = await this.getConfig();
    if (!config) throw new Error("Vui lòng cấu hình tham số MISA AMIS trong System Admin trước.");

    try {
      const url = `${config.base_url}/api/v1/unit`; 
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'X-MISA-AppID': config.app_id,
          'X-MISA-AccessCode': config.access_code,
          'X-MISA-OrgCode': config.org_code
        }
      });

      if (!response.ok) throw new Error(`MISA API lỗi: ${response.statusText}`);

      const misaData = await response.json();
      
      // TODO: Map misaData vào Supabase bảng dim_units
      return misaData;
    } catch (error) {
       console.error("Lỗi đồng bộ đơn vị tính MISA:", error);
       throw error;
    }
  }
};
