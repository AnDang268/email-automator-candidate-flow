-- Fix handover signature saving error by allowing anonymous updates to PENDING records
-- Created: 2026-03-14

-- Drop the old restrictive policy
DROP POLICY IF EXISTS "Enable update for authenticated users" ON "public"."asset_handovers";

-- Create a more flexible policy to allow anonymous signing
-- USING: This defines which existing rows can be targeted for update.
--        We allow authenticated users to update anything, 
--        but anonymous users (anon) can only update records that are still 'PENDING'.
CREATE POLICY "Enable update for authenticated or pending" ON "public"."asset_handovers"
FOR UPDATE USING (
    auth.role() = 'authenticated' 
    OR 
    status = 'PENDING'
);

-- Note: No WITH CHECK is needed here as we trust the client logic to move from PENDING to SIGNED
-- and the USING clause will prevent any further anonymous updates once it becomes SIGNED.
