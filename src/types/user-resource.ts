export type UserResourceType =
  | "HARDWARE_DEVICE"
  | "EMAIL_ACCOUNT"
  | "SYSTEM_ACCESS"
  | "SOFTWARE_LICENSE"
  | "VPN_ACCESS"
  | "CLOUD_SERVICE"
  | "DATABASE_ACCESS"
  | "APPLICATION_ACCESS"
  | "OTHER";

export type UserResourceStatus =
  | "ACTIVE"
  | "INACTIVE"
  | "EXPIRED"
  | "REVOKED"
  | "PENDING";

export type HandoverStatus = "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED" | "NA";

export interface UserResource {
  id: string;
  user_id?: string;
  employee_id?: string;

  // Linked resources
  related_asset_id?: string | null;
  related_asset_ids?: string[];
  related_network_device_id?: string | null;
  related_contract_id?: string | null;

  resource_type: UserResourceType | string;
  resource_name: string;
  resource_description?: string;
  username?: string;
  password?: string;
  sub_modules?: string;
  access_url?: string;
  license_key?: string;
  allocated_date?: string;
  expiry_date?: string;
  status: UserResourceStatus | string;
  handover_status: HandoverStatus | string;
  handover_to_user_id?: string | null;
  handover_date?: string;
  handover_notes?: string;
  alert_status?: string;
  days_until_expiry?: number;
  notes?: string;
  created_at: string;
  updated_at: string;
  device_serial?: string;
  recall_date?: string;
  recall_reason?: string;

  // Joined data
  profiles?: {
    full_name?: string;
    email?: string;
    department?: string;
    position?: string;
    employee_code?: string;
  };

  // Additional fields found in components
  batch_id?: string;
  assigned_at?: string;
  it_name?: string;
  it_dept?: string;
  it_user_id?: string;
  sender_name?: string;
  sender_dept?: string;
  sender_user_id?: string;
  details?: Record<string, any>;
  quantity?: number;
  next_billing_date?: string;
  registered_email?: string;
  monthly_cost?: number;

  // New schema fields
  mfa_enabled?: boolean;
  mfa_method?: string;
  recovery_contact?: string;
  physical_location?: string;
  os_environment?: string;
  software_version?: string;
  installation_date?: string;
  it_support_contact?: string;
  documentation_url?: string;
  backup_contact?: string;
  billing_cycle?: string;
  purchase_price?: number;
  software_license_id?: string;
  credential_vault_id?: string;
  invoice_ref?: string;
  vendor_name?: string;
  receiver_confirmed?: boolean;
  installed_on_asset?: string;
  budget_item_id?: string;
  currency?: string;
  unit_monthly_cost?: number;
}
