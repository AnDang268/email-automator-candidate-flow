import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";
import { corsHeaders } from "../_shared/cors.ts";

/**
 * Supabase Edge Function: MISA Sync
 * Bypasses browser CSP/CORS to sync Master Data from MISA AMIS.
 */
Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const sbUrl = Deno.env.get('SUPABASE_URL');
    const sbServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!sbUrl || !sbServiceKey) {
      throw new Error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
    }

    const supabaseAdmin = createClient(sbUrl, sbServiceKey);
    const { entity } = await req.json();

    if (!entity) {
      throw new Error("Missing entity parameter");
    }

    // 1. Get Config from app_config
    const keys = [
      'misa_amis_act_app_id', 
      'misa_amis_act_access_code', 
      'misa_amis_act_org_code', 
      'misa_amis_act_base_url'
    ];
    
    const { data: configData, error: configError } = await supabaseAdmin
      .from('app_config')
      .select('*')
      .in('key', keys)
      .eq('is_active', true);
    
    if (configError || !configData) throw new Error("Could not load MISA config from app_config");

    const config: any = {};
    configData.forEach((item: any) => {
      const val = item.is_encrypted ? item.encrypted_value : item.value;
      if (item.key === 'misa_amis_act_app_id') config.app_id = val;
      if (item.key === 'misa_amis_act_access_code') config.access_code = val;
      if (item.key === 'misa_amis_act_org_code') config.org_code = val;
      if (item.key === 'misa_amis_act_base_url') config.base_url = val;
    });

    if (!config.base_url || !config.app_id) {
      throw new Error("MISA Configuration is incomplete in app_config");
    }

    // 2. Determine Endpoint and Mapping
    let endpoint = "";
    let tableName = "";
    let mapFn = (item: any) => item;

    switch (entity) {
      case 'customers':
        endpoint = "account_object";
        tableName = "dim_customers";
        mapFn = (c: any) => ({
          customer_id: c.AccountObjectID,
          customer_name: c.AccountObjectName,
          misa_code: c.AccountObjectCode,
          tax_code: c.CompanyTaxCode,
          address: c.Address,
          inactive: c.Inactive || false,
        });
        break;
      case 'products':
        endpoint = "inventory_item";
        tableName = "dim_products";
        mapFn = (p: any) => ({
          sku_id: p.InventoryItemID,
          sku_code: p.InventoryItemCode,
          product_name: p.InventoryItemName,
          unit_price: p.UnitPrice || 0,
          tax_rate: p.TaxRate || 0,
          inactive: p.Inactive || false,
        });
        break;
      case 'product-groups':
        endpoint = "inventory_item_category";
        tableName = "dim_product_groups";
        mapFn = (g: any) => ({
          group_id: g.InventoryItemCategoryID,
          group_code: g.InventoryItemCategoryCode,
          group_name: g.InventoryItemCategoryName,
          inactive: g.Inactive || false,
        });
        break;
      case 'units':
        endpoint = "unit";
        tableName = "dim_units";
        mapFn = (u: any) => ({
          unit_id: u.UnitID,
          unit_name: u.UnitName,
          description: u.Description,
          inactive: u.Inactive || false
        });
        break;
      case 'customer-groups':
        endpoint = "account_object_group";
        tableName = "dim_customer_groups";
        mapFn = (g: any) => ({
          group_id: g.AccountObjectGroupID,
          group_name: g.AccountObjectGroupName,
          parent_id: g.ParentID,
          description: g.Description,
          inactive: g.Inactive || false,
        });
        break;
      case 'warehouses':
        endpoint = "stock";
        tableName = "dim_warehouses";
        mapFn = (w: any) => ({
          warehouse_id: w.StockID,
          warehouse_code: w.StockCode,
          warehouse_name: w.StockName,
          description: w.Description,
          inactive: w.Inactive || false,
        });
        break;
      default:
        throw new Error(`Unsupported entity: ${entity}`);
    }

    // 3. Call MISA API
    const misaUrl = `${config.base_url}/api/v1/${endpoint}`;
    console.log(`Calling MISA API: ${misaUrl}`);
    
    const misaResponse = await fetch(misaUrl, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'X-MISA-AppID': config.app_id,
        'X-MISA-AccessCode': config.access_code,
        'X-MISA-OrgCode': config.org_code
      }
    });

    if (!misaResponse.ok) {
      const errorText = await misaResponse.text();
      throw new Error(`MISA API error (${misaResponse.status}): ${errorText}`);
    }

    const misaData = await misaResponse.json();
    
    if (!misaData.Success || !Array.isArray(misaData.Data)) {
      throw new Error(`MISA API returned unsuccessful: ${JSON.stringify(misaData.Message)}`);
    }

    // 4. Upsert into Database
    const parsedData = misaData.Data.map(mapFn);
    
    const { error: upsertError } = await supabaseAdmin
      .from(tableName)
      .upsert(parsedData);

    if (upsertError) throw upsertError;

    return new Response(JSON.stringify({
      success: true,
      count: parsedData.length,
      entity: entity
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });

  } catch (error: any) {
    console.error("MISA Sync Error:", error);
    return new Response(JSON.stringify({ 
      success: false, 
      error: error.message 
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    });
  }
});
