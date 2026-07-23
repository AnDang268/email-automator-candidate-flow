import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function checkSpecificAssets() {
  const { data, error } = await supabase
    .from("assets")
    .select(
      "id, asset_code, label_asset_code, asset_name, category, status, employee_id, software_license_id, licensing_type, vendor_name, subscription_renew_date, condition, notes, seat_count, quantity, quantity_allocated, created_at",
    )
    .not("status", "in", "(RETIRED,DISPOSED,DAMAGED,LOST,MAINTENANCE)")
    .order("created_at", { ascending: false });

  if (error) {
    console.error(error);
    return;
  }

  console.log(`Total active assets loaded from DB: ${data.length}`);

  const available = data.filter((a) => {
    const isSoftware = a.category?.toUpperCase() === "SOFTWARE";
    const quantity = Number(a.quantity || 1);
    const seatCount = a.seat_count !== null ? Number(a.seat_count) : null;
    const quantityAllocated = Number(a.quantity_allocated || 0);

    if (!isSoftware && quantity === 1) {
      return quantityAllocated < 1;
    }

    if (!isSoftware && quantity > 1) {
      return quantityAllocated < quantity;
    }

    if (isSoftware) {
      return seatCount === null || quantityAllocated < seatCount;
    }

    return false;
  });

  console.log(`Total available assets after filter: ${available.length}`);
  console.log("Available Assets:");
  console.log(
    JSON.stringify(
      available.map((a) => ({
        id: a.id,
        code: a.asset_code,
        name: a.asset_name,
        cat: a.category,
        qty: a.quantity,
        alloc: a.quantity_allocated,
      })),
      null,
      2,
    ),
  );
}

checkSpecificAssets();
