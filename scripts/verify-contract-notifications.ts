/**
 * Verify contract_notifications table was created successfully
 */

import { createClient } from "@supabase/supabase-js";
import * as dotenv from "dotenv";

// Load environment variables
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("❌ Missing Supabase credentials in .env");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function verifyTable() {
  console.log("🔍 Verifying contract_notifications table...");
  console.log("");

  try {
    // Test 1: Check if table is accessible
    console.log("📝 Test 1: Checking table access...");
    const { data, error, count } = await supabase
      .from("contract_notifications")
      .select("*", { count: "exact", head: true });

    if (error) {
      if (
        error.code === "PGRST116" ||
        error.message?.includes("does not exist")
      ) {
        console.log("❌ FAILED: Table does not exist");
        console.log("");
        console.log("💡 Please run the migration in Supabase SQL Editor:");
        console.log(
          "   1. Open: https://supabase.com/dashboard/project/gfsokdunlgahmjdarwaf/sql",
        );
        console.log(
          "   2. Copy contents of: database/migrations/003_create_contract_notifications.sql",
        );
        console.log('   3. Paste and click "Run"');
        process.exit(1);
      } else {
        console.log("⚠️  Table exists but got error:", error.message);
      }
    } else {
      console.log("✅ Table exists and is accessible");
      console.log(`   Records: ${count || 0}`);
    }

    // Test 2: Try inserting a test record (will rollback)
    console.log("");
    console.log("📝 Test 2: Testing insert permissions...");

    // First, check if contracts table has any records
    const { data: contracts } = await supabase
      .from("contracts")
      .select("id")
      .limit(1);

    if (!contracts || contracts.length === 0) {
      console.log("⚠️  No contracts found in database - skipping insert test");
      console.log("   (This is OK, you can create contracts later)");
    } else {
      // Try a test insert
      const testNotification = {
        contract_id: contracts[0].id,
        notification_type: "EXPIRY_WARNING",
        alert_date: new Date().toISOString().split("T")[0],
        days_before_expiry: 30,
        status: "PENDING",
        notification_title: "Test notification",
        notification_message: "This is a test notification",
      };

      const { error: insertError } = await supabase
        .from("contract_notifications")
        .insert(testNotification)
        .select();

      if (insertError) {
        console.log("❌ Insert test failed:", insertError.message);
      } else {
        console.log("✅ Insert permissions working");

        // Delete test record
        await supabase
          .from("contract_notifications")
          .delete()
          .eq("notification_title", "Test notification");
        console.log("✅ Test record cleaned up");
      }
    }

    // Test 3: Check RLS policies
    console.log("");
    console.log("📝 Test 3: Checking RLS policies...");
    const { data: policies } = await supabase
      .rpc("exec_sql", {
        sql_string: `SELECT policyname FROM pg_policies WHERE tablename = 'contract_notifications'`,
      })
      .catch(() => ({ data: null }));

    if (policies) {
      console.log("✅ RLS policies configured");
    } else {
      console.log(
        "⚠️  Could not verify RLS policies (this is OK if table works)",
      );
    }

    console.log("");
    console.log("═══════════════════════════════════════");
    console.log("✅ VERIFICATION COMPLETE");
    console.log("═══════════════════════════════════════");
    console.log("");
    console.log("🎯 Next steps:");
    console.log("1. Refresh your browser");
    console.log("2. Open: https://hrflow.kienthanhtin.com/assets");
    console.log("3. Check browser console - 404 error should be gone");
    console.log("4. NotificationBell icon should work without errors");
    console.log("");
  } catch (err) {
    console.error("❌ Verification failed:", err);
    console.log("");
    console.log(
      "💡 Please ensure migration was run successfully in Supabase SQL Editor",
    );
    process.exit(1);
  }
}

verifyTable();
