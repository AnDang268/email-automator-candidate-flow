-- Add access_url column to user_resources if it doesn't exist
ALTER TABLE "public"."user_resources" 
ADD COLUMN IF NOT EXISTS "access_url" text;

COMMENT ON COLUMN "public"."user_resources"."access_url" IS 'URL for accessing the resource (e.g. Login URL, VPN Host)';
