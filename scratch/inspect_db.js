import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env
dotenv.config({ path: path.join(__dirname, "..", ".env") });

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function inspect() {
  console.log("--- Inspecting dim_products (first 5) ---");
  const { data: products } = await supabase
    .from("dim_products")
    .select("sku_code, product_name, group_id")
    .limit(5);
  console.log(JSON.stringify(products, null, 2));

  console.log("\n--- Inspecting dim_product_groups (first 5) ---");
  const { data: groups } = await supabase
    .from("dim_product_groups")
    .select("group_id, group_name")
    .limit(5);
  console.log(JSON.stringify(groups, null, 2));

  console.log("\n--- Inspecting inventory_warehouses (ALL) ---");
  const { data: warehouses } = await supabase
    .from("inventory_warehouses")
    .select("id, code, name");
  console.log(JSON.stringify(warehouses, null, 2));
}

inspect();
