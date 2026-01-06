-- Add password column to user_resources table
ALTER TABLE "public"."user_resources" 
ADD COLUMN IF NOT EXISTS "password" text;

COMMENT ON COLUMN "public"."user_resources"."password" IS 'Password for the allocated resource (e.g. Email password, Server password)';
