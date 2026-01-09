-- Function to get distinct filter values for the printing products table
-- This avoids the 1000 row limit of client-side queries and converts distinct sets efficiently

CREATE OR REPLACE FUNCTION get_printing_table_filters()
RETURNS json
LANGUAGE sql
STABLE
AS $$
  SELECT json_build_object(
    'product_groups', (SELECT COALESCE(json_agg(DISTINCT product_group), '[]'::json) FROM printing_products WHERE product_group IS NOT NULL),
    'lots', (SELECT COALESCE(json_agg(DISTINCT lot_no), '[]'::json) FROM printing_products WHERE lot_no IS NOT NULL),
    'warehouses', (SELECT COALESCE(json_agg(DISTINCT warehouse), '[]'::json) FROM printing_products WHERE warehouse IS NOT NULL),
    'notes', (SELECT COALESCE(json_agg(DISTINCT note), '[]'::json) FROM printing_products WHERE note IS NOT NULL)
  );
$$;

-- Grant access to authenticated users (and anon if needed)
GRANT EXECUTE ON FUNCTION get_printing_table_filters TO authenticated;
GRANT EXECUTE ON FUNCTION get_printing_table_filters TO anon;
GRANT EXECUTE ON FUNCTION get_printing_table_filters TO service_role;
