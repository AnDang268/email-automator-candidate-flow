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
    const body = await req.json();
    const { entity, force, mode } = body;
    
    // Support both 'force' and 'mode' parameters
    const isFullSync = force === true || mode === 'full';
    
    console.log(`MISA Sync Request: entity=${entity}, mode=${isFullSync ? 'full' : 'incremental'}`);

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
    
    const { data: configData, error: configError } = await supabaseAdmin
      .from('app_config')
      .select('key, value, encrypted_value')
      .in('key', keys);
    
    if (configError || !configData || configData.length === 0) {
      throw new Error("Could not load MISA config from app_config.");
    }

    const config: any = {};
    configData.forEach((item: any) => {
      const val = item.value || item.encrypted_value;
      if (item.key === 'MISA_AMIS_ACT_APP_ID') config.app_id = val;
      if (item.key === 'MISA_AMIS_ACT_ACCESS_CODE') config.access_code = val;
      if (item.key === 'MISA_AMIS_ACT_ORG_CODE') config.org_code = val;
      if (item.key === 'MISA_AMIS_ACT_BASE_URL') config.base_url = val;
    });

    // 2. EXCHANGE KẾ TOÁN TOKEN
    const authUrl = `${config.base_url}/api/oauth/actopen/connect`;
    const tokenResponse = await fetch(authUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        app_id: config.app_id,
        access_code: config.access_code,
        org_company_code: config.org_code
      })
    });

    const tokenData = await tokenResponse.json();
    if (!tokenData.Success || !tokenData.Data) {
      throw new Error(`Auth failed: ${tokenData.ErrorMessage}`);
    }

    const innerData = JSON.parse(tokenData.Data);
    const accessToken = innerData.access_token;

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
          const groupIdRaw = c.account_object_group_id || c.account_object_group_id_list || '';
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
        dataType = 7;
        tableName = "dim_customer_groups";
        conflictColumn = "group_id";
        mapFn = (g: any) => ({
          group_id: g.id || g.account_object_group_id,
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
        conflictColumn = "id";
        mapFn = (w: any) => ({
          id: w.stock_id,
          code: w.stock_code,
          name: w.stock_name,
          address: w.description || '',
          is_active: !(w.inactive || false),
        });
        break;
      default:
        throw new Error(`Unsupported entity: ${entity}`);
    }

    let lastSyncTime = "2020-01-01T00:00:00";
    if (!isFullSync) {
        const { data: latestRecord } = await supabaseAdmin
          .from(tableName)
          .select('updated_at')
          .order('updated_at', { ascending: false })
          .limit(1);
        if (latestRecord?.[0]?.updated_at) {
          const d = new Date(latestRecord[0].updated_at);
          d.setDate(d.getDate() - 1);
          lastSyncTime = d.toISOString().split('.')[0];
        }
    }

    // 4. Call MISA Dictionary API with Pagination
    const dictionaryUrl = `${config.base_url}/apir/sync/actopen/get_dictionary`;
    let skip = 0;
    const take = 1000;
    let totalSynced = 0;
    let hasMore = true;
    let firstItemSample: any = null;

    while (hasMore) {
        console.log(`Fetching ${entity} page (skip: ${skip})...`);
        const dictionaryResponse = await fetch(dictionaryUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-MISA-AccessToken': accessToken
            },
            body: JSON.stringify({
                data_type: dataType,
                skip: skip,
                take: take,
                app_id: config.app_id,
                last_sync_time: lastSyncTime
            })
        });

        const misaData = await dictionaryResponse.json();
        if (!misaData.Success) {
            throw new Error(`MISA Error at skip ${skip}: ${misaData.ErrorMessage}`);
        }

        const items = typeof misaData.Data === 'string' ? JSON.parse(misaData.Data) : (misaData.Data || []);
        if (items.length === 0) {
            hasMore = false;
            break;
        }

        if (!firstItemSample) firstItemSample = items[0];

        // Filter and Map
        const mappedBatch = items
          .filter(item => {
              if (entity === 'customers' && item.account_object_type === 2) return false; // Skip employees
              return true;
          })
          .map(item => {
              const mapped = mapFn(item);
              if (entity === 'products') mapped.unit = item.unit_name || mapped.unit;
              return mapped;
          });

        if (mappedBatch.length > 0) {
            const { error: upsertError } = await supabaseAdmin
                .from(tableName)
                .upsert(mappedBatch, { onConflict: conflictColumn });

            if (upsertError) {
                throw new Error(`DB Error at skip ${skip}: ${upsertError.message}`);
            }
            totalSynced += mappedBatch.length;
        }

        if (items.length < take) {
            hasMore = false;
        } else {
            skip += items.length;
        }

        if (skip > 20000) break; // Safety
    }

    return new Response(JSON.stringify({ 
      success: true, 
      count: totalSynced,
      entity: entity,
      debug: {
          sample: firstItemSample,
          keys: firstItemSample ? Object.keys(firstItemSample) : []
      }
    }), { 
      headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
    });

  } catch (error: any) {
    console.error("MISA Sync Error:", error);
    return new Response(JSON.stringify({ success: false, error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200, 
    });
  }
});
