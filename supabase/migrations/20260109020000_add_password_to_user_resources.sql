-- Add password column to user_resources if it doesn't exist
ALTER TABLE "public"."user_resources" 
ADD COLUMN IF NOT EXISTS "password" text;

-- Add comment explaining usage
COMMENT ON COLUMN "public"."user_resources"."password" IS 'Stores resource password (optional, for handover)';
