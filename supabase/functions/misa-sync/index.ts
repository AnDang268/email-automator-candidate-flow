import { createClient } from "supabase-js";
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
      'MISA_AMIS_ACT_APP_ID', 
      'MISA_AMIS_ACT_ACCESS_CODE', 
      'MISA_AMIS_ACT_ORG_CODE', 
      'MISA_AMIS_ACT_BASE_URL'
    ];
    
    // Using config_key and config_value based on user's table structure
    const { data: configData, error: configError } = await supabaseAdmin
      .from('app_config')
      .select('config_key, config_value, encrypted_value, is_encrypted')
      .in('config_key', keys);
    
    if (configError || !configData || configData.length === 0) {
      console.error("Config Error:", configError);
      throw new Error("Could not load MISA config from app_config. Please check if keys exist.");
    }

    const config: any = {};
    configData.forEach((item: any) => {
      const val = item.is_encrypted ? item.encrypted_value : item.config_value;
      if (item.config_key === 'MISA_AMIS_ACT_APP_ID') config.app_id = val;
      if (item.config_key === 'MISA_AMIS_ACT_ACCESS_CODE') config.access_code = val;
      if (item.config_key === 'MISA_AMIS_ACT_ORG_CODE') config.org_code = val;
      if (item.config_key === 'MISA_AMIS_ACT_BASE_URL') config.base_url = val;
    });

    if (!config.base_url || !config.app_id) {
      throw new Error("MISA Configuration is incomplete in app_config");
    }

    // 2. Determine Endpoint and Mapping
    let endpoint = "";
    let tableName = "";
    let conflictColumn = "";
    let mapFn = (item: any) => item;

    switch (entity) {
      case 'customers':
        endpoint = "account_object";
        tableName = "dim_customers";
        conflictColumn = "customer_id";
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
        conflictColumn = "sku_id";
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
        conflictColumn = "group_id";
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
        conflictColumn = "unit_id";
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
        conflictColumn = "group_id";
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
        tableName = "inventory_warehouses";
        conflictColumn = "code";
        mapFn = (w: any) => ({
          code: w.StockCode,
          name: w.StockName,
          address: w.Address || w.Description || '',
          is_active: !(w.Inactive || false),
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
        ...(config.org_code ? { 'X-MISA-OrgCode': config.org_code } : {})
      }
    });

    if (!misaResponse.ok) {
      const errorText = await misaResponse.text();
      throw new Error(`MISA API error (${misaResponse.status}): ${errorText}`);
    }

    const misaData = await misaResponse.json();
    console.log(`MISA API response success=${misaData.Success}, count=${misaData.Data?.length}`);
    
    if (!misaData.Success || !Array.isArray(misaData.Data)) {
      throw new Error(`MISA API returned unsuccessful: ${JSON.stringify(misaData.Message || misaData)}`);
    }

    // 4. Upsert into Database with explicit conflict column
    const parsedData = misaData.Data.map(mapFn);
    
    const { error: upsertError } = await supabaseAdmin
      .from(tableName)
      .upsert(parsedData, { onConflict: conflictColumn });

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
