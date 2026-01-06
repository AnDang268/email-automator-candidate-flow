-- Add details JSONB column to user_resources for storing dynamic resource fields
ALTER TABLE "public"."user_resources" 
ADD COLUMN IF NOT EXISTS "details" jsonb DEFAULT '{}'::jsonb;

COMMENT ON COLUMN "public"."user_resources"."details" IS 'Dynamic details specific to resource type (e.g., VPN IP, License Key, etc.)';
