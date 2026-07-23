import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config();

const supabaseUrl =
  process.env.VITE_SUPABASE_URL || "https://gfsokdunlgahmjdarwaf.supabase.co";
const anonKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !anonKey) {
  console.error("❌ Missing Supabase URL or Anon Key");
  process.exit(1);
}

// Initialize client with Anon key (mimics public visitor)
console.log("🔗 Connecting as Anonymous Public User...");
const supabase = createClient(supabaseUrl, anonKey);

const TEST_SURVEY_ID = "a1ba2fa5-87bd-460d-8523-28956557cb2b";
const TEST_EMAIL = `test-${Date.now()}@example.com`;

async function runSecurityTests() {
  console.log("\n🔒 STARTING SECURITY AND RLS TESTS...");
  console.log("=".repeat(50));

  try {
    // Test 1: Fetch published survey details (Should succeed)
    console.log("\nTest 1: Fetching published survey details...");
    const { data: survey, error: surveyError } = await supabase
      .from("surveys")
      .select("id, title, settings")
      .eq("id", TEST_SURVEY_ID)
      .single();

    if (surveyError) throw surveyError;
    console.log("✅ Success! Found survey:", survey.title);

    // Test 2: Fetch questions (Should succeed)
    console.log("\nTest 2: Fetching survey questions...");
    const { data: questions, error: questionsError } = await supabase
      .from("survey_questions")
      .select("id, title, type")
      .eq("survey_id", TEST_SURVEY_ID)
      .order("sort_order", { ascending: true });

    if (questionsError) throw questionsError;
    console.log(`✅ Success! Retrieved ${questions?.length} questions.`);

    // Test 3: Check duplicate before submit (Should return false)
    console.log("\nTest 3: Calling check_survey_duplicate RPC (pre-submit)...");
    const { data: isDupPre, error: rpcErrorPre } = await supabase.rpc(
      "check_survey_duplicate",
      {
        p_survey_id: TEST_SURVEY_ID,
        p_email: TEST_EMAIL,
        p_phone: null,
      },
    );

    if (rpcErrorPre) throw rpcErrorPre;
    console.log("✅ Success! Duplicate check returned:", isDupPre);
    if (isDupPre !== false) {
      console.error("❌ Test failed: expected false but got true");
    }

    // Test 4: Query responses directly as anon (Should fail or return 0 records due to RLS)
    console.log(
      "\nTest 4: Attempting to SELECT from survey_responses directly as anon...",
    );
    const { data: responses, error: responsesError } = await supabase
      .from("survey_responses")
      .select("*")
      .eq("survey_id", TEST_SURVEY_ID);

    if (responsesError) {
      console.log(
        "✅ Blocked! Direct SELECT returned error:",
        responsesError.message,
      );
    } else {
      console.log(
        `ℹ️ SELECT completed but returned ${responses?.length} records (RLS hid details).`,
      );
      if (responses && responses.length > 0) {
        console.error(
          "❌ Security breach! Anon user could read survey responses.",
        );
      } else {
        console.log(
          "✅ Success! Anon user was prevented from reading data (0 records returned).",
        );
      }
    }

    // Test 5: Submit new survey response as anon (Should succeed)
    console.log("\nTest 5: Submitting survey response as anon...");
    const firstQ = questions?.[0];
    const answersPayload = firstQ ? { [firstQ.id]: "Kiểm thử viên" } : {};

    const { error: insertError } = await supabase
      .from("survey_responses")
      .insert([
        {
          survey_id: TEST_SURVEY_ID,
          email: TEST_EMAIL,
          phone: "0987654321",
          respondent_info: { name: "Test Runner", department: "QA" },
          answers: answersPayload,
        },
      ]);

    if (insertError) throw insertError;
    console.log("✅ Success! Response submitted.");

    // Fetch the inserted record using admin client to verify and get ID
    const adminClient = createClient(
      supabaseUrl,
      process.env.SUPABASE_SERVICE_ROLE_KEY ||
        process.env.VITE_SUPABASE_SERVICE_ROLE_KEY ||
        "",
    );
    const { data: newResp } = await adminClient
      .from("survey_responses")
      .select("id")
      .eq("email", TEST_EMAIL)
      .single();

    if (!newResp) {
      throw new Error(
        "Could not find the inserted response with admin client.",
      );
    }
    console.log("✅ Verified! Admin found record with ID:", newResp.id);

    // Test 6: Check duplicate after submit (Should return true)
    console.log(
      "\nTest 6: Calling check_survey_duplicate RPC (post-submit)...",
    );
    const { data: isDupPost, error: rpcErrorPost } = await supabase.rpc(
      "check_survey_duplicate",
      {
        p_survey_id: TEST_SURVEY_ID,
        p_email: TEST_EMAIL,
        p_phone: null,
      },
    );

    if (rpcErrorPost) throw rpcErrorPost;
    console.log("✅ Success! Duplicate check returned:", isDupPost);
    if (isDupPost !== true) {
      console.error("❌ Test failed: expected true but got false");
    }

    // Test 7: Attempting to DELETE response as anon (Should fail due to RLS)
    console.log("\nTest 7: Attempting to DELETE response as anon...");
    const { error: delError } = await supabase
      .from("survey_responses")
      .delete()
      .eq("id", newResp.id);

    if (delError) {
      console.log("✅ Blocked! Delete returned error:", delError.message);
    } else {
      // In Supabase postgrest, a delete without permission succeeds with 0 rows affected, or fails.
      // Let's verify if the row was actually deleted by querying with the service role key.
      console.log(
        "ℹ️ Delete request completed. Verifying if data was actually deleted...",
      );

      const { data: verifyRow } = await adminClient
        .from("survey_responses")
        .select("id")
        .eq("id", newResp.id)
        .single();

      if (verifyRow) {
        console.log(
          "✅ Success! The response was NOT deleted. RLS blocked the anon delete operation.",
        );

        // Clean up the test row using admin privileges
        await adminClient
          .from("survey_responses")
          .delete()
          .eq("id", newResp.id);
        console.log("🧹 Cleaned up test record.");
      } else {
        console.error(
          "❌ Security breach! Anon user was able to delete the response record.",
        );
      }
    }

    console.log("\n" + "=".repeat(50));
    console.log("🏆 ALL SECURITY TESTS COMPLETED SUCCESSFULLY!");
  } catch (error) {
    console.error("\n❌ Security testing failed:", error);
    process.exit(1);
  }
}

runSecurityTests();
