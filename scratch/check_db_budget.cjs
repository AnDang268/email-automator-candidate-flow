const { createClient } = require("@supabase/supabase-js");
require("dotenv").config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function run() {
  const { data: items, error } = await supabase
    .from("budget_items")
    .select("*")
    .eq("year", 2026)
    .eq("department", "IT");

  if (error) {
    console.error("Error:", error);
    return;
  }

  let totalPlanned = 0;
  let totalSpent = 0;

  console.log("Found", items.length, "budget items:");
  items.forEach((i) => {
    console.log(
      `- ${i.name}: Planned=${i.planned_amount}, Spent=${i.actual_spent}`,
    );
    totalPlanned += i.planned_amount || 0;
    totalSpent += i.actual_spent || 0;
  });

  console.log("====================================");
  console.log(`TOTAL PLANNED: ${totalPlanned}`);
  console.log(`TOTAL SPENT: ${totalSpent}`);
  console.log(`PERCENTAGE: ${((totalSpent / totalPlanned) * 100).toFixed(2)}%`);
}

run();
