import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey =
  process.env.VITE_SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function test() {
  const surveyId = "a1ba2fa5-87bd-460d-8523-28956557cb2b";

  console.log("🔍 Fetching questions...");
  const { data: dbQuestions } = await supabase
    .from("survey_questions")
    .select("*")
    .eq("survey_id", surveyId)
    .order("sort_order", { ascending: true });

  console.log("🔍 Fetching responses...");
  const { data: rawResponses } = await supabase
    .from("survey_responses")
    .select("*")
    .eq("survey_id", surveyId);

  const responses = (rawResponses ?? []).map((r) => ({
    ...r,
    respondent_info:
      typeof r.respondent_info === "string"
        ? JSON.parse(r.respondent_info)
        : r.respondent_info,
    answers: typeof r.answers === "string" ? JSON.parse(r.answers) : r.answers,
  }));

  const filteredResps = responses; // no filtering

  function getQuestionAnalytics(q) {
    if (!filteredResps || filteredResps.length === 0) return null;

    const optionsArray = Array.isArray(q.options)
      ? q.options
      : typeof q.options === "string"
        ? JSON.parse(q.options)
        : [];

    if (q.type === "radio" || q.type === "checkbox" || q.type === "select") {
      const counts = {};
      optionsArray.forEach((opt) => {
        counts[opt] = 0;
      });

      filteredResps.forEach((r) => {
        const ans = r.answers[q.id || ""];
        if (ans) {
          const arr = Array.isArray(ans) ? ans : [ans];
          arr.forEach((val) => {
            counts[val] = (counts[val] || 0) + 1;
          });
        }
      });

      return Object.entries(counts).map(([name, value]) => ({ name, value }));
    }

    if (q.type === "likert") {
      const scores = filteredResps
        .map((r) => parseInt(r.answers[q.id || ""]))
        .filter((v) => !isNaN(v));
      const avg =
        scores.length > 0
          ? scores.reduce((a, b) => a + b, 0) / scores.length
          : 0;

      const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
      scores.forEach((s) => {
        if (s >= 1 && s <= 5) distribution[s]++;
      });

      return { average: avg, totalCount: scores.length, distribution };
    }

    return null;
  }

  console.log("\n=== ANALYTICS TEST ===");
  dbQuestions.forEach((q, idx) => {
    const stats = getQuestionAnalytics(q);
    if (stats) {
      console.log(`\nQ${idx + 1}: ${q.title} (${q.type})`);
      console.log("Stats:", JSON.stringify(stats, null, 2));
    }
  });
}

test();
