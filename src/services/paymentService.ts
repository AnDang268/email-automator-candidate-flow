/**
 * Payment Service
 * Handles payment tracking for assets, network devices, and contracts
 */

import { supabase } from "@/integrations/supabase/client";

export interface PaymentData {
  // Linking (one of these must be provided)
  asset_id?: string;
  network_device_id?: string;
  contract_id?: string;

  // Payment info
  payment_type:
    | "SUBSCRIPTION"
    | "PURCHASE"
    | "MAINTENANCE"
    | "LICENSE_FEE"
    | "SERVICE_FEE"
    | "OTHER";
  amount: number;
  currency: "VND" | "USD";

  // Vendor info
  vendor_name: string;
  invoice_number?: string;

  // Dates
  payment_date?: string;
  due_date?: string;

  // Status
  payment_status?: "PENDING" | "PAID" | "OVERDUE" | "CANCELLED";
  payment_method?: string;

  // Notes
  description?: string;
  notes?: string;
}

export interface PaymentRecord extends PaymentData {
  id: string;
  amount_vnd?: number;
  days_until_due?: number;
  created_at: string;
  updated_at: string;
}

export interface PaymentSummary {
  total_payments: number;
  total_amount_vnd: number;
  pending_amount: number;
  overdue_amount: number;
  paid_amount: number;
  by_type: {
    [key: string]: {
      count: number;
      total_amount: number;
    };
  };
}

export class PaymentService {
  /**
   * Create a new payment record
   */
  async createPayment(
    data: PaymentData,
  ): Promise<{ success: boolean; error?: string; payment_id?: string }> {
    try {
      // Validate
      const validation = this.validatePaymentData(data);
      if (!validation.isValid) {
        return {
          success: false,
          error: validation.errors.join(", "),
        };
      }

      // Prepare data
      const paymentData = this.preparePaymentData(data);

      // Insert
      const { data: inserted, error } = await supabase
        .from("asset_payments")
        .insert([paymentData])
        .select("id")
        .single();

      if (error) {
        console.error("Payment insert error:", error);
        return {
          success: false,
          error: error.message,
        };
      }

      return {
        success: true,
        payment_id: inserted.id,
      };
    } catch (error: any) {
      console.error("Payment service error:", error);
      return {
        success: false,
        error: error.message || "Unknown error",
      };
    }
  }

  /**
   * Update payment record
   */
  async updatePayment(
    paymentId: string,
    updates: Partial<PaymentData>,
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase
        .from("asset_payments")
        .update(updates)
        .eq("id", paymentId);

      if (error) {
        return {
          success: false,
          error: error.message,
        };
      }

      return { success: true };
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Unknown error",
      };
    }
  }

  /**
   * Mark payment as paid
   */
  async markAsPaid(
    paymentId: string,
    paymentDate: string,
    paymentMethod?: string,
  ): Promise<{ success: boolean; error?: string }> {
    return this.updatePayment(paymentId, {
      payment_status: "PAID",
      payment_date: paymentDate,
      payment_method: paymentMethod,
    });
  }

  /**
   * Get payments for an asset
   */
  async getAssetPayments(assetId: string): Promise<PaymentRecord[]> {
    const { data, error } = await supabase
      .from("asset_payments")
      .select("*")
      .eq("asset_id", assetId)
      .order("due_date", { ascending: false });

    if (error) {
      console.error("Error fetching asset payments:", error);
      return [];
    }

    return data || [];
  }

  /**
   * Get payments for a network device
   */
  async getNetworkDevicePayments(deviceId: string): Promise<PaymentRecord[]> {
    const { data, error } = await supabase
      .from("asset_payments")
      .select("*")
      .eq("network_device_id", deviceId)
      .order("due_date", { ascending: false });

    if (error) {
      console.error("Error fetching network device payments:", error);
      return [];
    }

    return data || [];
  }

  /**
   * Get payments for a contract
   */
  async getContractPayments(contractId: string): Promise<PaymentRecord[]> {
    const { data, error } = await supabase
      .from("asset_payments")
      .select("*")
      .eq("contract_id", contractId)
      .order("due_date", { ascending: false });

    if (error) {
      console.error("Error fetching contract payments:", error);
      return [];
    }

    return data || [];
  }

  /**
   * Get overdue payments
   */
  async getOverduePayments(): Promise<PaymentRecord[]> {
    const { data, error } = await supabase
      .from("asset_payments")
      .select("*")
      .eq("payment_status", "OVERDUE")
      .order("due_date", { ascending: true });

    if (error) {
      console.error("Error fetching overdue payments:", error);
      return [];
    }

    return data || [];
  }

  /**
   * Get upcoming payments (due within N days)
   */
  async getUpcomingPayments(withinDays: number = 30): Promise<PaymentRecord[]> {
    const { data, error } = await supabase
      .from("asset_payments")
      .select("*")
      .eq("payment_status", "PENDING")
      .lte("days_until_due", withinDays)
      .gte("days_until_due", 0)
      .order("due_date", { ascending: true });

    if (error) {
      console.error("Error fetching upcoming payments:", error);
      return [];
    }

    return data || [];
  }

  /**
   * Get payment summary
   */
  async getPaymentSummary(filters?: {
    year?: number;
    month?: number;
    vendor?: string;
  }): Promise<PaymentSummary> {
    let query = supabase.from("asset_payments").select("*");

    // Apply filters
    if (filters?.year) {
      const startDate = `${filters.year}-01-01`;
      const endDate = `${filters.year}-12-31`;
      query = query.gte("payment_date", startDate).lte("payment_date", endDate);
    }

    if (filters?.month && filters?.year) {
      const startDate = `${filters.year}-${String(filters.month).padStart(2, "0")}-01`;
      const endDate = new Date(filters.year, filters.month, 0)
        .toISOString()
        .split("T")[0];
      query = query.gte("payment_date", startDate).lte("payment_date", endDate);
    }

    if (filters?.vendor) {
      query = query.eq("vendor_name", filters.vendor);
    }

    const { data, error } = await query;

    if (error || !data) {
      console.error("Error fetching payment summary:", error);
      return this.getEmptySummary();
    }

    return this.calculateSummary(data);
  }

  /**
   * Create recurring payment schedule
   */
  async createRecurringPayments(params: {
    asset_id?: string;
    network_device_id?: string;
    contract_id?: string;
    payment_type: PaymentData["payment_type"];
    amount: number;
    currency: "VND" | "USD";
    vendor_name: string;
    start_date: string;
    end_date: string;
    frequency: "MONTHLY" | "QUARTERLY" | "YEARLY";
    description?: string;
  }): Promise<{ success: boolean; count: number; error?: string }> {
    try {
      const payments: PaymentData[] = [];
      const startDate = new Date(params.start_date);
      const endDate = new Date(params.end_date);

      let currentDate = new Date(startDate);
      let invoiceCounter = 1;

      while (currentDate <= endDate) {
        const payment: PaymentData = {
          asset_id: params.asset_id,
          network_device_id: params.network_device_id,
          contract_id: params.contract_id,
          payment_type: params.payment_type,
          amount: params.amount,
          currency: params.currency,
          vendor_name: params.vendor_name,
          due_date: currentDate.toISOString().split("T")[0],
          payment_status: "PENDING",
          invoice_number: `INV-${currentDate.getFullYear()}${String(currentDate.getMonth() + 1).padStart(2, "0")}-${String(invoiceCounter).padStart(3, "0")}`,
          description: params.description,
        };

        payments.push(payment);

        // Increment date based on frequency
        if (params.frequency === "MONTHLY") {
          currentDate.setMonth(currentDate.getMonth() + 1);
        } else if (params.frequency === "QUARTERLY") {
          currentDate.setMonth(currentDate.getMonth() + 3);
        } else if (params.frequency === "YEARLY") {
          currentDate.setFullYear(currentDate.getFullYear() + 1);
        }

        invoiceCounter++;
      }

      // Bulk insert
      const preparedPayments = payments.map((p) => this.preparePaymentData(p));

      const { error } = await supabase
        .from("asset_payments")
        .insert(preparedPayments);

      if (error) {
        return {
          success: false,
          count: 0,
          error: error.message,
        };
      }

      return {
        success: true,
        count: payments.length,
      };
    } catch (error: any) {
      return {
        success: false,
        count: 0,
        error: error.message || "Unknown error",
      };
    }
  }

  /**
   * Validate payment data
   */
  private validatePaymentData(data: PaymentData): {
    isValid: boolean;
    errors: string[];
  } {
    const errors: string[] = [];

    // At least one linking field must be provided
    if (!data.asset_id && !data.network_device_id && !data.contract_id) {
      errors.push(
        "Phải có ít nhất một trong: asset_id, network_device_id, hoặc contract_id",
      );
    }

    // Amount must be positive
    if (!data.amount || data.amount <= 0) {
      errors.push("Số tiền phải lớn hơn 0");
    }

    // Vendor name is required
    if (!data.vendor_name || data.vendor_name.trim() === "") {
      errors.push("Tên nhà cung cấp là bắt buộc");
    }

    // Currency must be valid
    if (!["VND", "USD"].includes(data.currency)) {
      errors.push("Loại tiền tệ phải là VND hoặc USD");
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Prepare payment data for insert
   */
  private preparePaymentData(data: PaymentData): any {
    return {
      asset_id: data.asset_id || null,
      network_device_id: data.network_device_id || null,
      contract_id: data.contract_id || null,
      payment_type: data.payment_type,
      amount: data.amount,
      currency: data.currency,
      vendor_name: data.vendor_name.trim(),
      invoice_number: data.invoice_number || null,
      payment_date: data.payment_date || null,
      due_date: data.due_date || null,
      payment_status: data.payment_status || "PENDING",
      payment_method: data.payment_method || null,
      description: data.description || null,
      notes: data.notes || null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
  }

  /**
   * Calculate payment summary
   */
  private calculateSummary(payments: PaymentRecord[]): PaymentSummary {
    const summary: PaymentSummary = {
      total_payments: payments.length,
      total_amount_vnd: 0,
      pending_amount: 0,
      overdue_amount: 0,
      paid_amount: 0,
      by_type: {},
    };

    payments.forEach((payment) => {
      const amountVnd = payment.amount_vnd || payment.amount;

      summary.total_amount_vnd += amountVnd;

      if (payment.payment_status === "PENDING") {
        summary.pending_amount += amountVnd;
      } else if (payment.payment_status === "OVERDUE") {
        summary.overdue_amount += amountVnd;
      } else if (payment.payment_status === "PAID") {
        summary.paid_amount += amountVnd;
      }

      // By type
      if (!summary.by_type[payment.payment_type]) {
        summary.by_type[payment.payment_type] = {
          count: 0,
          total_amount: 0,
        };
      }

      summary.by_type[payment.payment_type].count++;
      summary.by_type[payment.payment_type].total_amount += amountVnd;
    });

    return summary;
  }

  /**
   * Get empty summary
   */
  private getEmptySummary(): PaymentSummary {
    return {
      total_payments: 0,
      total_amount_vnd: 0,
      pending_amount: 0,
      overdue_amount: 0,
      paid_amount: 0,
      by_type: {},
    };
  }

  /**
   * Format currency
   */
  formatCurrency(amount: number, currency: "VND" | "USD" = "VND"): string {
    if (currency === "VND") {
      return new Intl.NumberFormat("vi-VN", {
        style: "currency",
        currency: "VND",
      }).format(amount);
    } else {
      return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
      }).format(amount);
    }
  }
}
