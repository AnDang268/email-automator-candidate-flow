-- Add storage fields to asset_handovers
ALTER TABLE "public"."asset_handovers"
ADD COLUMN "document_url" text,
ADD COLUMN "storage_provider" text DEFAULT 'SUPABASE' CHECK (storage_provider IN ('SUPABASE', 'GOOGLE_DRIVE', 'ONEDRIVE', 'FTP', 'OTHER'));

COMMENT ON COLUMN "public"."asset_handovers"."document_url" IS 'Link to the full signed document (Drive/OneDrive/FTP).';
COMMENT ON COLUMN "public"."asset_handovers"."storage_provider" IS 'Provider where the document is stored.';
