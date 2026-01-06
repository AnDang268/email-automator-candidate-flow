-- Add type column to asset_handovers table
ALTER TABLE "public"."asset_handovers" 
ADD COLUMN IF NOT EXISTS "type" text NOT NULL DEFAULT 'ALLOCATION' CHECK (type IN ('ALLOCATION', 'RETURN'));

COMMENT ON COLUMN "public"."asset_handovers"."type" IS 'Type of handover: ALLOCATION (Cấp phát) or RETURN (Thu hồi)';
