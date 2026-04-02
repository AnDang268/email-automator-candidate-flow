-- Add metadata column to asset_handovers table to track device info, IP, etc.
ALTER TABLE "public"."asset_handovers" ADD COLUMN "metadata" jsonb DEFAULT '{}'::jsonb;

COMMENT ON COLUMN "public"."asset_handovers"."metadata" IS 'Stores device info, IP address, and browser details captured during signing.';
