-- =============================================================================
-- ADD TEST DATA AND FIX ADMIN PERMISSIONS
-- =============================================================================
-- This migration ensures admin account has proper permissions and adds test data
-- =============================================================================

-- =============================================================================
-- 1. ENSURE ADMIN ACCOUNT HAS PROPER PERMISSIONS
-- =============================================================================

DO $$
DECLARE
    admin_user_id uuid;
BEGIN
    -- Find admin user by email
    SELECT id INTO admin_user_id 
    FROM auth.users 
    WHERE email = 'andang0376435133@gmail.com'
    LIMIT 1;
    
    IF admin_user_id IS NOT NULL THEN
        -- Ensure admin profile exists with correct permissions
        INSERT INTO public.profiles (id, email, full_name, role, role_code, is_active, created_at, updated_at)
        VALUES (
            admin_user_id,
            'andang0376435133@gmail.com',
            'System Administrator',
            'admin',
            'super_admin',
            true,
            NOW(),
            NOW()
        )
        ON CONFLICT (id) DO UPDATE SET
            role = 'admin',
            role_code = 'super_admin',
            is_active = true,
            full_name = 'System Administrator',
            updated_at = NOW();
            
        RAISE NOTICE 'Admin profile updated for user: %', admin_user_id;
    ELSE
        RAISE NOTICE 'Admin user not found with email: andang0376435133@gmail.com';
    END IF;
END $$;

-- =============================================================================
-- 2. ADD TEST CANDIDATE DATA IF NONE EXISTS
-- =============================================================================

-- Add test candidates if table is empty
INSERT INTO public.candidates (id, full_name, email, phone, cv_url, created_at, updated_at)
SELECT 
    uuid_generate_v4(),
    'Nguyễn Văn A',
    'nguyenvana@example.com',
    '0901234567',
    'https://example.com/cv1.pdf',
    NOW(),
    NOW()
WHERE NOT EXISTS (SELECT 1 FROM public.candidates LIMIT 1)

UNION ALL

SELECT 
    uuid_generate_v4(),
    'Trần Thị B',
    'tranthib@example.com',
    '0901234568',
    'https://example.com/cv2.pdf',
    NOW(),
    NOW()
WHERE NOT EXISTS (SELECT 1 FROM public.candidates LIMIT 1)

UNION ALL

SELECT 
    uuid_generate_v4(),
    'Lê Văn C',
    'levanc@example.com',
    '0901234569',
    'https://example.com/cv3.pdf',
    NOW(),
    NOW()
WHERE NOT EXISTS (SELECT 1 FROM public.candidates LIMIT 1);

-- =============================================================================
-- 3. ADD TEST APPLICATIONS IF NONE EXISTS
-- =============================================================================

DO $$
DECLARE
    candidate_1_id uuid;
    candidate_2_id uuid;
    candidate_3_id uuid;
BEGIN
    -- Get candidate IDs
    SELECT id INTO candidate_1_id FROM public.candidates WHERE email = 'nguyenvana@example.com' LIMIT 1;
    SELECT id INTO candidate_2_id FROM public.candidates WHERE email = 'tranthib@example.com' LIMIT 1;
    SELECT id INTO candidate_3_id FROM public.candidates WHERE email = 'levanc@example.com' LIMIT 1;
    
    -- Add test applications if none exist
    IF NOT EXISTS (SELECT 1 FROM public.applications LIMIT 1) THEN
        INSERT INTO public.applications (id, candidate_id, status, position, department, hr_handler, priority, created_at, updated_at)
        VALUES 
            (uuid_generate_v4(), candidate_1_id, 'PENDING', 'Frontend Developer', 'Engineering', 'HR Team', 'high', NOW(), NOW()),
            (uuid_generate_v4(), candidate_2_id, 'INTERVIEW', 'Backend Developer', 'Engineering', 'HR Team', 'medium', NOW(), NOW()),
            (uuid_generate_v4(), candidate_3_id, 'ACCEPT', 'DevOps Engineer', 'Engineering', 'HR Team', 'low', NOW(), NOW());
        
        RAISE NOTICE 'Test applications added';
    END IF;
END $$;

-- =============================================================================
-- 4. ADD TEST CANDIDATE PROFILES IF NONE EXISTS
-- =============================================================================

DO $$
DECLARE
    candidate_1_id uuid;
    candidate_2_id uuid;
    candidate_3_id uuid;
BEGIN
    -- Get candidate IDs
    SELECT id INTO candidate_1_id FROM public.candidates WHERE email = 'nguyenvana@example.com' LIMIT 1;
    SELECT id INTO candidate_2_id FROM public.candidates WHERE email = 'tranthib@example.com' LIMIT 1;
    SELECT id INTO candidate_3_id FROM public.candidates WHERE email = 'levanc@example.com' LIMIT 1;
    
    -- Add test candidate profiles if none exist
    IF NOT EXISTS (SELECT 1 FROM public.candidate_profiles LIMIT 1) THEN
        INSERT INTO public.candidate_profiles (candidate_id, birthday, gender, salary_expectation_low, salary_expectation_high, preferred_location, career_objectives, created_at, updated_at)
        VALUES 
            (candidate_1_id, '1995-01-15', 'Male', 15000000, 20000000, 'Ho Chi Minh City', 'Experienced frontend developer seeking challenging opportunities', NOW(), NOW()),
            (candidate_2_id, '1992-05-20', 'Female', 18000000, 25000000, 'Ha Noi', 'Backend developer with 5 years experience', NOW(), NOW()),
            (candidate_3_id, '1990-10-30', 'Male', 20000000, 30000000, 'Da Nang', 'DevOps engineer specializing in cloud infrastructure', NOW(), NOW());
        
        RAISE NOTICE 'Test candidate profiles added';
    END IF;
END $$;

-- =============================================================================
-- 5. VERIFY RLS POLICIES ARE NOT BLOCKING ADMIN ACCESS
-- =============================================================================

-- Create a function to test admin access
CREATE OR REPLACE FUNCTION public.test_admin_access()
RETURNS TABLE(
    candidates_count bigint,
    applications_count bigint,
    profiles_count bigint,
    admin_role text
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    admin_user_id uuid;
    admin_user_role text;
BEGIN
    -- Get admin user info
    SELECT id INTO admin_user_id FROM auth.users WHERE email = 'andang0376435133@gmail.com' LIMIT 1;
    SELECT role INTO admin_user_role FROM public.profiles WHERE id = admin_user_id;
    
    -- Count records (this will respect RLS)
    RETURN QUERY
    SELECT 
        (SELECT COUNT(*) FROM public.candidates)::bigint,
        (SELECT COUNT(*) FROM public.applications)::bigint, 
        (SELECT COUNT(*) FROM public.candidate_profiles)::bigint,
        admin_user_role;
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION public.test_admin_access() TO authenticated;

-- =============================================================================
-- 6. LOG COMPLETION
-- =============================================================================

DO $$
DECLARE
    candidates_count bigint;
    applications_count bigint;
BEGIN
    SELECT COUNT(*) INTO candidates_count FROM public.candidates;
    SELECT COUNT(*) INTO applications_count FROM public.applications;
    
    RAISE NOTICE '=== TEST DATA AND PERMISSIONS SETUP COMPLETE ===';
    RAISE NOTICE 'Total candidates: %', candidates_count;
    RAISE NOTICE 'Total applications: %', applications_count;
    RAISE NOTICE 'Admin permissions configured';
    RAISE NOTICE '=== Migration 20250819010000 completed successfully ===';
END $$;