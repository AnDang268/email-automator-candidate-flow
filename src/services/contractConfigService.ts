/**
 * Contract Configuration Service
 * Manages all dynamic configurations for contract system
 */

import { supabase } from "@/integrations/supabase/client";

export interface ContractTypeOption {
  value: string;
  label: string;
  icon: string;
  color: string;
  active: boolean;
  sort_order: number;
}

export interface StatusOption {
  value: string;
  label: string;
  color: string;
  icon: string;
  active: boolean;
  sort_order: number;
}

export interface PaymentScheduleOption {
  value: string;
  label: string;
  icon: string;
  active: boolean;
  sort_order: number;
}

export interface DepartmentOption {
  code: string;
  name: string;
  manager_email: string;
  active: boolean;
  sort_order: number;
}

export interface AlertRule {
  id: string;
  name: string;
  days_before_expiry: number;
  alert_type: "EMAIL" | "NOTIFICATION" | "CALENDAR" | "ALL";
  recipient_types: string[]; // ['PIC', 'MANAGER', 'FINANCE', 'LEGAL']
  email_template_id?: string;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface EmailNotificationConfig {
  id: string;
  type:
    | "CONTRACT_EXPIRY"
    | "RENEWAL_REMINDER"
    | "PAYMENT_DUE"
    | "STATUS_CHANGE";
  subject_template: string;
  body_template: string;
  sender_email: string;
  sender_name: string;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CalendarConfig {
  id: string;
  provider: "GOOGLE" | "OUTLOOK" | "ICAL";
  api_key?: string;
  client_id?: string;
  client_secret?: string;
  calendar_id?: string;
  timezone: string;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface GoogleSheetsConfig {
  id: string;
  name: string;
  spreadsheet_url: string;
  sheet_name: string;
  range: string;
  sync_direction: "IMPORT" | "EXPORT" | "BIDIRECTIONAL";
  auto_sync: boolean;
  sync_frequency: "MANUAL" | "DAILY" | "WEEKLY" | "MONTHLY";
  last_sync_at?: string;
  field_mapping: Record<string, string>;
  active: boolean;
  created_at: string;
  updated_at: string;
}

class ContractConfigService {
  // ============= CONTRACT TYPES =============
  static async getContractTypes(): Promise<ContractTypeOption[]> {
    try {
      const { data, error } = await supabase
        .from("app_categories")
        .select("*")
        .eq("type", "CONTRACT")
        .eq("active", true)
        .order("sort_order", { ascending: true });

      if (error) throw error;

      if (data) {
        return data.map((item: any) => ({
          value: item.code,
          label: item.name,
          icon: item.icon || "📄",
          color: item.color || "bg-gray-100 text-gray-800",
          active: item.active,
          sort_order: item.sort_order,
        }));
      }

      return this.getDefaultContractTypes();
    } catch (error) {
      console.warn("Using default contract types:", error);
      return this.getDefaultContractTypes();
    }
  }

  static async saveContractTypes(types: ContractTypeOption[]): Promise<void> {
    const { error } = await supabase
      .from("contract_types")
      .upsert(types, { onConflict: "value" });

    if (error) throw error;
  }

  private static getDefaultContractTypes(): ContractTypeOption[] {
    return [
      {
        value: "PURCHASE",
        label: "Mua sắm",
        icon: "🛒",
        color: "bg-blue-100 text-blue-800",
        active: true,
        sort_order: 1,
      },
      {
        value: "SERVICE",
        label: "Dịch vụ",
        icon: "🔧",
        color: "bg-green-100 text-green-800",
        active: true,
        sort_order: 2,
      },
      {
        value: "MAINTENANCE",
        label: "Bảo trì",
        icon: "⚡",
        color: "bg-yellow-100 text-yellow-800",
        active: true,
        sort_order: 3,
      },
      {
        value: "LEASE",
        label: "Thuê",
        icon: "🏠",
        color: "bg-purple-100 text-purple-800",
        active: true,
        sort_order: 4,
      },
      {
        value: "SUPPORT",
        label: "Hỗ trợ",
        icon: "🎧",
        color: "bg-indigo-100 text-indigo-800",
        active: true,
        sort_order: 5,
      },
      {
        value: "OTHER",
        label: "Khác",
        icon: "📁",
        color: "bg-gray-100 text-gray-800",
        active: true,
        sort_order: 6,
      },
    ];
  }

  // ============= STATUS OPTIONS =============
  static async getStatusOptions(): Promise<StatusOption[]> {
    try {
      const { data, error } = await supabase
        .from("contract_statuses")
        .select("*")
        .eq("active", true)
        .order("sort_order", { ascending: true });

      if (error) throw error;

      return data || this.getDefaultStatusOptions();
    } catch (error) {
      console.warn("Using default status options:", error);
      return this.getDefaultStatusOptions();
    }
  }

  static async saveStatusOptions(statuses: StatusOption[]): Promise<void> {
    const { error } = await supabase
      .from("contract_statuses")
      .upsert(statuses, { onConflict: "value" });

    if (error) throw error;
  }

  private static getDefaultStatusOptions(): StatusOption[] {
    return [
      {
        value: "DRAFT",
        label: "Nháp",
        color: "bg-gray-100 text-gray-800",
        icon: "📝",
        active: true,
        sort_order: 1,
      },
      {
        value: "ACTIVE",
        label: "Đang hiệu lực",
        color: "bg-green-100 text-green-800",
        icon: "✅",
        active: true,
        sort_order: 2,
      },
      {
        value: "EXPIRED",
        label: "Hết hạn",
        color: "bg-red-100 text-red-800",
        icon: "⏰",
        active: true,
        sort_order: 3,
      },
      {
        value: "CANCELLED",
        label: "Đã hủy",
        color: "bg-red-100 text-red-800",
        icon: "❌",
        active: true,
        sort_order: 4,
      },
      {
        value: "COMPLETED",
        label: "Hoàn thành",
        color: "bg-blue-100 text-blue-800",
        icon: "🎯",
        active: true,
        sort_order: 5,
      },
    ];
  }

  // ============= DEPARTMENTS =============
  static async getDepartments(): Promise<DepartmentOption[]> {
    try {
      const { data, error } = await supabase
        .from("departments")
        .select("*")
        .eq("active", true)
        .order("sort_order", { ascending: true });

      if (error) throw error;

      return data || this.getDefaultDepartments();
    } catch (error) {
      console.warn("Using default departments:", error);
      return this.getDefaultDepartments();
    }
  }

  static async saveDepartments(departments: DepartmentOption[]): Promise<void> {
    const { error } = await supabase
      .from("departments")
      .upsert(departments, { onConflict: "code" });

    if (error) throw error;
  }

  private static getDefaultDepartments(): DepartmentOption[] {
    return [
      {
        code: "IT",
        name: "Information Technology",
        manager_email: "it.manager@company.com",
        active: true,
        sort_order: 1,
      },
      {
        code: "HR",
        name: "Human Resources",
        manager_email: "hr.manager@company.com",
        active: true,
        sort_order: 2,
      },
      {
        code: "SALES",
        name: "Sales",
        manager_email: "sales.manager@company.com",
        active: true,
        sort_order: 3,
      },
      {
        code: "MARKETING",
        name: "Marketing",
        manager_email: "marketing.manager@company.com",
        active: true,
        sort_order: 4,
      },
      {
        code: "OPERATIONS",
        name: "Operations",
        manager_email: "ops.manager@company.com",
        active: true,
        sort_order: 5,
      },
      {
        code: "FINANCE",
        name: "Finance",
        manager_email: "finance.manager@company.com",
        active: true,
        sort_order: 6,
      },
      {
        code: "LEGAL",
        name: "Legal",
        manager_email: "legal.manager@company.com",
        active: true,
        sort_order: 7,
      },
      {
        code: "ADMIN",
        name: "Administration",
        manager_email: "admin.manager@company.com",
        active: true,
        sort_order: 8,
      },
      {
        code: "PROCUREMENT",
        name: "Procurement",
        manager_email: "procurement.manager@company.com",
        active: true,
        sort_order: 9,
      },
    ];
  }

  // ============= ALERT RULES =============
  static async getAlertRules(): Promise<AlertRule[]> {
    try {
      const { data, error } = await supabase
        .from("contract_alert_rules")
        .select("*")
        .eq("active", true)
        .order("days_before_expiry", { ascending: false });

      if (error) throw error;

      return data || this.getDefaultAlertRules();
    } catch (error) {
      console.warn("Using default alert rules:", error);
      return this.getDefaultAlertRules();
    }
  }

  static async saveAlertRule(
    rule: Omit<AlertRule, "id" | "created_at" | "updated_at">,
  ): Promise<AlertRule> {
    const { data, error } = await supabase
      .from("contract_alert_rules")
      .insert({
        ...rule,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  static async updateAlertRule(
    id: string,
    updates: Partial<AlertRule>,
  ): Promise<void> {
    const { error } = await supabase
      .from("contract_alert_rules")
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id);

    if (error) throw error;
  }

  private static getDefaultAlertRules(): AlertRule[] {
    return [
      {
        id: "default-90",
        name: "Cảnh báo sớm (90 ngày)",
        days_before_expiry: 90,
        alert_type: "EMAIL",
        recipient_types: ["PIC", "MANAGER"],
        active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      {
        id: "default-30",
        name: "Cảnh báo trung bình (30 ngày)",
        days_before_expiry: 30,
        alert_type: "ALL",
        recipient_types: ["PIC", "MANAGER", "FINANCE"],
        active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      {
        id: "default-7",
        name: "Cảnh báo khẩn cấp (7 ngày)",
        days_before_expiry: 7,
        alert_type: "ALL",
        recipient_types: ["PIC", "MANAGER", "FINANCE", "LEGAL"],
        active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    ];
  }

  // ============= EMAIL CONFIGURATIONS =============
  static async getEmailConfigs(): Promise<EmailNotificationConfig[]> {
    try {
      const { data, error } = await supabase
        .from("email_notification_configs")
        .select("*")
        .eq("active", true);

      if (error) throw error;

      return data || this.getDefaultEmailConfigs();
    } catch (error) {
      console.warn("Using default email configs:", error);
      return this.getDefaultEmailConfigs();
    }
  }

  static async saveEmailConfig(
    config: Omit<EmailNotificationConfig, "id" | "created_at" | "updated_at">,
  ): Promise<EmailNotificationConfig> {
    const { data, error } = await supabase
      .from("email_notification_configs")
      .insert({
        ...config,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  private static getDefaultEmailConfigs(): EmailNotificationConfig[] {
    return [
      {
        id: "default-expiry",
        type: "CONTRACT_EXPIRY",
        subject_template: "🚨 Hợp đồng sắp hết hạn: {{contract_title}}",
        body_template: `
Kính gửi {{recipient_name}},

Hợp đồng sau đây sắp hết hạn và cần được xem xét gia hạn:

📋 **Thông tin hợp đồng:**
- Số hợp đồng: {{contract_number}}
- Tiêu đề: {{contract_title}}
- Đối tác: {{counterparty_name}}
- Ngày hết hạn: {{end_date}}
- Số ngày còn lại: {{days_remaining}}

⚡ **Hành động cần thiết:**
- Liên hệ đối tác để thương thảo gia hạn
- Chuẩn bị tài liệu cần thiết
- Đánh giá hiệu quả hợp đồng hiện tại

Vui lòng xử lý trong thời gian sớm nhất.

Trân trọng,
Hệ thống quản lý hợp đồng
        `,
        sender_email: "contract.system@company.com",
        sender_name: "Hệ thống Quản lý Hợp đồng",
        active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    ];
  }

  // ============= GOOGLE SHEETS CONFIGS =============
  static async getGoogleSheetsConfigs(): Promise<GoogleSheetsConfig[]> {
    try {
      const { data, error } = await supabase
        .from("google_sheets_configs")
        .select("*")
        .eq("active", true);

      if (error) throw error;

      return data || [];
    } catch (error) {
      console.warn("Error loading Google Sheets configs:", error);
      return [];
    }
  }

  static async saveGoogleSheetsConfig(
    config: Omit<GoogleSheetsConfig, "id" | "created_at" | "updated_at">,
  ): Promise<GoogleSheetsConfig> {
    const { data, error } = await supabase
      .from("google_sheets_configs")
      .insert({
        ...config,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  // ============= CALENDAR CONFIGS =============
  static async getCalendarConfigs(): Promise<CalendarConfig[]> {
    try {
      const { data, error } = await supabase
        .from("calendar_configs")
        .select("*")
        .eq("active", true);

      if (error) throw error;

      return data || [];
    } catch (error) {
      console.warn("Error loading calendar configs:", error);
      return [];
    }
  }

  static async saveCalendarConfig(
    config: Omit<CalendarConfig, "id" | "created_at" | "updated_at">,
  ): Promise<CalendarConfig> {
    const { data, error } = await supabase
      .from("calendar_configs")
      .insert({
        ...config,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  // ============= PAYMENT SCHEDULE OPTIONS =============
  static async getPaymentScheduleOptions(): Promise<PaymentScheduleOption[]> {
    try {
      const { data, error } = await supabase
        .from("payment_schedules")
        .select("*")
        .eq("active", true)
        .order("sort_order", { ascending: true });

      if (error) throw error;

      return data || this.getDefaultPaymentScheduleOptions();
    } catch (error) {
      console.warn("Using default payment schedule options:", error);
      return this.getDefaultPaymentScheduleOptions();
    }
  }

  private static getDefaultPaymentScheduleOptions(): PaymentScheduleOption[] {
    return [
      {
        value: "MONTHLY",
        label: "Hàng tháng",
        icon: "📅",
        active: true,
        sort_order: 1,
      },
      {
        value: "QUARTERLY",
        label: "Hàng quý",
        icon: "📊",
        active: true,
        sort_order: 2,
      },
      {
        value: "YEARLY",
        label: "Hàng năm",
        icon: "🗓️",
        active: true,
        sort_order: 3,
      },
      {
        value: "ONE_TIME",
        label: "Một lần",
        icon: "💰",
        active: true,
        sort_order: 4,
      },
      {
        value: "OTHER",
        label: "Khác",
        icon: "🔄",
        active: true,
        sort_order: 5,
      },
    ];
  }

  // ============= CURRENCIES =============
  static async getCurrencies(): Promise<
    { code: string; name: string; symbol: string }[]
  > {
    try {
      const { data, error } = await supabase
        .from("currencies")
        .select("code, name, symbol")
        .eq("active", true)
        .order("sort_order", { ascending: true });

      if (error) throw error;

      return data || this.getDefaultCurrencies();
    } catch (error) {
      console.warn("Using default currencies:", error);
      return this.getDefaultCurrencies();
    }
  }

  private static getDefaultCurrencies(): {
    code: string;
    name: string;
    symbol: string;
  }[] {
    return [
      { code: "VND", name: "Vietnamese Dong", symbol: "₫" },
      { code: "USD", name: "US Dollar", symbol: "$" },
      { code: "EUR", name: "Euro", symbol: "€" },
    ];
  }
}

export default ContractConfigService;
