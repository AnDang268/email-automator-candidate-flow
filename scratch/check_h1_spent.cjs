const { createClient } = require("@supabase/supabase-js");
require("dotenv").config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function run() {
  // Fetch budget items first
  const { data: items } = await supabase
    .from("budget_items")
    .select("*")
    .eq("year", 2026)
    .eq("department", "IT");

  const itemIds = items.map((i) => i.id);

  const [prRes, assetRes, resRes, maintRes] = await Promise.all([
    supabase
      .from("purchase_requests")
      .select("*")
      .in("budget_item_id", itemIds),
    supabase.from("assets").select("*").in("budget_item_id", itemIds),
    supabase.from("user_resources").select("*").in("budget_item_id", itemIds),
    supabase
      .from("asset_maintenance_logs")
      .select("*")
      .in("budget_item_id", itemIds),
  ]);

  console.log(
    "Purchase requests:",
    (prRes.data || []).map((d) => ({
      name: d.title || d.item_name,
      cost: d.total_estimated_cost,
      date: d.created_at,
      status: d.status,
    })),
  );
  console.log(
    "Assets:",
    (assetRes.data || []).map((d) => ({
      name: d.name,
      price: d.purchase_price,
      qty: d.quantity,
      date: d.created_at,
    })),
  );
  console.log(
    "User resources:",
    (resRes.data || []).map((d) => ({
      name: d.name,
      price: d.purchase_price,
      qty: d.quantity,
      date: d.created_at,
    })),
  );
  console.log(
    "Maintenance logs:",
    (maintRes.data || []).map((d) => ({ cost: d.cost, date: d.created_at })),
  );
}

run();
