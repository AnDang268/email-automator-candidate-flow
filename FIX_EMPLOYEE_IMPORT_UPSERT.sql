-- ⚡ FIX: Employee Import with UPSERT (No More 409 Conflicts!)
-- Purpose: Allow import to UPDATE existing employees instead of failing with 409
-- Solution: Create UPSERT function that inserts new or updates existing based on email

-- ============================================================================
-- STEP 1: Create UPSERT function for bulk employee import
-- ============================================================================

CREATE OR REPLACE FUNCTION upsert_employee_bulk(
  employee_data JSONB
) RETURNS TABLE(
  result_id UUID,
  result_email TEXT,
  result_full_name TEXT,
  result_action TEXT
) AS $$
DECLARE
  emp JSONB;
  v_id UUID;
  v_email TEXT;
  v_name TEXT;
  v_action TEXT;
BEGIN
  -- Loop through each employee in the JSON array
  FOR emp IN SELECT * FROM jsonb_array_elements(employee_data)
  LOOP
    -- Upsert employee (insert or update if email exists)
    INSERT INTO profiles (
      id,
      email,
      full_name,
      phone,
      employee_code,
      position,
      department,
      team,
      office_location,
      hire_date,
      employment_status,
      updated_at
    )
    VALUES (
      gen_random_uuid(),
      emp->>'email',
      emp->>'full_name',
      emp->>'phone',
      emp->>'employee_code',
      emp->>'position',
      emp->>'department',
      emp->>'team',
      emp->>'office_location',
      CASE 
        WHEN emp->>'hire_date' IS NOT NULL 
        THEN (emp->>'hire_date')::DATE 
        ELSE NULL 
      END,
      UPPER(COALESCE(emp->>'employment_status', 'ACTIVE')),
      NOW()
    )
    ON CONFLICT (email) DO UPDATE
    SET
      full_name = EXCLUDED.full_name,
      phone = EXCLUDED.phone,
      employee_code = EXCLUDED.employee_code,
      position = EXCLUDED.position,
      department = EXCLUDED.department,
      team = EXCLUDED.team,
      office_location = EXCLUDED.office_location,
      hire_date = EXCLUDED.hire_date,
      employment_status = EXCLUDED.employment_status,
      updated_at = NOW()
    RETURNING 
      profiles.id,
      profiles.email,
      profiles.full_name
    INTO v_id, v_email, v_name;
    
    -- Determine if it was insert or update
    IF FOUND THEN
      -- Check if this was an update (record existed before)
      SELECT CASE 
        WHEN p.created_at < NOW() - INTERVAL '1 second' 
        THEN 'updated' 
        ELSE 'inserted' 
      END INTO v_action
      FROM profiles p
      WHERE p.id = v_id;
      
      result_id := v_id;
      result_email := v_email;
      result_full_name := v_name;
      result_action := v_action;
      RETURN NEXT;
    END IF;
  END LOOP;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission to authenticated and anon roles
GRANT EXECUTE ON FUNCTION upsert_employee_bulk TO authenticated, anon;

-- ============================================================================
-- STEP 2: Test the function with sample data
-- ============================================================================

-- Test with 2 employees: 1 existing (An Dang) + 1 new
SELECT * FROM upsert_employee_bulk('[
  {
    "email": "ancldt@gmail.com",
    "full_name": "An Dang (Updated)",
    "phone": "0123456789",
    "employee_code": "NV01",
    "position": "Senior Developer",
    "department": "IT",
    "team": "Development",
    "office_location": "HCM Office",
    "hire_date": "2025-01-01",
    "employment_status": "ACTIVE"
  },
  {
    "email": "test.newemployee@kienthanhtin.com",
    "full_name": "Test New Employee",
    "phone": "0987654321",
    "employee_code": "NV99",
    "position": "Tester",
    "department": "QA",
    "team": "Testing",
    "office_location": "HN Office",
    "hire_date": "2025-12-15",
    "employment_status": "ACTIVE"
  }
]'::JSONB);

-- Verify results
SELECT 
  'After UPSERT Test' as info,
  email,
  full_name,
  employee_code,
  position,
  department,
  updated_at
FROM profiles
WHERE email IN ('ancldt@gmail.com', 'test.newemployee@kienthanhtin.com')
ORDER BY email;

-- ============================================================================
-- STEP 3: Cleanup test data (optional)
-- ============================================================================

-- Remove test employee if you want
-- DELETE FROM profiles WHERE email = 'test.newemployee@kienthanhtin.com';

/*
═══════════════════════════════════════════════════════════════════════════
📖 HOW TO USE THIS FUNCTION
═══════════════════════════════════════════════════════════════════════════

After running this SQL:
1. Your database now has the upsert_employee_bulk() function
2. Frontend import can call this function instead of direct INSERT
3. No more 409 Conflict errors!

The function will:
✅ INSERT new employees (email not found)
✅ UPDATE existing employees (email already exists)
✅ Return action = 'inserted' or 'updated' for each row
✅ Preserve auth.users linked profiles

═══════════════════════════════════════════════════════════════════════════
🔧 FRONTEND INTEGRATION (Next Step)
═══════════════════════════════════════════════════════════════════════════

You need to modify the import code to call this function.
I'll create a TypeScript service next to handle this.

═══════════════════════════════════════════════════════════════════════════
*/
