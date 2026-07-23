/**
 * Contract Types - Comprehensive interface matching database schema
 * Table: public.contracts
 */

export type ContractType =
  | "PURCHASE"
  | "SERVICE"
  | "MAINTENANCE"
  | "LEASE"
  | "SUPPORT"
  | "HOSTING"
  | "DOMAIN"
  | "OTHER";

export type ContractStatus =
  | "DRAFT"
  | "ACTIVE"
  | "EXPIRED"
  | "CANCELLED"
  | "COMPLETED"
  | "PENDING_RENEWAL";

export type PaymentSchedule =
  | "MONTHLY"
  | "QUARTERLY"
  | "YEARLY"
  | "ONE_TIME"
  | "OTHER";

export type AlertStatus = "NONE" | "WARNING" | "CRITICAL" | "EXPIRED";

export type ApprovalStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "NOT_REQUIRED";

/**
 * Full Contract interface matching database schema
 */
export interface Contract {
  // Primary Fields
  id: string;
  contract_number: string;
  contract_title: string;
  description?: string;

  // Contract Details
  contract_type: ContractType;
  counterparty_name: string;
  counterparty_contact?: string;
  department: string;
  location?: string;
  status: ContractStatus;

  // Financial
  contract_value?: number;
  currency?: string;
  payment_terms?: string;
  payment_schedule?: PaymentSchedule;

  // Dates & Renewal
  start_date?: string;
  end_date?: string;
  auto_renewal?: boolean;
  renewal_period?: number; // months
  renewal_notice_days?: number;
  days_until_expiry?: number;

  // Admin Access (Software/Services)
  admin_url?: string;
  admin_username?: string;
  admin_password?: string;

  // FTP Access
  ftp_url?: string;
  ftp_username?: string;
  ftp_password?: string;

  // Network/Domain Configuration
  ip_addresses?: string[];
  dns_config?: string;
  nameservers?: string[];
  dns_servers?: string[];

  // Domain Specific
  domain_registrar?: string;
  ssl_certificate_expiry?: string;

  // WiFi/Network (for network service contracts)
  wifi_ssid?: string;
  wifi_password?: string;
  router_model?: string;
  router_admin_url?: string;
  assigned_user?: string;
  recovery_email?: string;
  registered_phone?: string;

  // Software License Specific
  module_permissions?: Record<string, any>;
  concurrent_users_limit?: number;
  license_seats?: number;

  // Related Data
  terms_conditions?: string;
  related_assets?: string[]; // Asset codes
  attachment_urls?: string[];
  notes?: string;

  // Alerts & Notifications
  alert_status?: AlertStatus;
  last_alert_sent_at?: string;
  next_alert_date?: string;

  // Notification Configuration
  notification_enabled?: boolean;
  notification_recipients?: string[];
  cc_recipients?: string[];
  escalation_recipients?: string[];
  notify_before_days?: number;
  notification_frequency?: string;
  last_notification_sent_at?: string;
  notification_count?: number;

  // Email Template
  email_template_id?: string;
  custom_notification_message?: string;
  notification_subject_template?: string;
  include_contract_summary?: boolean;
  include_financial_details?: boolean;
  include_contact_info?: boolean;
  include_renewal_instructions?: string;
  notification_attachment_urls?: string[];
  auto_attach_signed_contract?: boolean;
  auto_attach_latest_invoice?: boolean;

  // Ownership & Contacts
  contract_owner?: string; // UUID
  contract_owner_email?: string;
  contract_owner_name?: string;
  primary_contact_person?: string;
  primary_contact_email?: string;
  primary_contact_phone?: string;
  department_manager?: string; // UUID
  department_manager_email?: string;

  // Renewal & Approval
  renewal_approver?: string; // UUID
  renewal_approver_email?: string;
  requires_approval?: boolean;
  approval_status?: ApprovalStatus;
  renewal_form_url?: string;
  vendor_portal_url?: string;
  approval_link_template?: string;

  // Metadata
  created_at: string;
  updated_at: string;
  created_by?: string; // UUID
  updated_by?: string; // UUID
}

/**
 * Contract Form Data (for create/update)
 */
export type ContractFormData = Omit<
  Contract,
  | "id"
  | "created_at"
  | "updated_at"
  | "created_by"
  | "updated_by"
  | "days_until_expiry"
>;

/**
 * Minimal Contract for listings
 */
export interface ContractListItem {
  id: string;
  contract_number: string;
  contract_title: string;
  contract_type: ContractType;
  counterparty_name: string;
  status: ContractStatus;
  contract_value?: number;
  currency?: string;
  start_date?: string;
  end_date?: string;
  days_until_expiry?: number;
  alert_status?: AlertStatus;
}

/**
 * Contract Statistics
 */
export interface ContractStats {
  total: number;
  active: number;
  expired: number;
  pending_renewal: number;
  total_value: number;
  by_type: Record<ContractType, number>;
  by_status: Record<ContractStatus, number>;
  expiring_soon: number; // within 30 days
}

/**
 * Contract Import/Export Row
 */
export interface ContractCSVRow {
  "Mã hợp đồng": string;
  "Tên hợp đồng": string;
  "Loại hợp đồng": string;
  "Đối tác": string;
  "Liên hệ": string;
  "Bộ phận": string;
  "Trạng thái": string;
  "Giá trị": number | string;
  "Tiền tệ": string;
  "Ngày bắt đầu": string;
  "Ngày kết thúc": string;
  "Lịch thanh toán": string;
  "Tự động gia hạn": string;
  "Admin URL": string;
  "Admin Username": string;
  "Ghi chú": string;
}
