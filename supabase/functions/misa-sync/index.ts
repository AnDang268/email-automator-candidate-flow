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
    const { entity, force } = await req.json();
    console.log(`MISA Sync Request: entity=${entity}, force=${force}`);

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
        mapFn = (c: any) => {
          // MISA often returns IDs in a semicolon or comma separated list
          const groupIdRaw = c.account_object_group_id || c.account_object_group_id_list || c.account_object_category_id || '';
          const groupId = groupIdRaw.split(/[;,]/)[0]?.trim() || null;
          
          return {
            customer_id: c.account_object_id,
            customer_name: c.account_object_name,
            misa_code: c.account_object_code,
            tax_code: c.company_tax_code,
            address: c.address,
            group_id: groupId,
            inactive: c.inactive || false,
          };
        };
        break;
      case 'products':
        dataType = 2;
        tableName = "dim_products";
        conflictColumn = "sku_id";
        mapFn = (p: any) => {
          // CRITICAL: MISA ACT uses inventory_item_category_id_list for product categories
          const groupIdRaw = p.inventory_item_category_id_list || p.inventory_category_id || p.inventory_item_category_id || p.category_id || '';
          const groupId = groupIdRaw.split(/[;,]/)[0]?.trim() || null;

          return {
            sku_id: p.inventory_item_id,
            sku_code: p.inventory_item_code,
            product_name: p.inventory_item_name,
            unit_price: p.unit_price || 0,
            tax_rate: p.tax_rate || 0,
            group_id: groupId,
            inactive: p.inactive || false,
          };
        };
        break;
      case 'product-groups':
        dataType = 14;
        tableName = "dim_product_groups";
        conflictColumn = "group_id";
        mapFn = (g: any) => ({
          group_id: g.inventory_category_id,
          misa_code: g.inventory_category_code || '',
          group_name: g.inventory_category_name,
          parent_id: g.parent_id || null,
          inactive: g.inactive || false,
        });
        break;
      case 'customer-groups':
        dataType = 7; // MISA AMIS ACT Data Type 7 is often Customer Groups
        tableName = "dim_customer_groups";
        conflictColumn = "group_id";
        mapFn = (g: any) => ({
          group_id: g.account_object_group_id,
          misa_code: g.account_object_group_code || '',
          group_name: g.account_object_group_name,
          parent_id: g.parent_id || null,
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

    // TỐI ƯU HÓA: Incremental Sync - chỉ lấy dữ liệu thay đổi gần đây
    // Nếu force=true thì luôn sync full từ 2020 (để đảm bảo đồng bộ đầy đủ)
    let lastSyncTime = "2020-01-01T00:00:00";

    if (!force) {
      try {
        const { data: latestRecord, error: fetchErr } = await supabaseAdmin
          .from(tableName)
          .select('updated_at')
          .order('updated_at', { ascending: false })
          .limit(1);

        if (!fetchErr && latestRecord && latestRecord.length > 0 && latestRecord[0].updated_at) {
          const dateObj = new Date(latestRecord[0].updated_at);
          // Trừ đi 1 ngày dự phòng để không miss dữ liệu sát nút
          dateObj.setDate(dateObj.getDate() - 1);
          lastSyncTime = dateObj.toISOString().split('.')[0];
          console.log(`Incremental sync from: ${lastSyncTime}`);
        } else {
          console.log(`Column updated_at not found or table empty. Defaulting to full sync.`);
        }
      } catch (e) {
        console.warn(`Could not determine last sync time for ${tableName}:`, e.message);
      }
    } else {
      console.log(`Force full sync from: ${lastSyncTime}`);
    }

    // 4. Call MISA Dictionary API with Pagination
    const dictionaryUrl = `${config.base_url}/apir/sync/actopen/get_dictionary`;
    let skip = 0;
    const take = 1000;
    let allItems: any[] = [];
    let hasMore = true;

    console.log(`Starting sync for ${entity} with pagination...`);

    while (hasMore) {
        const payload = {
            data_type: dataType,
            skip: skip,
            take: take,
            app_id: config.app_id,
            last_sync_time: lastSyncTime
        };
        
        console.log(`Fetching page (skip: ${skip}, take: ${take})...`);
        
        const dictionaryResponse = await fetch(dictionaryUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-MISA-AccessToken': accessToken
            },
            body: JSON.stringify(payload)
        });

        if (!dictionaryResponse.ok) {
            const errTxt = await dictionaryResponse.text();
            throw new Error(`MISA API error at skip ${skip} (${dictionaryResponse.status}): ${errTxt}`);
        }

        const misaData = await dictionaryResponse.json();
        if (!misaData.Success) {
            throw new Error(`MISA API returned unsuccessful at skip ${skip}: ${misaData.ErrorMessage || JSON.stringify(misaData)}`);
        }

        let pageItems: any[] = [];
        if (typeof misaData.Data === 'string') {
            try {
                pageItems = JSON.parse(misaData.Data);
            } catch (e) {
                throw new Error(`Failed to parse MISA Data string at skip ${skip}: ${e}`);
            }
        } else if (Array.isArray(misaData.Data)) {
            pageItems = misaData.Data;
        }

        console.log(`Fetched ${pageItems.length} items.`);
        allItems = [...allItems, ...pageItems];

        if (pageItems.length < take) {
            hasMore = false;
        } else {
            skip += take;
        }
    }

    if (allItems.length > 0) {
        console.log(`First item of ${entity} keys:`, Object.keys(allItems[0]).join(', '));
    }

    if (allItems.length === 0) {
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

    // 5. Upsert into Database
    const parsedData = allItems.map(item => {
        const mapped = mapFn(item);
        // Special case: Ensure unit is included in products if available
        if (entity === 'products') {
            mapped.unit = item.unit_name || mapped.unit;
        }
        return mapped;
    });
    
    // Batch upsert to avoid payload limits if too large (> 5000)
    const BATCH_SIZE = 1000;
    for (let i = 0; i < parsedData.length; i += BATCH_SIZE) {
        const batch = parsedData.slice(i, i + BATCH_SIZE);
        const { error: upsertError } = await supabaseAdmin
          .from(tableName)
          .upsert(batch, { onConflict: conflictColumn });

        if (upsertError) {
          throw new Error(`Database Upsert Failed at batch ${i/BATCH_SIZE}: ${upsertError.message}`);
        }
    }

    return new Response(JSON.stringify({
      success: true,
      count: parsedData.length,
      entity: entity,
      syncMode: force ? 'full' : 'incremental',
      lastSyncTime: lastSyncTime,
      debug: {
        keys: allItems.length > 0 ? Object.keys(allItems[0]) : [],
        sample: allItems.length > 0 ? allItems[0] : null
      }
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });

  } catch (error: any) {
    console.error("MISA Sync Error:", error);
    // Return 200 with success: false so the client can read the JSON error body
    // across different network/proxy environments that might swallow 400 bodies
    return new Response(JSON.stringify({ 
      success: false, 
      error: error.message 
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200, 
    });
  }
});
