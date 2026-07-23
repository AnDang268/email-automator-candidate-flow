import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey =
  process.env.VITE_SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function inspect() {
  console.log("🔍 Fetching survey responses...");
  const { data: responses, error: rError } = await supabase
    .from("survey_responses")
    .select("*")
    .limit(3);

  if (rError) {
    console.error("❌ Error fetching responses:", rError);
    return;
  }

  console.log("\n=== SURVEY RESPONSES ===");
  responses.forEach((r) => {
    console.log(`\nID: ${r.id}`);
    console.log(`Survey ID: ${r.survey_id}`);
    console.log(`Email: ${r.email}`);
    console.log("Answers JSON:", JSON.stringify(r.answers, null, 2));
  });

  if (responses.length > 0) {
    const surveyId = responses[0].survey_id;
    console.log(`\n🔍 Fetching survey questions for Survey ID: ${surveyId}...`);
    const { data: questions, error: qError } = await supabase
      .from("survey_questions")
      .select("*")
      .eq("survey_id", surveyId)
      .order("sort_order", { ascending: true });

    if (qError) {
      console.error("❌ Error fetching survey questions:", qError);
      return;
    }

    console.log("\n=== SURVEY QUESTIONS ===");
    console.log("Questions array length:", questions?.length);
    questions?.forEach((q, i) => {
      console.log(
        `Question ${i + 1}: ID="${q.id}" | Title="${q.title}" | Type="${q.type}"`,
      );
    });
  }
}

inspect();
