// @ts-nocheck
import { createClient } from "supabase-js";
import { corsHeaders } from "../_shared/cors.ts";

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const sbUrl = Deno.env.get("SUPABASE_URL");
    const sbServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const supabaseAdmin = createClient(sbUrl, sbServiceKey);

    const body = await req.json();
    const { entity, force, mode } = body;
    const isFullSync = force === true || mode === "full";

    if (!entity) throw new Error("Missing entity parameter");

    // 1. Get Config
    const keys = [
      "MISA_AMIS_ACT_APP_ID",
      "MISA_AMIS_ACT_ACCESS_CODE",
      "MISA_AMIS_ACT_ORG_CODE",
      "MISA_AMIS_ACT_BASE_URL",
    ];
    const { data: configData } = await supabaseAdmin
      .from("app_config")
      .select("key, value, encrypted_value")
      .in("key", keys);
    const config: any = {};
    configData.forEach((item: any) => {
      const val = item.value || item.encrypted_value;
      if (item.key === "MISA_AMIS_ACT_APP_ID") config.app_id = val;
      if (item.key === "MISA_AMIS_ACT_ACCESS_CODE") config.access_code = val;
      if (item.key === "MISA_AMIS_ACT_ORG_CODE") config.org_code = val;
      if (item.key === "MISA_AMIS_ACT_BASE_URL") config.base_url = val;
    });

    // 2. Auth
    const authUrl = `${config.base_url}/api/oauth/actopen/connect`;
    const tokenResponse = await fetch(authUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        app_id: config.app_id,
        access_code: config.access_code,
        org_company_code: config.org_code,
      }),
    });
    const tokenData = await tokenResponse.json();
    const accessToken = JSON.parse(tokenData.Data).access_token;

    // Helper to perform internal sync call
    const dictionaryUrl = `${config.base_url}/apir/sync/actopen/get_dictionary`;

    async function performSync(
      syncEntity: string,
      syncDataType: number,
      syncTableName: string,
      syncConflictCol: string,
      syncMapFn: any,
      isInternal = false,
    ) {
      let skip = 0;
      const take = 1000;
      let total = 0;
      let hasMore = true;
      let syncLastTime = "2020-01-01T00:00:00";

      if (!isFullSync && !isInternal) {
        const { data: latest } = await supabaseAdmin
          .from(syncTableName)
          .select("updated_at")
          .order("updated_at", { ascending: false })
          .limit(1);
        if (latest?.[0]?.updated_at) {
          const d = new Date(latest[0].updated_at);
          d.setDate(d.getDate() - 2); // Buffer safety
          syncLastTime = d.toISOString().split(".")[0];
        }
      }

      while (hasMore) {
        console.log(
          `Syncing ${syncEntity} (skip: ${skip}, lastSync: ${syncLastTime})...`,
        );
        const dictResponse = await fetch(dictionaryUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-MISA-AccessToken": accessToken,
          },
          body: JSON.stringify({
            data_type: syncDataType,
            skip,
            take,
            app_id: config.app_id,
            last_sync_time: syncLastTime,
          }),
        });
        const misaRes = await dictResponse.json();
        if (!misaRes.Success) throw new Error(misaRes.ErrorMessage);

        // Handle both direct array and object with List/Data property
        let rawData = misaRes.Data;
        if (typeof rawData === "string") {
          try {
            rawData = JSON.parse(rawData);
          } catch (e) {
            console.error("JSON Parse Error:", e);
          }
        }

        const items: any[] = Array.isArray(rawData)
          ? rawData
          : rawData?.List || rawData?.Data || [];

        const mapped = items
          .map((i) => {
            try {
              return syncMapFn(i);
            } catch (e) {
              console.error(`Mapping error for ${syncEntity}:`, e);
              return null;
            }
          })
          .filter((i) => i !== null);

        if (mapped.length > 0) {
          const { error: upsertError } = await supabaseAdmin
            .from(syncTableName)
            .upsert(mapped, { onConflict: syncConflictCol });
          if (upsertError)
            console.error(`Upsert error for ${syncEntity}:`, upsertError);
          total += mapped.length;
        }

        if (items.length < take) hasMore = false;
        else skip += items.length;
        if (skip > 50000) break;
      }
      return total;
    }

    // Define Mappers
    const mappers = {
      customers: (c: any) => {
        if (c.account_object_type === 2) return null; // Skip employees

        // Map MISA type to our internal type
        // 0: Khách hàng, 1: Nhà cung cấp, 2: Nhân viên, 3: Cả hai
        let type = "customer";
        if (c.account_object_type === 1) type = "vendor";
        else if (c.account_object_type === 3) type = "both";

        // MISA fields for multiple groups
        const groupIdRaw =
          c.account_object_group_id || c.account_object_group_id_list || "";
        const groupId = groupIdRaw.split(/[;,]/)[0]?.trim() || null;

        return {
          customer_id: c.account_object_id,
          customer_name: c.account_object_name,
          misa_code: c.account_object_code,
          tax_code: c.company_tax_code,
          address: c.address,
          group_id: groupId,
          phone: c.tel,
          email: c.email,
          type: type,
          inactive: c.inactive || false,
          updated_at: new Date().toISOString(),
        };
      },
      products: (p: any) => {
        const groupIdRaw =
          p.inventory_item_category_id_list ||
          p.inventory_category_id ||
          p.category_id ||
          "";
        const groupId = groupIdRaw.split(/[;,]/)[0]?.trim() || null;
        return {
          sku_id: p.inventory_item_id,
          sku_code: p.inventory_item_code,
          product_name: p.inventory_item_name,
          unit_price: p.unit_price || 0,
          tax_rate: String(p.tax_rate || "0%"),
          group_id: groupId,
          unit: p.unit_name,
          inactive: p.inactive || false,
          updated_at: new Date().toISOString(),
        };
      },
      productGroups: (g: any) => {
        const parentId = g.parent_id || null;
        const isRoot =
          !parentId || parentId === "00000000-0000-0000-0000-000000000000";

        return {
          group_id: g.inventory_category_id,
          misa_code: g.inventory_category_code || "",
          group_name: g.inventory_category_name,
          parent_id: isRoot ? null : parentId,
          inactive: g.inactive || false,
          updated_at: new Date().toISOString(),
        };
      },
      customerGroups: (g: any) => {
        // MISA fields can be snake_case or PascalCase depending on the endpoint/version
        const id =
          g.account_object_group_id ||
          g.AccountObjectGroupId ||
          g.AccountObjectGroupID ||
          g.AccountId ||
          g.id;
        const name =
          g.account_object_group_name ||
          g.AccountObjectGroupName ||
          g.AccountObjectName ||
          g.name;
        const code =
          g.account_object_group_code ||
          g.AccountObjectGroupCode ||
          g.AccountObjectCode ||
          g.code ||
          "";
        const parentId = g.parent_id || g.ParentId || g.ParentID || null;
        const isRoot =
          !parentId || parentId === "00000000-0000-0000-0000-000000000000";

        if (!id && !code) return null;

        return {
          group_id: id || code,
          misa_code: code,
          group_name: name || code,
          parent_id:
            parentId && parentId !== "00000000-0000-0000-0000-000000000000"
              ? parentId
              : null,
          inactive:
            g.inactive === true ||
            g.Inactive === true ||
            g.is_inactive === true ||
            g.IsInactive === true ||
            false,
          updated_at: new Date().toISOString(),
        };
      },
      units: (u: any) => {
        const id = u.unit_id || u.UnitId || u.UnitID;
        const name = u.unit_name || u.UnitName;
        const inactive = u.inactive ?? u.Inactive ?? false;

        if (!id && !name) return null;

        return {
          unit_id: id,
          unit_name: name || id,
          inactive: inactive,
          updated_at: new Date().toISOString(),
        };
      },
      warehouses: (w: any) => ({
        code: w.stock_code,
        name: w.stock_name,
        address: w.description || "",
        is_active: !w.inactive,
        updated_at: new Date().toISOString(),
      }),
    };

    // 3. Dependency Sync: If syncing items, sync groups first
    if (entity === "products") {
      await performSync(
        "product-groups",
        14,
        "dim_product_groups",
        "group_id",
        mappers.productGroups,
        true,
      );
    } else if (entity === "customers") {
      await performSync(
        "customer-groups",
        7,
        "dim_customer_groups",
        "group_id",
        mappers.customerGroups,
        true,
      );
    }

    // 4. Main Sync
    let dataType = 0;
    let tableName = "";
    let conflictCol = "";
    let mapFn = (i: any) => i;

    switch (entity) {
      case "customers":
        dataType = 1;
        tableName = "dim_customers";
        conflictCol = "customer_id";
        mapFn = mappers.customers;
        break;
      case "products":
        dataType = 2;
        tableName = "dim_products";
        conflictCol = "sku_id";
        mapFn = mappers.products;
        break;
      case "product-groups":
        dataType = 14;
        tableName = "dim_product_groups";
        conflictCol = "group_id";
        mapFn = mappers.productGroups;
        break;
      case "customer-groups":
        dataType = 7;
        tableName = "dim_customer_groups";
        conflictCol = "group_id";
        mapFn = mappers.customerGroups;
        break;
      case "units":
        dataType = 4;
        tableName = "dim_units";
        conflictCol = "unit_id";
        mapFn = mappers.units;
        break;
      case "warehouses":
        dataType = 3;
        tableName = "inventory_warehouses";
        conflictCol = "code";
        mapFn = mappers.warehouses;
        break;
      default:
        throw new Error(`Unsupported entity: ${entity}`);
    }

    const totalSynced = await performSync(
      entity,
      dataType,
      tableName,
      conflictCol,
      mapFn,
    );

    return new Response(
      JSON.stringify({ success: true, count: totalSynced, entity }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  } catch (error: any) {
    console.error("MISA Sync Error:", error);
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      },
    );
  }
});
