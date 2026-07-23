import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey =
  process.env.VITE_SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error("❌ Missing env variables!");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function inspect() {
  console.log("🔍 Fetching surveys...");
  const { data: surveys, error } = await supabase
    .from("surveys")
    .select("id, title, is_published, settings")
    .order("updated_at", { ascending: false });

  if (error) {
    console.error("❌ Error fetching surveys:", error);
    return;
  }

  console.log("\n=== SURVEYS IN DB ===");
  surveys.forEach((s, idx) => {
    console.log(`\n#${idx + 1}`);
    console.log(`ID: ${s.id}`);
    console.log(`Title: ${s.title}`);
    console.log(`Is Published: ${s.is_published}`);
    console.log(`Settings:`, JSON.stringify(s.settings, null, 2));
  });
}

inspect();
