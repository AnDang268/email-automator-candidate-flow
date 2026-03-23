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

    // 2. EXCHANGE KẾ TOÁN TOKEN
    const authUrl = `${config.base_url}/api/oauth/actopen/connect`;
    console.log(`Authenticating with MISA Kế Toán: ${authUrl}`);
    
    const tokenResponse = await fetch(authUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        app_id: config.app_id,
        access_code: config.access_code,
        org_company_code: config.org_code
      })
    });

    if (!tokenResponse.ok) {
      const errTxt = await tokenResponse.text();
      throw new Error(`Kế Toán Token API failed (${tokenResponse.status}): ${errTxt}`);
    }

    const tokenData = await tokenResponse.json();
    if (!tokenData.Success || !tokenData.Data) {
      throw new Error(`Failed to extract token: ${tokenData.ErrorMessage || JSON.stringify(tokenData)}`);
    }

    // MISA Kế Toán returns token stringified in the Data property
    const innerData = JSON.parse(tokenData.Data);
    const accessToken = innerData.access_token;
    console.log(`Successfully acquired Kế Toán Access Token`);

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
          group_id: c.account_object_group_id, // Added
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
          group_id: p.inventory_category_id, // Added
          inactive: p.inactive || false,
        });
        break;
      case 'product-groups':
        dataType = 14;
        tableName = "dim_product_groups";
        conflictColumn = "group_id";
        mapFn = (g: any) => ({
          group_id: g.inventory_category_id,
          group_code: g.inventory_category_code || '',
          group_name: g.inventory_category_name,
          inactive: g.inactive || false,
        });
        break;
      case 'customer-groups':
        dataType = 17; // MISA AMIS Data Type 17 is AccountObjectGroup
        tableName = "dim_customer_groups";
        conflictColumn = "group_id";
        mapFn = (g: any) => ({
          group_id: g.account_object_group_id,
          group_code: g.account_object_group_code || '',
          group_name: g.account_object_group_name,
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
        conflictColumn = "id"; // Use id to match UI
        mapFn = (w: any) => ({
          id: w.stock_id,
          code: w.stock_code,
          name: w.stock_name,
          address: w.description || '', // MISA uses description for stock address
          is_active: !(w.inactive || false),
        });
        break;
      default:
        throw new Error(`Unsupported entity: ${entity}`);
    }

    // TỐI ƯU HÓA: Chỉ lấy dữ liệu từ MISA nếu có thay đổi gần đây (Incremental Sync)
    // Thay vì gửi 2020-01-01, chúng ta tìm ngày cập nhật mới nhất trong database
    const { data: latestRecord } = await supabaseAdmin
      .from(tableName)
      .select('updated_at')
      .order('updated_at', { ascending: false })
      .limit(1);

    // MISA yêu cầu format YYYY-MM-DDTHH:mm:ss, nếu không có record thì lấy từ 2020
    let lastSyncTime = "2020-01-01T00:00:00";
    if (latestRecord && latestRecord.length > 0 && latestRecord[0].updated_at) {
      // Chuyển từ định dạng DB sang định dạng MISA
      try {
        const dateObj = new Date(latestRecord[0].updated_at);
        // Trừ đi 1 ngày dự phòng để không miss dữ liệu sát nút
        dateObj.setDate(dateObj.getDate() - 1); 
        lastSyncTime = dateObj.toISOString().split('.')[0];
      } catch (e) {
        // Fallback
      }
    }

    // 4. Call MISA Dictionary API
    const dictionaryUrl = `${config.base_url}/apir/sync/actopen/get_dictionary`;
    const payload = {
      data_type: dataType,
      skip: 0,
      take: 1000,
      app_id: config.app_id,
      last_sync_time: lastSyncTime // Optimize data fetching
    };
    console.log(`Calling MISA Dictionary API: ${dictionaryUrl} with payload:`, JSON.stringify(payload));
    
    // Note: MISA needs the token as X-MISA-AccessToken
    const dictionaryResponse = await fetch(dictionaryUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-MISA-AccessToken': accessToken
      },
      body: JSON.stringify(payload)
    });

    const responseText = await dictionaryResponse.text();
    console.log(`MISA Dictionary API raw response (Status: ${dictionaryResponse.status}):`, responseText);

    if (!dictionaryResponse.ok) {
      throw new Error(`MISA API error (${dictionaryResponse.status}): ${responseText}`);
    }

    const misaData = JSON.parse(responseText);
    console.log(`MISA API parsed response Success=${misaData.Success}, Count=${misaData.Data?.length}`);
    
    if (!misaData.Success) {
      throw new Error(`MISA API returned unsuccessful: ${misaData.ErrorMessage || JSON.stringify(misaData)}`);
    }

    let items: any[] = [];
    if (typeof misaData.Data === 'string') {
        try {
            items = JSON.parse(misaData.Data);
        } catch (e) {
            throw new Error(`Failed to parse MISA Data string: ${e}`);
        }
    } else if (Array.isArray(misaData.Data)) {
        items = misaData.Data;
    } else {
        throw new Error(`MISA API Data is neither string nor array: ${typeof misaData.Data}`);
    }
    if (items.length === 0) {
      console.log("No new data to sync from MISA.");
      return new Response(JSON.stringify({
        success: true,
        count: 0,
        entity: entity,
        message: "No new data since " + lastSyncTime
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      });
    }

    // 4. Upsert into Database with explicit conflict column
    // Upsert sẽ tự động CẬP NHẬT nếu record đã có (dựa vào conflictColumn), tránh TRÙNG LẶP.
    const parsedData = items.map(mapFn);
    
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
