import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey =
  process.env.VITE_SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function printInfo() {
  const { data: responses } = await supabase
    .from("survey_responses")
    .select("id, email, respondent_info, answers");

  console.log("=== RESPONDENT INFO ===");
  console.log(JSON.stringify(responses, null, 2));
}

printInfo();
