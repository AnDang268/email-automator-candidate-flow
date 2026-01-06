-- Create a secure view for public API access (e.g., for ChatGPT Actions)
CREATE OR REPLACE VIEW "public"."public_employees_api" AS
SELECT 
    id,
    employee_code,
    full_name,
    email,
    position,
    department,
    office_location,
    employment_status
FROM "public"."employees"
WHERE employment_status = 'ACTIVE';

-- Grant access to the anonymous role (public)
GRANT SELECT ON "public"."public_employees_api" TO "anon";
GRANT SELECT ON "public"."public_employees_api" TO "authenticated";

COMMENT ON VIEW "public"."public_employees_api" IS 'Publicly accessible view of active employees for external API integration';
