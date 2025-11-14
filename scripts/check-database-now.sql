-- Quick check: Verify Marketing template and rounds in database

-- 1. Check Marketing department
SELECT
  '=== MARKETING DEPARTMENT ===' as section,
  id,
  name,
  code,
  is_active
FROM departments
WHERE name ILIKE '%marketing%' OR code ILIKE '%MKT%';

-- 2. Check routing templates for Marketing
SELECT
  '=== ROUTING TEMPLATES ===' as section,
  rt.id,
  rt.name,
  rt.description,
  rt.department_id,
  d.name as department_name,
  rt.is_active,
  rt.created_at
FROM routing_templates rt
LEFT JOIN departments d ON rt.department_id = d.id
WHERE d.name ILIKE '%marketing%' OR rt.name ILIKE '%marketing%'
ORDER BY rt.created_at DESC;

-- 3. Check interview routing rules for Marketing templates
SELECT
  '=== INTERVIEW ROUNDS ===' as section,
  irr.id,
  rt.name as template_name,
  irr.stage,
  irr.stage_name,
  irr.next_stage,
  irr.display_order,
  irr.is_final_stage,
  irr.requires_interviewer,
  irr.is_active
FROM interview_routing_rules irr
JOIN routing_templates rt ON irr.routing_template_id = rt.id
JOIN departments d ON rt.department_id = d.id
WHERE d.name ILIKE '%marketing%'
ORDER BY rt.name, irr.display_order;

-- 4. Count rounds per template
SELECT
  '=== ROUNDS COUNT ===' as section,
  rt.name as template_name,
  d.name as department,
  COUNT(irr.id) as total_rounds
FROM routing_templates rt
LEFT JOIN departments d ON rt.department_id = d.id
LEFT JOIN interview_routing_rules irr ON irr.routing_template_id = rt.id AND irr.is_active = true
WHERE d.name ILIKE '%marketing%' OR rt.name ILIKE '%marketing%'
GROUP BY rt.id, rt.name, d.name;

-- 5. Check candidate Dương Lê Yến Ngọc
SELECT
  '=== CANDIDATE INFO ===' as section,
  c.id,
  c.full_name,
  c.email,
  c.routing_template_id,
  rt.name as assigned_template
FROM candidates c
LEFT JOIN routing_templates rt ON c.routing_template_id = rt.id
WHERE c.full_name ILIKE '%Dương%Ngọc%' OR c.full_name ILIKE '%Duong%Ngoc%'
LIMIT 5;

-- 6. Check applications for this candidate
SELECT
  '=== CANDIDATE APPLICATIONS ===' as section,
  a.id,
  c.full_name,
  a.position,
  a.department,
  a.routing_template_id,
  rt.name as app_template,
  a.created_at
FROM applications a
JOIN candidates c ON a.candidate_id = c.id
LEFT JOIN routing_templates rt ON a.routing_template_id = rt.id
WHERE c.full_name ILIKE '%Dương%Ngọc%' OR c.full_name ILIKE '%Duong%Ngoc%'
ORDER BY a.created_at DESC;
