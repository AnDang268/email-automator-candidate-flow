// @ts-nocheck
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
      .select('key, value, encrypted_value, is_encrypted')
      .in('key', keys);
    
    if (configError || !configData || configData.length === 0) {
      console.error("Config Error:", configError);
      throw new Error("Could not load MISA config from app_config. Please check if keys exist.");
    }

    const config: any = {};
    configData.forEach((item: any) => {
      // IMPORTANT: Prefer plain value to avoid accidental ciphertext from encrypted_value
      const val = item.value || item.encrypted_value;
      if (item.key === 'MISA_AMIS_ACT_APP_ID') config.app_id = val;
      if (item.key === 'MISA_AMIS_ACT_ACCESS_CODE') config.access_code = val;
      if (item.key === 'MISA_AMIS_ACT_ORG_CODE') config.org_code = val;
      if (item.key === 'MISA_AMIS_ACT_BASE_URL') config.base_url = val;
    });

    if (!config.base_url || !config.app_id || !config.access_code || !config.org_code) {
      console.error('Incomplete MISA config keys:', Object.keys(config));
      throw new Error(`MISA Configuration is incomplete in app_config. Missing one of: APP_ID, ACCESS_CODE, ORG_CODE, BASE_URL.`);
    }

    // 2. Skip Token Exchange (The provided Access Code is actually the Token in this configuration)
    const accessToken = config.access_code;
    console.log(`Using provided Access Code as AccessToken directly.`);

    // 3. Determine data_type and mapping
    let dataType = 0;
    let tableName = "";
    let conflictColumn = "";
    let mapFn = (item: any) => item;

    switch (entity) {
      case 'customers':
        dataType = 1;
        tableName = "dim_customers";
        conflictColumn = "customer_id";
        mapFn = (c: any) => ({
          customer_id: c.account_object_id,
          customer_name: c.account_object_name,
          misa_code: c.account_object_code,
          tax_code: c.company_tax_code,
          address: c.address,
          inactive: c.inactive || false,
        });
        break;
      case 'products':
        dataType = 2;
        tableName = "dim_products";
        conflictColumn = "sku_id";
        mapFn = (p: any) => ({
          sku_id: p.inventory_item_id,
          sku_code: p.inventory_item_code,
          product_name: p.inventory_item_name,
          unit_price: p.unit_price || 0,
          tax_rate: p.tax_rate || 0,
          inactive: p.inactive || false,
        });
        break;
      case 'product-groups':
        dataType = 14;
        tableName = "dim_product_groups";
        conflictColumn = "group_id";
        mapFn = (g: any) => ({
          group_id: g.inventory_category_id,
          group_code: g.inventory_category_code,
          group_name: g.inventory_category_name,
          inactive: g.inactive || false,
        });
        break;
      case 'units':
        dataType = 4;
        tableName = "dim_units";
        conflictColumn = "unit_id";
        mapFn = (u: any) => ({
          unit_id: u.unit_id,
          unit_name: u.unit_name,
          description: u.description || '',
          inactive: u.inactive || false
        });
        break;
      case 'warehouses':
        dataType = 3;
        tableName = "inventory_warehouses";
        conflictColumn = "code";
        mapFn = (w: any) => ({
          code: w.stock_code,
          name: w.stock_name,
          address: w.address || '',
          is_active: !(w.inactive || false),
        });
        break;
      default:
        throw new Error(`Unsupported entity: ${entity}`);
    }

    // 4. Call MISA Dictionary API
    const dictionaryUrl = `${config.base_url}/apir/sync/actopen/get_dictionary`;
    console.log(`Calling MISA Dictionary API: ${dictionaryUrl} for type ${dataType}`);
    
    // Note: MISA needs the token as X-MISA-AccessToken
    const dictionaryResponse = await fetch(dictionaryUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-MISA-AccessToken': accessToken
      },
      body: JSON.stringify({
        data_type: dataType,
        skip: 0,
        take: 1000,
        app_id: config.app_id,
        last_sync_time: "2020-01-01T00:00:00" // Fetch all from 2020
      })
    });

    if (!dictionaryResponse.ok) {
      const errorText = await dictionaryResponse.text();
      throw new Error(`MISA API error (${dictionaryResponse.status}): ${errorText}`);
    }

    const misaData = await dictionaryResponse.json();
    console.log(`MISA API response Success=${misaData.Success}, Count=${misaData.Data?.length}`);
    
    if (!misaData.Success || !Array.isArray(misaData.Data)) {
      throw new Error(`MISA API returned unsuccessful: ${misaData.ErrorMessage || JSON.stringify(misaData)}`);
    }

    // 4. Upsert into Database with explicit conflict column
    const parsedData = misaData.Data.map(mapFn);
    
    const { error: upsertError } = await supabaseAdmin
      .from(tableName)
      .upsert(parsedData, { onConflict: conflictColumn });

    if (upsertError) {
      throw new Error(`Database Upsert Failed: ${upsertError.message}`);
    }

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
