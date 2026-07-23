import { createClient } from "@supabase/supabase-js";

const supabaseUrl = "https://gfsokdunlgahmjdarwaf.supabase.co";
const supabaseServiceKey =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdmc29rZHVubGdhaG1qZGFyd2FmIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1MjEzNDg3MiwiZXhwIjoyMDY3NzEwODcyfQ.O9w2yjwFr9ClmmjsGQxbd7Nu7D15mxrokZ4iD15dnRw";

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function run() {
  console.log(
    "🔄 Updating 'Lý do cho lựa chọn trên (không bắt buộc)' to be REQUIRED in database...",
  );

  const { data, error } = await supabase
    .from("survey_questions")
    .update({
      title: "Lý do cho lựa chọn trên",
      required: true,
    })
    .eq("title", "Lý do cho lựa chọn trên (không bắt buộc)")
    .select();

  if (error) {
    console.error("❌ Error updating database records:", error);
  } else {
    console.log("✅ Database records updated successfully!");
    console.log(data);
  }
}

run();
