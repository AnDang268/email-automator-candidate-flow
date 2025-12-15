-- CHECK FOR DUPLICATE EMPLOYEE EMAILS IN PROFILES TABLE
-- Run this query to find what's causing 409 Conflict errors

-- 1. CHECK: How many employees currently exist in profiles?
SELECT 
  COUNT(*) as total_profiles,
  COUNT(DISTINCT email) as unique_emails,
  COUNT(*) - COUNT(DISTINCT email) as duplicate_email_count
FROM profiles;

-- 2. CHECK: Show all profiles with their employee codes
SELECT 
  id,
  full_name,
  email,
  employee_code,
  department,
  position,
  employment_status,
  created_at,
  updated_at
FROM profiles
ORDER BY created_at DESC
LIMIT 50;

-- 3. CHECK: Find duplicate emails (causing 409 Conflict)
SELECT 
  email,
  COUNT(*) as count,
  STRING_AGG(full_name, ', ') as names,
  STRING_AGG(employee_code, ', ') as codes
FROM profiles
WHERE email IS NOT NULL
GROUP BY email
HAVING COUNT(*) > 1;

-- 4. CHECK: Show profiles that were created today (your import attempts)
SELECT 
  id,
  full_name,
  email,
  employee_code,
  created_at
FROM profiles
WHERE DATE(created_at) = CURRENT_DATE
ORDER BY created_at DESC;

-- 5. CHECK: Email validation - show invalid/missing data
SELECT 
  id,
  full_name,
  email,
  employee_code,
  CASE 
    WHEN email IS NULL THEN 'Missing email'
    WHEN email NOT LIKE '%@%' THEN 'Invalid email format'
    ELSE 'OK'
  END as email_status
FROM profiles
WHERE email IS NULL OR email NOT LIKE '%@%';

/*
🔧 SOLUTIONS FOR 409 CONFLICT ERRORS:

OPTION 1: Clear existing employee data before re-import
=========================================================
DELETE FROM profiles 
WHERE employee_code IS NOT NULL  -- Only delete employee records
  AND id NOT IN (                 -- Don't delete auth users
    SELECT id FROM auth.users
  );

OPTION 2: Update existing records instead of inserting
=========================================================
-- Use UPSERT logic in your import:
INSERT INTO profiles (email, full_name, ...)
VALUES (...)
ON CONFLICT (email) DO UPDATE
SET full_name = EXCLUDED.full_name,
    phone = EXCLUDED.phone,
    ...;

OPTION 3: Delete specific duplicate emails
=========================================================
-- Delete duplicate records, keeping the oldest one
DELETE FROM profiles p1
USING profiles p2
WHERE p1.email = p2.email
  AND p1.created_at > p2.created_at;
  
OPTION 4: Check your CSV file for duplicate emails
=========================================================
-- The CSV file itself might contain duplicate emails
-- Open the CSV and check for duplicate email addresses
*/
