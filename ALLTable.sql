-- WARNING: This schema is for context only and is not meant to be run.
-- Table order and constraints may not be valid for execution.

CREATE TABLE public.access_rate_limits (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid,
  ip_address inet DEFAULT inet_client_addr(),
  endpoint text NOT NULL,
  access_count integer DEFAULT 0,
  last_access timestamp with time zone DEFAULT now(),
  blocked_until timestamp with time zone,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT access_rate_limits_pkey PRIMARY KEY (id),
  CONSTRAINT access_rate_limits_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id)
);
CREATE TABLE public.app_config (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  key character varying NOT NULL UNIQUE CHECK (key::text ~ '^[a-z0-9._]+$'::text AND length(key::text) >= 3 AND length(key::text) <= 255),
  value text,
  encrypted_value text,
  description text,
  category character varying DEFAULT 'general'::character varying,
  data_type character varying DEFAULT 'string'::character varying,
  is_encrypted boolean DEFAULT false,
  is_public boolean DEFAULT false,
  is_active boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  created_by uuid,
  updated_by uuid,
  CONSTRAINT app_config_pkey PRIMARY KEY (id),
  CONSTRAINT app_config_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id),
  CONSTRAINT app_config_updated_by_fkey FOREIGN KEY (updated_by) REFERENCES auth.users(id)
);
CREATE TABLE public.app_config_backup_final_cleanup (
  id uuid,
  key character varying,
  value text,
  encrypted_value text,
  description text,
  category character varying,
  data_type character varying,
  is_encrypted boolean,
  is_public boolean,
  is_active boolean,
  created_at timestamp with time zone,
  updated_at timestamp with time zone,
  created_by uuid,
  updated_by uuid
);
CREATE TABLE public.application_status_options (
  id integer NOT NULL DEFAULT nextval('application_status_options_id_seq'::regclass),
  code character varying NOT NULL UNIQUE,
  label character varying NOT NULL,
  description text,
  sort_order integer DEFAULT 0,
  is_active boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT now(),
  template_code character varying,
  CONSTRAINT application_status_options_pkey PRIMARY KEY (id),
  CONSTRAINT fk_status_templatecode FOREIGN KEY (template_code) REFERENCES public.email_templates(template_code)
);
CREATE TABLE public.applications (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  candidate_id uuid,
  position character varying NOT NULL CHECK ("position" IS NOT NULL AND length(TRIM(BOTH FROM "position")) > 0),
  department character varying,
  status character varying DEFAULT 'PENDING'::character varying CHECK (status::text = ANY (ARRAY['PENDING'::character varying, 'INTERVIEW'::character varying, 'ACCEPT'::character varying, 'REJECT'::character varying, 'WITHDRAWN'::character varying]::text[])),
  priority character varying DEFAULT 'NORMAL'::character varying CHECK (priority::text = ANY (ARRAY['low'::character varying, 'medium'::character varying, 'high'::character varying, 'HIGH'::character varying, 'NORMAL'::character varying, 'LOW'::character varying]::text[])),
  hr_handler character varying,
  notes text,
  applied_date timestamp with time zone DEFAULT now(),
  last_action_date timestamp with time zone DEFAULT now(),
  interview_date timestamp with time zone,
  interview_type character varying,
  interview_location text,
  interviewer character varying,
  decision_date timestamp with time zone,
  decision_reason text,
  salary_offer numeric,
  email_sent boolean DEFAULT false,
  email_template character varying,
  auto_processed boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  start_date timestamp with time zone,
  CONSTRAINT applications_pkey PRIMARY KEY (id),
  CONSTRAINT applications_candidate_id_fkey FOREIGN KEY (candidate_id) REFERENCES public.candidates(id),
  CONSTRAINT fk_applications_status FOREIGN KEY (status) REFERENCES public.application_status_options(code)
);
CREATE TABLE public.assets (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  asset_code character varying NOT NULL UNIQUE,
  asset_name text NOT NULL,
  description text,
  category USER-DEFINED NOT NULL,
  department USER-DEFINED NOT NULL,
  location text,
  purchase_date date,
  purchase_price numeric,
  manufacturer text,
  model text,
  serial_number text,
  status USER-DEFINED DEFAULT 'ACTIVE'::asset_status_enum,
  condition USER-DEFINED DEFAULT 'GOOD'::asset_condition_enum,
  assigned_to uuid,
  tags ARRAY,
  notes text,
  created_by uuid,
  updated_by uuid,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT assets_pkey PRIMARY KEY (id),
  CONSTRAINT assets_assigned_to_fkey FOREIGN KEY (assigned_to) REFERENCES public.profiles(id),
  CONSTRAINT assets_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.profiles(id),
  CONSTRAINT assets_updated_by_fkey FOREIGN KEY (updated_by) REFERENCES public.profiles(id)
);
CREATE TABLE public.candidate_profiles (
  candidate_id uuid NOT NULL,
  birthday date,
  marital_status character varying,
  nationality character varying,
  salary_expectation_low numeric,
  salary_expectation_high numeric,
  experience_years integer,
  career_level character varying,
  job_type character varying,
  preferred_location character varying,
  preferred_industries text,
  career_objectives text,
  language_skills jsonb,
  certs jsonb,
  education jsonb,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  skills text,
  cv_summary text,
  current_position text,
  current_company text,
  availability_date date,
  work_history jsonb,
  technical_skills jsonb,
  soft_skills jsonb,
  achievements text,
  professional_references jsonb,
  data_classification text DEFAULT 'PERSONAL'::text,
  access_log jsonb DEFAULT '[]'::jsonb,
  CONSTRAINT candidate_profiles_pkey PRIMARY KEY (candidate_id),
  CONSTRAINT candidate_profiles_candidate_id_fkey FOREIGN KEY (candidate_id) REFERENCES public.candidates(id)
);
CREATE TABLE public.candidate_sources (
  id integer NOT NULL DEFAULT nextval('candidate_sources_id_seq'::regclass),
  code character varying NOT NULL UNIQUE,
  label character varying NOT NULL,
  description text,
  is_active boolean DEFAULT true,
  sort_order integer DEFAULT 0,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT candidate_sources_pkey PRIMARY KEY (id)
);
CREATE TABLE public.candidates (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  email character varying NOT NULL UNIQUE,
  full_name character varying NOT NULL,
  phone character varying,
  linkedin_url text,
  cv_url text,
  source character varying DEFAULT 'WEBSITE'::character varying,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  gender character varying CHECK (gender::text = ANY (ARRAY['male'::character varying, 'female'::character varying, 'nam'::character varying, 'nữ'::character varying, 'm'::character varying, 'f'::character varying, NULL::character varying]::text[])),
  address text,
  suggested_position text,
  career_level text,
  department text,
  ai_confidence_score numeric,
  processing_metadata jsonb,
  CONSTRAINT candidates_pkey PRIMARY KEY (id),
  CONSTRAINT fk_candidates_gender FOREIGN KEY (gender) REFERENCES public.gender_options(code),
  CONSTRAINT fk_candidates_source FOREIGN KEY (source) REFERENCES public.candidate_sources(code)
);
CREATE TABLE public.company_contacts (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  employee_code character varying UNIQUE,
  full_name text NOT NULL,
  position_title text NOT NULL,
  email text NOT NULL,
  phone text,
  extension text,
  department_id integer,
  can_be_hr_contact boolean DEFAULT false,
  can_be_interviewer boolean DEFAULT false,
  can_send_emails boolean DEFAULT false,
  email_signature_template text,
  is_active boolean DEFAULT true,
  sort_order integer DEFAULT 0,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  company_name text DEFAULT 'CÔNG TY TNHH KIÊN THÀNH TÍN'::text,
  company_full_name text DEFAULT 'CÔNG TY TRÁCH NHIỆM HỮU HẠN KIÊN THÀNH TÍN'::text,
  company_address text DEFAULT '30 Đường số 5, Phường Bình Phú, TP.HCM'::text,
  company_branch_address text DEFAULT '66 An Dương Vương, Phường An Lạc, TP.HCM'::text,
  company_tax_code text DEFAULT '0311814107'::text,
  company_phone text DEFAULT '(028) 3751 9135'::text,
  company_email text DEFAULT 'nhansu@kienthanhtin.com'::text,
  company_website text DEFAULT 'kienthanhtin.com'::text,
  company_logo_url text DEFAULT '/574c0b7c-dfa8-4ad0-9b8f-866cde134d3e.png'::text,
  signature_html_template text,
  signature_text_template text,
  CONSTRAINT company_contacts_pkey PRIMARY KEY (id),
  CONSTRAINT company_contacts_department_id_fkey FOREIGN KEY (department_id) REFERENCES public.departments(id)
);
CREATE TABLE public.contracts (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  contract_number text NOT NULL UNIQUE,
  contract_title text NOT NULL,
  description text,
  contract_type USER-DEFINED NOT NULL,
  vendor_name text NOT NULL,
  vendor_contact_person text,
  vendor_email text,
  start_date date NOT NULL,
  end_date date,
  contract_value numeric,
  currency character varying DEFAULT 'VND'::character varying,
  payment_terms USER-DEFINED DEFAULT 'NET_30'::payment_terms_enum,
  status USER-DEFINED DEFAULT 'DRAFT'::contract_status_enum,
  priority USER-DEFINED DEFAULT 'MEDIUM'::priority_enum,
  tags ARRAY,
  notes text,
  created_by uuid,
  updated_by uuid,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT contracts_pkey PRIMARY KEY (id),
  CONSTRAINT contracts_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.profiles(id),
  CONSTRAINT contracts_updated_by_fkey FOREIGN KEY (updated_by) REFERENCES public.profiles(id)
);
CREATE TABLE public.departments (
  id integer NOT NULL DEFAULT nextval('departments_id_seq'::regclass),
  code character varying NOT NULL UNIQUE,
  name character varying NOT NULL,
  description text,
  is_active boolean DEFAULT true,
  sort_order integer DEFAULT 0,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT departments_pkey PRIMARY KEY (id)
);
CREATE TABLE public.documents (
  id bigint NOT NULL DEFAULT nextval('documents_id_seq'::regclass),
  content text,
  metadata jsonb,
  embedding USER-DEFINED,
  file_id text UNIQUE,
  imported_at timestamp with time zone,
  file_name text,
  processing_status text DEFAULT 'pending'::text CHECK (processing_status = ANY (ARRAY['pending'::text, 'extracted'::text, 'completed'::text, 'profile_added'::text, 'failed'::text, 'duplicate'::text])),
  candidate_id uuid,
  processed_at timestamp with time zone,
  processing_type character varying DEFAULT 'single'::character varying,
  batch_id uuid,
  uploaded_by uuid,
  CONSTRAINT documents_pkey PRIMARY KEY (id),
  CONSTRAINT documents_uploaded_by_fkey FOREIGN KEY (uploaded_by) REFERENCES public.profiles(id),
  CONSTRAINT documents_candidate_id_fkey FOREIGN KEY (candidate_id) REFERENCES public.candidates(id)
);
CREATE TABLE public.email_logs (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  application_id uuid,
  candidate_email character varying,
  template_used character varying,
  subject character varying,
  email_body text,
  sent_at timestamp with time zone DEFAULT now(),
  status character varying DEFAULT 'SENT'::character varying,
  error_message text,
  n8n_execution_id character varying,
  opened_at timestamp with time zone,
  clicked_at timestamp with time zone,
  replied_at timestamp with time zone,
  template_variables_complete boolean DEFAULT 
CASE
    WHEN ((email_body !~~ '%{{%}}%'::text) AND ((subject)::text !~~ '%{{%}}%'::text)) THEN true
    ELSE false
END,
  email_quality_score integer DEFAULT 
CASE
    WHEN (((status)::text = 'SENT'::text) AND (email_body !~~ '%{{%}}%'::text) AND (length(email_body) > 100)) THEN 100
    WHEN (((status)::text = 'SENT'::text) AND (email_body ~~ '%{{%}}%'::text)) THEN 50
    WHEN ((status)::text = 'FAILED'::text) THEN 0
    ELSE 25
END,
  CONSTRAINT email_logs_pkey PRIMARY KEY (id),
  CONSTRAINT email_logs_application_id_fkey FOREIGN KEY (application_id) REFERENCES public.applications(id),
  CONSTRAINT fk_email_logs_template FOREIGN KEY (template_used) REFERENCES public.email_templates(template_code)
);
CREATE TABLE public.email_templates (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  template_code character varying NOT NULL UNIQUE,
  template_name character varying NOT NULL,
  subject_template text NOT NULL,
  body_template text NOT NULL,
  variables jsonb,
  is_active boolean DEFAULT true,
  created_by character varying,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  security_level text DEFAULT 'STANDARD'::text CHECK (security_level = ANY (ARRAY['PUBLIC'::text, 'STANDARD'::text, 'SENSITIVE'::text, 'RESTRICTED'::text])),
  is_validated boolean DEFAULT false,
  approved_by uuid,
  content_hash text,
  CONSTRAINT email_templates_pkey PRIMARY KEY (id),
  CONSTRAINT email_templates_approved_by_fkey FOREIGN KEY (approved_by) REFERENCES public.profiles(id)
);
CREATE TABLE public.gender_options (
  id integer NOT NULL DEFAULT nextval('gender_options_id_seq'::regclass),
  code character varying NOT NULL UNIQUE,
  label character varying NOT NULL,
  is_active boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT now(),
  sort_order integer DEFAULT 0,
  CONSTRAINT gender_options_pkey PRIMARY KEY (id)
);
CREATE TABLE public.google_sheets_config (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  config_name text NOT NULL UNIQUE,
  sheet_id text NOT NULL,
  sheet_url text NOT NULL,
  sheet_name text DEFAULT 'Sheet1'::text,
  sync_enabled boolean DEFAULT true,
  auto_sync boolean DEFAULT false,
  column_mapping jsonb DEFAULT '{}'::jsonb,
  created_by uuid,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT google_sheets_config_pkey PRIMARY KEY (id),
  CONSTRAINT google_sheets_config_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.profiles(id)
);
CREATE TABLE public.hr_action_types (
  id integer NOT NULL DEFAULT nextval('hr_action_types_id_seq'::regclass),
  code character varying NOT NULL UNIQUE,
  label character varying NOT NULL,
  description text,
  is_active boolean DEFAULT true,
  sort_order integer DEFAULT 0,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT hr_action_types_pkey PRIMARY KEY (id)
);
CREATE TABLE public.hr_actions (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  application_id uuid,
  action_type character varying NOT NULL,
  old_value text,
  new_value text,
  performed_by character varying NOT NULL,
  performed_at timestamp with time zone DEFAULT now(),
  source character varying DEFAULT 'manual'::character varying,
  metadata jsonb,
  CONSTRAINT hr_actions_pkey PRIMARY KEY (id),
  CONSTRAINT hr_actions_application_id_fkey FOREIGN KEY (application_id) REFERENCES public.applications(id),
  CONSTRAINT fk_hr_actions_action_type FOREIGN KEY (action_type) REFERENCES public.hr_action_types(code)
);
CREATE TABLE public.interviewers (
  id integer NOT NULL DEFAULT nextval('interviewers_id_seq'::regclass),
  code character varying NOT NULL UNIQUE,
  name character varying NOT NULL,
  title character varying,
  department_id integer,
  email character varying,
  is_active boolean DEFAULT true,
  sort_order integer DEFAULT 0,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT interviewers_pkey PRIMARY KEY (id),
  CONSTRAINT interviewers_department_id_fkey FOREIGN KEY (department_id) REFERENCES public.departments(id)
);
CREATE TABLE public.knowledge_files (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid,
  title text NOT NULL,
  description text,
  file_url text NOT NULL,
  file_size bigint,
  total_pages integer DEFAULT 0,
  total_words integer DEFAULT 0,
  source_type text DEFAULT 'sharelinks'::text,
  export_format text DEFAULT 'custom_gpt'::text,
  batch_job_id uuid,
  metadata jsonb,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT knowledge_files_pkey PRIMARY KEY (id),
  CONSTRAINT knowledge_files_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id),
  CONSTRAINT knowledge_files_batch_job_id_fkey FOREIGN KEY (batch_job_id) REFERENCES public.sharelink_batch_jobs(id)
);
CREATE TABLE public.location_options (
  id integer NOT NULL DEFAULT nextval('location_options_id_seq'::regclass),
  code text NOT NULL UNIQUE,
  label text NOT NULL,
  is_active boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  sort_order integer DEFAULT 0,
  CONSTRAINT location_options_pkey PRIMARY KEY (id)
);
CREATE TABLE public.permissions (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  description text,
  module text NOT NULL,
  is_active boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT permissions_pkey PRIMARY KEY (id)
);
CREATE TABLE public.positions (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  position_code character varying NOT NULL UNIQUE,
  position_name text NOT NULL,
  description text,
  requirements text,
  benefits text,
  department_id integer,
  hr_contact_id uuid,
  hr_manager_name text DEFAULT 'Tran Thuy Ngoc'::text,
  hr_manager_title text DEFAULT 'Truong bo phan Hanh chinh - Nhan su'::text,
  hr_manager_email text DEFAULT 'nhansu@kienthanhtin.com'::text,
  hr_manager_phone text DEFAULT '0919 534 349'::text,
  interviewer_id uuid,
  default_interview_location text DEFAULT 'Van phong cong ty'::text,
  interview_duration_minutes integer DEFAULT 60,
  interview_type text DEFAULT 'in_person'::text CHECK (interview_type = ANY (ARRAY['in_person'::text, 'online'::text, 'phone'::text, 'hybrid'::text])),
  company_name text DEFAULT 'CONG TY TNHH KIEN THANH TIN'::text,
  company_full_name text DEFAULT 'CONG TY TRACH NHIEM HUU HAN KIEN THANH TIN'::text,
  company_address text DEFAULT '30 duong so 5, Phuong 11, Quan 6, TPHCM'::text,
  company_branch_address text DEFAULT '66 An Duong Vuong, Phuong An Lac A, Quan Binh Tan, TP Ho Chi Minh'::text,
  company_tax_code text DEFAULT '0311814107'::text,
  company_phone text DEFAULT '(028) 3751 9135'::text,
  company_email text DEFAULT 'nhansu@kienthanhtin.com'::text,
  company_website text DEFAULT 'kienthanhtin.com'::text,
  company_logo_url text DEFAULT '/574c0b7c-dfa8-4ad0-9b8f-866cde134d3e.png'::text,
  salary_range_min numeric,
  salary_range_max numeric,
  salary_currency text DEFAULT 'VND'::text,
  job_type text DEFAULT 'full_time'::text CHECK (job_type = ANY (ARRAY['full_time'::text, 'part_time'::text, 'contract'::text, 'internship'::text])),
  work_location text DEFAULT 'Van phong cong ty'::text,
  is_remote_allowed boolean DEFAULT false,
  status text DEFAULT 'active'::text CHECK (status = ANY (ARRAY['active'::text, 'paused'::text, 'closed'::text, 'draft'::text, 'deleted'::text])),
  priority integer DEFAULT 1,
  published_at timestamp with time zone,
  closing_date timestamp with time zone,
  created_by uuid,
  updated_by uuid,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT positions_pkey PRIMARY KEY (id),
  CONSTRAINT positions_department_id_fkey FOREIGN KEY (department_id) REFERENCES public.departments(id),
  CONSTRAINT positions_hr_contact_id_fkey FOREIGN KEY (hr_contact_id) REFERENCES public.company_contacts(id),
  CONSTRAINT positions_interviewer_id_fkey FOREIGN KEY (interviewer_id) REFERENCES public.company_contacts(id),
  CONSTRAINT positions_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id),
  CONSTRAINT positions_updated_by_fkey FOREIGN KEY (updated_by) REFERENCES auth.users(id)
);
CREATE TABLE public.profiles (
  id uuid NOT NULL,
  email character varying NOT NULL UNIQUE,
  full_name character varying,
  role character varying NOT NULL DEFAULT 'user'::character varying CHECK (role::text = ANY (ARRAY['admin'::character varying, 'user'::character varying]::text[])),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  role_code character varying DEFAULT 'hr_staff'::character varying,
  CONSTRAINT profiles_pkey PRIMARY KEY (id),
  CONSTRAINT profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id)
);
CREATE TABLE public.role_groups (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  description text,
  color text DEFAULT '#3B82F6'::text,
  icon text DEFAULT 'Users'::text,
  is_system boolean DEFAULT false,
  created_by uuid,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT role_groups_pkey PRIMARY KEY (id),
  CONSTRAINT role_groups_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id)
);
CREATE TABLE public.role_permissions (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  role_id uuid,
  permission_id uuid,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT role_permissions_pkey PRIMARY KEY (id),
  CONSTRAINT role_permissions_role_id_fkey FOREIGN KEY (role_id) REFERENCES public.roles(id),
  CONSTRAINT role_permissions_permission_id_fkey FOREIGN KEY (permission_id) REFERENCES public.permissions(id)
);
CREATE TABLE public.role_templates (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  template_data jsonb NOT NULL,
  role_group_id uuid,
  is_public boolean DEFAULT false,
  created_by uuid,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT role_templates_pkey PRIMARY KEY (id),
  CONSTRAINT role_templates_role_group_id_fkey FOREIGN KEY (role_group_id) REFERENCES public.role_groups(id),
  CONSTRAINT role_templates_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id)
);
CREATE TABLE public.roles (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  description text,
  is_active boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  permissions jsonb DEFAULT '{}'::jsonb,
  role_code text,
  role_name text,
  role_group_id uuid,
  sort_order integer DEFAULT 0,
  color text DEFAULT '#6B7280'::text,
  CONSTRAINT roles_pkey PRIMARY KEY (id),
  CONSTRAINT roles_role_group_id_fkey FOREIGN KEY (role_group_id) REFERENCES public.role_groups(id)
);
CREATE TABLE public.security_audit (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  event_type text NOT NULL,
  description text NOT NULL,
  user_id uuid,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT security_audit_pkey PRIMARY KEY (id),
  CONSTRAINT security_audit_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id)
);
CREATE TABLE public.security_audit_logs (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  event_type text NOT NULL,
  table_name text NOT NULL,
  user_id uuid,
  event_details jsonb DEFAULT '{}'::jsonb,
  ip_address inet DEFAULT inet_client_addr(),
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT security_audit_logs_pkey PRIMARY KEY (id)
);
CREATE TABLE public.security_logs (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  event_type text NOT NULL,
  user_id uuid,
  event_data jsonb DEFAULT '{}'::jsonb,
  ip_address inet DEFAULT inet_client_addr(),
  user_agent text DEFAULT ((current_setting('request.headers'::text, true))::json ->> 'user-agent'::text),
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT security_logs_pkey PRIMARY KEY (id),
  CONSTRAINT security_logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id)
);
CREATE TABLE public.sharelink_batch_jobs (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid,
  job_title text NOT NULL,
  urls ARRAY NOT NULL,
  total_urls integer NOT NULL,
  processed_urls integer DEFAULT 0,
  successful_urls integer DEFAULT 0,
  status text DEFAULT 'pending'::text,
  knowledge_file_url text,
  error_details jsonb,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  completed_at timestamp with time zone,
  CONSTRAINT sharelink_batch_jobs_pkey PRIMARY KEY (id),
  CONSTRAINT sharelink_batch_jobs_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id)
);
CREATE TABLE public.sharelink_cache (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  url_hash text NOT NULL UNIQUE,
  source_url text NOT NULL,
  extracted_content jsonb,
  extraction_method text,
  expires_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT sharelink_cache_pkey PRIMARY KEY (id)
);
CREATE TABLE public.sharelink_documents (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid,
  source_url text NOT NULL,
  source_platform text NOT NULL,
  title text,
  content_summary text,
  word_count integer DEFAULT 0,
  generated_formats ARRAY,
  file_urls jsonb,
  metadata jsonb,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT sharelink_documents_pkey PRIMARY KEY (id),
  CONSTRAINT sharelink_documents_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id)
);
CREATE TABLE public.user_roles (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  role_code text NOT NULL,
  role_group_id uuid,
  is_primary boolean DEFAULT false,
  granted_by uuid,
  granted_at timestamp with time zone DEFAULT now(),
  expires_at timestamp with time zone,
  is_active boolean DEFAULT true,
  notes text,
  CONSTRAINT user_roles_pkey PRIMARY KEY (id),
  CONSTRAINT fk_user_roles_user FOREIGN KEY (user_id) REFERENCES auth.users(id),
  CONSTRAINT fk_user_roles_role FOREIGN KEY (role_code) REFERENCES public.roles(code),
  CONSTRAINT fk_user_roles_group FOREIGN KEY (role_group_id) REFERENCES public.role_groups(id),
  CONSTRAINT fk_user_roles_granted_by FOREIGN KEY (granted_by) REFERENCES auth.users(id)
);
CREATE TABLE public.vote_acts (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  category text,
  performer text,
  performance_order integer DEFAULT 1,
  CONSTRAINT vote_acts_pkey PRIMARY KEY (id)
);
CREATE TABLE public.vote_detailed_scores (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  judge_id uuid,
  act_id uuid,
  criteria_id uuid,
  score numeric NOT NULL,
  notes text,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT vote_detailed_scores_pkey PRIMARY KEY (id),
  CONSTRAINT vote_detailed_scores_judge_id_fkey FOREIGN KEY (judge_id) REFERENCES public.vote_judges(id),
  CONSTRAINT vote_detailed_scores_act_id_fkey FOREIGN KEY (act_id) REFERENCES public.vote_acts(id),
  CONSTRAINT vote_detailed_scores_criteria_id_fkey FOREIGN KEY (criteria_id) REFERENCES public.vote_scoring_criteria(id)
);
CREATE TABLE public.vote_judge_tokens (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  judge_id uuid,
  token text DEFAULT (gen_random_uuid())::text UNIQUE,
  expires_at timestamp with time zone,
  used_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT vote_judge_tokens_pkey PRIMARY KEY (id),
  CONSTRAINT vote_judge_tokens_judge_id_fkey FOREIGN KEY (judge_id) REFERENCES public.vote_judges(id)
);
CREATE TABLE public.vote_judges (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text,
  phone text,
  title text,
  organization text,
  genlink text UNIQUE,
  notes text,
  profile_id uuid,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT vote_judges_pkey PRIMARY KEY (id),
  CONSTRAINT vote_judges_profile_id_fkey FOREIGN KEY (profile_id) REFERENCES public.profiles(id)
);
CREATE TABLE public.vote_scores (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  judge_id uuid,
  act_id uuid,
  score numeric NOT NULL,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT vote_scores_pkey PRIMARY KEY (id),
  CONSTRAINT vote_scores_judge_id_fkey FOREIGN KEY (judge_id) REFERENCES public.vote_judges(id),
  CONSTRAINT vote_scores_act_id_fkey FOREIGN KEY (act_id) REFERENCES public.vote_acts(id)
);
CREATE TABLE public.vote_scoring_criteria (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  min_score integer DEFAULT 0,
  max_score integer DEFAULT 20,
  weight numeric DEFAULT 1.0,
  display_order integer DEFAULT 0,
  is_active boolean DEFAULT true,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT vote_scoring_criteria_pkey PRIMARY KEY (id)
);
CREATE TABLE public.vote_settings (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  key text NOT NULL UNIQUE,
  value jsonb DEFAULT '{}'::jsonb,
  description text,
  is_active boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT vote_settings_pkey PRIMARY KEY (id)
);
CREATE TABLE public.vote_survey_responses (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  act_id uuid,
  payload jsonb NOT NULL,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT vote_survey_responses_pkey PRIMARY KEY (id),
  CONSTRAINT vote_survey_responses_act_id_fkey FOREIGN KEY (act_id) REFERENCES public.vote_acts(id)
);
CREATE TABLE public.vote_system_settings (
  id text NOT NULL DEFAULT 'default'::text,
  contest_name text NOT NULL DEFAULT 'Cuộc thi tài năng'::text,
  contest_description text,
  contest_start_date timestamp with time zone,
  contest_end_date timestamp with time zone,
  scoring_deadline timestamp with time zone,
  allow_judge_comments boolean NOT NULL DEFAULT true,
  show_partial_results boolean NOT NULL DEFAULT false,
  require_all_criteria boolean NOT NULL DEFAULT true,
  auto_send_reminders boolean NOT NULL DEFAULT true,
  reminder_frequency_hours integer NOT NULL DEFAULT 24 CHECK (reminder_frequency_hours > 0 AND reminder_frequency_hours <= 168),
  max_score_per_criteria integer NOT NULL DEFAULT 20 CHECK (max_score_per_criteria > 0 AND max_score_per_criteria <= 100),
  email_notifications_enabled boolean NOT NULL DEFAULT true,
  public_results_enabled boolean NOT NULL DEFAULT true,
  judge_can_edit_scores boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  max_acts_per_judge integer DEFAULT 10,
  scoring_criteria jsonb DEFAULT '{"creativity": 30, "stage_presence": 30, "technical_skill": 40}'::jsonb,
  CONSTRAINT vote_system_settings_pkey PRIMARY KEY (id)
);
CREATE TABLE public.vote_votes (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  act_id uuid,
  value integer DEFAULT 1,
  metadata jsonb,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT vote_votes_pkey PRIMARY KEY (id),
  CONSTRAINT vote_votes_act_id_fkey FOREIGN KEY (act_id) REFERENCES public.vote_acts(id)
);
CREATE TABLE public.webhook_queue (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  table_name text,
  operation character varying NOT NULL CHECK (operation::text = ANY (ARRAY['INSERT'::character varying, 'UPDATE'::character varying, 'DELETE'::character varying, 'SEND_EMAIL'::character varying, 'SEND_ACTIVATION_EMAIL'::character varying, 'SEND_PASSWORD_RESET'::character varying, 'SEND_FORGOT_PASSWORD'::character varying, 'SEND_PASSWORD'::character varying, 'SEND_WELCOME'::character varying, 'MIGRATION_LOG'::character varying]::text[])),
  payload jsonb,
  created_at timestamp with time zone DEFAULT now(),
  processed boolean,
  processed_at timestamp with time zone,
  attempts integer DEFAULT 0,
  max_attempts integer DEFAULT 3,
  error_message text,
  data jsonb DEFAULT '{}'::jsonb,
  CONSTRAINT webhook_queue_pkey PRIMARY KEY (id)
);