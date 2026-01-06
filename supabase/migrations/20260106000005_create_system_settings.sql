-- Create system_settings table for global configurations
CREATE TABLE "public"."system_settings" (
    "key" text NOT NULL,
    "value" text,
    "description" text,
    "created_at" timestamp with time zone NOT NULL DEFAULT now(),
    "updated_at" timestamp with time zone NOT NULL DEFAULT now(),
    PRIMARY KEY ("key")
);

-- Enable RLS
ALTER TABLE "public"."system_settings" ENABLE ROW LEVEL SECURITY;

-- Policies
-- Allow anyone to read settings (needed for public signing page to get drive link)
CREATE POLICY "Public Read Settings" ON "public"."system_settings"
FOR SELECT USING (true);

-- Allow authenticated users (Admins) to update settings
CREATE POLICY "Authenticated Update Settings" ON "public"."system_settings"
FOR UPDATE USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated Insert Settings" ON "public"."system_settings"
FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Insert default handover_drive_url
INSERT INTO "public"."system_settings" ("key", "value", "description")
VALUES (
  'handover_drive_url', 
  'https://drive.google.com/drive/folders/1EojM-or6zotsFVBNbjEnYPx-dgZM-WPe?hl=vi',
  'Public Google Drive folder for storing handover PDFs'
);

COMMENT ON TABLE "public"."system_settings" IS 'Stores global application settings.';
