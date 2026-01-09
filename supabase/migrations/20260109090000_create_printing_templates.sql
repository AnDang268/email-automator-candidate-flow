-- Create printing_templates table
CREATE TABLE IF NOT EXISTS "public"."printing_templates" (
    "id" uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    "name" text NOT NULL,
    "label_width" integer NOT NULL,
    "label_height" integer NOT NULL,
    "paper_width" text NOT NULL,
    "is_system" boolean DEFAULT false,
    "created_at" timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- RLS Policies
ALTER TABLE "public"."printing_templates" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Enable read access for all users" ON "public"."printing_templates"
AS PERMISSIVE FOR SELECT
TO public
USING (true);

CREATE POLICY "Enable insert for authenticated users only" ON "public"."printing_templates"
AS PERMISSIVE FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "Enable delete for authenticated users only" ON "public"."printing_templates"
AS PERMISSIVE FOR DELETE
TO authenticated
USING (true);
