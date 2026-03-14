-- Fix RLS policy for asset_handovers to allow anonymous status transition to 'SIGNED'
-- This adds the missing WITH CHECK clause

DROP POLICY IF EXISTS "Enable update for authenticated or pending" ON "public"."asset_handovers";

CREATE POLICY "Enable update for authenticated or pending" ON "public"."asset_handovers"
FOR UPDATE 
USING (
    auth.role() = 'authenticated' 
    OR 
    status = 'PENDING'
)
WITH CHECK (
    auth.role() = 'authenticated' 
    OR 
    status IN ('PENDING', 'SIGNED')
);
