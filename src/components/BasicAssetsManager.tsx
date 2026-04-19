/**
 * 📦 Basic Assets Manager - Vercel UI Standard
 *
 * Complete CRUD with pagination, bulk actions, and responsive design
 * Follows Pattern 8 (Bulk Operations) + Pattern 9 (Pagination & Sorting)
 */

import { useState, useEffect, useCallback } from "react";
import {
  Card,
  CardContent,
  CardHeader,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { HeaderActionButton, HeaderActionButtonGroup } from "@/components/ui/header-action-button";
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
} from "@/components/ui/alert-dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { PaginationControls } from "@/components/ui/pagination-controls";
import { BulkActionToolbar } from "@/components/ui/bulk-action-toolbar";
import { AssetTableHeader, FilterOption } from "@/components/ui/asset-table-header";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
  Package,
  RefreshCw,
  Calendar,
  User,
  RotateCcw,
  Download,
  Check,
  ChevronsUpDown,
  Upload,
  Wrench,
  ClipboardList,
  BarChart3,
  History,
  FileText,
  Printer
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useNavigate } from "react-router-dom";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { usePermissions } from "@/hooks/usePermissions";
import { DatabaseSetupService } from "@/services/databaseSetupService";
import { useResizableColumns } from "@/hooks/useResizableColumns";
import { ResizableTableHead } from "@/components/ui/resizable-table-head";
import { AssetImportWizard } from "@/components/AssetImportWizard";
import { AssetMaintenanceDialog } from "@/components/AssetMaintenanceDialog";
import { AssetAssignmentWizard } from "@/components/AssetAssignmentWizard";



interface BasicAsset {
  id: string;
  asset_code: string;
  asset_name: string;
  description?: string;
  category: string;
  department: string;
  location?: string;
  status: 'ACTIVE' | 'MAINTENANCE' | 'RETIRED' | 'LOST' | 'DAMAGED' | 'DISPOSED' | 'TRANSFERRED' | 'RESERVED';
  condition: 'NEW' | 'EXCELLENT' | 'GOOD' | 'FAIR' | 'POOR' | 'BROKEN';
  purchase_date?: string;
  purchase_price?: number;
  assigned_to?: string; // Legacy field, kept for UI display if needed
  employee_id?: string;
  manufacturer?: string;
  model?: string;
  serial_number?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
  created_by?: string;
  quantity?: number;
  quantity_allocated?: number;
  warranty_end_date?: string;
  supplier?: string;
  current_value?: number;
  software_license_id?: string;
  licensing_type?: string;
  seat_count?: number;
  billing_cycle?: string;
  vendor_name?: string;
  subscription_renew_date?: string;
  is_subscription?: boolean;
  budget_item_id?: string | null;
  label_asset_code?: string;
}

type FormData = Omit<BasicAsset, 'id' | 'created_at' | 'updated_at' | 'created_by'>;

const defaultFormData: FormData = {
  asset_code: '',
  asset_name: '',
  category: 'OTHER',
  department: '',
  status: 'ACTIVE',
  condition: 'GOOD',
  purchase_date: '',
  purchase_price: 0,
  employee_id: '',
  notes: '',
  quantity: 1,
  serial_number: '',
  warranty_end_date: '',
  supplier: '',
  current_value: 0,
  software_license_id: '',
  licensing_type: 'SUBSCRIPTION',
  seat_count: 1,
  billing_cycle: 'YEARLY',
  vendor_name: '',
  subscription_renew_date: '',
  is_subscription: true,
  budget_item_id: '',
  label_asset_code: '',
};

const defaultCategoryOptions = [
  { value: 'IT', label: 'IT Equipment', icon: '💻' },
  { value: 'COMPUTER', label: 'Computer', icon: '💻' },
  { value: 'SERVER', label: 'Server', icon: '🖥️' },
  { value: 'MOBILE', label: 'Mobile Device', icon: '📱' },
  { value: 'PRINTER', label: 'Printer', icon: '🖨️' },
  { value: 'CAMERA', label: 'Camera', icon: '📷' },
  { value: 'MEETING_EQUIPMENT', label: 'Meeting Equipment', icon: '📽️' },
  { value: 'SOFTWARE', label: 'Software', icon: '💿' },
  { value: 'CABLE', label: 'Cable', icon: '🔌' },
  { value: 'ACCESSORY', label: 'Accessory', icon: '⌨️' },
  { value: 'OTHER', label: 'Other', icon: '📦' },
];

const statusOptions = [
  { value: 'ACTIVE', label: 'Active', color: 'bg-green-100 text-green-800', icon: '✅' },
  { value: 'MAINTENANCE', label: 'Maintenance', color: 'bg-yellow-100 text-yellow-800', icon: '⚠️' },
  { value: 'RETIRED', label: 'Retired', color: 'bg-red-100 text-red-800', icon: '📴' },
];

const conditionOptions = [
  { value: 'NEW', label: 'New', color: 'bg-green-100 text-green-800', icon: '✨' },
  { value: 'GOOD', label: 'Good', color: 'bg-blue-100 text-blue-800', icon: '👍' },
  { value: 'FAIR', label: 'Fair', color: 'bg-yellow-100 text-yellow-800', icon: '⚡' },
  { value: 'POOR', label: 'Poor', color: 'bg-red-100 text-red-800', icon: '💀' },
];
// Hardcoded departments removed in favor of dynamic fetching


// Column configurations for resizable table
const tableColumns = [
  { key: 'checkbox', minWidth: 50, defaultWidth: 50 },
  { key: 'asset_code', minWidth: 120, defaultWidth: 150 },
  { key: 'asset_name', minWidth: 150, defaultWidth: 200 },
  { key: 'category', minWidth: 120, defaultWidth: 150 },
  { key: 'department', minWidth: 100, defaultWidth: 130 },
  { key: 'status', minWidth: 120, defaultWidth: 150 },
  { key: 'condition', minWidth: 100, defaultWidth: 130 },
  { key: 'quantity', minWidth: 100, defaultWidth: 120 },
  { key: 'price', minWidth: 120, defaultWidth: 150 },
  { key: 'actions', minWidth: 120, defaultWidth: 150 },
];

const ASSET_MANAGER_STYLE = `
  .asset-container {
    background: #fafafa;
    min-height: 100vh;
  }
  .asset-card {
    border-radius: 24px;
    border: 1px solid #f4f4f5;
    background: #fff;
    box-shadow: 0 1px 3px rgba(0,0,0,0.02);
  }
  .header-gradient {
    background: linear-gradient(to bottom, #fff, #fafafa);
    border-bottom: 1px solid #f4f4f5;
    padding: 32px 32px 24px;
  }
  .asset-table-row {
    transition: all 0.2s ease;
  }
  .asset-table-row:hover {
    background: #fafafa !important;
  }
  .asset-badge-new {
    border-radius: 6px;
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    padding: 2px 8px;
  }
`;

export const BasicAssetsManager = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const { can } = usePermissions();

  // Resizable columns hook
  const { columnWidths, resizingColumn, handleResizeStart, resetColumnWidths } = useResizableColumns({
    columns: tableColumns,
    storageKey: 'basic-assets-column-widths'
  });

  // State
  const [assets, setAssets] = useState<BasicAsset[]>([]);
  const [employees, setEmployees] = useState<Array<{ id: string; full_name: string; employee_code: string; department: string; email: string }>>([]);
  const [departments, setDepartments] = useState<string[]>([]);
  const [categoryOptions] = useState(defaultCategoryOptions);
  const [openEmployeeCombobox, setOpenEmployeeCombobox] = useState(false);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all'); 
  const [purchaseYearFilter, setPurchaseYearFilter] = useState(new Date().getFullYear().toString()); // ✅ Default to current year
  const [employeeFilter, setEmployeeFilter] = useState('all');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [openEmployeeFilterCombobox, setOpenEmployeeFilterCombobox] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState<BasicAsset | null>(null);
  const [formData, setFormData] = useState<FormData>(defaultFormData);
  const [budgetItems, setBudgetItems] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(20);
  const [totalCount, setTotalCount] = useState(0);

  // Bulk selection state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [printQuantities, setPrintQuantities] = useState<Record<string, number>>({});
  const [isDeleting, setIsDeleting] = useState(false);
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [selectedAssetForMaintenance, setSelectedAssetForMaintenance] = useState<{ id: string, name: string } | null>(null);
  const [showAssignmentWizard, setShowAssignmentWizard] = useState(false);


  // Calculate totalPages
  const totalPages = Math.ceil(totalCount / pageSize);

  // Load assets with pagination
  const loadAssets = useCallback(async () => {
    try {
      setLoading(true);

      // Calculate range for pagination
      const from = (currentPage - 1) * pageSize;
      const to = from + pageSize - 1;

      console.log('🔍 Fetching assets:', { currentPage, pageSize, from, to, statusFilter, searchTerm });

      // Build query with count
      let query = supabase
        .from('assets')
        .select('*, employee_id', { count: 'exact' })
        .order('created_at', { ascending: false })
        .range(from, to);

      // Apply filters
      if (statusFilter && statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }

      // Apply category filter
      if (categoryFilter && categoryFilter !== 'all') {
        query = query.eq('category', categoryFilter);
      }

      // Apply purchase year filter
      if (purchaseYearFilter && purchaseYearFilter !== 'all') {
        const startOfYear = `${purchaseYearFilter}-01-01`;
        const endOfYear = `${purchaseYearFilter}-12-31`;
        query = query.gte('purchase_date', startOfYear).lte('purchase_date', endOfYear);
      }
      
      // Apply employee filter
      if (employeeFilter && employeeFilter !== 'all') {
        query = query.eq('employee_id', employeeFilter);
      }
      
      // Apply department filter
      if (departmentFilter && departmentFilter !== 'all') {
        query = query.eq('department', departmentFilter);
      }

      if (searchTerm) {
        query = query.or(`asset_name.ilike.%${searchTerm}%,asset_code.ilike.%${searchTerm}%,label_asset_code.ilike.%${searchTerm}%,department.ilike.%${searchTerm}%`);
      }

      const { data, count, error } = await query;

      if (error) {
        // Handle table not exists error
        if (error.message.includes('does not exist') || error.code === 'PGRST204') {
          console.warn('assets table does not exist yet. Please run database migrations.');
          toast({
            title: "Database chưa được setup",
            description: (
              <div className="space-y-2">
                <p>Bảng assets chưa được tạo. Vui lòng setup database.</p>
                <button
                  onClick={async () => {
                    try {
                      const result = await DatabaseSetupService.setupRequiredTables();
                      if (result.success) {
                        toast({
                          title: "Database setup thành công",
                          description: "Đã tạo bảng assets. Đang tải lại dữ liệu...",
                        });
                        setTimeout(() => loadAssets(), 1000);
                      } else {
                        toast({
                          title: "Setup thất bại",
                          description: result.errors.join(', '),
                          variant: "destructive"
                        });
                      }
                    } catch (error) {
                      console.error('Database setup failed:', error);
                      toast({
                        title: "Database Setup Error",
                        description: "Không thể setup database. Vui lòng liên hệ admin.",
                        variant: "destructive"
                      });
                    }
                  }}
                  className="bg-red-600 text-white px-3 py-1 rounded text-sm hover:bg-red-700 font-semibold"
                >
                  Setup Database
                </button>
              </div>
            ),
            variant: "destructive"
          });
          setAssets([]);
          setTotalCount(0);
          return;
        }
        throw error;
      }

      setAssets(data || []);
      setTotalCount(count || 0);
      console.log(`✅ Loaded ${data?.length || 0} assets (total: ${count})`);
    } catch (error) {
      console.error('Error loading assets:', error);
      toast({
        title: "Lỗi tải dữ liệu",
        description: "Không thể tải danh sách tài sản",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  }, [currentPage, pageSize, statusFilter, categoryFilter, purchaseYearFilter, searchTerm, toast, employeeFilter, departmentFilter]);

  const loadEmployeesAndDepartments = useCallback(async () => {
    try {
      // 1. Load employees from employees table using correct columns
      const { data: empData, error: empError } = await supabase
        .from('employees')
        .select('id, full_name, employee_code, department, email')
        .eq('employment_status', 'ACTIVE')
        .order('full_name');

      if (empError) throw empError;
      setEmployees(empData || []);

      // 2. Load unique departments
      const uniqueDepartments = Array.from(new Set((empData || []).map(e => e.department).filter(Boolean))) as string[];
      setDepartments(uniqueDepartments.sort());

    } catch (error) {
      console.error('Error loading employees and departments:', error);
      toast({
        title: "Lỗi",
        description: "Không thể tải danh sách nhân viên và phòng ban",
        variant: "destructive"
      });
    }
  }, [toast]);
  
  const loadBudgetItems = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('budget_items')
        .select('*')
        .eq('status', 'APPROVED')
        .order('year', { ascending: false })
        .order('name', { ascending: true });
        
      if (error) throw error;
      setBudgetItems(data || []);
    } catch (error) {
      console.error('Error loading budget items:', error);
    }
  }, []);

  useEffect(() => {
    loadAssets();
    loadEmployeesAndDepartments();
    loadBudgetItems();
  }, [loadAssets, loadEmployeesAndDepartments, loadBudgetItems]);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
    setSelectedIds(new Set()); // Clear selection on filter change
  }, [searchTerm, statusFilter, categoryFilter, purchaseYearFilter, employeeFilter, departmentFilter]);

  // Handle auto-increment for label_asset_code
  const suggestNextLabelCode = useCallback(async (category: string, purchaseDate: string) => {
    try {
      if (editingAsset) return; // Don't auto-suggest when editing existing

      const year = purchaseDate ? new Date(purchaseDate).getFullYear() : new Date().getFullYear();
      const prefix = category || 'IT';
      
      // Query for the highest current sequence for this prefix and year
      const { data, error } = await supabase
        .from('assets')
        .select('label_asset_code')
        .ilike('label_asset_code', `${prefix}-${year}-%`)
        .order('label_asset_code', { ascending: false })
        .limit(1);

      if (error) throw error;

      let nextNum = 1;
      if (data && data.length > 0 && data[0].label_asset_code) {
        const lastCode = data[0].label_asset_code;
        const parts = lastCode.split('-');
        const lastNum = parseInt(parts[parts.length - 1]);
        if (!isNaN(lastNum)) {
          nextNum = lastNum + 1;
        }
      }

      const nextCode = `${prefix}-${year}-${String(nextNum).padStart(4, '0')}`;
      setFormData(prev => ({ ...prev, label_asset_code: nextCode }));
    } catch (err) {
      console.error("Error suggesting label code:", err);
    }
  }, [editingAsset]);

  // Re-suggest code when category or purchase date changes (only for new assets)
  useEffect(() => {
    if (!isDialogOpen || editingAsset) return;
    suggestNextLabelCode(formData.category, formData.purchase_date);
  }, [formData.category, formData.purchase_date, isDialogOpen, editingAsset, suggestNextLabelCode]);

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      setSaving(true);

      // Clean payload - removing assigned_to if it exists and ensuring employee_id is handled
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { assigned_to, ...cleanFormData } = formData as any; // Cast to any to destructure dynamic/deprecated props

      const payload = {
        ...cleanFormData,
        purchase_price: formData.purchase_price ? Number(formData.purchase_price) : null,
        purchase_date: formData.purchase_date || null,
        employee_id: formData.employee_id || null, // Ensure null if empty string
        warranty_end_date: formData.warranty_end_date || null,
        subscription_renew_date: formData.subscription_renew_date || null, // Handle empty date string
        seat_count: formData.seat_count ? Number(formData.seat_count) : null, // Ensure number or null
        current_value: formData.current_value ? Number(formData.current_value) : null,
        budget_item_id: formData.budget_item_id || null,
        updated_at: new Date().toISOString(),
      };

      if (editingAsset) {
        // Update existing asset
        const { error } = await supabase
          .from('assets')
          .update(payload)
          .eq('id', editingAsset.id);

        if (error) throw error;

        toast({
          title: "Cập nhật thành công",
          description: "Thông tin tài sản đã được cập nhật",
        });
      } else {
        // Create new asset
        const { error } = await supabase
          .from('assets')
          .insert([{
            ...payload,
            created_by: user.id,
            created_at: new Date().toISOString(),
          }]);

        if (error) throw error;

        toast({
          title: "Tạo thành công",
          description: "Tài sản mới đã được tạo",
        });
      }

      await loadAssets();
      handleCloseDialog();
    } catch (error) {
      console.error('Error saving asset:', error);
      toast({
        title: "Lỗi lưu dữ liệu",
        description: "Không thể lưu thông tin tài sản",
        variant: "destructive"
      });
    } finally {
      setSaving(false);
    }
  };

  // Handle delete single
  const handleDelete = async (assetId: string) => {
    try {
      const { error } = await supabase
        .from('assets')
        .delete()
        .eq('id', assetId);

      if (error) throw error;

      toast({
        title: "Xóa thành công",
        description: "Tài sản đã được xóa",
      });

      await loadAssets();
    } catch (error) {
      console.error('Error deleting asset:', error);
      toast({
        title: "Lỗi xóa dữ liệu",
        description: "Không thể xóa tài sản",
        variant: "destructive"
      });
    }
  };

  // Handle bulk delete
  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;

    try {
      let successCount = 0;
      let errorCount = 0;

      for (const id of selectedIds) {
        try {
          const { error } = await supabase
            .from('assets')
            .delete()
            .eq('id', id);

          if (error) throw error;
          successCount++;
        } catch (error) {
          errorCount++;
          console.error(`Failed to delete asset ${id}:`, error);
        }
      }

      if (successCount > 0) {
        toast({
          title: "Xóa thành công",
          description: `Đã xóa ${successCount} tài sản`,
        });
      }

      if (errorCount > 0) {
        toast({
          title: "Lỗi một phần",
          description: `Lỗi khi xóa ${errorCount} tài sản`,
          variant: "destructive"
        });
      }

      setSelectedIds(new Set());
      setShowBulkDeleteDialog(false);
      await loadAssets();
    } catch (error) {
      console.error('Error in bulk delete:', error);
      toast({
        title: "Lỗi xóa hàng loạt",
        description: "Không thể xóa tài sản",
        variant: "destructive"
      });
    }
  };

  // Handle Printing
  const handlePrintLabels = (assetsToPrint: BasicAsset[]) => {
    if (assetsToPrint.length === 0) return;

    // Expand assets based on quantities
    const expandedAssets: BasicAsset[] = [];
    assetsToPrint.forEach(asset => {
      const qty = printQuantities[asset.id] || 1;
      for (let i = 0; i < qty; i++) {
        expandedAssets.push(asset);
      }
    });

    // Open a new window for printing
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      toast({ title: "Lỗi", description: "Vui lòng cho phép trình duyệt mở popup để in.", variant: "destructive" });
      return;
    }
    
    // ... rest of logic remains but uses expandedAssets ...

    const savedConfig = localStorage.getItem('asset_label_config');
    const config = savedConfig ? JSON.parse(savedConfig) : {
      width: 50, height: 50, labelsPerRow: 1, horizontalGap: 0, verticalGap: 0, paperWidth: 50,
      printMode: 'roll', pageMargin: 10, pageType: 'A4',
      companyName: 'BOD REPORTING SYSTEM', fontSize: 8
    };

    const isSheet = config.printMode === 'sheet';
    const pageWidth = isSheet ? (config.pageType === 'A5' ? 148 : 210) : (config.paperWidth || config.width * config.labelsPerRow);
    const pageHeight = isSheet ? (config.pageType === 'A5' ? 210 : 297) : 'auto';

    printWindow.document.write(`
      <html>
        <head>
          <title>In Tem Tài Sản - ${isSheet ? 'Chế độ Tờ in' : 'Chế độ Cuộn'}</title>
          <style>
            @page { 
              margin: 0; 
              size: ${pageWidth}mm ${isSheet ? pageHeight + 'mm' : 'auto'};
            }
            body { 
              margin: 0; 
              padding: 0; 
              font-family: sans-serif; 
              background: ${isSheet ? '#f0f0f0' : '#fff'}; 
            }
            .print-grid { 
              display: grid; 
              grid-template-columns: repeat(${isSheet ? 'auto-fill' : (config.labelsPerRow || 1)}, ${config.width || 50}mm); 
              gap: ${config.verticalGap || 0}mm ${config.horizontalGap || 0}mm;
              justify-content: ${isSheet ? 'center' : 'start'};
              width: ${pageWidth}mm;
              padding: ${isSheet ? (config.pageMargin || 0) + 'mm' : '0'};
              margin: ${isSheet ? '20px auto' : '0'};
              background: #fff;
              min-height: ${isSheet ? pageHeight + 'mm' : 'auto'};
              box-sizing: border-box;
            }
            @media print {
              .no-print { display: none; }
              body { background: none; }
              .print-grid { margin: 0; border: none; box-shadow: none; }
            }
            .label-wrapper {
              width: ${config.width || 50}mm;
              height: ${config.height || 50}mm;
              padding: 0;
              margin: 0;
              page-break-inside: avoid;
              overflow: hidden;
              box-sizing: border-box;
            }
          </style>
        </head>
        <body>
          <div class="no-print" style="padding: 20px; background: #fdfdfd; border-bottom: 2px solid #000; display: flex; justify-content: space-between; align-items: center; position: sticky; top: 0; z-index: 100; box-shadow: 0 4px 15px rgba(0,0,0,0.1);">
            <div style="display: flex; flex-direction: column; gap: 4px;">
               <div style="display: flex; items-center; gap: 8px;">
                 <span style="background: #000; color: #fff; px: 8px; py: 2px; border-radius: 4px; font-size: 10px; font-weight: bold; padding: 2px 6px;">
                    ${isSheet ? 'PAGE MODE' : 'ROLL MODE'}
                 </span>
                 <p style="margin: 0; font-weight: bold; font-size: 18px;">${isSheet ? 'Máy in Văn phòng (Tờ A4/A5)' : 'Máy in Tem (Cuộn Barcode)'}</p>
               </div>
               <p style="margin: 0; font-size: 12px; color: #666;">
                  Khổ giấy: ${pageWidth}x${pageHeight}mm | Lề: ${config.pageMargin}mm | Tem: ${config.width}x${config.height}mm
               </p>
            </div>
            <div style="display: flex; gap: 15px; align-items: center;">
              <div style="text-align: right;">
                 <span style="display: block; font-size: 11px; color: #999; text-transform: uppercase; font-weight: bold;">Tổng số lượng bản in</span>
                 <span style="font-size: 20px; font-weight: 900;">${expandedAssets.length} <small style="font-size: 12px; opacity: 0.5;">TEM</small></span>
              </div>
              <button onclick="window.print()" style="padding: 14px 32px; background: #000; color: #fff; border: none; border-radius: 10px; cursor: pointer; font-weight: 900; box-shadow: 0 10px 20px rgba(0,0,0,0.15); transition: all 0.25s;"> BẮT ĐẦU IN </button>
            </div>
          </div>
          <div id="labels-container" class="print-grid">
            <!-- Labels will be injected here -->
          </div>
        </body>
      </html>
    `);

    const container = printWindow.document.getElementById('labels-container');
    if (container) {
      expandedAssets.forEach(asset => {
        const wrapper = printWindow.document.createElement('div');
        wrapper.className = 'label-wrapper';

        wrapper.innerHTML = `
          <div style="width: 100%; height: 100%; padding: 2mm; box-sizing: border-box; display: flex; flex-direction: column; border: 0.05mm solid #eee;">
            <div style="display: flex; align-items: center; justify-content: space-between; border-bottom: 0.3mm solid #000; padding-bottom: 1mm; margin-bottom: 1.5mm;">
               <div style="font-size: 7pt; font-weight: 900; text-transform: uppercase; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${config.companyName || 'COMPANY'}</div>
            </div>
            <div style="display: flex; flex-grow: 1; gap: 2.5mm; overflow: hidden;">
              <div style="width: 38%; display: flex; align-items: center; justify-content: center; background: #fff; border: 0.1mm solid #f0f0f0;">
                <div style="width: 100%; aspect-ratio: 1/1; background: #eee; display: flex; align-items: center; justify-content: center; font-size: 6pt; color: #999;">QR CODE</div>
              </div>
              <div style="flex-grow: 1; font-size: ${config.fontSize || 8}pt; line-height: 1.25; color: #000;">
                <div style="font-weight: 900; border-bottom: 0.2mm solid #f0f0f0; margin-bottom: 1.5mm; font-size: ${Math.max(6, config.fontSize - 1)}pt; height: 2.8em; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;">${asset.asset_name || ''}</div>
                <div style="margin-bottom: 0.5mm;"><span style="opacity: 0.6; font-size: 0.85em;">Mã:</span> <b style="letter-spacing: 0.02em;">${asset.label_asset_code || asset.asset_code || ''}</b></div>
                ${asset.department ? `<div style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis;"><span style="opacity: 0.6; font-size: 0.85em;">B.Phận:</span> ${asset.department}</div>` : ''}
                ${asset.location ? `<div style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis;"><span style="opacity: 0.6; font-size: 0.85em;">Vị trí:</span> ${asset.location}</div>` : ''}
              </div>
            </div>
            ${config.showBarcode ? `
              <div style="margin-top: auto; padding-top: 1mm; border-top: 0.2mm solid #000; height: 8mm; text-align: center; display: flex; flex-direction: column; align-items: center; justify-content: center;">
                 <div style="width: 90%; height: 5mm; background: linear-gradient(90deg, #000 1mm, transparent 0) 0 0 / 2mm 100%;"></div>
                 <div style="font-size: 6pt; font-weight: bold; margin-top: 0.5mm;">${asset.label_asset_code || asset.asset_code || ''}</div>
              </div>
            ` : ''}
          </div>
        `;
        container.appendChild(wrapper);
      });
    }

    printWindow.document.close();
    toast({ title: "Gửi lệnh in thành công", description: `Đã chuẩn bị ${assetsToPrint.length} tem tài sản.` });
  };

  // Handle selection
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
    if (selectedIds.size === assets.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(assets.map(a => a.id)));
    }
  };

  // Handle dialog actions
  const handleOpenDialog = (asset?: BasicAsset) => {
    if (asset) {
      setEditingAsset(asset);
      setFormData({
        asset_code: asset.asset_code,
        asset_name: asset.asset_name,
        category: asset.category,
        department: asset.department,
        status: asset.status,
        condition: asset.condition,
        purchase_date: asset.purchase_date || '',
        purchase_price: asset.purchase_price || 0,
        assigned_to: '', // Removing legacy field
        employee_id: asset.employee_id || '',
        notes: asset.notes || '',
        quantity: asset.quantity || 1,
        serial_number: asset.serial_number || '',
        warranty_end_date: asset.warranty_end_date || '',
        supplier: asset.supplier || '',
        current_value: asset.current_value || 0,
        quantity_allocated: asset.quantity_allocated || 0,
        software_license_id: asset.software_license_id || '',
        licensing_type: asset.licensing_type || 'SUBSCRIPTION',
        seat_count: asset.seat_count || 1,
        billing_cycle: asset.billing_cycle || 'YEARLY',
        vendor_name: asset.vendor_name || '',
        subscription_renew_date: asset.subscription_renew_date || '',
        is_subscription: asset.is_subscription !== undefined ? asset.is_subscription : true,
        budget_item_id: asset.budget_item_id || '',
        label_asset_code: asset.label_asset_code || '',
      });
    } else {
      setEditingAsset(null);
      setFormData(defaultFormData);
    }
    setIsDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    setEditingAsset(null);
    setFormData(defaultFormData);
  };

  // Export to CSV
  const handleExportCSV = () => {
    const csvHeaders = [
      'Mã tài sản',
      'Mã in tem',
      'Tên tài sản',
      'Danh mục',
      'Bộ phận',
      'Trạng thái',
      'Tình trạng',
      'Số lượng',
      'Giá mua',
      'Ngày mua',
      'Bản quyền ID',
      'Nhà cung cấp',
      'Số Seat',
      'Loại License',
      'Ngày gia hạn',
      'Người sử dụng',
      'Ghi chú'
    ].join(',');

    const csvRows = assets.map(asset => [
      asset.asset_code || '',
      asset.label_asset_code || '',
      `"${asset.asset_name || ''}"`,
      asset.category || '',
      asset.department || '',
      asset.status || '',
      asset.condition || '',
      asset.quantity || 1,
      asset.purchase_price || 0,
      asset.purchase_date || '',
      `"${asset.software_license_id || ''}"`,
      `"${asset.vendor_name || ''}"`,
      asset.seat_count || '',
      asset.licensing_type || '',
      asset.subscription_renew_date || '',
      `"${asset.employee_id ? (employees.find(e => e.id === asset.employee_id)?.full_name || '') : ''}"`,
      `"${asset.notes || ''}"`
    ].join(','));

    const csvContent = [csvHeaders, ...csvRows].join('\n');
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `assets_export_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();

    toast({
      title: "Export thành công",
      description: `Đã export ${assets.length} tài sản`,
    });
  };

  // Get option info helpers
  const getStatusInfo = (status: string) => {
    return statusOptions.find(opt => opt.value === status) || statusOptions[0];
  };

  const getConditionInfo = (condition: string) => {
    return conditionOptions.find(opt => opt.value === condition) || conditionOptions[1];
  };

  const getCategoryInfo = (category: string) => {
    return categoryOptions.find(opt => opt.value === category) || categoryOptions[categoryOptions.length - 1];
  };

  // Filter options for AssetTableHeader
  const filterOptions: FilterOption[] = [
    { value: 'all', label: 'Tất cả', count: totalCount },
    { value: 'ACTIVE', label: 'Hoạt động' },
    { value: 'MAINTENANCE', label: 'Bảo trì' },
    { value: 'RETIRED', label: 'Ngừng dùng' },
  ];

  // Generate Year Options
  const currentYear = new Date().getFullYear();
  const yearOptions = Array.from({ length: 11 }, (_, i) => currentYear - i); // Last 10 years + current year

  return (
    <div className="asset-container p-0 animate-in fade-in duration-500 overflow-x-hidden">
      <style dangerouslySetInnerHTML={{ __html: ASSET_MANAGER_STYLE }} />
      <div className="w-full space-y-6">
        <Card className="asset-card overflow-hidden border-none shadow-xl">
          <div className="header-gradient">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="flex items-center gap-5">
                <div className="h-14 w-14 rounded-3xl bg-zinc-900 flex items-center justify-center text-white shadow-lg shadow-zinc-200">
                  <Package className="h-7 w-7" />
                </div>
                <div>
                  <h1 className="text-3xl font-black tracking-tight text-zinc-900 leading-none mb-1.5 font-geist">Cửa hàng Tài sản</h1>
                  <p className="text-zinc-500 font-medium tracking-tight">Hệ thống quản lý trang thiết bị doanh nghiệp</p>
                </div>
              </div>

              <HeaderActionButtonGroup className="bg-zinc-100/50 p-1.5 rounded-2xl border border-zinc-100/50">
                <HeaderActionButton icon={RefreshCw} onClick={() => loadAssets()}>
                  Làm mới
                </HeaderActionButton>
                <HeaderActionButton icon={Upload} onClick={() => setShowImportDialog(true)}>
                  Import
                </HeaderActionButton>
                <HeaderActionButton icon={Download} onClick={handleExportCSV}>
                  Export CSV
                </HeaderActionButton>
                <HeaderActionButton icon={RotateCcw} onClick={resetColumnWidths} title="Reset Columns">
                  Reset
                </HeaderActionButton>
                
                <div className="w-px h-6 bg-zinc-200 mx-1 hidden lg:block"></div>
                
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <HeaderActionButton 
                      icon={ClipboardList} 
                      className="bg-white text-red-600 hover:bg-red-50 border-red-200 shadow-sm"
                    >
                      Báo cáo
                    </HeaderActionButton>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56 rounded-xl shadow-xl border-zinc-100 p-2">
                    <DropdownMenuLabel className="text-zinc-500 font-bold text-[10px] uppercase tracking-widest px-2 py-1.5">Hệ thống báo cáo</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => navigate('/reports/inventory')} className="rounded-lg gap-2 cursor-pointer py-2.5">
                      <BarChart3 className="h-4 w-4 text-blue-500" />
                      <div className="flex flex-col">
                        <span className="font-semibold text-sm">Báo cáo tồn kho</span>
                        <span className="text-[10px] text-zinc-400">Số lượng & giá trị tài sản</span>
                      </div>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => navigate('/reports/maintenance')} className="rounded-lg gap-2 cursor-pointer py-2.5">
                      <History className="h-4 w-4 text-orange-500" />
                      <div className="flex flex-col">
                        <span className="font-semibold text-sm">Lịch sử bảo trì</span>
                        <span className="text-[10px] text-zinc-400">Chi phí & nhật ký sửa chữa</span>
                      </div>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => navigate('/reports')} className="rounded-lg gap-2 cursor-pointer py-2.5">
                      <FileText className="h-4 w-4 text-green-500" />
                      <div className="flex flex-col">
                        <span className="font-semibold text-sm">Tổng hợp IT</span>
                        <span className="text-[10px] text-zinc-400">Tóm tắt hạ tầng thiết bị</span>
                      </div>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>

                {can.addAsset() && (
                  <HeaderActionButton 
                    icon={Plus} 
                    onClick={() => setShowAssignmentWizard(true)}
                    className="bg-red-600 text-white hover:bg-red-700 border-transparent shadow-md transition-all hover:scale-[1.02] active:scale-[0.98]"
                  >
                    Cấp phát
                  </HeaderActionButton>
                )}
                {can.addAsset() && (
                  <HeaderActionButton 
                    icon={Plus} 
                    onClick={() => handleOpenDialog()}
                    className="bg-zinc-900 text-white hover:bg-zinc-800 border-transparent shadow-md transition-all hover:scale-[1.02] active:scale-[0.98]"
                  >
                    Thêm mới
                  </HeaderActionButton>
                )}
              </HeaderActionButtonGroup>
            </div>
          </div>

          <CardHeader className="p-8 pb-4 space-y-6 border-b border-zinc-100">
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-center">
              <div className="xl:col-span-5 w-full">
                <AssetTableHeader
                  searchValue={searchTerm}
                  onSearchChange={setSearchTerm}
                  searchPlaceholder="Tìm kiếm tài sản (tên, mã, bộ phận)..."
                  filters={filterOptions}
                  activeFilter={statusFilter}
                  onFilterChange={setStatusFilter}
                />
              </div>
              
              <div className="xl:col-span-7 flex flex-wrap items-center gap-2 justify-end">
                <div className="bg-zinc-50 p-1 rounded-xl border border-zinc-100 flex items-center gap-1 flex-wrap">
                  {/* Category Filter */}
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-9 w-[160px] justify-between text-sm font-semibold text-zinc-600 hover:bg-zinc-100/50"
                      >
                        <div className="flex items-center gap-2 truncate">
                          <span className="truncate">
                            {categoryFilter === 'all' 
                              ? "Tất cả danh mục" 
                              : (categoryOptions.find(opt => opt.value === categoryFilter)?.label || "Danh mục...")}
                          </span>
                        </div>
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[200px] p-0 rounded-xl shadow-xl border-zinc-100" align="start">
                      <Command>
                        <CommandInput placeholder="Tìm danh mục..." className="h-9" />
                        <CommandList>
                          <CommandEmpty>Không thấy.</CommandEmpty>
                          <CommandGroup>
                            <CommandItem
                              value="all"
                              onSelect={() => setCategoryFilter('all')}
                              className="cursor-pointer"
                            >
                              <Check className={cn("mr-2 h-4 w-4", categoryFilter === 'all' ? "opacity-100" : "opacity-0")} />
                              Tất cả danh mục
                            </CommandItem>
                            {categoryOptions.map((opt) => (
                              <CommandItem
                                key={opt.value}
                                value={opt.label}
                                onSelect={() => setCategoryFilter(opt.value)}
                                className="cursor-pointer"
                              >
                                <Check className={cn("mr-2 h-4 w-4", categoryFilter === opt.value ? "opacity-100" : "opacity-0")} />
                                {opt.icon} {opt.label}
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>

                  <div className="hidden sm:block w-px h-4 bg-zinc-200"></div>
                  
                  {/* Year Filter */}
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-9 w-[130px] justify-between text-sm font-semibold text-zinc-600 hover:bg-zinc-100/50"
                      >
                        <div className="flex items-center gap-2 truncate">
                          <span className="truncate">
                            {purchaseYearFilter === 'all' ? "Tất cả các năm" : purchaseYearFilter}
                          </span>
                        </div>
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[150px] p-0 rounded-xl shadow-xl border-zinc-100" align="start">
                      <Command>
                        <CommandInput placeholder="Tìm năm..." className="h-9" />
                        <CommandList>
                          <CommandEmpty>Không thấy.</CommandEmpty>
                          <CommandGroup>
                            <CommandItem
                              value="all"
                              onSelect={() => setPurchaseYearFilter('all')}
                              className="cursor-pointer"
                            >
                              <Check className={cn("mr-2 h-4 w-4", purchaseYearFilter === 'all' ? "opacity-100" : "opacity-0")} />
                              Tất cả các năm
                            </CommandItem>
                            {yearOptions.map((year) => (
                              <CommandItem
                                key={year}
                                value={year.toString()}
                                onSelect={() => setPurchaseYearFilter(year.toString())}
                                className="cursor-pointer"
                              >
                                <Check className={cn("mr-2 h-4 w-4", purchaseYearFilter === year.toString() ? "opacity-100" : "opacity-0")} />
                                {year}
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>

                  <div className="hidden sm:block w-px h-4 bg-zinc-200"></div>

                  {/* Department Filter */}
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-9 w-[160px] justify-between text-sm font-semibold text-zinc-600 hover:bg-zinc-100/50"
                      >
                        <div className="flex items-center gap-2 truncate">
                          <span className="truncate">
                            {departmentFilter === 'all' ? "Tất cả bộ phận" : departmentFilter}
                          </span>
                        </div>
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[200px] p-0 rounded-xl shadow-xl border-zinc-100" align="start">
                      <Command>
                        <CommandInput placeholder="Tìm bộ phận..." className="h-9" />
                        <CommandList>
                          <CommandEmpty>Không thấy.</CommandEmpty>
                          <CommandGroup>
                            <CommandItem
                              value="all"
                              onSelect={() => setDepartmentFilter('all')}
                              className="cursor-pointer"
                            >
                              <Check className={cn("mr-2 h-4 w-4", departmentFilter === 'all' ? "opacity-100" : "opacity-0")} />
                              Tất cả bộ phận
                            </CommandItem>
                            {departments.map((dept) => (
                              <CommandItem
                                key={dept}
                                value={dept}
                                onSelect={() => setDepartmentFilter(dept)}
                                className="cursor-pointer"
                              >
                                <Check className={cn("mr-2 h-4 w-4", departmentFilter === dept ? "opacity-100" : "opacity-0")} />
                                {dept}
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                  
                  <div className="hidden sm:block w-px h-4 bg-zinc-200"></div>
                  
                  {/* Searchable Employee Filter */}
                  <Popover open={openEmployeeFilterCombobox} onOpenChange={setOpenEmployeeFilterCombobox}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        role="combobox"
                        aria-expanded={openEmployeeFilterCombobox}
                        className="h-9 w-[180px] justify-between text-sm font-semibold text-zinc-600 hover:bg-zinc-100/50"
                      >
                        <div className="flex items-center gap-2 truncate">
                          <User className="h-4 w-4 shrink-0 opacity-50" />
                          <span className="truncate">
                            {employeeFilter === 'all' 
                              ? "Tất cả nhân viên" 
                              : (employees.find(e => e.id === employeeFilter)?.full_name || "Nhân viên...")}
                          </span>
                        </div>
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[200px] p-0 rounded-xl shadow-xl border-zinc-100">
                      <Command>
                        <CommandInput placeholder="Tìm nhân viên..." className="h-9" />
                        <CommandList>
                          <CommandEmpty>Không tìm thấy.</CommandEmpty>
                          <CommandGroup>
                            <CommandItem
                              value="all"
                              onSelect={() => {
                                setEmployeeFilter('all');
                                setOpenEmployeeFilterCombobox(false);
                              }}
                              className="flex items-center gap-2"
                            >
                              <Check className={cn("h-4 w-4", employeeFilter === 'all' ? "opacity-100" : "opacity-0")} />
                              Tất cả nhân viên
                            </CommandItem>
                            {employees.map((emp) => (
                              <CommandItem
                                key={emp.id}
                                value={emp.full_name}
                                onSelect={() => {
                                  setEmployeeFilter(emp.id);
                                  setOpenEmployeeFilterCombobox(false);
                                }}
                                className="flex items-center gap-2"
                              >
                                <Check className={cn("h-4 w-4", employeeFilter === emp.id ? "opacity-100" : "opacity-0")} />
                                <div className="flex flex-col">
                                  <span className="font-medium">{emp.full_name}</span>
                                  <span className="text-[10px] text-zinc-400">{emp.department}</span>
                                </div>
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <div className="flex items-center gap-3">
                <Badge variant="secondary" className="bg-zinc-100 text-zinc-600 border-none rounded-lg px-3 py-1 font-bold">
                  {totalCount} TÀI SẢN
                </Badge>
                <span className="text-zinc-400 text-sm font-medium">
                  Trang {currentPage} trên {totalPages}
                </span>
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-0">
            <div className="bg-zinc-50/50">
              <BulkActionToolbar
                selectedCount={selectedIds.size}
                totalCount={assets.length}
                allSelected={selectedIds.size === assets.length && assets.length > 0}
                onSelectAll={handleSelectAll}
                onBulkDelete={() => setShowBulkDeleteDialog(true)}
                itemName="tài sản"
                actions={
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => handlePrintLabels(assets.filter(a => selectedIds.has(a.id)))}
                    className="bg-white text-zinc-700 hover:bg-zinc-50 border-zinc-200 gap-2 h-9 rounded-lg px-4"
                  >
                    <Printer className="h-4 w-4" />
                    In {selectedIds.size} tem
                  </Button>
                }
              />
            </div>

            <div className="overflow-x-auto">
              <Table className="table-fixed">
                <TableHeader>
                  <TableRow>
                    <ResizableTableHead
                      columnKey="checkbox"
                      width={columnWidths.checkbox}
                      minWidth={50}
                      onResizeStart={handleResizeStart}
                      isResizing={resizingColumn === 'checkbox'}
                      className="w-[50px]"
                    >
                      {/* Checkbox header handled by BulkActionToolbar */}
                    </ResizableTableHead>
                    <ResizableTableHead
                      columnKey="asset_code"
                      width={columnWidths.asset_code}
                      minWidth={120}
                      onResizeStart={handleResizeStart}
                      isResizing={resizingColumn === 'asset_code'}
                    >
                      Mã tài sản
                    </ResizableTableHead>
                    <ResizableTableHead
                      columnKey="label_asset_code"
                      width={columnWidths.label_asset_code}
                      minWidth={120}
                      onResizeStart={handleResizeStart}
                      isResizing={resizingColumn === 'label_asset_code'}
                    >
                      Mã in tem
                    </ResizableTableHead>
                    <TableHead className="w-[80px]">Bản in</TableHead>
                    <ResizableTableHead
                      columnKey="asset_name"
                      width={columnWidths.asset_name}
                      minWidth={150}
                      onResizeStart={handleResizeStart}
                      isResizing={resizingColumn === 'asset_name'}
                    >
                      Tên tài sản
                    </ResizableTableHead>
                    <ResizableTableHead
                      columnKey="category"
                      width={columnWidths.category}
                      minWidth={120}
                      onResizeStart={handleResizeStart}
                      isResizing={resizingColumn === 'category'}
                    >
                      Danh mục
                    </ResizableTableHead>
                    <ResizableTableHead
                      columnKey="department"
                      width={columnWidths.department}
                      minWidth={100}
                      onResizeStart={handleResizeStart}
                      isResizing={resizingColumn === 'department'}
                    >
                      Bộ phận
                    </ResizableTableHead>
                    <ResizableTableHead
                      columnKey="status"
                      width={columnWidths.status}
                      minWidth={120}
                      onResizeStart={handleResizeStart}
                      isResizing={resizingColumn === 'status'}
                    >
                      Trạng thái
                    </ResizableTableHead>
                    <ResizableTableHead
                      columnKey="condition"
                      width={columnWidths.condition}
                      minWidth={100}
                      onResizeStart={handleResizeStart}
                      isResizing={resizingColumn === 'condition'}
                    >
                      Tình trạng
                    </ResizableTableHead>
                    <ResizableTableHead
                      columnKey="quantity"
                      width={columnWidths.quantity}
                      minWidth={100}
                      onResizeStart={handleResizeStart}
                      isResizing={resizingColumn === 'quantity'}
                    >
                      Số lượng
                    </ResizableTableHead>
                    <ResizableTableHead
                      columnKey="price"
                      width={columnWidths.price}
                      minWidth={120}
                      onResizeStart={handleResizeStart}
                      isResizing={resizingColumn === 'price'}
                    >
                      Giá mua
                    </ResizableTableHead>
                    <ResizableTableHead
                      columnKey="actions"
                      width={columnWidths.actions}
                      minWidth={120}
                      onResizeStart={handleResizeStart}
                      isResizing={resizingColumn === 'actions'}
                    >
                      Thao tác
                    </ResizableTableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    // Loading skeleton
                    Array.from({ length: pageSize }).map((_, i) => (
                      <TableRow key={i}>
                        <TableCell colSpan={11}>
                          <div className="h-12 bg-muted animate-pulse rounded" />
                        </TableCell>
                      </TableRow>
                    ))
                  ) : assets.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={11} className="text-center py-8">
                        <Package className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                        <p className="text-muted-foreground">Không tìm thấy tài sản nào</p>
                      </TableCell>
                    </TableRow>
                  ) : (
                    assets.map((asset) => {
                      const statusInfo = getStatusInfo(asset.status);
                      const conditionInfo = getConditionInfo(asset.condition);
                      const categoryInfo = getCategoryInfo(asset.category);

                      return (
                        <TableRow key={asset.id}>
                          <TableCell style={{ width: `${columnWidths.checkbox}px` }}>
                            <input
                              type="checkbox"
                              checked={selectedIds.has(asset.id)}
                              onChange={() => handleSelectToggle(asset.id)}
                              className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary cursor-pointer"
                            />
                          </TableCell>
                          <TableCell style={{ width: `${columnWidths.asset_code}px` }}>
                            <div className="font-mono text-sm truncate">{asset.asset_code}</div>
                          </TableCell>
                          <TableCell style={{ width: `${columnWidths.label_asset_code}px` }}>
                            {asset.label_asset_code ? (
                              <Badge variant="outline" className="font-mono text-[11px] bg-amber-50 text-amber-700 border-amber-200">
                                {asset.label_asset_code}
                              </Badge>
                            ) : (
                              <span className="text-zinc-300 text-[10px] italic">Chưa gán</span>
                            )}
                          </TableCell>
                          <TableCell className="w-[80px]">
                             <Input 
                               type="number" 
                               min="1" 
                               max="50"
                               className="h-8 w-14 text-center px-1"
                               value={printQuantities[asset.id] || 1}
                               onChange={(e) => setPrintQuantities(prev => ({...prev, [asset.id]: parseInt(e.target.value) || 1}))}
                             />
                          </TableCell>
                          <TableCell style={{ width: `${columnWidths.asset_name}px` }}>
                            <div>
                              <div className="font-medium truncate">{asset.asset_name}</div>
                              {asset.employee_id && (
                                <div className="text-xs text-muted-foreground flex items-center gap-1 truncate">
                                  <User className="h-3 w-3 flex-shrink-0" />
                                  {employees.find(e => e.id === asset.employee_id)?.full_name || 'N/A'}
                                </div>
                              )}
                            </div>
                          </TableCell>
                          <TableCell style={{ width: `${columnWidths.category}px` }}>
                            <Badge variant="outline" className="gap-1 truncate">
                              <span>{categoryInfo.icon}</span>
                              {categoryInfo.label}
                            </Badge>
                          </TableCell>
                          <TableCell style={{ width: `${columnWidths.department}px` }}>
                            <Badge variant="secondary" className="truncate">{asset.department}</Badge>
                          </TableCell>
                          <TableCell style={{ width: `${columnWidths.status}px` }}>
                            <Badge className={`${statusInfo.color} truncate`}>
                              {statusInfo.icon} {statusInfo.label}
                            </Badge>
                          </TableCell>
                          <TableCell style={{ width: `${columnWidths.condition}px` }}>
                            <Badge className={`${conditionInfo.color} truncate`}>
                              {conditionInfo.icon} {conditionInfo.label}
                            </Badge>
                          </TableCell>
                          <TableCell style={{ width: `${columnWidths.quantity}px` }}>
                            <div className="flex flex-col">
                              <span className="font-medium">{asset.quantity || 1}</span>
                              {asset.quantity_allocated && asset.quantity_allocated > 0 ? (
                                <span className="text-xs text-muted-foreground">
                                  Đã dùng: {asset.quantity_allocated}
                                </span>
                              ) : null}
                            </div>
                          </TableCell>
                          <TableCell style={{ width: `${columnWidths.price}px` }}>
                            <div className="text-sm truncate">
                              {asset.purchase_price ?
                                `${(asset.purchase_price / 1000000).toFixed(1)}M` :
                                '-'
                              }
                              {asset.purchase_date && (
                                <div className="text-xs text-muted-foreground flex items-center gap-1 truncate">
                                  <Calendar className="h-3 w-3 flex-shrink-0" />
                                  {new Date(asset.purchase_date).toLocaleDateString('vi-VN')}
                                </div>
                              )}
                            </div>
                          </TableCell>
                          <TableCell style={{ width: `${columnWidths.actions}px` }}>
                            <div className="flex gap-2">
                              {can.editAsset() && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleOpenDialog(asset)}
                                  className="min-h-[40px] min-w-[40px]"
                                  title="Sửa"
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                              )}
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setSelectedAssetForMaintenance({ id: asset.id, name: asset.asset_name })}
                                className="min-h-[40px] min-w-[40px]"
                                title="Lịch sử bảo trì / Sửa chữa"
                              >
                                <Wrench className="h-4 w-4" />
                              </Button>
                              {can.deleteAsset() && (
                                <AlertDialog>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={(e) => {
                                      e.preventDefault();
                                      handleDelete(asset.id);
                                    }}
                                    className="min-h-[40px] min-w-[40px]"
                                    title="Xóa"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </AlertDialog>
                              )}
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handlePrintLabels([asset])}
                                className="min-h-[40px] min-w-[40px]"
                                title="In tem"
                              >
                                <Printer className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>

            {/* Pagination Controls */}
            {!loading && totalCount > 0 && (
              <PaginationControls
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
                totalItems={totalCount}
                itemsPerPage={pageSize}
                label="tài sản"
              />
            )}
          </CardContent>
        </Card>

      {/* Bulk Delete Confirmation Dialog */}
      <AlertDialog open={showBulkDeleteDialog} onOpenChange={setShowBulkDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xác nhận xóa hàng loạt</AlertDialogTitle>
            <AlertDialogDescription>
              Bạn có chắc chắn muốn xóa {selectedIds.size} tài sản đã chọn?
              Hành động này không thể hoàn tác.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction onClick={handleBulkDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Xóa {selectedIds.size} tài sản
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Create/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingAsset ? 'Sửa Tài Sản' : 'Thêm Tài Sản'}
            </DialogTitle>
            <DialogDescription>
              {editingAsset
                ? 'Cập nhật thông tin tài sản'
                : 'Tạo tài sản mới trong hệ thống'
              }
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-6">
            <Tabs defaultValue="basic" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="basic">Thông tin cơ bản</TabsTrigger>
                <TabsTrigger value="details">Chi tiết</TabsTrigger>
                <TabsTrigger value="notes">Ghi chú</TabsTrigger>
              </TabsList>

              <TabsContent value="basic" className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="asset_code">Mã tài sản *</Label>
                    <Input
                      id="asset_code"
                      value={formData.asset_code}
                      onChange={(e) => setFormData(prev => ({ ...prev, asset_code: e.target.value }))}
                      placeholder="VD: IT001, HR002"
                      required
                      className="min-h-[44px] md:min-h-[40px]"
                    />
                  </div>

                  <div>
                    <Label htmlFor="asset_name">Tên tài sản *</Label>
                    <Input
                      id="asset_name"
                      value={formData.asset_name}
                      onChange={(e) => setFormData(prev => ({ ...prev, asset_name: e.target.value }))}
                      placeholder="VD: MacBook Pro 16 inch"
                      required
                      className="min-h-[44px] md:min-h-[40px]"
                    />
                  </div>

                  <div>
                    <Label htmlFor="serial_number">Số serial</Label>
                    <Input
                      id="serial_number"
                      value={formData.serial_number}
                      onChange={(e) => setFormData(prev => ({ ...prev, serial_number: e.target.value }))}
                      placeholder="VD: C02X..."
                      className="min-h-[44px] md:min-h-[40px]"
                    />
                  </div>

                  <div>
                    <Label htmlFor="label_asset_code" className="text-blue-600 font-bold">Mã in tem (Label Code)</Label>
                    <Input
                      id="label_asset_code"
                      value={formData.label_asset_code || ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, label_asset_code: e.target.value }))}
                      placeholder="Tự động tăng..."
                      className="min-h-[44px] md:min-h-[40px] border-blue-200 bg-blue-50/30"
                    />
                  </div>

                  <div>
                    <Label htmlFor="category">Danh mục *</Label>
                    <Select 
                      value={formData.category} 
                      onValueChange={(value) => setFormData(prev => ({ ...prev, category: value }))}
                    >
                      <SelectTrigger className="w-full h-10 bg-white">
                        <SelectValue placeholder="Chọn danh mục..." />
                      </SelectTrigger>
                      <SelectContent>
                        {categoryOptions.map(option => (
                          <SelectItem key={option.value} value={option.value}>
                            <span className="flex items-center gap-2">
                              <span>{option.icon}</span>
                              <span>{option.label}</span>
                            </span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="department">Bộ phận *</Label>
                    <Popover open={openEmployeeCombobox} onOpenChange={setOpenEmployeeCombobox}>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          role="combobox"
                          aria-expanded={openEmployeeCombobox}
                          className="w-full h-10 justify-between bg-white px-3 font-normal"
                        >
                          {formData.department || "Chọn bộ phận..."}
                          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
                        <Command>
                          <CommandInput placeholder="Tìm bộ phận..." className="h-9" />
                          <CommandList>
                            <CommandEmpty>Không thấy bộ phận.</CommandEmpty>
                            <CommandGroup>
                              {departments.map((dept) => (
                                <CommandItem
                                  key={dept}
                                  value={dept}
                                  onSelect={(currentValue) => {
                                    setFormData(prev => ({ ...prev, department: currentValue }));
                                    setOpenEmployeeCombobox(false);
                                  }}
                                  className="cursor-pointer"
                                >
                                  <Check
                                    className={cn(
                                      "mr-2 h-4 w-4",
                                      formData.department === dept ? "opacity-100" : "opacity-0"
                                    )}
                                  />
                                  {dept}
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                    {/* Fallback for external department if needed managed by logic already */}
                  </div>

                  {formData.category === 'SOFTWARE' && (
                    <div className="md:col-span-2 border-t pt-4 mt-2 space-y-4">
                      <div className="flex items-center gap-2 text-primary font-semibold text-sm mb-1 uppercase tracking-wider">
                        <ClipboardList className="h-4 w-4" />
                        Thông tin bản quyền (Software License)
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="software_license_id">ID Bản quyền / License Key</Label>
                          <Input
                            id="software_license_id"
                            value={formData.software_license_id || ''}
                            onChange={(e) => setFormData(prev => ({ ...prev, software_license_id: e.target.value }))}
                            placeholder="VD: ABCD-1234-..."
                            className="min-h-[44px] md:min-h-[40px]"
                          />
                        </div>
                        <div>
                          <Label htmlFor="vendor_name">Tên Nhà cung cấp (Vendor)</Label>
                          <Input
                            id="vendor_name"
                            value={formData.vendor_name || ''}
                            onChange={(e) => setFormData(prev => ({ ...prev, vendor_name: e.target.value }))}
                            placeholder="VD: Microsoft, JetBrains..."
                            className="min-h-[44px] md:min-h-[40px]"
                          />
                        </div>
                        <div>
                          <Label htmlFor="seat_count">Số lượng Seat / User</Label>
                          <Input
                            id="seat_count"
                            type="number"
                            min="1"
                            value={formData.seat_count || 1}
                            onChange={(e) => setFormData(prev => ({ ...prev, seat_count: parseInt(e.target.value) || 1 }))}
                            className="min-h-[44px] md:min-h-[40px]"
                          />
                        </div>
                        <div>
                          <Label htmlFor="licensing_type">Loại bản quyền</Label>
                          <Select 
                            value={formData.licensing_type || 'SUBSCRIPTION'} 
                            onValueChange={(value) => setFormData(prev => ({ ...prev, licensing_type: value }))}
                          >
                            <SelectTrigger className="w-full h-10 bg-white">
                              <SelectValue placeholder="Loại bản quyền..." />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="PERPETUAL">Vĩnh viễn (Perpetual)</SelectItem>
                              <SelectItem value="SUBSCRIPTION">Trả phí định kỳ (Subscription)</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        {formData.licensing_type === 'SUBSCRIPTION' && (
                          <>
                            <div>
                              <Label htmlFor="billing_cycle">Chu kỳ thanh toán</Label>
                              <Select 
                                value={formData.billing_cycle || 'YEARLY'} 
                                onValueChange={(value) => setFormData(prev => ({ ...prev, billing_cycle: value }))}
                              >
                                <SelectTrigger className="w-full h-10 bg-white">
                                  <SelectValue placeholder="Chu kỳ..." />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="MONTHLY">Hàng tháng</SelectItem>
                                  <SelectItem value="QUARTERLY">Hàng quý</SelectItem>
                                  <SelectItem value="YEARLY">Hàng năm</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            <div>
                              <Label htmlFor="subscription_renew_date">Ngày gia hạn tiếp theo</Label>
                              <Input
                                id="subscription_renew_date"
                                type="date"
                                value={formData.subscription_renew_date || ''}
                                onChange={(e) => setFormData(prev => ({ ...prev, subscription_renew_date: e.target.value }))}
                                className="min-h-[44px] md:min-h-[40px]"
                              />
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </TabsContent>

              <TabsContent value="details" className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="status">Trạng thái</Label>
                    <Select 
                      value={formData.status} 
                      onValueChange={(value) => setFormData(prev => ({ ...prev, status: value as any }))}
                    >
                      <SelectTrigger className="w-full h-10 bg-white">
                        <SelectValue placeholder="Trạng thái..." />
                      </SelectTrigger>
                      <SelectContent>
                        {statusOptions.map(option => (
                          <SelectItem key={option.value} value={option.value}>
                            <span className="flex items-center gap-2">
                              <span>{option.icon}</span>
                              <span>{option.label}</span>
                            </span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="condition">Tình trạng</Label>
                    <Select 
                      value={formData.condition} 
                      onValueChange={(value) => setFormData(prev => ({ ...prev, condition: value as any }))}
                    >
                      <SelectTrigger className="w-full h-10 bg-white">
                        <SelectValue placeholder="Tình trạng..." />
                      </SelectTrigger>
                      <SelectContent>
                        {conditionOptions.map(option => (
                          <SelectItem key={option.value} value={option.value}>
                            <span className="flex items-center gap-2">
                              <span>{option.icon}</span>
                              <span>{option.label}</span>
                            </span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <Label htmlFor="quantity">Số lượng (Tổng) *</Label>
                      <span className="text-xs text-muted-foreground font-medium bg-slate-100 px-2 py-0.5 rounded">Đã dùng: {formData.quantity_allocated || 0} / {formData.quantity || 1}</span>
                    </div>
                    <Input
                      id="quantity"
                      type="number"
                      min="1"
                      value={formData.quantity}
                      onChange={(e) => setFormData(prev => ({
                        ...prev,
                        quantity: parseInt(e.target.value) || 1
                      }))}
                      className="min-h-[44px] md:min-h-[40px]"
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="purchase_date">Ngày mua</Label>
                    <Input
                      id="purchase_date"
                      type="date"
                      value={formData.purchase_date}
                      onChange={(e) => setFormData(prev => ({ ...prev, purchase_date: e.target.value }))}
                      className="min-h-[44px] md:min-h-[40px]"
                    />
                  </div>

                  <div>
                    <Label htmlFor="purchase_price">Giá mua (VND)</Label>
                    <Input
                      id="purchase_price"
                      type="number"
                      min="0"
                      value={formData.purchase_price}
                      onChange={(e) => setFormData(prev => ({
                        ...prev,
                        purchase_price: parseInt(e.target.value) || 0
                      }))}
                      placeholder="0"
                      className="min-h-[44px] md:min-h-[40px]"
                    />
                  </div>

                  <div>
                    <Label htmlFor="current_value">Khấu hao / Giá trị còn lại (VND)</Label>
                    <Input
                      id="current_value"
                      type="number"
                      min="0"
                      value={formData.current_value}
                      onChange={(e) => setFormData(prev => ({
                        ...prev,
                        current_value: parseInt(e.target.value) || 0
                      }))}
                      placeholder="0"
                      className="min-h-[44px] md:min-h-[40px]"
                    />
                  </div>

                  <div>
                    <Label htmlFor="warranty_end_date">Ngày hết bảo hành</Label>
                    <Input
                      id="warranty_end_date"
                      type="date"
                      value={formData.warranty_end_date}
                      onChange={(e) => setFormData(prev => ({ ...prev, warranty_end_date: e.target.value }))}
                      className="min-h-[44px] md:min-h-[40px]"
                    />
                  </div>

                  <div>
                    <Label>Số serial (Readonly)</Label>
                    <Input
                      readOnly
                      value={formData.serial_number}
                      className="min-h-[44px] md:min-h-[40px] bg-slate-50 text-slate-500 cursor-not-allowed"
                    />
                  </div>

                  <div>
                    <Label htmlFor="supplier">Nhà cung cấp</Label>
                    <Input
                      id="supplier"
                      value={formData.supplier}
                      onChange={(e) => setFormData(prev => ({ ...prev, supplier: e.target.value }))}
                      placeholder="Tên vendor"
                      className="min-h-[44px] md:min-h-[40px]"
                    />
                  </div>

                  <div>
                    <Label htmlFor="location">Vị trí vật lý</Label>
                    <Input
                      id="location"
                      value={formData.location}
                      onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))}
                      placeholder="Ví dụ: Tầng 3, Kho IT..."
                      className="min-h-[44px] md:min-h-[40px]"
                    />
                  </div>

                  <div className="md:col-span-2 space-y-2 border-t pt-4 mt-2">
                    <Label htmlFor="budget_item_id" className="flex items-center gap-2 font-bold text-zinc-700">
                      Hạng mục ngân sách quyết toán
                      {formData.budget_item_id && formData.purchase_date && (() => {
                        const selectedItem = budgetItems.find(bi => bi.id === formData.budget_item_id);
                        const purchaseYear = new Date(formData.purchase_date).getFullYear();
                        if (selectedItem && selectedItem.year !== purchaseYear) {
                          return (
                            <Badge variant="destructive" className="animate-pulse py-0 h-5 text-[10px] bg-red-500">
                              Sai năm ({selectedItem.year} vs {purchaseYear})
                            </Badge>
                          );
                        }
                        return null;
                      })()}
                    </Label>
                    <Select 
                      value={formData.budget_item_id || 'none'} 
                      onValueChange={(val) => setFormData(prev => ({ ...prev, budget_item_id: val === 'none' ? null : val }))}
                    >
                      <SelectTrigger className="w-full h-10 bg-white border-zinc-200 focus:ring-zinc-900">
                        <SelectValue placeholder="Chọn hạng mục ngân sách..." />
                      </SelectTrigger>
                      <SelectContent className="max-h-[300px] rounded-xl shadow-2xl">
                        <SelectItem value="none" className="font-medium text-zinc-500">Không liên kết ngân sách (Bỏ qua đối soát)</SelectItem>
                        {Array.from(new Set(budgetItems.map(bi => bi.year))).sort((a, b) => b - a).map(year => (
                          <div key={year}>
                            <div className="px-2 py-1.5 text-[10px] font-black text-zinc-400 bg-zinc-50/50 uppercase tracking-widest">Năm {year}</div>
                            {budgetItems.filter(bi => bi.year === year).map(bi => (
                              <SelectItem key={bi.id} value={bi.id} className="pl-6 font-medium">
                                {bi.name} <span className="ml-2 text-[10px] text-zinc-400">({(bi.planned_amount - (bi.actual_spent || 0)).toLocaleString()}đ còn lại)</span>
                              </SelectItem>
                            ))}
                          </div>
                        ))}
                      </SelectContent>
                    </Select>
                    
                    {formData.budget_item_id && formData.purchase_date && (() => {
                      const selectedItem = budgetItems.find(bi => bi.id === formData.budget_item_id);
                      const purchaseYear = new Date(formData.purchase_date).getFullYear();
                      if (selectedItem && selectedItem.year !== purchaseYear) {
                        const suggestion = budgetItems.find(bi => bi.year === purchaseYear && bi.name === selectedItem.name);
                        if (suggestion) {
                          return (
                            <div className="flex items-center gap-2 mt-1">
                              <Button 
                                type="button" 
                                variant="outline" 
                                size="sm" 
                                className="h-7 text-[10px] font-bold border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 px-3 rounded-full"
                                onClick={() => setFormData(prev => ({ ...prev, budget_item_id: suggestion.id }))}
                              >
                                <RotateCcw className="w-3 h-3 mr-1" /> Chuyển sang ngân sách "{suggestion.name}" năm {purchaseYear}
                              </Button>
                            </div>
                          );
                        }
                      }
                      return null;
                    })()}
                    <p className="text-[10px] text-zinc-400 italic">Lưu ý: Việc liên kết ngân sách giúp hệ thống đối soát chi phí đầu tư chính xác theo từng năm tài chính.</p>
                  </div>

                  <div className="md:col-span-2 flex flex-col gap-2">
                    <Label htmlFor="assigned_to">Người phụ trách (custodian)</Label>
                    <Popover open={openEmployeeCombobox} onOpenChange={setOpenEmployeeCombobox}>
                      <PopoverTrigger asChild>
                        <button
                          role="combobox"
                          aria-expanded={openEmployeeCombobox}
                          className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {formData.employee_id
                            ? employees.find((e) => e.id === formData.employee_id)?.full_name
                            : "Chọn nhân viên..."}
                          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </button>
                      </PopoverTrigger>
                      <PopoverContent className="w-[400px] p-0" align="start">
                        <Command>
                          <CommandInput placeholder="Tìm kiếm nhân viên..." />
                          <CommandList>
                            <CommandEmpty>Không tìm thấy nhân viên.</CommandEmpty>
                            <CommandGroup heading="Danh sách nhân viên">
                              {employees.map((employee) => (
                                <CommandItem
                                  key={employee.id}
                                  value={`${employee.full_name} ${employee.employee_code} ${employee.email}`}
                                  onSelect={() => {
                                    setFormData(prev => ({ ...prev, employee_id: employee.id }));
                                    setOpenEmployeeCombobox(false);
                                  }}
                                >
                                  <Check
                                    className={cn(
                                      "mr-2 h-4 w-4",
                                      formData.employee_id === employee.id ? "opacity-100" : "opacity-0"
                                    )}
                                  />
                                  <div className="flex flex-col">
                                    <span>{employee.full_name}</span>
                                    <span className="text-xs text-muted-foreground">
                                      {employee.employee_code} - {employee.email}
                                    </span>
                                  </div>
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="notes" className="space-y-4">
                <div>
                  <Label htmlFor="notes">Ghi chú</Label>
                  <Textarea
                    id="notes"
                    value={formData.notes}
                    onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                    rows={8}
                    placeholder="Ghi chú về tài sản, lịch sử sửa chữa, thông tin bảo hành..."
                    className="min-h-[100px]"
                  />
                </div>
              </TabsContent>
            </Tabs>

            <DialogFooter className="flex-col sm:flex-row gap-2">
              <Button type="button" variant="outline" onClick={handleCloseDialog} className="min-h-[44px] md:min-h-[40px] w-full sm:w-auto">
                <X className="h-4 w-4 mr-2" />
                Hủy
              </Button>
              <Button type="submit" disabled={saving} className="min-h-[44px] md:min-h-[40px] w-full sm:w-auto">
                {saving ? (
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Save className="h-4 w-4 mr-2" />
                )}
                {editingAsset ? 'Cập nhật' : 'Tạo mới'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      {/* Import Dialog */}
      <Dialog open={showImportDialog} onOpenChange={setShowImportDialog}>
        <DialogContent className="sm:max-w-[850px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            {/* Header is handled inside AssetImportWizard */}
          </DialogHeader>
          <AssetImportWizard
            onClose={() => setShowImportDialog(false)}
            onImportComplete={(result) => {
              if (result.success) {
                loadAssets();
                // Optional: keep dialog open to show success or close it
                // setShowImportDialog(false); 
              }
            }}
          />
        </DialogContent>
      </Dialog>

      {/* Asset Maintenance Dialog */}
      {selectedAssetForMaintenance && (
        <AssetMaintenanceDialog
          open={!!selectedAssetForMaintenance}
          onOpenChange={(open) => !open && setSelectedAssetForMaintenance(null)}
          assetId={selectedAssetForMaintenance?.id || ''}
          assetName={selectedAssetForMaintenance?.name || ''}
        />
      )}

      {/* Asset Assignment Wizard */}
      <AssetAssignmentWizard
        open={showAssignmentWizard}
        onOpenChange={setShowAssignmentWizard}
        onSuccess={() => {
          loadAssets();
        }}
      />
    </div>
  </div>
);
};
