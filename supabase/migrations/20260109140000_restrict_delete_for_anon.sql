-- Secure printing_products table by removing DELETE permission for anonymous users (Portal Users)
-- They should only be able to View (Select), Add (Insert), and Update (e.g. print status)

-- 1. Drop the permissive DELETE policy
DROP POLICY IF EXISTS "Enable delete access for anon" ON public.printing_products;

-- 2. Revoke DELETE privilege from anon role
REVOKE DELETE ON TABLE public.printing_products FROM anon;

-- Note: INSERT and UPDATE policies from '20260109060000_enable_public_printing_access.sql' remain in effect.
-- "Enable insert access for anon" -> ALLOWED
-- "Enable update access for anon" -> ALLOWED
