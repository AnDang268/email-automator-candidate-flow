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

    // 2. MISA V2 Authentication Flow
    // Step 1: Exchange App ID and Access Code for a Bearer Token
    const accountUrl = `${config.base_url}/api/v2/Account`;
    console.log(`Authenticating with MISA V2: ${accountUrl}`);
    
    const loginResponse = await fetch(accountUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_id: config.app_id,
        client_secret: config.access_code
      })
    });

    if (!loginResponse.ok) {
      const errorText = await loginResponse.text();
      throw new Error(`MISA Authentication failed (${loginResponse.status}): ${errorText}`);
    }

    const loginData = await loginResponse.json();
    if (!loginData.data) {
      throw new Error(`MISA Authentication response missing token data: ${JSON.stringify(loginData)}`);
    }

    const accessToken = loginData.data;
    console.log(`Successfully obtained MISA V2 Access Token.`);

    // 3. Determine V2 endpoint and mapping
    let endpoint = "";
    let tableName = "";
    let conflictColumn = "";
    let mapFn = (item: any) => item;

    // V2 Data Fetch parameters
    const queryParams = new URLSearchParams({
      page: "1",
      pageSize: "5000",
      CompanyCode: config.org_code
    });

    switch (entity) {
      case 'customers':
        endpoint = `customers?${queryParams.toString()}`;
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
        endpoint = `Products?${queryParams.toString()}`;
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
        endpoint = `InventoryItemCategories?${queryParams.toString()}`;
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
        endpoint = `Units?${queryParams.toString()}`;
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
        endpoint = `Stocks?${queryParams.toString()}`;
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
        throw new Error(`Unsupported entity for MISA V2: ${entity}`);
    }

    // 4. Call MISA V2 API
    const businessUrl = `${config.base_url}/api/v2/${endpoint}`;
    console.log(`Calling MISA V2 Business API: ${businessUrl}`);
    
    const businessResponse = await fetch(businessUrl, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
        'Clientid': config.app_id,
        'CompanyCode': config.org_code
      }
    });

    if (!businessResponse.ok) {
      const errorText = await businessResponse.text();
      throw new Error(`MISA Business API error (${businessResponse.status}): ${errorText}`);
    }

    const misaData = await businessResponse.json();
    console.log(`MISA V2 API response Success=${misaData.success}, Count=${misaData.data?.data?.length || misaData.data?.length}`);
    
    // MISA V2 often wraps data in response.data or response.data.data
    const items = misaData.data?.data || misaData.data;
    
    if (!misaData.success || !Array.isArray(items)) {
      throw new Error(`MISA V2 API returned unsuccessful: ${misaData.message || JSON.stringify(misaData)}`);
    }

    // 4. Upsert into Database
    const parsedData = items.map(mapFn);
    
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
