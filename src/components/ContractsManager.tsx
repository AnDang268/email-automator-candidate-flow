/**
 * 📄 Contracts Manager - Complete CRUD Management
 *
 * Full CRUD operations for contract and service management
 */

import { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  HeaderActionButton,
  HeaderActionButtonGroup,
} from "@/components/ui/header-action-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHead,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Plus,
  Edit,
  Trash2,
  Save,
  X,
  FileText,
  RefreshCw,
  Calendar,
  Building,
  Upload,
  Download,
  Printer,
  Check,
  ChevronsUpDown,
} from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { usePermissions } from "@/hooks/usePermissions";
// TEMPORARILY DISABLED: Causing bundling errors
// import { ImportButton, ExportButton } from '@/components/ImportExport';
// import { contractsImportConfig } from '@/config/unifiedImportConfigs';
import { DatabaseSetupService } from "@/services/databaseSetupService";
import { ContractImportService } from "@/services/contractImportService";
import ContractConfigService, {
  ContractTypeOption,
  StatusOption,
  PaymentScheduleOption,
  DepartmentOption,
} from "@/services/contractConfigService";
import { ContractSettingsDialog } from "@/components/ContractSettingsDialog";
import { PaginationControls } from "@/components/ui/pagination-controls";
import { BulkActionToolbar } from "@/components/ui/bulk-action-toolbar";
import { AssetTableHeader } from "@/components/ui/asset-table-header";

// Contract interface following BasicAsset pattern
interface Contract {
  id: string;
  contract_number: string; // Like asset_code
  contract_title: string; // Like asset_name
  description?: string;
  contract_type:
    | "PURCHASE"
    | "SERVICE"
    | "MAINTENANCE"
    | "LEASE"
    | "SUPPORT"
    | "OTHER";
  counterparty_name: string;
  counterparty_contact?: string;
  department: string;
  location?: string; // Following Asset pattern
  status: "DRAFT" | "ACTIVE" | "EXPIRED" | "CANCELLED" | "COMPLETED";
  contract_value?: number;
  currency?: string;
  start_date?: string;
  end_date?: string;
  payment_terms?: string;
  payment_schedule?: "MONTHLY" | "QUARTERLY" | "YEARLY" | "ONE_TIME" | "OTHER";
  auto_renewal?: boolean;
  renewal_period?: number; // months
  terms_conditions?: string;
  related_assets?: string[]; // Asset codes for cross-linking
  attachment_urls?: string[];
  notes?: string; // Following Asset pattern
  budget_item_id?: string;
  created_at: string;
  updated_at: string;
  created_by?: string;
}

type FormData = Omit<
  Contract,
  "id" | "created_at" | "updated_at" | "created_by"
>;

const defaultFormData: FormData = {
  contract_number: "",
  contract_title: "",
  contract_type: "SERVICE",
  counterparty_name: "",
  counterparty_contact: "",
  contract_value: 0,
  currency: "VND",
  start_date: "",
  end_date: "",
  status: "DRAFT",
  department: "IT",
  payment_terms: "",
  payment_schedule: "MONTHLY",
  auto_renewal: false,
  renewal_period: 12,
  description: "",
  terms_conditions: "",
  related_assets: [],
  attachment_urls: [],
  budget_item_id: "",
};

// REMOVED: All hardcoded options - now loaded from database dynamically

export const ContractsManager = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { toast } = useToast();
  const { can } = usePermissions();

  // Contract State
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchParams] = useSearchParams();
  const [searchTerm, setSearchTerm] = useState(() => searchParams.get("search") || "");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingContract, setEditingContract] = useState<Contract | null>(null);
  const [formData, setFormData] = useState<FormData>(defaultFormData);
  const [saving, setSaving] = useState(false);

  // Dynamic Configuration State
  const [contractTypeOptions, setContractTypeOptions] = useState<
    ContractTypeOption[]
  >([]);
  const [statusOptions, setStatusOptions] = useState<StatusOption[]>([]);
  const [paymentScheduleOptions, setPaymentScheduleOptions] = useState<
    PaymentScheduleOption[]
  >([]);
  const [departmentOptions, setDepartmentOptions] = useState<
    DepartmentOption[]
  >([]);
  const [currencyOptions, setCurrencyOptions] = useState<string[]>([]);
  const [configLoading, setConfigLoading] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [budgetItems, setBudgetItems] = useState<any[]>([]);
  const [budgetComboboxOpen, setBudgetComboboxOpen] = useState(false);

  // Import state
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [importStats, setImportStats] = useState<{
    imported: number;
    errors: string[];
    success: boolean;
  } | null>(null);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [totalCount, setTotalCount] = useState(0);
  const totalPages = Math.ceil(totalCount / pageSize);

  // Bulk selection state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showBulkDeleteDialog, setShowBulkDeleteDialog] = useState(false);

  // Load dynamic configurations from database
  const loadConfigurations = useCallback(async () => {
    try {
      setConfigLoading(true);

      // Load all configurations in parallel
      const [
        contractTypes,
        statuses,
        paymentSchedules,
        departments,
        currencies,
      ] = await Promise.all([
        ContractConfigService.getContractTypes(),
        ContractConfigService.getStatusOptions(),
        ContractConfigService.getPaymentScheduleOptions(),
        ContractConfigService.getDepartments(),
        ContractConfigService.getCurrencies(),
      ]);

      setContractTypeOptions(contractTypes);
      setStatusOptions(statuses);
      setPaymentScheduleOptions(paymentSchedules);
      setDepartmentOptions(departments);
      setCurrencyOptions(currencies.map((c) => c.code));

      // Load approved budget items
      try {
        const { data: budgetData } = await supabase
          .from("budget_items")
          .select("id, name, year, category, planned_amount")
          .order("year", { ascending: false })
          .order("name", { ascending: true });
        
        setBudgetItems(budgetData || []);
      } catch (err) {
        console.warn("Failed to load budget items for contract select:", err);
      }

      console.log("📊 Dynamic configurations loaded:", {
        contractTypes: contractTypes.length,
        statuses: statuses.length,
        departments: departments.length,
        currencies: currencies.length,
      });
    } catch (error) {
      console.error("Error loading configurations:", error);
      toast({
        title: t("contracts.configLoadError"),
        description: t("contracts.configLoadErrorDesc"),
        variant: "destructive",
      });

      // Fallback to default options
      setContractTypeOptions([
        {
          value: "SERVICE",
          label: t("contracts.service", "Dịch vụ"),
          icon: "🔧",
          color: "bg-green-100 text-green-800",
          active: true,
          sort_order: 1,
        },
      ]);
      setStatusOptions([
        {
          value: "ACTIVE",
          label: t("contracts.statusActive", "Đang hiệu lực"),
          color: "bg-green-100 text-green-800",
          icon: "✅",
          active: true,
          sort_order: 1,
        },
      ]);
      setPaymentScheduleOptions([
        {
          value: "MONTHLY",
          label: t("contracts.monthly"),
          icon: "📅",
          active: true,
          sort_order: 1,
        },
      ]);
      setDepartmentOptions([
        {
          code: "IT",
          name: "Information Technology",
          manager_email: "",
          active: true,
          sort_order: 1,
        },
      ]);
      setCurrencyOptions(["VND", "USD"]);
    } finally {
      setConfigLoading(false);
    }
  }, [toast]);

  // Load contracts from database with server-side pagination
  const loadContracts = useCallback(async () => {
    try {
      setLoading(true);

      // Calculate pagination range
      const from = (currentPage - 1) * pageSize;
      const to = from + pageSize - 1;

      // Build query with filters
      let query = supabase
        .from("contracts")
        .select("*", { count: "exact" })
        .order("created_at", { ascending: false })
        .range(from, to);

      // Apply status filter
      if (statusFilter && statusFilter !== "all") {
        query = query.eq("status", statusFilter);
      }

      // Apply type filter
      if (typeFilter && typeFilter !== "all") {
        query = query.eq("contract_type", typeFilter);
      }

      // Apply search filter
      if (searchTerm) {
        const safeSearch = searchTerm.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
        query = query.or(
          `contract_title.ilike."%${safeSearch}%",contract_number.ilike."%${safeSearch}%",vendor.ilike."%${safeSearch}%"`,
        );
      }

      const { data, count, error } = await query;

      if (error) {
        // Check if it's a "relation does not exist" error (following BasicAssetsManager pattern)
        if (
          error.message.includes("does not exist") ||
          error.code === "PGRST204"
        ) {
          console.warn(
            "Contracts table does not exist yet. Please run database migrations.",
          );
          toast({
            title: t("contracts.dbNotSetup"),
            description: (
              <div className="space-y-2">
                <p>{t("contracts.dbNotSetupDesc")}</p>
                <button
                  onClick={async () => {
                    try {
                      // Gracefully handle database setup with fallback
                      const result =
                        await DatabaseSetupService.setupRequiredTables();
                      if (result.success) {
                        toast({
                          title: t("contracts.dbSetupSuccess"),
                          description: t("contracts.dbSetupSuccessDesc"),
                        });
                        setTimeout(() => loadContracts(), 1000);
                      } else {
                        toast({
                          title: t("assets.setupDbBtn") + " failed",
                          description: result.errors.join(", "),
                          variant: "destructive",
                        });
                      }
                    } catch (error: any) {
                      console.error("Database setup failed:", error);
                      toast({
                        title: t("assets.dbSetupErrorTitle"),
                        description:
                          error.message || t("assets.dbSetupErrorDesc"),
                        variant: "destructive",
                      });
                    }
                  }}
                  className="bg-blue-600 text-white px-3 py-1 rounded text-sm hover:bg-blue-700"
                >
                  {t("contracts.setupDbBtn")}
                </button>
              </div>
            ),
            variant: "destructive",
          });
          return;
        }

        console.error("Error loading contracts:", error);
        toast({
          title: t("contracts.dataLoadError"),
          description: t("contracts.dbLoadErrorDesc"),
          variant: "destructive",
        });
        return;
      }

      setContracts(data || []);
      setTotalCount(count || 0);
    } catch (error) {
      console.error("Error loading contracts:", error);
      toast({
        title: t("contracts.dataLoadError"),
        description: t("contracts.loadErrorDesc"),
        variant: "destructive",
      });
      setContracts([]);
      setTotalCount(0);
    } finally {
      setLoading(false);
    }
  }, [currentPage, pageSize, statusFilter, typeFilter, searchTerm, toast]);

  useEffect(() => {
    // Load configurations first, then contracts
    const initializeData = async () => {
      await loadConfigurations();
      await loadContracts();
    };

    initializeData();

    const handleBudgetUpdate = () => {
      loadConfigurations();
    };
    window.addEventListener("budget-categories-updated", handleBudgetUpdate);
    return () => {
      window.removeEventListener("budget-categories-updated", handleBudgetUpdate);
    };
  }, [loadConfigurations, loadContracts]);

  // Reset pagination and selection when filters change
  useEffect(() => {
    setCurrentPage(1);
    setSelectedIds(new Set());
  }, [searchTerm, statusFilter, typeFilter]);

  // Bulk selection handlers
  const handleSelectToggle = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const handleSelectAll = () => {
    if (selectedIds.size === contracts.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(contracts.map((c) => c.id)));
    }
  };

  // Bulk delete handler
  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;

    try {
      let successCount = 0;
      let errorCount = 0;

      for (const id of selectedIds) {
        try {
          const { error } = await supabase
            .from("contracts")
            .delete()
            .eq("id", id);

          if (error) throw error;
          successCount++;
        } catch (error) {
          console.error(`Error deleting contract ${id}:`, error);
          errorCount++;
        }
      }

      if (successCount > 0) {
        toast({
          title: t("contracts.deleteSuccess"),
          description:
            t("contracts.deleteSuccessCount", { count: successCount }) +
            (errorCount > 0 ? `, ${errorCount} ${t("common.error")}` : ""),
        });
      }

      if (errorCount > 0 && successCount === 0) {
        toast({
          title: t("contracts.deleteFailed"),
          description: t("contracts.deleteFailedCount", { count: errorCount }),
          variant: "destructive",
        });
      }

      setSelectedIds(new Set());
      setShowBulkDeleteDialog(false);
      await loadContracts();
    } catch (error) {
      console.error("Bulk delete error:", error);
      toast({
        title: t("contracts.bulkDeleteError"),
        description: t("contracts.bulkDeleteErrorDesc"),
        variant: "destructive",
      });
    }
  };

  // Save contract to database
  const saveContract = async (contract: Contract, isUpdate = false) => {
    try {
      if (isUpdate) {
        const { error } = await supabase
          .from("contracts")
          .update({
            ...contract,
            updated_at: new Date().toISOString(),
          })
          .eq("id", contract.id);

        if (error) throw error;
      } else {
        const { error } = await supabase.from("contracts").insert({
          ...contract,
          created_by: user?.id,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        });

        if (error) throw error;
      }

      // Reload contracts from database
      await loadContracts();
    } catch (error) {
      console.error("Error saving contract:", error);
      throw error;
    }
  };

  // Generate contract number
  const generateContractNumber = () => {
    const year = new Date().getFullYear();
    const count = contracts.length + 1;
    return `CT-${year}-${count.toString().padStart(3, "0")}`;
  };

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      setSaving(true);

      const contractData = {
        ...formData,
        contract_number: formData.contract_number || generateContractNumber(),
        contract_value: Number(formData.contract_value) || 0,
        renewal_period: formData.auto_renewal
          ? Number(formData.renewal_period) || 12
          : undefined,
        related_assets: Array.isArray(formData.related_assets)
          ? formData.related_assets
          : formData.related_assets
            ? [formData.related_assets]
            : [],
        budget_item_id: formData.budget_item_id || null,
        updated_at: new Date().toISOString(),
      };

      if (editingContract) {
        // Update existing contract
        const updatedContract = { ...editingContract, ...contractData };
        await saveContract(updatedContract, true);

        toast({
          title: t("contracts.updateSuccess"),
          description: t("contracts.updateSuccessDesc"),
        });
      } else {
        // Create new contract
        const newContract: Contract = {
          ...contractData,
          id: crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(),
          created_by: user.id,
          created_at: new Date().toISOString(),
        };
        await saveContract(newContract, false);

        toast({
          title: t("contracts.createSuccess"),
          description: t("contracts.createSuccessDesc"),
        });
      }

      handleCloseDialog();
    } catch (error) {
      console.error("Error saving contract:", error);
      toast({
        title: t("contracts.saveError"),
        description: t("contracts.saveErrorDesc"),
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  // Handle delete
  const handleDelete = async (contractId: string) => {
    try {
      const { error } = await supabase
        .from("contracts")
        .delete()
        .eq("id", contractId);

      if (error) throw error;

      // Reload contracts from database
      await loadContracts();

      toast({
        title: t("contracts.deleteSuccess"),
        description: t("contracts.deleteSingleSuccessDesc"),
      });
    } catch (error) {
      console.error("Error deleting contract:", error);
      toast({
        title: t("contracts.deleteFailed"),
        description: t("contracts.deleteSingleErrorDesc"),
        variant: "destructive",
      });
    }
  };

  // Handle dialog actions
  const handleOpenDialog = (contract?: Contract) => {
    if (contract) {
      setEditingContract(contract);
      setFormData({
        contract_number: contract.contract_number,
        contract_title: contract.contract_title,
        contract_type: contract.contract_type,
        counterparty_name: contract.counterparty_name,
        counterparty_contact: contract.counterparty_contact,
        contract_value: contract.contract_value,
        currency: contract.currency,
        start_date: contract.start_date,
        end_date: contract.end_date,
        status: contract.status,
        department: contract.department,
        payment_terms: contract.payment_terms,
        payment_schedule: contract.payment_schedule,
        auto_renewal: contract.auto_renewal,
        renewal_period: contract.renewal_period || 12,
        description: contract.description || "",
        terms_conditions: contract.terms_conditions || "",
        related_assets: contract.related_assets || [],
        attachment_urls: contract.attachment_urls || [],
        budget_item_id: contract.budget_item_id || "",
      });
    } else {
      setEditingContract(null);
      setFormData({
        ...defaultFormData,
        contract_number: generateContractNumber(),
      });
    }
    setIsDialogOpen(true);
  };

  // Auto-open edit dialog if URL has ?editId=...
  useEffect(() => {
    const editId = searchParams.get("editId");
    if (editId) {
      const openTarget = async () => {
        const found = contracts.find((c) => c.id === editId);
        if (found) {
          handleOpenDialog(found);
        } else {
          const { data, error } = await supabase
            .from("contracts")
            .select("*")
            .eq("id", editId)
            .maybeSingle();
          if (data && !error) {
            handleOpenDialog(data);
          }
        }
      };
      openTarget();
    }
  }, [searchParams, contracts]);

  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    setEditingContract(null);
    setFormData(defaultFormData);
  };

  // Import handlers
  // Export to CSV
  const handleExportCSV = () => {
    const csvHeaders = [
      "Mã hợp đồng",
      "Tiêu đề",
      "Loại hợp đồng",
      "Đối tác",
      "Giá trị",
      "Tiền tệ",
      "Ngày bắt đầu",
      "Ngày kết thúc",
      "Trạng thái",
      "Bộ phận",
      "Điều khoản thanh toán",
      "Ghi chú",
    ].join(",");

    const csvRows = contracts.map((contract) =>
      [
        contract.contract_number || "",
        `"${contract.contract_title || ""}"`,
        contract.contract_type || "",
        `"${contract.counterparty_name || ""}"`,
        contract.contract_value || 0,
        contract.currency || "VND",
        contract.start_date || "",
        contract.end_date || "",
        contract.status || "",
        contract.department || "",
        `"${contract.payment_terms || ""}"`,
        `"${contract.notes || ""}"`,
      ].join(","),
    );

    const csvContent = [csvHeaders, ...csvRows].join("\n");
    const blob = new Blob(["\uFEFF" + csvContent], {
      type: "text/csv;charset=utf-8;",
    });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `contracts_export_${new Date().toISOString().split("T")[0]}.csv`;
    link.click();

    toast({
      title: t("contracts.exportSuccess"),
      description: t("contracts.exportSuccessDesc", {
        count: contracts.length,
      }),
    });
  };

  // Download CSV template (format only, no hardcoded data)
  const handleDownloadTemplate = () => {
    // Standard contract format headers only
    const csvHeaders1 = [
      "Mã hợp đồng",
      "Tiêu đề",
      "Loại hợp đồng",
      "Đối tác",
      "Giá trị",
      "Tiền tệ",
      "Ngày bắt đầu (YYYY-MM-DD)",
      "Ngày kết thúc (YYYY-MM-DD)",
      "Trạng thái",
      "Bộ phận",
      "Điều khoản thanh toán",
      "Ghi chú",
    ].join(",");

    // Internet/Telecom format headers only
    const csvHeaders2 = [
      "",
      "IP",
      "Username Admin",
      "Pass Admin",
      "Wifi",
      "Pass Wifi",
      "Nhà mạng",
      "Gói cước",
      "Ghi chú",
    ].join(",");

    // Template with format instructions ONLY (no example data)
    const csvContent = [
      "# Contract Import Template - Format 1: Standard",
      "# Loại hợp đồng: SERVICE, PURCHASE, MAINTENANCE, LEASE, SUPPORT, OTHER",
      "# Trạng thái: ACTIVE, DRAFT, EXPIRED, CANCELLED, COMPLETED",
      csvHeaders1,
      "",
      "# Contract Import Template - Format 2: Internet/Telecom",
      "# First column: Location (Văn phòng, Kho, etc)",
      csvHeaders2,
      "",
      "# NOTE: Delete these instruction lines before importing",
    ].join("\n");

    const blob = new Blob(["\uFEFF" + csvContent], {
      type: "text/csv;charset=utf-8;",
    });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "contract_import_template.csv";
    link.click();

    toast({
      title: t("contracts.templateDownloaded"),
      description: t("contracts.templateDownloadedDesc"),
    });
  };

  // Print contracts
  const handlePrint = () => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    const printContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Danh sách Hợp đồng</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 20px; }
          h1 { text-align: center; color: #333; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
          th { background-color: #f4f4f4; font-weight: bold; }
          tr:nth-child(even) { background-color: #f9f9f9; }
          .meta { text-align: center; margin-bottom: 20px; color: #666; }
        </style>
      </head>
      <body>
        <h1>📄 Danh Sách Hợp Đồng & Dịch Vụ</h1>
        <div class="meta">
          <p>Ngày in: ${new Date().toLocaleDateString("vi-VN")}</p>
          <p>Tổng số: ${contracts.length} hợp đồng</p>
        </div>
        <table>
          <thead>
            <tr>
              <th>Mã HĐ</th>
              <th>Tiêu đề</th>
              <th>Loại</th>
              <th>Đối tác</th>
              <th>Giá trị</th>
              <th>Trạng thái</th>
              <th>Ngày bắt đầu</th>
              <th>Ngày kết thúc</th>
            </tr>
          </thead>
          <tbody>
            ${contracts
              .map(
                (contract) => `
              <tr>
                <td>${contract.contract_number || ""}</td>
                <td>${contract.contract_title || ""}</td>
                <td>${contract.contract_type || ""}</td>
                <td>${contract.counterparty_name || ""}</td>
                <td>${contract.contract_value?.toLocaleString()} ${contract.currency || "VND"}</td>
                <td>${contract.status || ""}</td>
                <td>${contract.start_date || ""}</td>
                <td>${contract.end_date || ""}</td>
              </tr>
            `,
              )
              .join("")}
          </tbody>
        </table>
      </body>
      </html>
    `;

    printWindow.document.write(printContent);
    printWindow.document.close();
    printWindow.print();

    toast({
      title: t("contracts.printList"),
      description: t("contracts.printListDesc"),
    });
  };

  const handleImportFile = async (file: File) => {
    if (!file) return;

    try {
      setImporting(true);
      setImportStats(null);

      // Read file content
      const fileContent = await file.text();

      // Import the data
      const result = await ContractImportService.importFromCSV(fileContent);

      setImportStats(result);

      if (result.success) {
        toast({
          title: t("contracts.importSuccess"),
          description: t("contracts.importSuccessDesc", {
            imported: result.imported,
            errorCount: result.errors.length,
          }),
        });

        // Reload contracts after successful import
        await loadContracts();
      } else {
        toast({
          title: t("contracts.importFailed"),
          description: result.errors.join(", "),
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Import error:", error);
      toast({
        title: t("contracts.importError"),
        description: t("contracts.importErrorDesc"),
        variant: "destructive",
      });
    } finally {
      setImporting(false);
    }
  };

  const handleCloseImportDialog = () => {
    setShowImportDialog(false);
    setImportFile(null);
    setImportStats(null);
  };

  // Note: Filtering is now done server-side in loadContracts()

  // Get option info helpers
  const getStatusInfo = (status: string) => {
    return (
      statusOptions.find((opt) => opt.value === status) || statusOptions[0]
    );
  };

  const getTypeInfo = (type: string) => {
    return (
      contractTypeOptions.find((opt) => opt.value === type) ||
      contractTypeOptions[contractTypeOptions.length - 1]
    );
  };

  // Calculate days until expiry
  const getDaysUntilExpiry = (endDate: string) => {
    const today = new Date();
    const expiry = new Date(endDate);
    const diffTime = expiry.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with Action Buttons */}
      {/* Header with Action Buttons */}
      <div className="flex flex-col lg:flex-row justify-end items-start lg:items-center gap-4">
        <HeaderActionButtonGroup>
          {can.addContract() && (
            <HeaderActionButton icon={Plus} onClick={() => handleOpenDialog()}>
              {t("contracts.addBtn")}
            </HeaderActionButton>
          )}

          {/* TEMPORARILY DISABLED: Unified Import/Export - Causing bundling errors */}
          {/* <ImportButton
            config={contractsImportConfig}
            onImportComplete={() => loadContracts()}
          />
          <ExportButton
            tableName="contracts"
            config={contractsImportConfig}
          /> */}

          <HeaderActionButton icon={Printer} onClick={handlePrint}>
            {t("contracts.printReport")}
          </HeaderActionButton>
          <HeaderActionButton icon={RefreshCw} onClick={() => loadContracts()}>
            {t("contracts.refresh")}
          </HeaderActionButton>
          <HeaderActionButton icon={Download} onClick={handleExportCSV}>
            Export CSV
          </HeaderActionButton>
        </HeaderActionButtonGroup>
      </div>

      {/* Unified Main Card */}
      <Card className="border-t-4 border-t-primary/20 shadow-md">
        <CardHeader className="p-4 sm:p-6 space-y-4">
          <div className="space-y-4">
            <AssetTableHeader
              searchValue={searchTerm}
              onSearchChange={setSearchTerm}
              searchPlaceholder={t("contracts.searchPlaceholder")}
              filters={[
                { value: "all", label: t("contracts.allStatuses") },
                ...statusOptions.map((opt) => ({
                  value: opt.value,
                  label: opt.label,
                })),
              ]}
              activeFilter={statusFilter}
              onFilterChange={setStatusFilter}
            />
            {/* Additional type filter */}
            <div className="flex items-center gap-2 bg-slate-50 p-2 rounded-md w-fit">
              <Label className="text-sm font-medium whitespace-nowrap">
                {t("contracts.contractType")}
              </Label>
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger className="w-[200px] h-9 bg-white">
                  <SelectValue
                    placeholder={t("contracts.selectContractType")}
                  />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">
                    {t("contracts.allContractTypes")}
                  </SelectItem>
                  {contractTypeOptions.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      <div className="flex items-center gap-2">
                        <span>{type.icon}</span>
                        <span>{type.label}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex items-center justify-between text-sm text-muted-foreground pt-2 border-t">
            <div className="flex items-center gap-2">
              <span className="font-medium">
                {t("contracts.totalContracts", { count: totalCount })}
              </span>
              <span>
                (
                {t("contracts.pageText", {
                  current: currentPage,
                  total: totalPages,
                })}
                )
              </span>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {can.deleteContract() && (
            <div className="bg-slate-50/50 border-b px-4 py-2">
              <BulkActionToolbar
                selectedCount={selectedIds.size}
                totalCount={contracts.length}
                allSelected={
                  selectedIds.size === contracts.length && contracts.length > 0
                }
                onSelectAll={handleSelectAll}
                onBulkDelete={() => setShowBulkDeleteDialog(true)}
                itemName={t("contracts.contractItem")}
              />
            </div>
          )}
          <div className="overflow-visible">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[50px]">
                      <input
                        type="checkbox"
                        checked={
                          selectedIds.size === contracts.length &&
                          contracts.length > 0
                        }
                        onChange={handleSelectAll}
                        className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary cursor-pointer"
                        aria-label="Select all contracts"
                      />
                    </TableHead>
                    <TableHead>{t("contracts.contractNumber")}</TableHead>
                    <TableHead>{t("contracts.contractTitle")}</TableHead>
                    <TableHead>{t("contracts.contractTypeLabel")}</TableHead>
                    <TableHead>{t("contracts.partner")}</TableHead>
                    <TableHead>{t("contracts.value")}</TableHead>
                    <TableHead>{t("contracts.duration")}</TableHead>
                    <TableHead>{t("contracts.status")}</TableHead>
                    <TableHead>{t("contracts.actions")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {contracts.map((contract) => {
                    const statusInfo = getStatusInfo(contract.status);
                    const typeInfo = getTypeInfo(contract.contract_type);
                    const daysUntilExpiry = contract.end_date
                      ? getDaysUntilExpiry(contract.end_date)
                      : 0;

                    return (
                      <TableRow key={contract.id}>
                        <TableCell>
                          <input
                            type="checkbox"
                            checked={selectedIds.has(contract.id)}
                            onChange={() => handleSelectToggle(contract.id)}
                            className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary cursor-pointer"
                            aria-label={`Select ${contract.contract_title}`}
                          />
                        </TableCell>
                        <TableCell>
                          <div className="font-mono text-sm font-medium">
                            {contract.contract_number}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div>
                            <div className="font-medium max-w-xs truncate">
                              {contract.contract_title}
                            </div>
                            <div className="text-xs text-muted-foreground flex items-center gap-1">
                              <Building className="h-3 w-3" />
                              {contract.department}
                            </div>
                            {contract.budget_item_id && (
                              <div className="text-[11px] text-slate-500 font-medium flex items-center gap-1 mt-0.5" title="Ngân sách liên kết">
                                <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                                {(() => {
                                  const bi = budgetItems.find((b) => b.id === contract.budget_item_id);
                                  return bi ? `${bi.name} (${bi.year})` : "Ngân sách liên kết";
                                })()}
                              </div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge className={typeInfo.color}>
                            {typeInfo.icon} {typeInfo.label}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="max-w-xs">
                            <div className="font-medium truncate">
                              {contract.counterparty_name}
                            </div>
                            <div className="text-xs text-muted-foreground truncate">
                              {contract.counterparty_contact}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">
                            <div className="font-medium">
                              {(
                                (contract.contract_value || 0) / 1000000
                              ).toFixed(0)}
                              M {contract.currency || "VND"}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {contract.payment_schedule === "MONTHLY" &&
                                t("contracts.monthly")}
                              {contract.payment_schedule === "YEARLY" &&
                                t("contracts.yearly")}
                              {contract.payment_schedule === "ONE_TIME" &&
                                t("contracts.oneTime")}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">
                            <div className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              {contract.start_date
                                ? new Date(
                                    contract.start_date,
                                  ).toLocaleDateString("vi-VN")
                                : "-"}{" "}
                              -
                            </div>
                            <div className="text-xs">
                              {contract.end_date
                                ? new Date(
                                    contract.end_date,
                                  ).toLocaleDateString("vi-VN")
                                : "-"}
                              {contract.end_date &&
                                contract.status === "ACTIVE" &&
                                daysUntilExpiry > 0 && (
                                  <div
                                    className={`text-xs ${daysUntilExpiry <= 30 ? "text-red-600" : "text-muted-foreground"}`}
                                  >
                                    {daysUntilExpiry <= 30 ? "⚠️" : "📅"}{" "}
                                    {daysUntilExpiry} {t("contracts.days")}
                                  </div>
                                )}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            <Badge className={statusInfo.color}>
                              {statusInfo.icon} {statusInfo.label}
                            </Badge>
                            {contract.auto_renewal && (
                              <div className="text-xs text-blue-600">
                                🔄 Auto renewal
                              </div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            {can.editContract() && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleOpenDialog(contract)}
                                className="min-w-[40px] min-h-[40px] md:min-w-[32px] md:min-h-[32px]"
                                title={t("contracts.editContract")}
                              >
                                <Edit className="h-4 w-4" />
                                <span className="sr-only">
                                  {t("common.edit")}
                                </span>
                              </Button>
                            )}
                            {can.deleteContract() && (
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="min-w-[40px] min-h-[40px] md:min-w-[32px] md:min-h-[32px]"
                                    title={t("contracts.deleteContract")}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                    <span className="sr-only">
                                      {t("common.delete")}
                                    </span>
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>
                                      {t("contracts.confirmDelete")}
                                    </AlertDialogTitle>
                                    <AlertDialogDescription>
                                      {t("contracts.confirmDeleteDesc", {
                                        title: contract.contract_title,
                                      })}
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter className="flex-col sm:flex-row gap-2">
                                    <AlertDialogCancel className="min-h-[44px] md:min-h-[40px] w-full sm:w-auto">
                                      {t("contracts.cancel")}
                                    </AlertDialogCancel>
                                    <AlertDialogAction
                                      onClick={() => handleDelete(contract.id)}
                                      className="min-h-[44px] md:min-h-[40px] w-full sm:w-auto"
                                    >
                                      {t("contracts.delete")}
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>

              {contracts.length === 0 && (
                <div className="text-center py-8">
                  <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <p className="text-muted-foreground">
                    {t("contracts.noContractsFound")}
                  </p>
                </div>
              )}
            </div>

            {/* Pagination */}
            <PaginationControls
              currentPage={currentPage}
              totalPages={totalPages}
              pageSize={pageSize}
              totalCount={totalCount}
              onPageChange={setCurrentPage}
              onPageSizeChange={(newSize) => {
                setPageSize(newSize);
                setCurrentPage(1);
              }}
            />
          </div>
        </CardContent>
      </Card>

      {/* Bulk Delete Confirmation Dialog */}
      <Dialog
        open={showBulkDeleteDialog}
        onOpenChange={setShowBulkDeleteDialog}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("contracts.confirmBulkDelete")}</DialogTitle>
            <DialogDescription>
              {t("contracts.confirmBulkDeleteDesc", {
                count: selectedIds.size,
              })}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowBulkDeleteDialog(false)}
            >
              {t("contracts.cancel")}
            </Button>
            <Button variant="destructive" onClick={handleBulkDelete}>
              {t("contracts.deleteSelectedContracts", {
                count: selectedIds.size,
              })}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-[95vw] sm:max-w-3xl lg:max-w-5xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingContract
                ? t("contracts.editContract")
                : t("contracts.addBtn")}
            </DialogTitle>
            <DialogDescription>
              {editingContract
                ? t("contracts.updateContractInfo")
                : t("contracts.createNewContract")}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-6">
            <Tabs defaultValue="basic" className="w-full">
              <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4 gap-1">
                <TabsTrigger
                  value="basic"
                  className="min-h-[44px] md:min-h-[40px] text-xs sm:text-sm"
                >
                  {t("contracts.tabBasic")}
                </TabsTrigger>
                <TabsTrigger
                  value="financial"
                  className="min-h-[44px] md:min-h-[40px] text-xs sm:text-sm"
                >
                  {t("contracts.tabFinancial")}
                </TabsTrigger>
                <TabsTrigger
                  value="terms"
                  className="min-h-[44px] md:min-h-[40px] text-xs sm:text-sm"
                >
                  {t("contracts.tabTerms")}
                </TabsTrigger>
                <TabsTrigger
                  value="assets"
                  className="min-h-[44px] md:min-h-[40px] text-xs sm:text-sm"
                >
                  {t("contracts.tabAssets")}
                </TabsTrigger>
              </TabsList>

              <TabsContent value="basic" className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="contract_number">
                      {t("contracts.contractNumberRequired")}
                    </Label>
                    <Input
                      id="contract_number"
                      value={formData.contract_number}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          contract_number: e.target.value,
                        }))
                      }
                      placeholder="CT-2024-001"
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="contract_type">
                      {t("contracts.contractTypeRequired")}
                    </Label>
                    <select
                      id="contract_type"
                      value={formData.contract_type}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          contract_type: e.target
                            .value as FormData["contract_type"],
                        }))
                      }
                      className="w-full px-3 py-2 border rounded-md"
                      required
                    >
                      {contractTypeOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.icon} {option.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="md:col-span-2">
                    <Label htmlFor="contract_title">
                      {t("contracts.contractTitleRequired")}
                    </Label>
                    <Input
                      id="contract_title"
                      value={formData.contract_title}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          contract_title: e.target.value,
                        }))
                      }
                      placeholder="Hợp đồng bảo trì hệ thống IT"
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="counterparty_name">
                      {t("contracts.partnerRequired")}
                    </Label>
                    <Input
                      id="counterparty_name"
                      value={formData.counterparty_name}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          counterparty_name: e.target.value,
                        }))
                      }
                      placeholder="Tên công ty đối tác"
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="counterparty_contact">
                      {t("contracts.contactInfo")}
                    </Label>
                    <Input
                      id="counterparty_contact"
                      value={formData.counterparty_contact}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          counterparty_contact: e.target.value,
                        }))
                      }
                      placeholder="Email - Phone"
                    />
                  </div>

                  <div>
                    <Label htmlFor="department">
                      {t("contracts.managingDeptRequired")}
                    </Label>
                    <select
                      id="department"
                      value={formData.department}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          department: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 border rounded-md"
                      required
                    >
                      {departmentOptions.map((dept) => (
                        <option key={dept.code} value={dept.code}>
                          {dept.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <Label htmlFor="status">{t("contracts.status")}</Label>
                    <select
                      id="status"
                      value={formData.status}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          status: e.target.value as FormData["status"],
                        }))
                      }
                      className="w-full px-3 py-2 border rounded-md"
                    >
                      {statusOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.icon} {option.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <Label htmlFor="description">
                    {t("contracts.contractDesc")}
                  </Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        description: e.target.value,
                      }))
                    }
                    rows={3}
                    placeholder={t("contracts.detailedDescPlaceholder")}
                  />
                </div>
              </TabsContent>

              <TabsContent value="financial" className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="md:col-span-2">
                    <Label htmlFor="contract_value">
                      {t("contracts.contractValueRequired")}
                    </Label>
                    <Input
                      id="contract_value"
                      type="number"
                      min="0"
                      value={formData.contract_value}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          contract_value: parseInt(e.target.value) || 0,
                        }))
                      }
                      placeholder="0"
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="currency">{t("contracts.currency")}</Label>
                    <select
                      id="currency"
                      value={formData.currency}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          currency: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 border rounded-md"
                    >
                      {currencyOptions.map((currency) => (
                        <option key={currency} value={currency}>
                          {currency}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <Label htmlFor="start_date">
                      {t("contracts.startDateRequired")}
                    </Label>
                    <Input
                      id="start_date"
                      type="date"
                      value={formData.start_date}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          start_date: e.target.value,
                        }))
                      }
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="end_date">
                      {t("contracts.endDateRequired")}
                    </Label>
                    <Input
                      id="end_date"
                      type="date"
                      value={formData.end_date}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          end_date: e.target.value,
                        }))
                      }
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="payment_schedule">
                      {t("contracts.paymentSchedule")}
                    </Label>
                    <select
                      id="payment_schedule"
                      value={formData.payment_schedule}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          payment_schedule: e.target
                            .value as FormData["payment_schedule"],
                        }))
                      }
                      className="w-full px-3 py-2 border rounded-md"
                    >
                      {paymentScheduleOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.icon} {option.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="budget_item_link">Ngân sách IT liên kết</Label>
                  <Popover open={budgetComboboxOpen} onOpenChange={setBudgetComboboxOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        id="budget_item_link"
                        variant="outline"
                        role="combobox"
                        aria-expanded={budgetComboboxOpen}
                        className="w-full justify-between font-normal text-slate-700 bg-white border border-slate-200"
                      >
                        {formData.budget_item_id
                          ? (() => {
                              const bi = budgetItems.find((b) => b.id === formData.budget_item_id);
                              return bi
                                ? `${bi.name} (${bi.year}) - ${Number(bi.planned_amount).toLocaleString("vi-VN")} VND`
                                : "Chọn ngân sách...";
                            })()
                          : "Chọn ngân sách..."}
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[500px] p-0" align="start">
                      <Command>
                        <CommandInput placeholder="Tìm theo tên ngân sách, danh mục..." />
                        <CommandList>
                          <CommandEmpty>Không tìm thấy ngân sách nào.</CommandEmpty>
                          <CommandGroup heading="Danh sách ngân sách được duyệt">
                            {budgetItems.map((bi) => (
                              <CommandItem
                                key={bi.id}
                                value={`${bi.name} ${bi.year} ${bi.category}`}
                                onSelect={() => {
                                  setFormData((prev) => ({
                                    ...prev,
                                    budget_item_id: prev.budget_item_id === bi.id ? "" : bi.id,
                                  }));
                                  setBudgetComboboxOpen(false);
                                }}
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                    formData.budget_item_id === bi.id ? "opacity-100" : "opacity-0"
                                  )}
                                />
                                <div className="flex flex-col">
                                  <span className="font-medium text-slate-800">{bi.name}</span>
                                  <span className="text-xs text-muted-foreground">
                                    Năm: {bi.year} - Danh mục: {bi.category} - Hạn mức: {Number(bi.planned_amount).toLocaleString("vi-VN")} VND
                                  </span>
                                </div>
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    Liên kết hợp đồng này với một khoản ngân sách đã được phê duyệt để tự động tính toán chi phí thực tế.
                  </p>
                </div>

                <div>
                  <Label htmlFor="payment_terms">
                    {t("contracts.paymentTerms")}
                  </Label>
                  <Textarea
                    id="payment_terms"
                    value={formData.payment_terms}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        payment_terms: e.target.value,
                      }))
                    }
                    rows={3}
                    placeholder={t("contracts.paymentTermsPlaceholder")}
                  />
                </div>

                <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="auto_renewal"
                      checked={formData.auto_renewal}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          auto_renewal: e.target.checked,
                        }))
                      }
                      className="h-4 w-4"
                    />
                    <Label htmlFor="auto_renewal">
                      {t("contracts.autoRenewal")}
                    </Label>
                  </div>

                  {formData.auto_renewal && (
                    <div>
                      <Label htmlFor="renewal_period">
                        {t("contracts.renewalPeriod")}
                      </Label>
                      <Input
                        id="renewal_period"
                        type="number"
                        min="1"
                        max="60"
                        value={formData.renewal_period}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            renewal_period: parseInt(e.target.value) || 12,
                          }))
                        }
                        className="w-20"
                      />
                    </div>
                  )}
                </div>
              </TabsContent>

              <TabsContent value="terms" className="space-y-4">
                <div>
                  <Label htmlFor="terms_conditions">
                    {t("contracts.termsAndConditions")}
                  </Label>
                  <Textarea
                    id="terms_conditions"
                    value={formData.terms_conditions}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        terms_conditions: e.target.value,
                      }))
                    }
                    rows={8}
                    placeholder={t("contracts.termsAndConditionsPlaceholder")}
                  />
                </div>
              </TabsContent>

              <TabsContent value="assets" className="space-y-4">
                <div>
                  <Label htmlFor="related_assets">
                    {t("contracts.relatedAssets")}
                  </Label>
                  <Textarea
                    id="related_assets"
                    value={
                      Array.isArray(formData.related_assets)
                        ? formData.related_assets.join(", ")
                        : formData.related_assets
                    }
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        related_assets: e.target.value
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      }))
                    }
                    rows={3}
                    placeholder={t("contracts.relatedAssetsPlaceholder")}
                  />
                  <div className="text-xs text-muted-foreground mt-1">
                    {t("contracts.relatedAssetsDesc")}
                  </div>
                </div>

                <div>
                  <Label htmlFor="attachment_urls">
                    {t("contracts.attachments")}
                  </Label>
                  <Textarea
                    id="attachment_urls"
                    value={
                      Array.isArray(formData.attachment_urls)
                        ? formData.attachment_urls.join("\n")
                        : ""
                    }
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        attachment_urls: e.target.value
                          .split("\n")
                          .filter(Boolean),
                      }))
                    }
                    rows={4}
                    placeholder={t("contracts.attachmentsPlaceholder")}
                  />
                  <div className="text-xs text-muted-foreground mt-1">
                    {t("contracts.attachmentsDesc")}
                  </div>
                </div>
              </TabsContent>
            </Tabs>

            <DialogFooter className="flex-col sm:flex-row gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={handleCloseDialog}
                className="min-h-[44px] md:min-h-[40px] w-full sm:w-auto"
              >
                <X className="h-4 w-4 mr-2" />
                {t("contracts.cancel")}
              </Button>
              <Button
                type="submit"
                disabled={saving}
                className="min-h-[44px] md:min-h-[40px] w-full sm:w-auto"
              >
                {saving ? (
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Save className="h-4 w-4 mr-2" />
                )}
                {editingContract
                  ? t("contracts.update")
                  : t("contracts.createNew")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Import Dialog */}
      <Dialog open={showImportDialog} onOpenChange={setShowImportDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              📤 {t("contracts.importContractsFromCsv")}
            </DialogTitle>
            <DialogDescription>
              {t("contracts.importContractsDesc")}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {!importStats && (
              <div className="space-y-4">
                <div>
                  <Label htmlFor="csv-file">
                    {t("contracts.selectCsvFile")}
                  </Label>
                  <Input
                    id="csv-file"
                    type="file"
                    accept=".csv"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setImportFile(file);
                      }
                    }}
                  />
                  <div className="text-xs text-muted-foreground mt-1">
                    {t("contracts.csvStructureDesc")}
                  </div>
                </div>

                {importFile && (
                  <div className="p-3 bg-muted rounded-lg">
                    <div className="text-sm font-medium">
                      {t("contracts.selectedFile")}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {importFile.name}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {(importFile.size / 1024).toFixed(1)} KB
                    </div>
                  </div>
                )}
              </div>
            )}

            {importStats && (
              <div className="space-y-3">
                <div
                  className={`p-3 rounded-lg ${importStats.success ? "bg-green-50 border-green-200" : "bg-red-50 border-red-200"} border`}
                >
                  <div className="font-medium text-sm">
                    {importStats.success
                      ? `✅ ${t("contracts.importSuccess")}`
                      : `❌ ${t("contracts.importFailed")}`}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {t("contracts.importSuccessDesc", {
                      imported: importStats.imported,
                      errorCount: importStats.errors.length,
                    })}
                  </div>
                </div>

                {importStats.errors.length > 0 && (
                  <div className="space-y-2">
                    <div className="font-medium text-sm">
                      {t("contracts.errorsLabel")}
                    </div>
                    <div className="max-h-32 overflow-y-auto space-y-1">
                      {importStats.errors.map((error, index) => (
                        <div
                          key={index}
                          className="text-xs text-red-600 bg-red-50 p-2 rounded"
                        >
                          {error}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleCloseImportDialog}
            >
              {importStats ? t("contracts.close") : t("contracts.cancel")}
            </Button>
            {!importStats && importFile && (
              <Button
                onClick={() => handleImportFile(importFile)}
                disabled={importing}
              >
                {importing ? (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    {t("contracts.importing")}
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4 mr-2" />
                    {t("contracts.import")}
                  </>
                )}
              </Button>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Settings Dialog */}
      <ContractSettingsDialog
        open={showSettings}
        onOpenChange={setShowSettings}
        onConfigsUpdated={loadConfigurations}
      />
    </div>
  );
};
