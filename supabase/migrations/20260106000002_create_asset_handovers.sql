-- Create asset_handovers table for tracking digital signatures
CREATE TABLE "public"."asset_handovers" (
    "id" uuid NOT NULL DEFAULT gen_random_uuid(),
    "employee_id" uuid NOT NULL,
    "created_by" uuid,
    "resources" jsonb NOT NULL DEFAULT '[]'::jsonb,
    "status" text NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'SIGNED', 'CANCELLED')),
    "token" text NOT NULL UNIQUE,
    "signature_url" text,
    "signed_at" timestamp with time zone,
    "created_at" timestamp with time zone NOT NULL DEFAULT now(),
    PRIMARY KEY ("id"),
    CONSTRAINT "asset_handovers_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "public"."employees" ("id"),
    CONSTRAINT "asset_handovers_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."profiles" ("id")
);

-- Enable RLS
ALTER TABLE "public"."asset_handovers" ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Enable read access for all users" ON "public"."asset_handovers"
FOR SELECT USING (true);

CREATE POLICY "Enable insert for authenticated users" ON "public"."asset_handovers"
FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Enable update for authenticated users" ON "public"."asset_handovers"
FOR UPDATE USING (auth.role() = 'authenticated');

COMMENT ON TABLE "public"."asset_handovers" IS 'Tracks asset handover requests and digital signatures.';
