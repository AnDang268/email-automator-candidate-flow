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

const sql = `
CREATE OR REPLACE FUNCTION public.check_survey_duplicate(
    p_survey_id UUID,
    p_email TEXT,
    p_phone TEXT,
    p_name TEXT DEFAULT NULL,
    p_rule TEXT DEFAULT 'both'
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_exists BOOLEAN;
BEGIN
    IF p_rule = 'email' THEN
        SELECT EXISTS (
            SELECT 1 FROM public.survey_responses
            WHERE survey_id = p_survey_id
              AND p_email IS NOT NULL AND p_email <> '' AND LOWER(email) = LOWER(p_email)
        ) INTO v_exists;
    ELSIF p_rule = 'phone' THEN
        SELECT EXISTS (
            SELECT 1 FROM public.survey_responses
            WHERE survey_id = p_survey_id
              AND p_phone IS NOT NULL AND p_phone <> '' AND phone = p_phone
        ) INTO v_exists;
    ELSIF p_rule = 'all' THEN
        SELECT EXISTS (
            SELECT 1 FROM public.survey_responses
            WHERE survey_id = p_survey_id
              AND p_email IS NOT NULL AND p_email <> '' AND LOWER(email) = LOWER(p_email)
              AND p_phone IS NOT NULL AND p_phone <> '' AND phone = p_phone
              AND p_name IS NOT NULL AND p_name <> '' AND LOWER(respondent_info->>'name') = LOWER(p_name)
        ) INTO v_exists;
    ELSE -- 'both' (default)
        SELECT EXISTS (
            SELECT 1 FROM public.survey_responses
            WHERE survey_id = p_survey_id
              AND (
                  (p_email IS NOT NULL AND p_email <> '' AND LOWER(email) = LOWER(p_email))
                  OR 
                  (p_phone IS NOT NULL AND p_phone <> '' AND phone = p_phone)
              )
        ) INTO v_exists;
    END IF;
    
    RETURN v_exists;
END;
$$;
`;

async function run() {
  console.log(
    "🔄 Deploying updated check_survey_duplicate SQL function to Supabase...",
  );
  const { data, error } = await supabase.rpc("exec_sql", { sql_query: sql });

  if (error) {
    console.error("❌ Error executing SQL:", error);
  } else {
    console.log(
      "✅ SQL executed successfully! check_survey_duplicate has been updated.",
    );
  }
}

run();
