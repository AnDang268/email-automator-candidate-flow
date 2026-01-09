-- Add print_portal_password to system_settings
INSERT INTO "public"."system_settings" ("key", "value", "description")
VALUES ('print_portal_password', '0311814107', 'Password for public access to Bulk QR Printing');

-- Security: Prevent anon from reading this specific key
-- First, drop the overly permissive policy
DROP POLICY IF EXISTS "Public Read Settings" ON "public"."system_settings";

-- Allow anon to read everything EXCEPT the password
CREATE POLICY "Anon Read Public Settings" ON "public"."system_settings"
FOR SELECT TO anon
USING (key NOT IN ('print_portal_password'));

-- Allow authenticated users to read everything
CREATE POLICY "Authenticated Read All Settings" ON "public"."system_settings"
FOR SELECT TO authenticated
USING (true);

-- Create RPC function to verify code securely
CREATE OR REPLACE FUNCTION verify_print_portal_code(input_code text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER -- Runs with privileges of creator (postgres/admin) to bypass RLS if needed (though we just need to read)
AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 
        FROM "public"."system_settings" 
        WHERE "key" = 'print_portal_password' 
        AND "value" = input_code
    );
END;
$$;

-- Grant execute to anon
GRANT EXECUTE ON FUNCTION verify_print_portal_code(text) TO anon;
GRANT EXECUTE ON FUNCTION verify_print_portal_code(text) TO authenticated;
