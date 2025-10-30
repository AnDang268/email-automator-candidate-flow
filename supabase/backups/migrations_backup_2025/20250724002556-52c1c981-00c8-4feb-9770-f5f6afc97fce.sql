-- Fix infinite recursion in profiles RLS policies
-- Drop existing problematic policies
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Admins can update all profiles" ON public.profiles;

-- Create security definer function to check admin role
CREATE OR REPLACE FUNCTION public.is_profile_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 
    FROM auth.users u
    WHERE u.id = auth.uid() 
    AND u.email = 'andang0376435133@gmail.com'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Create new policies without recursion
CREATE POLICY "Admins can view all profiles" 
ON public.profiles FOR SELECT
USING (
  auth.uid() = id OR 
  public.is_profile_admin()
);

CREATE POLICY "Admins can update all profiles" 
ON public.profiles FOR UPDATE
USING (
  auth.uid() = id OR 
  public.is_profile_admin()
);

-- Ensure the admin profile exists and is active
INSERT INTO public.profiles (id, email, full_name, role, is_active)
VALUES (
  'a782ebaf-630e-4ca8-a772-0ff6fcde648d',
  'andang0376435133@gmail.com', 
  'System Admin',
  'admin',
  true
)
ON CONFLICT (id) DO UPDATE SET
  role = 'admin',
  is_active = true,
  full_name = COALESCE(EXCLUDED.full_name, profiles.full_name),
  updated_at = now();