import { createClient } from "@supabase/supabase-js";
import * as dotenv from "dotenv";
import * as fs from "fs";
import * as path from "path";

// Load env vars
dotenv.config();

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || "";
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error("Missing Supabase credentials in .env");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function runImport() {
  try {
    // 1. Get items from a temporary file or pass via stdin
    // For simplicity, I'll read the JSON output from the previous script if I saved it,
    // or just re-run the logic here since it's fast.
    const budgetData = await getBudgetData();
    console.log(`Parsed ${budgetData.length} budget items from Excel.`);

    // 2. Clear existing 2026 data
    console.log("Clearing existing 2026 budget items...");
    const { error: deleteError } = await supabase
      .from("budget_items")
      .delete()
      .eq("year", 2026);

    if (deleteError) throw deleteError;

    // 3. Insert new items
    console.log("Inserting new budget items...");
    const { data: insertedItems, error: insertError } = await supabase
      .from("budget_items")
      .insert(budgetData)
      .select();

    if (insertError) throw insertError;
    console.log(`Successfully inserted ${insertedItems.length} items.`);

    // 4. Mapping Logic
    console.log("Mapping existing assets and resources to new budget items...");

    // Fetch all assets and resources for 2026 mapping
    const { data: assets } = await supabase.from("assets").select("*");
    const { data: resources } = await supabase
      .from("user_resources")
      .select("*");

    let assetUpdates = 0;
    let resourceUpdates = 0;

    // Map Assets
    if (assets) {
      for (const asset of assets) {
        const matchingItem = findMatchingBudgetItem(
          asset.asset_name,
          insertedItems,
        );
        if (matchingItem) {
          await supabase
            .from("assets")
            .update({ budget_item_id: matchingItem.id })
            .eq("id", asset.id);
          assetUpdates++;
        }
      }
    }

    // Map Resources
    if (resources) {
      for (const res of resources) {
        // Match by resource_type or name etc.
        const nameToMatch = res.resource_type || res.id; // user_resources doesn't have a name field often, need to check
        const matchingItem = findMatchingBudgetItem(nameToMatch, insertedItems);
        if (matchingItem) {
          await supabase
            .from("user_resources")
            .update({ budget_item_id: matchingItem.id })
            .eq("id", res.id);
          resourceUpdates++;
        }
      }
    }

    console.log(
      `Mapped ${assetUpdates} assets and ${resourceUpdates} resources.`,
    );
    console.log("Import and Mapping Complete!");
  } catch (error) {
    console.error("Import failed:", error);
  }
}

function findMatchingBudgetItem(name: string | null, budgetItems: any[]) {
  if (!name) return null;
  const n = name.toLowerCase();

  // High priority matches
  if (n.includes("misa"))
    return budgetItems.find((i) => i.name.toLowerCase().includes("misa"));
  if (n.includes("google"))
    return budgetItems.find((i) => i.name.toLowerCase().includes("google"));
  if (n.includes("microsoft") || n.includes("365") || n.includes("office"))
    return budgetItems.find((i) => i.name.toLowerCase().includes("microsoft"));
  if (n.includes("zoom"))
    return budgetItems.find((i) => i.name.toLowerCase().includes("zoom"));
  if (n.includes("laptop") || n.includes("máy tính"))
    return budgetItems.find((i) => i.name.toLowerCase().includes("laptop"));
  if (n.includes("in") || n.includes("printer"))
    return budgetItems.find((i) => i.name.toLowerCase().includes("máy in"));
  if (n.includes("camera"))
    return budgetItems.find((i) => i.name.toLowerCase().includes("camera"));
  if (n.includes("internet") || n.includes("fpt") || n.includes("vnpt"))
    return budgetItems.find((i) => i.name.toLowerCase().includes("internet"));

  return null;
}

async function getBudgetData() {
  // Re-run the parse logic
  const XLSX = await import("xlsx");
  const filePath = path.resolve("docs/BudgetIT.xlsx");
  const fileBuffer = fs.readFileSync(filePath);
  const workbook = XLSX.read(fileBuffer);
  const sheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];
  const rawData = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[][];

  const items = [];
  for (let i = 1; i < rawData.length; i++) {
    const row = rawData[i];
    if (!row || row.length < 2) continue;
    const name = row[1];
    const note = row[2];
    const amount =
      typeof row[3] === "number"
        ? row[3]
        : parseFloat(String(row[3]).replace(/[^0-9.-]+/g, ""));
    if (name && !isNaN(amount) && amount > 0) {
      items.push({
        name: String(name).trim(),
        note: note ? String(note).trim() : "",
        planned_amount: amount,
        year: 2026,
        status: "APPROVED",
        category: getCategory(String(name)),
      });
    }
  }
  return items;
}

function getCategory(name: string) {
  const n = name.toLowerCase();
  if (
    n.includes("misa") ||
    n.includes("google") ||
    n.includes("microsoft") ||
    n.includes("zoom") ||
    n.includes("wtg") ||
    n.includes("ai") ||
    n.includes("chat gpt")
  ) {
    return "Định phí";
  }
  if (
    n.includes("máy tính") ||
    n.includes("laptop") ||
    n.includes("server") ||
    n.includes("thiết bị")
  ) {
    return "Đầu tư";
  }
  return "Định phí";
}

runImport();
