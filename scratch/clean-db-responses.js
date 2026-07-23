import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

// Load env vars
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey =
  process.env.VITE_SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error("❌ Missing Supabase credentials in .env");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function clean() {
  console.log(
    "🧹 Deleting mock responses ending with @kienthanhtin.com from database...",
  );

  const { data, error } = await supabase
    .from("survey_responses")
    .delete()
    .like("email", "%@kienthanhtin.com");

  if (error) {
    console.error("❌ Error deleting mock responses:", error);
  } else {
    console.log(
      "✅ Successfully deleted all mock survey responses! Only the real responses remain.",
    );
  }
}

clean();
