import { useState, useEffect, useCallback } from "react";
import { EmailTemplateManager } from "@/components/EmailTemplateManager";
import EnhancedAppConfigManager from "@/components/EnhancedAppConfigManager";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  EnhancedDialog,
  FormContainer,
  FormSection,
  FormField,
  EnhancedInput,
  EnhancedSelect,
  SwitchField
} from "@/components/ui/enhanced-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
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
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { usePermissions } from "@/hooks/usePermissions";
import { supabase } from "@/integrations/supabase/client";
import { CandidateSource } from "@/services/candidateSourceService";
import { CandidateSourceInitializer } from "@/services/candidateSourceInitializer";
import { MasterDataInitializer } from "@/utils/initializeMasterData";
import { DatabaseHealth } from "@/utils/databaseHealth";
import { createCompanyInfoTable, verifyCompanyInfoTable } from "@/utils/createCompanyInfoTable";
import { safeUpsert } from "@/utils/safeSupabaseOperations";
import {
  Plus,
  Edit,
  Trash2,
  RefreshCw,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Users,
  MapPin,
  Save,
  X,
  Mail,
  Building,
  Search,
  Phone,
  Pencil,
} from "lucide-react";
import SimplePositionsManagement from "@/components/SimplePositionsManagement";
import { CreateInterviewerFromEmployeeDialog } from "@/components/CreateInterviewerFromEmployeeDialog";
import { positionsService, PositionOption } from "@/services/positionsService";
import {
  PageHeader,
  ResponsiveContainer,
  ResponsiveGrid,
  StatsCard,
  MobileCard
} from "@/components/ui/responsive-layout";


interface GenderOption {
  id?: number;
  code: string;
  label: string;
  is_active: boolean;
  sort_order: number;
}

import WarehouseManagement from "./WarehouseManagement";

interface LocationOption {
  id?: number;
  code: string;
  label: string;
  is_active: boolean;
  sort_order: number;
}


const ImprovedMasterDataManagement = () => {
  const { profile } = useAuth();
  const { can } = usePermissions();
  const { toast } = useToast();

  // Candidate Sources State
  const [candidateSources, setCandidateSources] = useState<CandidateSource[]>([]);
  const [selectedSource, setSelectedSource] = useState<CandidateSource | null>(null);
  const [isSourceDialogOpen, setIsSourceDialogOpen] = useState(false);
  const [sourceFormData, setSourceFormData] = useState<Partial<CandidateSource>>({});

  // Company Info State
  const [selectedCompanyInfo, setSelectedCompanyInfo] = useState<any | null>(null);
  const [isCompanyInfoDialogOpen, setIsCompanyInfoDialogOpen] = useState(false);
  const [companyInfoFormData, setCompanyInfoFormData] = useState<any>({});

  // Debug candidate sources state changes
  useEffect(() => {
    console.log('🔄 Candidate sources state updated:', candidateSources?.length || 0, 'items');
    if (candidateSources && candidateSources.length > 0) {
      console.log('Sample sources:', candidateSources.slice(0, 2).map(s => ({ code: s.code, label: s.label })));
    }
  }, [candidateSources]);

  // Individual fetch functions
  const fetchGenderOptions = async () => {
    try {
      const { data, error } = await supabase
        .from('gender_options')
        .select('*')
        .order('sort_order');

      if (error) throw error;
      setGenderOptions(data || []);
    } catch (error) {
      console.error('Error fetching gender options:', error);
      setGenderOptions([]);
    }
  };

  const fetchLocationOptions = async () => {
    try {
      const { data, error } = await supabase
        .from('location_options')
        .select('*')
        .order('sort_order');

      if (error) throw error;
      setLocationOptions(data || []);
    } catch (error) {
      console.error('Error fetching location options:', error);
      setLocationOptions([]);
    }
  };

  const fetchCandidateSources = async () => {
    try {
      const { data, error } = await supabase
        .from('candidate_sources')
        .select('*')
        .order('sort_order');

      if (error) throw error;

      // If no data exists, initialize with default sources
      if (!data || data.length === 0) {
        console.log('🔄 No candidate sources found, initializing default sources...');
        const initResult = await CandidateSourceInitializer.initializeCandidateSources();
        if (initResult.success) {
          // Fetch again after initialization
          const { data: newData, error: newError } = await supabase
            .from('candidate_sources')
            .select('*')
            .order('sort_order');

          if (newError) throw newError;
          setCandidateSources(newData || []);
        } else {
          console.error('Failed to initialize candidate sources:', initResult.message);
          setCandidateSources([]);
        }
      } else {
        setCandidateSources(data);
      }
    } catch (error) {
      console.error('Error fetching candidate sources:', error);
      setCandidateSources([]);
    }
  };

  // Bulk operations for Gender Options
  const handleGenderBulkEnable = async (ids: (string | number)[], enabled: boolean) => {
    try {
      console.log('🔄 Gender bulk enable:', { ids, enabled });

      for (const id of ids) {
        const { error } = await supabase
          .from('gender_options')
          .update({ is_active: enabled })
          .eq('id', id);

        if (error) {
          console.error(`❌ Error updating gender option ${id}:`, error);
          throw error;
        }
      }

      console.log('✅ Gender bulk update successful, refreshing data...');
      await fetchGenderOptions();

      toast({
        title: "Thành công",
        description: `Đã cập nhật ${ids.length} tùy chọn giới tính`,
      });
    } catch (error) {
      console.error('❌ Bulk gender enable error:', error);
      toast({
        title: "Lỗi",
        description: "Không thể cập nhật tùy chọn giới tính",
        variant: "destructive",
      });
      throw error;
    }
  };

  const handleGenderBulkDelete = async (ids: (string | number)[]) => {
    console.log(`🔄 Starting bulk delete for ${ids.length} gender option(s):`, ids);
    try {
      let successCount = 0;
      let errorCount = 0;

      for (const id of ids) {
        try {
          const { error } = await supabase
            .from('gender_options')
            .delete()
            .eq('id', id);

          if (error) {
            console.error(`❌ Error deleting gender option ${id}:`, error);
            errorCount++;
          } else {
            console.log(`✅ Successfully deleted gender option ${id}`);
            successCount++;
          }
        } catch (itemError) {
          console.error(`❌ Exception deleting gender option ${id}:`, itemError);
          errorCount++;
        }
      }

      await fetchGenderOptions();

      // Show success/error feedback
      if (successCount > 0) {
        toast({
          title: "Thành công",
          description: `Đã xóa ${successCount} tùy chọn giới tính`,
        });
      }
      if (errorCount > 0) {
        toast({
          title: "Lỗi",
          description: `Lỗi khi xóa ${errorCount} tùy chọn giới tính`,
          variant: "destructive",
        });
      }

      console.log(`✅ Bulk gender delete completed: ${successCount} success, ${errorCount} errors`);
    } catch (error) {
      console.error(`❌ Bulk gender delete error:`, error);
      toast({
        title: "Lỗi hệ thống",
        description: `Không thể xóa tùy chọn giới tính: ${error instanceof Error ? error.message : String(error)}`,
        variant: "destructive",
      });
      throw error;
    }
  };

  // Bulk operations for Location Options
  const handleLocationBulkEnable = async (ids: (string | number)[], enabled: boolean) => {
    try {
      console.log('🔄 Location bulk enable:', { ids, enabled });

      for (const id of ids) {
        const { error } = await supabase
          .from('location_options')
          .update({ is_active: enabled })
          .eq('id', id);

        if (error) {
          console.error(`❌ Error updating location option ${id}:`, error);
          throw error;
        }
      }

      console.log('✅ Location bulk update successful, refreshing data...');
      await fetchLocationOptions();

      toast({
        title: "Thành công",
        description: `Đã cập nhật ${ids.length} địa điểm`,
      });
    } catch (error) {
      console.error('❌ Bulk location enable error:', error);
      toast({
        title: "Lỗi",
        description: "Không thể cập nhật địa điểm",
        variant: "destructive",
      });
      throw error;
    }
  };

  const handleLocationBulkDelete = async (ids: (string | number)[]) => {
    console.log(`🔄 Starting bulk delete for ${ids.length} location option(s):`, ids);
    try {
      let successCount = 0;
      let errorCount = 0;

      for (const id of ids) {
        try {
          const { error } = await supabase
            .from('location_options')
            .delete()
            .eq('id', id);

          if (error) {
            console.error(`❌ Error deleting location option ${id}:`, error);
            errorCount++;
          } else {
            console.log(`✅ Successfully deleted location option ${id}`);
            successCount++;
          }
        } catch (itemError) {
          console.error(`❌ Exception deleting location option ${id}:`, itemError);
          errorCount++;
        }
      }

      await fetchLocationOptions();

      // Show success/error feedback
      if (successCount > 0) {
        toast({
          title: "Thành công",
          description: `Đã xóa ${successCount} tùy chọn địa điểm`,
        });
      }
      if (errorCount > 0) {
        toast({
          title: "Lỗi",
          description: `Lỗi khi xóa ${errorCount} tùy chọn địa điểm`,
          variant: "destructive",
        });
      }

      console.log(`✅ Bulk location delete completed: ${successCount} success, ${errorCount} errors`);
    } catch (error) {
      console.error(`❌ Bulk location delete error:`, error);
      toast({
        title: "Lỗi hệ thống",
        description: `Không thể xóa tùy chọn địa điểm: ${error instanceof Error ? error.message : String(error)}`,
        variant: "destructive",
      });
      throw error;
    }
  };



  // Bulk operations for Departments
  const handleDepartmentBulkEnable = async (ids: (string | number)[], enabled: boolean) => {
    try {
      console.log('🔄 Department bulk enable:', { ids, enabled });

      for (const id of ids) {
        const { error } = await supabase
          .from('departments')
          .update({ is_active: enabled })
          .eq('id', id);

        if (error) {
          console.error(`❌ Error updating department ${id}:`, error);
          throw error;
        }
      }

      console.log('✅ Department bulk update successful, refreshing data...');
      await fetchDepartments();

      toast({
        title: "Thành công",
        description: `Đã cập nhật ${ids.length} phòng ban`,
      });
    } catch (error) {
      console.error('❌ Bulk department enable error:', error);
      toast({
        title: "Lỗi",
        description: "Không thể cập nhật phòng ban",
        variant: "destructive",
      });
      throw error;
    }
  };

  const handleDepartmentBulkDelete = async (ids: (string | number)[]) => {
    console.log(`🔄 Starting bulk delete for ${ids.length} department(s):`, ids);
    try {
      let successCount = 0;
      let errorCount = 0;

      for (const id of ids) {
        try {
          const { error } = await supabase
            .from('departments')
            .delete()
            .eq('id', id);

          if (error) {
            console.error(`❌ Error deleting department ${id}:`, error);
            errorCount++;
          } else {
            console.log(`✅ Successfully deleted department ${id}`);
            successCount++;
          }
        } catch (itemError) {
          console.error(`❌ Exception deleting department ${id}:`, itemError);
          errorCount++;
        }
      }

      await fetchDepartments();

      // Show success/error feedback
      if (successCount > 0) {
        toast({
          title: "Thành công",
          description: `Đã xóa ${successCount} phòng ban`,
        });
      }
      if (errorCount > 0) {
        toast({
          title: "Lỗi",
          description: `Lỗi khi xóa ${errorCount} phòng ban`,
          variant: "destructive",
        });
      }

      console.log(`✅ Bulk department delete completed: ${successCount} success, ${errorCount} errors`);
    } catch (error) {
      console.error(`❌ Bulk department delete error:`, error);
      toast({
        title: "Lỗi hệ thống",
        description: `Không thể xóa phòng ban: ${error instanceof Error ? error.message : String(error)}`,
        variant: "destructive",
      });
      throw error;
    }
  };

  // Interviewer Bulk Handlers
  const handleInterviewerBulkEnable = async (ids: (string | number)[], enabled: boolean) => {
    console.log(`🔄 Starting bulk ${enabled ? 'enable' : 'disable'} for ${ids.length} interviewer(s):`, ids);
    try {
      let successCount = 0;
      let errorCount = 0;

      for (const id of ids) {
        try {
          const { error } = await supabase
            .from('company_contacts')
            .update({ is_active: enabled })
            .eq('id', id);

          if (error) {
            console.error(`❌ Error updating interviewer ${id}:`, error);
            errorCount++;
          } else {
            console.log(`✅ Successfully ${enabled ? 'enabled' : 'disabled'} interviewer ${id}`);
            successCount++;
          }
        } catch (itemError) {
          console.error(`❌ Exception updating interviewer ${id}:`, itemError);
          errorCount++;
        }
      }

      await fetchCompanyContacts();

      // Show success/error feedback
      if (successCount > 0) {
        toast({
          title: "Thành công",
          description: `Đã ${enabled ? 'bật' : 'tắt'} ${successCount} người phỏng vấn`,
        });
      }
      if (errorCount > 0) {
        toast({
          title: "Lỗi",
          description: `Lỗi khi ${enabled ? 'bật' : 'tắt'} ${errorCount} người phỏng vấn`,
          variant: "destructive",
        });
      }

      console.log(`✅ Bulk interviewer ${enabled ? 'enable' : 'disable'} completed: ${successCount} success, ${errorCount} errors`);
    } catch (error) {
      console.error(`❌ Bulk interviewer ${enabled ? 'enable' : 'disable'} error:`, error);
      toast({
        title: "Lỗi hệ thống",
        description: `Không thể ${enabled ? 'bật' : 'tắt'} người phỏng vấn: ${error instanceof Error ? error.message : String(error)}`,
        variant: "destructive",
      });
      throw error;
    }
  };

  const handleInterviewerBulkDelete = async (ids: (string | number)[]) => {
    console.log(`🔄 Starting bulk delete for ${ids.length} interviewer(s):`, ids);
    try {
      let successCount = 0;
      let errorCount = 0;

      for (const id of ids) {
        try {
          const { error } = await supabase
            .from('company_contacts')
            .delete()
            .eq('id', id);

          if (error) {
            console.error(`❌ Error deleting interviewer ${id}:`, error);
            errorCount++;
          } else {
            console.log(`✅ Successfully deleted interviewer ${id}`);
            successCount++;
          }
        } catch (itemError) {
          console.error(`❌ Exception deleting interviewer ${id}:`, itemError);
          errorCount++;
        }
      }

      await fetchCompanyContacts();

      // Show success/error feedback
      if (successCount > 0) {
        toast({
          title: "Thành công",
          description: `Đã xóa ${successCount} người phỏng vấn`,
        });
      }
      if (errorCount > 0) {
        toast({
          title: "Lỗi",
          description: `Lỗi khi xóa ${errorCount} người phỏng vấn`,
          variant: "destructive",
        });
      }

      console.log(`✅ Bulk interviewer delete completed: ${successCount} success, ${errorCount} errors`);
    } catch (error) {
      console.error(`❌ Bulk interviewer delete error:`, error);
      toast({
        title: "Lỗi hệ thống",
        description: `Không thể xóa người phỏng vấn: ${error instanceof Error ? error.message : String(error)}`,
        variant: "destructive",
      });
      throw error;
    }
  };

  // Sync interviewers from employees data
  const handleInterviewerBulkSync = async (ids: (string | number)[]) => {
    console.log(`🔄 Starting bulk sync for ${ids.length} interviewer(s):`, ids);
    try {
      let successCount = 0;
      let errorCount = 0;
      let notFoundCount = 0;

      for (const id of ids) {
        try {
          // Get current interviewer info
          const { data: interviewer, error: fetchError } = await supabase
            .from('company_contacts')
            .select('*')
            .eq('id', id)
            .single();

          if (fetchError || !interviewer) {
            console.error(`❌ Error fetching interviewer ${id}:`, fetchError);
            errorCount++;
            continue;
          }

          // Try to find matching employee by email or user_id
          let employeeQuery = supabase.from('profiles').select('*');

          if (interviewer.user_id) {
            employeeQuery = employeeQuery.eq('user_id', interviewer.user_id);
          } else if (interviewer.email) {
            employeeQuery = employeeQuery.eq('email', interviewer.email);
          } else {
            console.warn(`⚠️ Interviewer ${id} has no email or user_id, skipping`);
            notFoundCount++;
            continue;
          }

          const { data: employee, error: empError } = await employeeQuery.maybeSingle();

          if (empError) {
            console.error(`❌ Error fetching employee for interviewer ${id}:`, empError);
            errorCount++;
            continue;
          }

          if (!employee) {
            console.warn(`⚠️ No matching employee found for interviewer ${id}`);
            notFoundCount++;
            continue;
          }

          // Sync data from employee to interviewer
          const updateData: any = {};

          if (employee.full_name) updateData.name = employee.full_name;
          if (employee.full_name) updateData.full_name = employee.full_name;
          if (employee.email) updateData.email = employee.email;
          if (employee.phone) updateData.phone = employee.phone;
          if (employee.department_id) updateData.department_id = employee.department_id;
          if (employee.user_id) updateData.user_id = employee.user_id;

          const { error: updateError } = await supabase
            .from('company_contacts')
            .update(updateData)
            .eq('id', id);

          if (updateError) {
            console.error(`❌ Error updating interviewer ${id}:`, updateError);
            errorCount++;
          } else {
            console.log(`✅ Successfully synced interviewer ${id} from employee`);
            successCount++;
          }
        } catch (itemError) {
          console.error(`❌ Exception syncing interviewer ${id}:`, itemError);
          errorCount++;
        }
      }

      await fetchCompanyContacts();

      // Show success/error feedback
      if (successCount > 0) {
        toast({
          title: "Đồng bộ thành công",
          description: `Đã đồng bộ ${successCount} người phỏng vấn từ dữ liệu nhân viên${notFoundCount > 0 ? `. ${notFoundCount} không tìm thấy nhân viên tương ứng` : ''}`,
        });
      }
      if (errorCount > 0) {
        toast({
          title: "Lỗi",
          description: `Lỗi khi đồng bộ ${errorCount} người phỏng vấn`,
          variant: "destructive",
        });
      }
      if (successCount === 0 && notFoundCount > 0) {
        toast({
          title: "Không tìm thấy",
          description: `${notFoundCount} người phỏng vấn không có nhân viên tương ứng trong hệ thống`,
          variant: "destructive",
        });
      }

      console.log(`✅ Bulk interviewer sync completed: ${successCount} success, ${errorCount} errors, ${notFoundCount} not found`);
    } catch (error) {
      console.error(`❌ Bulk interviewer sync error:`, error);
      toast({
        title: "Lỗi hệ thống",
        description: `Không thể đồng bộ người phỏng vấn: ${error instanceof Error ? error.message : String(error)}`,
        variant: "destructive",
      });
      throw error;
    }
  };

  // Bulk operations for Sources
  const handleSourceBulkEnable = async (ids: (string | number)[], enabled: boolean) => {
    console.log(`🔄 Starting bulk ${enabled ? 'enable' : 'disable'} for ${ids.length} source(s):`, ids);
    try {
      let successCount = 0;
      let errorCount = 0;

      for (const id of ids) {
        try {
          const { error } = await supabase
            .from('candidate_sources')
            .update({ is_active: enabled })
            .eq('id', id);

          if (error) {
            console.error(`❌ Error updating source ${id}:`, error);
            errorCount++;
          } else {
            console.log(`✅ Successfully ${enabled ? 'enabled' : 'disabled'} source ${id}`);
            successCount++;
          }
        } catch (itemError) {
          console.error(`❌ Exception updating source ${id}:`, itemError);
          errorCount++;
        }
      }

      await fetchCandidateSources();

      // Show success/error feedback
      if (successCount > 0) {
        toast({
          title: "Thành công",
          description: `Đã ${enabled ? 'bật' : 'tắt'} ${successCount} nguồn ứng viên`,
        });
      }
      if (errorCount > 0) {
        toast({
          title: "Lỗi",
          description: `Lỗi khi ${enabled ? 'bật' : 'tắt'} ${errorCount} nguồn ứng viên`,
          variant: "destructive",
        });
      }

      console.log(`✅ Bulk source ${enabled ? 'enable' : 'disable'} completed: ${successCount} success, ${errorCount} errors`);
    } catch (error) {
      console.error(`❌ Bulk source ${enabled ? 'enable' : 'disable'} error:`, error);
      toast({
        title: "Lỗi hệ thống",
        description: `Không thể ${enabled ? 'bật' : 'tắt'} nguồn ứng viên: ${error instanceof Error ? error.message : String(error)}`,
        variant: "destructive",
      });
      throw error;
    }
  };

  const handleSourceBulkDelete = async (ids: (string | number)[]) => {
    console.log(`🔄 Starting bulk delete for ${ids.length} source(s):`, ids);
    try {
      let successCount = 0;
      let errorCount = 0;

      for (const id of ids) {
        try {
          const { error } = await supabase
            .from('candidate_sources')
            .delete()
            .eq('id', id);

          if (error) {
            console.error(`❌ Error deleting source ${id}:`, error);
            errorCount++;
          } else {
            console.log(`✅ Successfully deleted source ${id}`);
            successCount++;
          }
        } catch (itemError) {
          console.error(`❌ Exception deleting source ${id}:`, itemError);
          errorCount++;
        }
      }

      await fetchCandidateSources();

      // Show success/error feedback
      if (successCount > 0) {
        toast({
          title: "Thành công",
          description: `Đã xóa ${successCount} nguồn ứng viên`,
        });
      }
      if (errorCount > 0) {
        toast({
          title: "Lỗi",
          description: `Lỗi khi xóa ${errorCount} nguồn ứng viên`,
          variant: "destructive",
        });
      }

      console.log(`✅ Bulk source delete completed: ${successCount} success, ${errorCount} errors`);
    } catch (error) {
      console.error(`❌ Bulk source delete error:`, error);
      toast({
        title: "Lỗi hệ thống",
        description: `Không thể xóa nguồn ứng viên: ${error instanceof Error ? error.message : String(error)}`,
        variant: "destructive",
      });
      throw error;
    }
  };

  // Individual fetch function for departments
  const fetchDepartments = async () => {
    try {
      const { data, error } = await supabase
        .from('departments')
        .select(`
          *,
          company_info:company_id(
            id,
            company_name
          )
        `)
        .order('sort_order');

      if (error) throw error;
      setDepartments(data || []);
    } catch (error) {
      console.error('Error fetching departments:', error);
      setDepartments([]);
    }
  };

  // Fetch positions for dropdown
  const fetchPositions = async () => {
    try {
      console.log('🔍 Fetching positions...');
      const result = await positionsService.getActivePositions();
      if (result.success && result.data) {
        console.log('✅ Loaded', result.data.length, 'positions');
        setPositions(result.data);
        return { success: true };
      }
      return { success: false };
    } catch (error) {
      console.error('💥 Error fetching positions:', error);
      return { success: false, error };
    }
  };

  // Fetch distinct departments & teams from employees (profiles table)
  const fetchEmployeeDepartmentsAndTeams = async () => {
    try {
      console.log('🔍 Fetching employee departments & teams...');

      const { data, error } = await supabase
        .from('profiles')
        .select('department, team')
        .not('department', 'is', null)
        .not('team', 'is', null);

      if (error) {
        console.error('❌ Error fetching employee data:', error);
        return { success: false, error };
      }

      // Extract distinct departments & teams
      const depts = [...new Set((data || []).map(p => p.department).filter(d => d && d.trim() !== ''))] as string[];
      const teams = [...new Set((data || []).map(p => p.team).filter(t => t && t.trim() !== ''))] as string[];

      console.log('✅ Found', depts.length, 'departments and', teams.length, 'teams from employees');
      setEmployeeDepartments(depts.sort());
      setEmployeeTeams(teams.sort());
      return { success: true };
    } catch (error) {
      console.error('💥 Exception fetching employee departments/teams:', error);
      return { success: false, error };
    }
  };

  // Individual fetch function for company contacts
  const fetchCompanyContacts = async () => {
    try {
      console.log('🔍 Fetching company contacts (interviewers)...');

      const { data, error } = await supabase
        .from("company_contacts")
        .select(`
          *,
          departments:department_id(
            name
          )
        `)
        .limit(50);

      if (error) {
        console.error('❌ company_contacts table error:', error);
        setCompanyContacts([]);
        return;
      }

      const processedData = (data || []).map(item => ({
        ...item,
        department_name: item.departments?.name || item.department_name,
        // Generate employee_code if missing based on name
        employee_code: item.employee_code || (item.full_name ? item.full_name.toUpperCase().replace(/\s+/g, '_') : `EMP_${item.id}`)
      }));

      console.log('✅ Loaded', processedData.length, 'company contacts');
      setCompanyContacts(processedData);
    } catch (error) {
      console.error('💥 Exception fetching company_contacts:', error);
      setCompanyContacts([]);
    }
  };

  // Gender Options State
  const [genderOptions, setGenderOptions] = useState<GenderOption[]>([]);
  const [selectedGender, setSelectedGender] = useState<GenderOption | null>(null);
  const [isGenderDialogOpen, setIsGenderDialogOpen] = useState(false);
  const [genderFormData, setGenderFormData] = useState<Partial<GenderOption>>({});

  // Location Options State
  const [locationOptions, setLocationOptions] = useState<LocationOption[]>([]);
  const [selectedLocation, setSelectedLocation] = useState<LocationOption | null>(null);
  const [isLocationDialogOpen, setIsLocationDialogOpen] = useState(false);
  const [locationFormData, setLocationFormData] = useState<Partial<LocationOption>>({});

  // Department State
  const [selectedDepartment, setSelectedDepartment] = useState<any>(null);
  const [isDepartmentDialogOpen, setIsDepartmentDialogOpen] = useState(false);
  const [departmentFormData, setDepartmentFormData] = useState<any>({});

  // Department State
  const [departments, setDepartments] = useState<any[]>([]);

  // Employee Departments & Teams (from profiles table)
  const [employeeDepartments, setEmployeeDepartments] = useState<string[]>([]);
  const [employeeTeams, setEmployeeTeams] = useState<string[]>([]);

  // Positions list for dropdown
  const [positions, setPositions] = useState<PositionOption[]>([]);

  // Company Contacts (Interviewers) State
  const [companyContacts, setCompanyContacts] = useState<any[]>([]);
  const [selectedContact, setSelectedContact] = useState<any>(null);
  const [isContactDialogOpen, setIsContactDialogOpen] = useState(false);
  const [contactFormData, setContactFormData] = useState<any>({});

  // Candidate Selector for Employee Creation
  const [isCandidateSelectorOpen, setIsCandidateSelectorOpen] = useState(false);
  const [acceptedCandidates, setAcceptedCandidates] = useState<any[]>([]);
  const [candidateSelectorSearch, setCandidateSelectorSearch] = useState('');

  // Employee Selector for Company Contact (Interviewer) Creation
  const [isEmployeeSelectorOpen, setIsEmployeeSelectorOpen] = useState(false);
  const [employees, setEmployees] = useState<any[]>([]);
  const [employeeSelectorSearch, setEmployeeSelectorSearch] = useState('');

  // Selection state for table-based bulk operations
  const [selectedGenders, setSelectedGenders] = useState<Set<string | number>>(new Set());
  const [selectedLocations, setSelectedLocations] = useState<Set<string | number>>(new Set());
  const [selectedDepartments, setSelectedDepartments] = useState<Set<string | number>>(new Set());
  const [selectedInterviewers, setSelectedInterviewers] = useState<Set<string | number>>(new Set());
  const [selectedSources, setSelectedSources] = useState<Set<string | number>>(new Set());

  // Pagination State
  const [genderPage, setGenderPage] = useState(1);
  const [locationPage, setLocationPage] = useState(1);
  const [departmentPage, setDepartmentPage] = useState(1);
  const [interviewerPage, setInterviewerPage] = useState(1);
  const [sourcePage, setSourcePage] = useState(1);
  const itemsPerPage = 10;

  // Filter State
  const [genderSearch, setGenderSearch] = useState('');
  const [genderStatusFilter, setGenderStatusFilter] = useState('all');
  const [locationSearch, setLocationSearch] = useState('');
  const [locationStatusFilter, setLocationStatusFilter] = useState('all');
  const [departmentSearch, setDepartmentSearch] = useState('');
  const [departmentStatusFilter, setDepartmentStatusFilter] = useState('all');
  const [interviewerSearch, setInterviewerSearch] = useState('');
  const [interviewerStatusFilter, setInterviewerStatusFilter] = useState('all');
  const [interviewerDepartmentFilter, setInterviewerDepartmentFilter] = useState('all');
  const [sourceSearch, setSourceSearch] = useState('');
  const [sourceStatusFilter, setSourceStatusFilter] = useState('all');

  // Company Info State
  const [companyInfo, setCompanyInfo] = useState<any>(null);

  // Email Templates State - just for count
  const [emailTemplatesCount, setEmailTemplatesCount] = useState(0);

  // Delete confirmation state
  const [itemToDelete, setItemToDelete] = useState<{
    type: 'source' | 'gender' | 'location' | 'email_template';
    item: Record<string, unknown>;
  } | null>(null);

  // Loading states
  const [loading, setLoading] = useState(true);
  const [isInitializing, setIsInitializing] = useState(false);
  const [saving, setSaving] = useState(false);


  // Define fetchAllMasterData function
  const fetchAllMasterData = useCallback(async () => {
    try {
      console.log('📊 Starting fetchAllMasterData...');
      setLoading(true);

      // Check if we have auth context first
      if (!profile) {
        console.log('⚠️ No profile available, skipping data fetch');
        setLoading(false);
        return;
      }


      // Fetch each table separately to handle errors individually
      const fetchTable = async (tableName: string, setter: (data: unknown[]) => void) => {
        try {
          const { data, error } = await supabase
            .from(tableName)
            .select("*")
            .order(tableName === "candidate_sources" ? "sort_order" :
              tableName === "email_templates" ? "created_at" : "sort_order");

          if (error) {
            if (error.code === '42P01') {
              console.warn(`${tableName} table does not exist`);
              setter([]);
              return { success: true, missing: true };
            } else {
              console.error(`Error fetching ${tableName}:`, error);
              setter([]);
              return { success: false, error };
            }
          } else {
            setter(data || []);
            return { success: true, missing: false };
          }
        } catch (error) {
          console.error(`Exception fetching ${tableName}:`, error);
          setter([]);
          return { success: false, error };
        }
      };

      // Fetch all tables (just count for email templates)
      const fetchEmailTemplatesCount = async () => {
        try {
          const { count, error } = await supabase
            .from('email_templates')
            .select('*', { count: 'exact', head: true });

          if (error && error.code === '42P01') {
            setEmailTemplatesCount(0);
            return { success: true, missing: true };
          } else if (error) {
            setEmailTemplatesCount(0);
            return { success: false, error };
          } else {
            setEmailTemplatesCount(count || 0);
            return { success: true, missing: false };
          }
        } catch (error) {
          setEmailTemplatesCount(0);
          return { success: false, error };
        }
      };

      // Fetch candidate sources specifically with proper typing
      const fetchCandidateSources = async () => {
        try {
          console.log('🔍 Fetching candidate sources...');
          console.log('👤 Current user profile:', profile);
          console.log('🔑 Can access admin features:', can.accessAdminFeatures());

          const { data, error } = await supabase
            .from("candidate_sources")
            .select("*")
            .order("sort_order");

          if (error) {
            console.error('❌ Error fetching candidate_sources:', error);
            if (error.code === '42P01') {
              console.warn(`candidate_sources table does not exist`);
              setCandidateSources([]);
              return { success: true, missing: true };
            } else {
              console.error(`Error fetching candidate_sources:`, error);
              setCandidateSources([]);
              return { success: false, error };
            }
          } else {
            console.log('✅ Fetched candidate sources successfully:', data?.length || 0, 'records');
            console.log('First few records:', data?.slice(0, 3));
            setCandidateSources(data || []);
            return { success: true, missing: false };
          }
        } catch (error) {
          console.error(`💥 Exception fetching candidate_sources:`, error);
          setCandidateSources([]);
          return { success: false, error };
        }
      };

      // Fetch company contacts (interviewers) - with fallback
      const fetchCompanyContacts = async () => {
        try {
          console.log('🔍 Fetching company contacts (interviewers)...');

          // Step 1: Try to get all company_contacts first to check if table exists and has data
          console.log('📋 Step 1: Checking company_contacts table...');
          const { data: allData, error: allError } = await supabase
            .from("company_contacts")
            .select(`
              *,
              departments:department_id(
                name
              )
            `)
            .limit(50);

          if (allError) {
            console.error('❌ company_contacts table error:', allError);
            setCompanyContacts([]);
            return { success: false, error: allError };
          }

          console.log('📊 Total company_contacts records:', allData?.length || 0);
          if (allData && allData.length > 0) {
            console.log('📋 Sample record:', allData[0]);
            console.log('🔍 Available columns:', Object.keys(allData[0]));
          }

          // Step 2: Try to filter for interviewers if we have data
          let data = allData;
          if (allData && allData.length > 0) {
            console.log('📋 Step 2: Filtering for interviewers...');

            // Try different filtering approaches based on available columns
            const firstRecord = allData[0];
            const hasCanBeInterviewer = 'can_be_interviewer' in firstRecord;
            const hasIsActive = 'is_active' in firstRecord;

            if (hasCanBeInterviewer) {
              console.log('✅ Found can_be_interviewer column, filtering...');
              const filteredData = allData.filter(contact =>
                contact.can_be_interviewer === true &&
                (!hasIsActive || contact.is_active !== false)
              ).map(item => ({
                ...item,
                department_name: item.departments?.name || item.department_name
              }));
              console.log('🎯 Filtered interviewers count:', filteredData.length);
              data = filteredData;
            } else {
              console.log('⚠️ No can_be_interviewer column found, using all contacts');
              // Use all data as fallback with department mapping
              data = allData.map(item => ({
                ...item,
                department_name: item.departments?.name || item.department_name
              }));
            }
          }

          // Step 3: Try v_interviewers view as alternative
          if (!data || data.length === 0) {
            console.log('📋 Step 3: Trying v_interviewers view...');
            const { data: viewData, error: viewError } = await supabase
              .from("v_interviewers")
              .select(`
                *,
                departments:department_id(
                  name
                )
              `)
              .order("sort_order");

            if (!viewError && viewData && viewData.length > 0) {
              console.log('✅ Loaded from v_interviewers view:', viewData.length);
              // Map department name to department_name field
              data = viewData.map(item => ({
                ...item,
                department_name: item.departments?.name || item.department_name
              }));
            }
          }

          console.log('✅ Final result: Loaded', data?.length || 0, 'company contacts');
          setCompanyContacts(data || []);
          return { success: true, missing: false };

        } catch (error) {
          console.error('💥 Exception fetching company_contacts:', error);
          setCompanyContacts([]);
          return { success: false, error };
        }
      };

      // Fetch departments separately
      const fetchDepartments = async () => {
        try {
          const { data, error } = await supabase
            .from("departments")
            .select("*")
            .order("sort_order");

          if (error && error.code === '42P01') {
            setDepartments([]);
            return { success: true, missing: true };
          } else if (error) {
            setDepartments([]);
            return { success: false, error };
          } else {
            setDepartments(data || []);
            return { success: true, missing: false };
          }
        } catch (error) {
          setDepartments([]);
          return { success: false, error };
        }
      };

      // Fetch company info
      const fetchCompanyInfo = async () => {
        try {
          const { data, error } = await supabase
            .from("company_info")
            .select("*")
            .eq("is_active", true);

          if (error && error.code === '42P01') {
            console.log('⚠️ company_info table does not exist');
            setCompanyInfo([]);
            return { success: true, missing: true };
          } else if (error) {
            console.error('Error loading company info:', error);
            setCompanyInfo([]);
            return { success: false, error };
          } else if (!data || data.length === 0) {
            console.log('⚠️ company_info table exists but has no active data');
            setCompanyInfo([]);
            return { success: true, missing: true };
          } else {
            console.log('✅ Company info loaded:', data);
            setCompanyInfo(data);
            return { success: true, missing: false };
          }
        } catch (error) {
          console.error('Exception in fetchCompanyInfo:', error);
          setCompanyInfo([]);
          return { success: false, error };
        }
      };

      const [genderResult, locationResult, sourcesResult, templatesResult, contactsResult, departmentsResult, employeeDataResult, positionsResult] = await Promise.all([
        fetchTable("gender_options", (data) => setGenderOptions(data as GenderOption[])),
        fetchTable("location_options", (data) => setLocationOptions(data as LocationOption[])),
        fetchCandidateSources(),
        fetchEmailTemplatesCount(),
        fetchCompanyContacts(),
        fetchDepartments(),
        fetchEmployeeDepartmentsAndTeams(),
        fetchPositions(),
        fetchCompanyInfo()
      ]);

      // Check if all failed
      const allFailed = !genderResult.success && !locationResult.success && !sourcesResult.success && !templatesResult.success && !contactsResult.success && !departmentsResult.success && !employeeDataResult.success && !positionsResult.success;
      const someSucceeded = genderResult.success || locationResult.success || sourcesResult.success || templatesResult.success || contactsResult.success || departmentsResult.success || employeeDataResult.success || positionsResult.success;

      if (allFailed) {
        toast({
          title: "Lỗi kết nối",
          description: "Không thể kết nối đến database. Vui lòng kiểm tra kết nối mạng hoặc liên hệ admin.",
          variant: "destructive",
        });
      } else if (!someSucceeded) {
        toast({
          title: "Cảnh báo",
          description: "Một số bảng dữ liệu chưa được tạo. Hãy thử khởi tạo dữ liệu mặc định.",
          variant: "destructive",
        });
      } else {
        // Show success message if at least some data loaded
        const missingTables = [];
        if (genderResult.missing) missingTables.push("gender_options");
        if (locationResult.missing) missingTables.push("location_options");
        if (sourcesResult.missing) missingTables.push("candidate_sources");
        if (templatesResult.missing) missingTables.push("email_templates");
        if (contactsResult.missing) missingTables.push("company_contacts");
        if (departmentsResult.missing) missingTables.push("departments");

        if (missingTables.length > 0) {
          toast({
            title: "Dữ liệu tải thành công",
            description: `Một số bảng chưa tồn tại: ${missingTables.join(", ")}. Hãy khởi tạo dữ liệu mặc định.`,
          });
        }
      }

    } catch (error) {
      console.error("Unexpected error fetching master data:", error);
      toast({
        title: "Lỗi không xác định",
        description: "Đã xảy ra lỗi không mong muốn khi tải dữ liệu",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [toast, can, profile]);

  // Fetch data on component mount with error handling
  useEffect(() => {
    console.log('🚀 ImprovedMasterDataManagement component mounted, starting data fetch...');

    const initializeComponent = async () => {
      try {
        await fetchAllMasterData();
      } catch (error) {
        console.error('💥 Critical error in component initialization:', error);
        toast({
          title: "Lỗi khởi tạo trang",
          description: "Không thể tải dữ liệu. Vui lòng tải lại trang.",
          variant: "destructive",
        });
        setLoading(false);
      }
    };

    initializeComponent();
  }, [fetchAllMasterData, toast]);

  // Reset pagination when filters change
  useEffect(() => {
    setGenderPage(1);
  }, [genderSearch, genderStatusFilter]);

  useEffect(() => {
    setLocationPage(1);
  }, [locationSearch, locationStatusFilter]);

  useEffect(() => {
    setDepartmentPage(1);
  }, [departmentSearch, departmentStatusFilter]);

  useEffect(() => {
    setInterviewerPage(1);
  }, [interviewerSearch, interviewerStatusFilter, interviewerDepartmentFilter]);

  useEffect(() => {
    setSourcePage(1);
  }, [sourceSearch, sourceStatusFilter]);

  // Pagination helpers
  const paginateData = <T,>(data: T[], page: number, perPage: number = itemsPerPage) => {
    const startIndex = (page - 1) * perPage;
    const endIndex = startIndex + perPage;
    const paginatedItems = data.slice(startIndex, endIndex);
    const totalPages = Math.ceil(data.length / perPage);

    return {
      items: paginatedItems,
      currentPage: page,
      totalPages,
      totalItems: data.length,
      hasNext: page < totalPages,
      hasPrev: page > 1
    };
  };

  // Filter functions
  const getFilteredGenders = () => {
    return genderOptions.filter((gender) => {
      const matchesSearch = genderSearch === '' ||
        gender.label.toLowerCase().includes(genderSearch.toLowerCase()) ||
        gender.code.toLowerCase().includes(genderSearch.toLowerCase());
      const matchesStatus = genderStatusFilter === 'all' ||
        (genderStatusFilter === 'active' ? gender.is_active : !gender.is_active);
      return matchesSearch && matchesStatus;
    });
  };

  const getFilteredLocations = () => {
    if (!locationOptions || !Array.isArray(locationOptions)) return [];
    return locationOptions.filter((location) => {
      const matchesSearch = locationSearch === '' ||
        (location.label || '').toLowerCase().includes(locationSearch.toLowerCase()) ||
        (location.code || '').toLowerCase().includes(locationSearch.toLowerCase());
      const matchesStatus = locationStatusFilter === 'all' ||
        (locationStatusFilter === 'active' ? location.is_active : !location.is_active);
      return matchesSearch && matchesStatus;
    });
  };

  const getFilteredDepartments = () => {
    if (!departments || !Array.isArray(departments)) return [];
    return departments.filter((dept) => {
      const matchesSearch = departmentSearch === '' ||
        (dept.name || '').toLowerCase().includes(departmentSearch.toLowerCase()) ||
        (dept.code || '').toLowerCase().includes(departmentSearch.toLowerCase());
      const matchesStatus = departmentStatusFilter === 'all' ||
        (departmentStatusFilter === 'active' ? dept.is_active : !dept.is_active);
      return matchesSearch && matchesStatus;
    });
  };

  const getFilteredInterviewers = () => {
    if (!companyContacts || !Array.isArray(companyContacts)) return [];
    return companyContacts.filter((interviewer) => {
      const matchesSearch = interviewerSearch === '' ||
        (interviewer.full_name || interviewer.name || '').toLowerCase().includes(interviewerSearch.toLowerCase()) ||
        (interviewer.employee_code || '').toLowerCase().includes(interviewerSearch.toLowerCase()) ||
        (interviewer.position_title || '').toLowerCase().includes(interviewerSearch.toLowerCase());
      const matchesStatus = interviewerStatusFilter === 'all' ||
        (interviewerStatusFilter === 'active' ? interviewer.is_active : !interviewer.is_active);
      const matchesDepartment = interviewerDepartmentFilter === 'all' ||
        interviewer.department_id?.toString() === interviewerDepartmentFilter;
      return matchesSearch && matchesStatus && matchesDepartment;
    });
  };

  const getFilteredSources = () => {
    return candidateSources.filter((source) => {
      const matchesSearch = sourceSearch === '' ||
        (source.label || '').toLowerCase().includes(sourceSearch.toLowerCase()) ||
        (source.code || '').toLowerCase().includes(sourceSearch.toLowerCase());
      const matchesStatus = sourceStatusFilter === 'all' ||
        (sourceStatusFilter === 'active' ? source.is_active : !source.is_active);
      return matchesSearch && matchesStatus;
    });
  };

  // Paginated data
  const filteredGenders = getFilteredGenders();
  const filteredLocations = getFilteredLocations();
  const filteredDepartments = getFilteredDepartments();
  const filteredInterviewers = getFilteredInterviewers();
  const filteredSources = getFilteredSources();

  const paginatedGenderOptions = paginateData(filteredGenders, genderPage);
  const paginatedLocationOptions = paginateData(filteredLocations, locationPage);
  const paginatedDepartments = paginateData(filteredDepartments, departmentPage);
  const paginatedInterviewers = paginateData(filteredInterviewers, interviewerPage);
  const paginatedSources = paginateData(filteredSources, sourcePage);

  // Check if auth is still loading
  if (!profile && loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-red-50 flex items-center justify-center">
        <div className="text-center max-w-md mx-auto">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-red-600 border-t-transparent mx-auto mb-4" />
          <p className="text-muted-foreground">Đang tải...</p>
        </div>
      </div>
    );
  }

  // Check permissions
  if (!can.accessAdminFeatures()) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-red-50">
        <PageHeader
          title="Không có quyền truy cập"
          description="Bạn cần quyền admin để truy cập trang này"
        />
        <ResponsiveContainer>
          <Card className="mt-8">
            <CardContent className="pt-6 text-center">
              <AlertTriangle className="mx-auto h-12 w-12 text-yellow-500 mb-4" />
              <p className="text-muted-foreground">
                Bạn không có quyền truy cập trang quản lý danh mục
              </p>
            </CardContent>
          </Card>
        </ResponsiveContainer>
      </div>
    );
  }


  // Gender Options CRUD Functions
  const handleGenderSave = async () => {
    try {
      setSaving(true);

      // Better validation with trimming
      if (!genderFormData.code?.trim() || !genderFormData.label?.trim()) {
        toast({
          title: "Lỗi validation",
          description: "Vui lòng điền đầy đủ mã và tên giới tính",
          variant: "destructive",
        });
        return;
      }

      const genderData = {
        code: genderFormData.code.trim(),
        label: genderFormData.label.trim(),
        is_active: genderFormData.is_active ?? true,
        sort_order: genderFormData.sort_order || (genderOptions?.length || 0) + 1
      };

      // Use safe upsert to avoid conflicts
      const result = await safeUpsert({
        tableName: "gender_options",
        data: genderData,
        conflictFields: ["code"],
        existingId: selectedGender?.id
      });

      const { error } = result;

      if (error) {
        // If table doesn't exist, create the data in memory for now
        if (error.code === '42P01') {
          const newId = Math.max(...(genderOptions || []).map(g => g.id || 0), 0) + 1;
          const newGender = { ...genderData, id: newId } as GenderOption;

          if (selectedGender) {
            setGenderOptions(prev => prev.map(g =>
              g.id === selectedGender.id ? newGender : g
            ));
          } else {
            setGenderOptions(prev => [...prev, newGender]);
          }

          toast({
            title: "Lưu tạm thời",
            description: "Dữ liệu được lưu tạm thời (table chưa tồn tại)",
            variant: "default",
          });
        } else {
          throw error;
        }
      } else {
        fetchAllMasterData();
        toast({
          title: "Thành công",
          description: selectedGender ? "Cập nhật giới tính thành công" : "Tạo giới tính mới thành công",
        });
      }

      setIsGenderDialogOpen(false);
      setSelectedGender(null);
      setGenderFormData({});

    } catch (error) {
      console.error("Error saving gender:", error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      toast({
        title: "Lỗi lưu giới tính",
        description: `Không thể lưu tùy chọn giới tính: ${errorMessage}`,
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleGenderEdit = (gender: GenderOption) => {
    setSelectedGender(gender);
    setGenderFormData(gender);
    setIsGenderDialogOpen(true);
  };

  const handleGenderAdd = () => {
    setSelectedGender(null);
    setGenderFormData({
      code: '',
      label: '',
      is_active: true,
      sort_order: (genderOptions?.length || 0) + 1
    });
    setIsGenderDialogOpen(true);
  };

  const handleGenderDelete = async (gender: GenderOption) => {
    try {
      const { error } = await supabase
        .from("gender_options")
        .delete()
        .eq("id", gender.id);

      if (error) {
        if (error.code === '42P01') {
          // Table doesn't exist, remove from memory
          setGenderOptions(prev => prev.filter(g => g.id !== gender.id));
        } else {
          throw error;
        }
      } else {
        fetchAllMasterData();
      }

      toast({
        title: "Thành công",
        description: "Đã xóa tùy chọn giới tính",
      });
    } catch (error) {
      console.error("Error deleting gender:", error);
      toast({
        title: "Lỗi",
        description: "Không thể xóa tùy chọn giới tính",
        variant: "destructive",
      });
    }
  };

  // Department CRUD Functions
  const handleDepartmentSave = async () => {
    try {
      setSaving(true);

      if (!departmentFormData.name?.trim()) {
        toast({
          title: "Lỗi validation",
          description: "Vui lòng điền tên phòng ban",
          variant: "destructive",
        });
        return;
      }

      // Generate a code if it's a new department
      const deptCode = selectedDepartment?.code || 
        departmentFormData.name.trim().toUpperCase().replace(/\s+/g, '_').substring(0, 50);

      const departmentData = {
        code: deptCode,
        name: departmentFormData.name.trim(),
        active: departmentFormData.is_active ?? true,
        sort_order: departmentFormData.sort_order || departments.length + 1
      };

      // Use safe upsert to avoid conflicts
      const result = await safeUpsert({
        tableName: "departments",
        data: departmentData,
        conflictFields: ["name"],
        idField: "code",
        existingId: selectedDepartment?.code
      });

      const { error } = result;

      if (error) {
        console.error('Department save error details:', {
          message: error.message,
          code: error.code,
          details: error.details,
          hint: error.hint
        });

        // Handle specific error cases
        if (error.message?.includes('violates unique constraint')) {
          throw new Error('Phòng ban đã tồn tại. Vui lòng chọn tên khác.');
        } else if (error.code === 'PGRST116') {
          throw new Error('Không có quyền tạo phòng ban. Vui lòng liên hệ admin.');
        } else {
          throw new Error(`Lỗi database: ${error.message}`);
        }
      }

      toast({
        title: "Thành công",
        description: selectedDepartment ? "Đã cập nhật phòng ban" : "Đã tạo phòng ban mới",
      });

      setIsDepartmentDialogOpen(false);
      setSelectedDepartment(null);
      setDepartmentFormData({});
      fetchAllMasterData();

    } catch (error) {
      console.error("Error saving department:", error);

      // Show detailed error message for debugging
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      const errorDetails = JSON.stringify(error, null, 2);
      console.error("Department save error details:", errorDetails);

      toast({
        title: "Lỗi lưu phòng ban",
        description: `Không thể lưu phòng ban: ${errorMessage}`,
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDepartmentEdit = (dept: any) => {
    setSelectedDepartment(dept);
    setDepartmentFormData(dept);
    setIsDepartmentDialogOpen(true);
  };

  const handleDepartmentAdd = () => {
    setSelectedDepartment(null);
    setDepartmentFormData({
      name: '',
      company_id: companyInfo && companyInfo.length > 0 ? companyInfo[0].id : '',
      is_active: true,
      sort_order: departments.length + 1
    });
    setIsDepartmentDialogOpen(true);
  };

  const handleDepartmentDelete = async (dept: any) => {
    try {
      const { error } = await supabase
        .from("departments")
        .delete()
        .eq("code", dept.code || dept.id);

      if (error) {
        throw error;
      }

      toast({
        title: "Thành công",
        description: "Đã xóa phòng ban",
      });
      fetchAllMasterData();
    } catch (error) {
      console.error("Error deleting department:", error);
      toast({
        title: "Lỗi",
        description: "Không thể xóa phòng ban",
        variant: "destructive",
      });
    }
  };

  // Company Contacts (Interviewer) CRUD Functions
  const handleContactSave = async () => {
    try {
      setSaving(true);

      // Detailed validation for contact form
      const missingFields = [];
      if (!contactFormData.full_name?.trim()) missingFields.push("Họ tên");
      if (!contactFormData.email?.trim()) missingFields.push("Email");

      if (missingFields.length > 0) {
        toast({
          title: "Lỗi validation",
          description: `Vui lòng điền: ${missingFields.join(", ")}`,
          variant: "destructive",
        });
        return;
      }

      const contactData = {
        full_name: contactFormData.full_name.trim(),
        email: contactFormData.email.trim(),
        position_title: contactFormData.position_title?.trim() || null,
        phone: contactFormData.phone?.trim() || null,
        department_id: contactFormData.department_id || null,
        can_be_interviewer: true, // Always true for interviewer management
        can_be_hr_contact: contactFormData.can_be_hr_contact ?? false,
        can_send_emails: contactFormData.can_send_emails ?? false,
        is_active: contactFormData.is_active ?? true,
        sort_order: contactFormData.sort_order || (companyContacts?.length || 0) + 1
      };

      const { error } = await supabase
        .from("company_contacts")
        .upsert(selectedContact ? { ...contactData, id: selectedContact.id } : contactData);

      if (error) {
        throw error;
      }

      toast({
        title: "Thành công",
        description: selectedContact ? "Đã cập nhật người phỏng vấn" : "Đã tạo người phỏng vấn mới",
      });

      setIsContactDialogOpen(false);
      setSelectedContact(null);
      setContactFormData({});
      fetchAllMasterData();

    } catch (error) {
      console.error("Error saving contact:", error);
      toast({
        title: "Lỗi",
        description: "Không thể lưu thông tin người phỏng vấn",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleContactEdit = (contact: any) => {
    setSelectedContact(contact);
    setContactFormData(contact);
    setIsContactDialogOpen(true);
  };

  const loadAcceptedCandidates = async () => {
    try {
      const { data, error } = await supabase
        .from('candidates')
        .select('id, full_name, email, phone, position, experience_years, location, applications!inner(status)')
        .eq('converted_to_employee', false)
        .eq('applications.status', 'ACCEPT')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setAcceptedCandidates(data || []);
    } catch (error) {
      console.error('Error loading accepted candidates:', error);
      toast({
        title: "Lỗi",
        description: "Không thể tải danh sách ứng viên đã chấp nhận",
        variant: "destructive",
      });
    }
  };

  const handleSelectCandidate = (candidate: any) => {
    // Auto-fill form with candidate data
    setContactFormData({
      ...contactFormData,
      full_name: candidate.full_name || '',
      email: candidate.email || '',
      phone: candidate.phone || '',
      position_title: candidate.position || '',
      // Store candidate_id for linking
      candidate_id: candidate.id,
    });
    setIsCandidateSelectorOpen(false);
    toast({
      title: "Đã chọn ứng viên",
      description: `Thông tin của ${candidate.full_name} đã được điền vào form`,
    });
  };

  const handleOpenCandidateSelector = async () => {
    await loadAcceptedCandidates();
    setIsCandidateSelectorOpen(true);
  };

  const loadEmployees = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, email, phone, department, position, employee_code, office_location, team')
        .eq('employment_status', 'ACTIVE')
        .order('full_name', { ascending: true });

      if (error) throw error;
      setEmployees(data || []);
    } catch (error) {
      console.error('Error loading employees:', error);
      toast({
        title: "Lỗi",
        description: "Không thể tải danh sách nhân viên",
        variant: "destructive",
      });
    }
  };

  const handleSelectEmployee = (employee: any) => {
    // Auto-fill form with employee data
    setContactFormData({
      ...contactFormData,
      full_name: employee.full_name || '',
      email: employee.email || '',
      phone: employee.phone || '',
      position_title: employee.position || '',
      department_id: departments.find(d => d.name === employee.department)?.id || null,
      team: employee.team || '',
      office_location: employee.office_location || '',
      // Store employee profile_id for reference
      employee_profile_id: employee.id,
    });
    setIsEmployeeSelectorOpen(false);
    toast({
      title: "Đã chọn nhân viên",
      description: `Thông tin của ${employee.full_name} đã được điền vào form`,
    });
  };

  const handleOpenEmployeeSelector = async () => {
    await loadEmployees();
    setIsEmployeeSelectorOpen(true);
  };

  const handleContactAdd = () => {
    setSelectedContact(null);
    setContactFormData({
      full_name: '',
      email: '',
      position_title: '',
      phone: '',
      department_id: null,
      can_be_interviewer: true,
      can_be_hr_contact: false,
      can_send_emails: false,
      is_active: true,
      sort_order: (companyContacts?.length || 0) + 1
    });
    setIsContactDialogOpen(true);
  };

  const handleContactDelete = async (contact: any) => {
    try {
      const { error } = await supabase
        .from("company_contacts")
        .delete()
        .eq("id", contact.id);

      if (error) {
        throw error;
      }

      toast({
        title: "Thành công",
        description: "Đã xóa người phỏng vấn",
      });
      fetchAllMasterData();
    } catch (error) {
      console.error("Error deleting contact:", error);
      toast({
        title: "Lỗi",
        description: "Không thể xóa người phỏng vấn",
        variant: "destructive",
      });
    }
  };

  // Location Options CRUD Functions
  const handleLocationSave = async () => {
    try {
      setSaving(true);

      // Better validation with trimming
      if (!locationFormData.code?.trim() || !locationFormData.label?.trim()) {
        toast({
          title: "Lỗi validation",
          description: "Vui lòng điền đầy đủ mã và tên địa điểm",
          variant: "destructive",
        });
        return;
      }

      const locationData = {
        code: locationFormData.code.trim(),
        label: locationFormData.label.trim(),
        description: locationFormData.description?.trim() || null,
        is_active: locationFormData.is_active ?? true,
        sort_order: locationFormData.sort_order || (locationOptions?.length || 0) + 1
      };

      const { error } = await supabase
        .from("location_options")
        .upsert(selectedLocation ? { ...locationData, id: selectedLocation.id } : locationData);

      if (error) {
        if (error.code === '42P01') {
          // Table doesn't exist - handle in memory
          const newId = Math.max(...(locationOptions || []).map(l => l.id || 0), 0) + 1;
          const newLocation = { ...locationData, id: newId } as LocationOption;

          if (selectedLocation) {
            setLocationOptions(prev => prev.map(l =>
              l.id === selectedLocation.id ? newLocation : l
            ));
          } else {
            setLocationOptions(prev => [...prev, newLocation]);
          }

          toast({
            title: "Lưu tạm thời",
            description: "Dữ liệu được lưu tạm thời (table chưa tồn tại)",
            variant: "default",
          });
        } else {
          throw error;
        }
      } else {
        fetchAllMasterData();
        toast({
          title: "Thành công",
          description: selectedLocation ? "Cập nhật địa điểm thành công" : "Tạo địa điểm mới thành công",
        });
      }

      setIsLocationDialogOpen(false);
      setSelectedLocation(null);
      setLocationFormData({});

    } catch (error) {
      console.error("Error saving location:", error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      toast({
        title: "Lỗi lưu địa điểm",
        description: `Không thể lưu tùy chọn địa điểm: ${errorMessage}`,
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  // Candidate Sources CRUD Functions
  const handleSourceSave = async () => {
    try {
      setSaving(true);

      // Better validation with trimming
      if (!sourceFormData.code?.trim() || !sourceFormData.label?.trim()) {
        toast({
          title: "Lỗi validation",
          description: "Vui lòng điền đầy đủ mã và tên nguồn ứng viên",
          variant: "destructive",
        });
        return;
      }

      const sourceData = {
        code: sourceFormData.code.trim(),
        label: sourceFormData.label.trim(),
        description: sourceFormData.description?.trim() || null,
        is_active: sourceFormData.is_active ?? true,
        sort_order: sourceFormData.sort_order || (candidateSources?.length || 0) + 1
      };

      const { error } = await supabase
        .from("candidate_sources")
        .upsert(selectedSource ? { ...sourceData, id: selectedSource.id } : sourceData);

      if (error) {
        if (error.code === '42P01') {
          // Table doesn't exist - handle in memory for now
          const newId = Math.max(...(candidateSources || []).map(s => s.id || 0), 0) + 1;
          const newSource = { ...sourceData, id: newId } as CandidateSource;

          if (selectedSource) {
            setCandidateSources(prev => prev.map(s =>
              s.id === selectedSource.id ? newSource : s
            ));
          } else {
            setCandidateSources(prev => [...prev, newSource]);
          }

          toast({
            title: "Lưu tạm thời",
            description: "Dữ liệu được lưu tạm thời (table chưa tồn tại)",
            variant: "default",
          });
        } else {
          throw error;
        }
      } else {
        fetchAllMasterData();
        toast({
          title: "Thành công",
          description: selectedSource ? "Cập nhật nguồn ứng viên thành công" : "Tạo nguồn ứng viên mới thành công",
        });
      }

      setIsSourceDialogOpen(false);
      setSelectedSource(null);
      setSourceFormData({});

    } catch (error) {
      console.error("Error saving source:", error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      toast({
        title: "Lỗi lưu nguồn ứng viên",
        description: `Không thể lưu nguồn ứng viên: ${errorMessage}`,
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSourceEdit = (source: CandidateSource) => {
    setSelectedSource(source);
    setSourceFormData(source);
    setIsSourceDialogOpen(true);
  };

  const handleSourceAdd = () => {
    setSelectedSource(null);
    setSourceFormData({
      code: '',
      label: '',
      description: '',
      is_active: true,
      sort_order: (candidateSources?.length || 0) + 1
    });
    setIsSourceDialogOpen(true);
  };

  const handleSourceDelete = async (source: CandidateSource) => {
    try {
      const { error } = await supabase
        .from("candidate_sources")
        .delete()
        .eq("id", source.id);

      if (error) {
        if (error.code === '42P01') {
          // Table doesn't exist, remove from memory
          setCandidateSources(prev => prev.filter(s => s.id !== source.id));
        } else {
          throw error;
        }
      } else {
        fetchAllMasterData();
      }

      toast({
        title: "Thành công",
        description: "Đã xóa nguồn ứng viên",
      });
    } catch (error) {
      console.error("Error deleting source:", error);
      toast({
        title: "Lỗi",
        description: "Không thể xóa nguồn ứng viên",
        variant: "destructive",
      });
    }
  };

  // Initialize sources function
  const handleInitializeSources = async () => {
    try {
      setIsInitializing(true);
      const result = await CandidateSourceInitializer.initializeCandidateSources();

      if (result.success) {
        toast({
          title: "Thành công",
          description: result.message,
        });
        fetchAllMasterData();
      } else {
        throw new Error(result.message);
      }
    } catch (error) {
      console.error("Error initializing sources:", error);
      toast({
        title: "Lỗi",
        description: "Không thể khởi tạo nguồn ứng viên",
        variant: "destructive",
      });
    } finally {
      setIsInitializing(false);
    }
  };

  // Initialize all master data function
  const handleInitializeAllMasterData = async () => {
    try {
      setIsInitializing(true);
      const result = await MasterDataInitializer.initializeAllMasterData();

      if (result.success) {
        toast({
          title: "Thành công",
          description: result.message,
        });
        fetchAllMasterData();
      } else {
        toast({
          title: "Cảnh báo",
          description: result.message,
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Error initializing master data:", error);
      toast({
        title: "Lỗi",
        description: "Không thể khởi tạo dữ liệu danh mục",
        variant: "destructive",
      });
    } finally {
      setIsInitializing(false);
    }
  };


  // Company Info Table functions
  const handleCreateCompanyInfoTable = async () => {
    try {
      setLoading(true);
      console.log('🏢 Creating company_info table...');

      const result = await createCompanyInfoTable();

      if (result.success) {
        toast({
          title: "✅ Company info table created",
          description: result.message || "Table created and data migrated successfully",
        });
        // Refresh all data to load the newly created company info
        fetchAllMasterData();
      } else if (result.needsManualCreation) {
        toast({
          title: "⚠️ Manual table creation needed",
          description: "Table creation requires admin access. Check console for SQL.",
          variant: "destructive",
        });
        console.log('📋 Execute this SQL manually:', result.sqlToExecute);
        console.log('📋 Then insert this data:', result.dataToInsert);
      } else {
        toast({
          title: "❌ Lỗi tạo table",
          description: result.error || "Không thể tạo company_info table",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Error creating company info table:", error);
      toast({
        title: "❌ Lỗi hệ thống",
        description: "Không thể tạo company info table",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCompanyTable = async () => {
    try {
      setLoading(true);
      console.log('🔍 Verifying company_info table...');

      const result = await verifyCompanyInfoTable();

      if (result.success) {
        if (result.exists && result.hasData) {
          toast({
            title: "✅ Company info table OK",
            description: `Table exists with ${result.recordCount} records`,
          });
        } else if (result.exists) {
          toast({
            title: "⚠️ Table exists but empty",
            description: "Run Create Company Info Table to populate data",
            variant: "destructive",
          });
        } else {
          toast({
            title: "❌ Table không tồn tại",
            description: "Chạy Create Company Info Table để tạo",
            variant: "destructive",
          });
        }
      } else {
        toast({
          title: "❌ Lỗi verify",
          description: result.error || "Không thể verify table",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Error verifying company table:", error);
      toast({
        title: "❌ Lỗi hệ thống",
        description: "Không thể verify company table",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Company Info CRUD functions
  const handleCompanyInfoEdit = (company: any) => {
    setSelectedCompanyInfo(company);
    setCompanyInfoFormData({
      ...company,
      // Map DB columns to form state
      address: company.company_address || company.address || '',
      branch_address: company.company_branch_address || company.branch_address || '',
      tax_code: company.company_tax_code || company.tax_code || '',
      phone: company.company_phone || company.phone || '',
      email: company.company_email || company.email || '',
      website: company.company_website || company.website || '',
      logo_url: company.company_logo_url || company.logo_url || ''
    });
    setIsCompanyInfoDialogOpen(true);
  };

  const handleCompanyInfoAdd = () => {
    setSelectedCompanyInfo(null);
    setCompanyInfoFormData({
      company_name: '',
      company_full_name: '',
      address: '',
      branch_address: '',
      tax_code: '',
      phone: '',
      email: '',
      website: '',
      logo_url: '',
      is_active: true
    });
    setIsCompanyInfoDialogOpen(true);
  };

  const handleCompanyInfoSave = async () => {
    try {
      setSaving(true);

      if (!companyInfoFormData.company_name?.trim()) {
        toast({
          title: "Lỗi validation",
          description: "Vui lòng điền tên công ty",
          variant: "destructive",
        });
        return;
      }

      const companyData = {
        company_name: companyInfoFormData.company_name.trim(),
        company_full_name: companyInfoFormData.company_full_name?.trim() || null,
        company_address: companyInfoFormData.address?.trim() || null,
        company_branch_address: companyInfoFormData.branch_address?.trim() || null,
        company_tax_code: companyInfoFormData.tax_code?.trim() || null,
        company_phone: companyInfoFormData.phone?.trim() || null,
        company_email: companyInfoFormData.email?.trim() || null,
        company_website: companyInfoFormData.website?.trim() || null,
        company_logo_url: companyInfoFormData.logo_url?.trim() || null,
        is_active: companyInfoFormData.is_active ?? true
      };

      const { error } = await supabase
        .from("company_info")
        .upsert(selectedCompanyInfo ? { ...companyData, id: selectedCompanyInfo.id } : companyData);

      if (error) {
        throw error;
      }

      toast({
        title: "Thành công",
        description: selectedCompanyInfo ? "Đã cập nhật thông tin công ty" : "Đã tạo thông tin công ty mới",
      });

      setIsCompanyInfoDialogOpen(false);
      setSelectedCompanyInfo(null);
      setCompanyInfoFormData({});
      fetchAllMasterData();

    } catch (error) {
      console.error("Error saving company info:", error);
      toast({
        title: "Lỗi",
        description: "Không thể lưu thông tin công ty",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleCompanyInfoDelete = async (company: any) => {
    try {
      const { error } = await supabase
        .from("company_info")
        .delete()
        .eq("id", company.id);

      if (error) {
        throw error;
      }

      toast({
        title: "Thành công",
        description: "Đã xóa thông tin công ty",
      });
      fetchAllMasterData();
    } catch (error) {
      console.error("Error deleting company info:", error);
      toast({
        title: "Lỗi",
        description: "Không thể xóa thông tin công ty",
        variant: "destructive",
      });
    }
  };

  const toggleCompanyStatus = async (company: any) => {
    try {
      const newStatus = !company.is_active;
      const { error } = await supabase
        .from("company_info")
        .update({ is_active: newStatus })
        .eq("id", company.id);

      if (error) throw error;
      
      toast({
        title: "Thành công",
        description: `Đã ${newStatus ? 'kích hoạt' : 'ngừng'} hoạt động công ty`,
      });
      fetchAllMasterData();
    } catch (error) {
      console.error("Error toggling company status:", error);
      toast({
        title: "Lỗi",
        description: "Không thể cập nhật trạng thái",
        variant: "destructive",
      });
    }
  };

  // Database diagnostic function
  const handleDatabaseDiagnostic = async () => {
    try {
      setLoading(true);
      const health = await DatabaseHealth.checkHealth();
      const report = DatabaseHealth.formatHealthReport(health);

      console.log("Database Health Report:", report);

      // Provide detailed feedback to user
      if (!health.connected) {
        toast({
          title: "❌ Lỗi kết nối database",
          description: "Không thể kết nối đến database. Kiểm tra mạng hoặc cấu hình Supabase.",
          variant: "destructive",
        });
      } else {
        const missingTables = Object.entries(health.tables || {})
          .filter(([_, info]) => !info.exists)
          .map(([name, _]) => name);

        const existingTables = Object.entries(health.tables || {})
          .filter(([_, info]) => info.exists)
          .map(([name, info]) => `${name} (${info.count || 0} records)`);

        if (missingTables.length === 0) {
          toast({
            title: "✅ Database khỏe mạnh",
            description: `Tất cả ${existingTables.length} bảng đều tồn tại và hoạt động tốt.`,
          });
        } else {
          const masterDataMissingTables = missingTables.filter(table =>
            ['gender_options', 'location_options', 'candidate_sources'].includes(table)
          );

          if (masterDataMissingTables.length > 0) {
            toast({
              title: `⚠️ Thiếu ${missingTables.length} bảng`,
              description: `Bảng thiếu: ${missingTables.join(', ')}. Hãy chạy migration hoặc khởi tạo dữ liệu.`,
              variant: "destructive",
            });
          } else {
            toast({
              title: "✅ Master data OK",
              description: `Các bảng master data đã sẵn sàng. Còn thiếu ${missingTables.length} bảng khác.`,
            });
          }
        }

        // Log detailed report for admin
        toast({
          title: "📊 Báo cáo chi tiết",
          description: "Xem console để biết thêm thông tin về từng bảng.",
        });
      }
    } catch (error) {
      console.error("Database diagnostic error:", error);
      toast({
        title: "❌ Lỗi chẩn đoán",
        description: `Không thể chạy chẩn đoán: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };



  // Render functions
  const renderGenderItem = (gender: GenderOption) => (
    <MobileCard
      key={gender.id}
      title={gender.label}
      subtitle={`Mã: ${gender.code}`}
      status={gender.is_active ?
        { label: "Hoạt động", variant: "default" } :
        { label: "Tạm dừng", variant: "secondary" }
      }
      metadata={[
        { label: "Thứ tự", value: gender.sort_order.toString() }
      ]}
      actions={
        <div className="flex gap-1">
          {can.editMasterData() && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleGenderEdit(gender)}
            >
              <Edit className="h-4 w-4" />
            </Button>
          )}
          {can.deleteMasterData() && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setItemToDelete({ type: 'gender', item: gender as unknown as Record<string, unknown> })}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      }
    />
  );

  const renderLocationItem = (location: LocationOption) => (
    <MobileCard
      key={location.id}
      title={location.label}
      subtitle={`Mã: ${location.code}`}
      status={location.is_active ?
        { label: "Hoạt động", variant: "default" } :
        { label: "Tạm dừng", variant: "secondary" }
      }
      metadata={[
        { label: "Thứ tự", value: location.sort_order.toString() }
      ]}
      actions={
        <div className="flex gap-1">
          {can.editMasterData() && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setSelectedLocation(location);
                setLocationFormData(location);
                setIsLocationDialogOpen(true);
              }}
            >
              <Edit className="h-4 w-4" />
            </Button>
          )}
          {can.deleteMasterData() && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setItemToDelete({ type: 'location', item: location as unknown as Record<string, unknown> })}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      }
    />
  );

  const confirmDelete = async () => {
    if (!itemToDelete) return;

    try {
      const { type, item } = itemToDelete;

      switch (type) {
        case 'gender':
          await handleGenderDelete(item as unknown as GenderOption);
          break;
        case 'location': {
          // Similar implementation for location delete
          const { error } = await supabase
            .from("location_options")
            .delete()
            .eq("id", (item as unknown as LocationOption).id);

          if (error) {
            if (error.code === '42P01') {
              setLocationOptions(prev => prev.filter(l => l.id !== (item as unknown as LocationOption).id));
            } else {
              throw error;
            }
          } else {
            fetchAllMasterData();
          }

          toast({
            title: "Thành công",
            description: "Đã xóa tùy chọn địa điểm",
          });
          break;
        }
        case 'source':
          await handleSourceDelete(item as unknown as CandidateSource);
          break;
      }
    } catch (error) {
      console.error("Error deleting item:", error);
      toast({
        title: "Lỗi",
        description: "Không thể xóa mục này",
        variant: "destructive",
      });
    } finally {
      setItemToDelete(null);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-red-50">
      <PageHeader
        title="Danh mục"
        description="Quản lý dữ liệu danh mục hệ thống"
        badge="ADMIN"
        breadcrumbs={[
          { label: "Dashboard", href: "/" },
          { label: "Danh mục", href: "/master-data" }
        ]}
        actions={null}
      />

      <ResponsiveContainer className="px-2 sm:px-6">
        <div className="space-y-8 py-4 sm:py-8 w-full max-w-full overflow-hidden">
          {/* Main Content Tabs - Data Categories Only */}
          <Tabs defaultValue="sources" className="w-full max-w-full master-data-tabs">
            <div className="relative w-full">
              {/* Debug tab data */}
              {(() => {
                console.log('🔍 Tab data:', {
                  genderOptions: genderOptions?.length,
                  locationOptions: locationOptions?.length,
                  candidateSources: candidateSources?.length,
                  companyContacts: companyContacts?.length
                });
                return null;
              })()}
              <TabsList className="flex w-full overflow-x-auto scrollbar-hide bg-muted/50 p-1.5 rounded-lg border border-border/40 justify-start items-center">
                <TabsTrigger value="sources" className="shrink-0 whitespace-nowrap min-w-fit text-sm sm:text-base px-4 py-2.5 data-[state=active]:bg-background data-[state=active]:shadow-sm">👤 Nguồn UV</TabsTrigger>
                <TabsTrigger value="positions" className="shrink-0 whitespace-nowrap min-w-fit text-sm sm:text-base px-4 py-2.5 data-[state=active]:bg-background data-[state=active]:shadow-sm">� Vị trí</TabsTrigger>
                <TabsTrigger value="departments" className="shrink-0 whitespace-nowrap min-w-fit text-sm sm:text-base px-4 py-2.5 data-[state=active]:bg-background data-[state=active]:shadow-sm">🏢 Phòng ban</TabsTrigger>
                <TabsTrigger value="warehouses" className="shrink-0 whitespace-nowrap min-w-fit text-sm sm:text-base px-4 py-2.5 data-[state=active]:bg-background data-[state=active]:shadow-sm">🏭 Kho hàng</TabsTrigger>
                <TabsTrigger value="interviewers" className="shrink-0 whitespace-nowrap min-w-fit text-sm sm:text-base px-4 py-2.5 data-[state=active]:bg-background data-[state=active]:shadow-sm">👨‍💼 PV viên</TabsTrigger>
                <TabsTrigger value="genders" className="shrink-0 whitespace-nowrap min-w-fit text-sm sm:text-base px-4 py-2.5 data-[state=active]:bg-background data-[state=active]:shadow-sm">👫 Giới tính ({genderOptions?.length || 0})</TabsTrigger>
                <TabsTrigger value="locations" className="shrink-0 whitespace-nowrap min-w-fit text-sm sm:text-base px-4 py-2.5 data-[state=active]:bg-background data-[state=active]:shadow-sm">📍 Địa điểm ({locationOptions?.length || 0})</TabsTrigger>
                <TabsTrigger value="company" className="shrink-0 whitespace-nowrap min-w-fit text-sm sm:text-base px-4 py-2.5 data-[state=active]:bg-background data-[state=active]:shadow-sm">🏢 Công ty</TabsTrigger>
                <TabsTrigger value="emails" className="shrink-0 whitespace-nowrap min-w-fit text-sm sm:text-base px-4 py-2.5 data-[state=active]:bg-background data-[state=active]:shadow-sm">📧 Email</TabsTrigger>
                <TabsTrigger value="configs" className="shrink-0 whitespace-nowrap min-w-fit text-sm sm:text-base px-4 py-2.5 data-[state=active]:bg-background data-[state=active]:shadow-sm">⚙️ Config</TabsTrigger>
              </TabsList>
            </div>

            {/* Gender Options Tab - Table with bulk selection */}
            <TabsContent value="genders" className="mt-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold">Tùy chọn giới tính</h3>
                    <p className="text-sm text-muted-foreground">Quản lý các tùy chọn giới tính cho ứng viên</p>
                  </div>
                  <div className="flex gap-2">
                    {can.addMasterData() && (
                      <Button onClick={handleGenderAdd} className="min-h-[40px]">
                        <Plus className="h-4 w-4 mr-2" />
                        Thêm
                      </Button>
                    )}
                  </div>
                </div>

                {/* Search and Filters */}
                <div className="flex flex-col md:flex-row gap-4 mb-6">
                  <div className="flex-1 relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Tìm kiếm giới tính..."
                      value={genderSearch}
                      onChange={(e) => setGenderSearch(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  <Select value={genderStatusFilter} onValueChange={setGenderStatusFilter}>
                    <SelectTrigger className="w-48">
                      <SelectValue placeholder="Trạng thái" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tất cả ({filteredGenders.length})</SelectItem>
                      <SelectItem value="active">Hoạt động ({filteredGenders.filter(g => g.is_active).length})</SelectItem>
                      <SelectItem value="inactive">Không hoạt động ({filteredGenders.filter(g => !g.is_active).length})</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Bulk selection toolbar */}
                {paginatedGenderOptions.items.length > 0 && (
                  <div className="flex items-center justify-between mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                    <div className="flex items-center space-x-4">
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          checked={paginatedGenderOptions.items.length > 0 && paginatedGenderOptions.items.filter(g => g.id !== undefined).every(g => selectedGenders.has(g.id!))}
                          onCheckedChange={(checked) => {
                            const allIds = paginatedGenderOptions.items.filter(g => g.id !== undefined).map(g => g.id as string | number);
                            if (checked) {
                              setSelectedGenders(new Set([...(selectedGenders || new Set()), ...allIds]));
                            } else {
                              setSelectedGenders(prev => {
                                const s = new Set(prev);
                                allIds.forEach(id => s.delete(id));
                                return s;
                              });
                            }
                          }}
                          aria-label="Chọn tất cả giới tính"
                        />
                        <span className="text-sm font-medium">
                          {selectedGenders.size > 0 ? `Đã chọn ${selectedGenders.size} / ${paginatedGenderOptions.totalItems}` : 'Chọn tất cả trang này'}
                        </span>
                      </div>
                    </div>

                    {selectedGenders.size > 0 && (
                      <div className="flex items-center space-x-2">
                        <Button onClick={async () => { await handleGenderBulkEnable([...(selectedGenders || new Set())], true); setSelectedGenders(new Set()); }} variant="outline" size="sm" className="min-h-[40px]">
                          Bật {selectedGenders.size}
                        </Button>
                        <Button onClick={async () => { await handleGenderBulkEnable([...(selectedGenders || new Set())], false); setSelectedGenders(new Set()); }} variant="outline" size="sm" className="min-h-[40px]">
                          Tắt {selectedGenders.size}
                        </Button>
                        {can.deleteMasterData() && (
                          <Button onClick={async () => { await handleGenderBulkDelete([...(selectedGenders || new Set())]); setSelectedGenders(new Set()); }} variant="destructive" size="sm" className="min-h-[40px]">
                            <Trash2 className="h-4 w-4 mr-2" />
                            Xóa {selectedGenders.size}
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Table */}
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-12">
                          <Checkbox
                            checked={paginatedGenderOptions.items.length > 0 && paginatedGenderOptions.items.filter(g => g.id !== undefined).every(g => selectedGenders.has(g.id!))}
                            onCheckedChange={(checked) => {
                              const allIds = paginatedGenderOptions.items.filter(g => g.id !== undefined).map(g => g.id as string | number);
                              if (checked) {
                                setSelectedGenders(new Set([...(selectedGenders || new Set()), ...allIds]));
                              } else {
                                setSelectedGenders(prev => {
                                  const s = new Set(prev);
                                  allIds.forEach(id => s.delete(id));
                                  return s;
                                });
                              }
                            }}
                            aria-label="Chọn tất cả giới tính"
                          />
                        </TableHead>
                        <TableHead>Mã</TableHead>
                        <TableHead>Tên</TableHead>
                        <TableHead>Thứ tự</TableHead>
                        <TableHead>Trạng thái</TableHead>
                        <TableHead>Thao tác</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {paginatedGenderOptions.items.map((gender) => (
                        <TableRow key={gender.id}>
                          <TableCell>
                            <Checkbox
                              checked={gender.id !== undefined && selectedGenders.has(gender.id)}
                              onCheckedChange={() => {
                                if (gender.id === undefined) return;
                                setSelectedGenders(prev => {
                                  const s = new Set(prev);
                                  if (s.has(gender.id!)) s.delete(gender.id!); else s.add(gender.id!);
                                  return s;
                                });
                              }}
                              aria-label={`Chọn ${gender.label}`}
                            />
                          </TableCell>
                          <TableCell className="font-mono text-sm">{gender.code}</TableCell>
                          <TableCell className="font-medium">{gender.label}</TableCell>
                          <TableCell>{gender.sort_order}</TableCell>
                          <TableCell>
                            <Badge variant={gender.is_active ? 'default' : 'secondary'}>
                              {gender.is_active ? 'Hoạt động' : 'Không hoạt động'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              {can.editMasterData() && (
                                <Button variant="ghost" size="sm" onClick={() => handleGenderEdit(gender)} className="min-h-[40px]"><Edit className="h-4 w-4" /></Button>
                              )}
                              {can.deleteMasterData() && (
                                <Button variant="ghost" size="sm" onClick={() => handleGenderDelete(gender)} className="text-red-600 min-h-[40px]"><Trash2 className="h-4 w-4" /></Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {/* Pagination Controls */}
                {paginatedGenderOptions.totalPages > 1 && (
                  <div className="flex items-center justify-between mt-4">
                    <div className="text-sm text-muted-foreground">Hiển thị {((genderPage - 1) * itemsPerPage) + 1}-{Math.min(genderPage * itemsPerPage, paginatedGenderOptions.totalItems)} trong tổng số {paginatedGenderOptions.totalItems} mục</div>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => setGenderPage(p => Math.max(1, p - 1))} disabled={genderPage === 1}>Trước</Button>
                      <Button variant="outline" size="sm" onClick={() => setGenderPage(p => Math.min(p + 1, paginatedGenderOptions.totalPages))} disabled={genderPage === paginatedGenderOptions.totalPages}>Tiếp</Button>
                    </div>
                  </div>
                )}
              </div>
            </TabsContent>

            {/* Positions Management Tab */}
            <TabsContent value="positions" className="mt-6">
              <div className="space-y-4">
                <div className="text-center p-4 bg-blue-50 rounded-lg border border-blue-200 overflow-hidden">
                  <Building className="h-8 w-8 mx-auto mb-2 text-blue-600 shrink-0" />
                  <h3 className="font-medium text-blue-900 break-words">Quản lý Vị trí Tuyển dụng</h3>
                  <p className="text-sm text-blue-700 mt-1 break-words line-clamp-2 max-w-full">
                    21 vị trí từ Marketing đến IT với email integration
                  </p>
                </div>
                <SimplePositionsManagement />
              </div>
            </TabsContent>

            {/* Location Options Tab - Table with bulk selection */}
            <TabsContent value="locations" className="mt-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold">Tùy chọn địa điểm</h3>
                    <p className="text-sm text-muted-foreground">Quản lý các địa điểm cho ứng viên</p>
                  </div>
                  <div className="flex gap-2">
                    {can.addMasterData() && (
                      <Button onClick={() => { setSelectedLocation(null); setLocationFormData({ code: '', label: '', is_active: true, sort_order: (locationOptions?.length || 0) + 1 }); setIsLocationDialogOpen(true); }} className="min-h-[40px]">
                        <Plus className="h-4 w-4 mr-2" />
                        Thêm
                      </Button>
                    )}
                  </div>
                </div>

                {/* Search and Filters */}
                <div className="flex flex-col md:flex-row gap-4 mb-6">
                  <div className="flex-1 relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Tìm kiếm địa điểm..."
                      value={locationSearch}
                      onChange={(e) => setLocationSearch(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  <Select value={locationStatusFilter} onValueChange={setLocationStatusFilter}>
                    <SelectTrigger className="w-48">
                      <SelectValue placeholder="Trạng thái" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tất cả ({filteredLocations.length})</SelectItem>
                      <SelectItem value="active">Hoạt động ({filteredLocations.filter(l => l.is_active).length})</SelectItem>
                      <SelectItem value="inactive">Không hoạt động ({filteredLocations.filter(l => !l.is_active).length})</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {paginatedLocationOptions.items.length > 0 && (() => {
                  // Calculate selectable items (ALL items with valid IDs, not just active)
                  const selectableItems = paginatedLocationOptions.items.filter(l => l.id !== undefined);
                  const selectableIds = selectableItems.map(l => l.id as string | number);
                  const allSelected = selectableItems.length > 0 && selectableItems.every(l => selectedLocations.has(l.id!));

                  return (
                    <div className="flex items-center justify-between mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                      <div className="flex items-center space-x-4">
                        <div className="flex items-center space-x-2">
                          <Checkbox
                            checked={allSelected}
                            onCheckedChange={(checked) => {
                              console.log('🔄 Select All clicked:', { checked, selectableIds, currentSelected: [...(selectedLocations || new Set())] });
                              if (checked) {
                                // Add all selectable IDs from current page to selection
                                setSelectedLocations(new Set([...(selectedLocations || new Set()), ...selectableIds]));
                              } else {
                                // Remove all IDs from current page from selection
                                setSelectedLocations(prev => {
                                  const newSet = new Set(prev);
                                  selectableIds.forEach(id => newSet.delete(id));
                                  return newSet;
                                });
                              }
                            }}
                            aria-label="Chọn tất cả địa điểm"
                          />
                          <span className="text-sm font-medium">
                            {selectedLocations.size > 0
                              ? `Đã chọn ${selectedLocations.size} / ${filteredLocations.filter(l => l.id !== undefined).length}`
                              : 'Chọn tất cả trang này'}
                          </span>
                        </div>
                      </div>

                      {selectedLocations.size > 0 && (
                        <div className="flex items-center space-x-2">
                          <Button onClick={async () => { await handleLocationBulkEnable([...(selectedLocations || new Set())], true); setSelectedLocations(new Set()); }} variant="outline" size="sm">Bật {selectedLocations.size}</Button>
                          <Button onClick={async () => { await handleLocationBulkEnable([...(selectedLocations || new Set())], false); setSelectedLocations(new Set()); }} variant="outline" size="sm">Tắt {selectedLocations.size}</Button>
                          {can.deleteMasterData() && (
                            <Button onClick={async () => { await handleLocationBulkDelete([...(selectedLocations || new Set())]); setSelectedLocations(new Set()); }} variant="destructive" size="sm"><Trash2 className="h-4 w-4 mr-2" />Xóa {selectedLocations.size}</Button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })()}

                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-12">
                          {(() => {
                            // Calculate selectable items (ALL items with valid IDs)
                            const selectableItems = paginatedLocationOptions.items.filter(l => l.id !== undefined);
                            const selectableIds = selectableItems.map(l => l.id as string | number);
                            const allSelected = selectableItems.length > 0 && selectableItems.every(l => selectedLocations.has(l.id!));

                            return (
                              <Checkbox
                                checked={allSelected}
                                onCheckedChange={(checked) => {
                                  console.log('🔄 Table Header Select All clicked:', { checked, selectableIds, currentSelected: [...(selectedLocations || new Set())] });
                                  if (checked) {
                                    // Add all selectable IDs from current page to selection
                                    setSelectedLocations(new Set([...(selectedLocations || new Set()), ...selectableIds]));
                                  } else {
                                    // Remove all IDs from current page from selection
                                    setSelectedLocations(prev => {
                                      const newSet = new Set(prev);
                                      selectableIds.forEach(id => newSet.delete(id));
                                      return newSet;
                                    });
                                  }
                                }}
                                aria-label="Chọn tất cả địa điểm"
                              />
                            );
                          })()}
                        </TableHead>
                        <TableHead>Mã</TableHead>
                        <TableHead>Tên</TableHead>
                        <TableHead>Thứ tự</TableHead>
                        <TableHead>Trạng thái</TableHead>
                        <TableHead>Thao tác</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {paginatedLocationOptions.items.map((loc) => (
                        <TableRow key={loc.id}>
                          <TableCell>
                            <Checkbox
                              checked={loc.id !== undefined && selectedLocations.has(loc.id)}
                              onCheckedChange={(checked) => {
                                if (loc.id === undefined) return;

                                setSelectedLocations(prev => {
                                  const newSet = new Set(prev);
                                  if (checked) {
                                    newSet.add(loc.id!);
                                  } else {
                                    newSet.delete(loc.id!);
                                  }
                                  return newSet;
                                });
                              }}
                              aria-label={`Chọn ${loc.label}`}
                            />
                          </TableCell>
                          <TableCell className="font-mono text-sm">{loc.code}</TableCell>
                          <TableCell className="font-medium">{loc.label}</TableCell>
                          <TableCell>{loc.sort_order}</TableCell>
                          <TableCell><Badge variant={loc.is_active ? 'default' : 'secondary'}>{loc.is_active ? 'Hoạt động' : 'Không hoạt động'}</Badge></TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              {can.editMasterData() && (
                                <Button variant="ghost" size="sm" onClick={() => { setSelectedLocation(loc); setLocationFormData({ code: loc.code, label: loc.label, is_active: loc.is_active, sort_order: loc.sort_order }); setIsLocationDialogOpen(true); }} className="min-h-[40px]"><Edit className="h-4 w-4" /></Button>
                              )}
                              {can.deleteMasterData() && (
                                <Button variant="ghost" size="sm" onClick={async () => { const { error } = await supabase.from('location_options').delete().eq('id', loc.id); if (error) throw error; await fetchLocationOptions(); }} className="text-red-600 min-h-[40px]"><Trash2 className="h-4 w-4" /></Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {paginatedLocationOptions.totalPages > 1 && (
                  <div className="flex items-center justify-between mt-4">
                    <div className="text-sm text-muted-foreground">Hiển thị {((locationPage - 1) * itemsPerPage) + 1}-{Math.min(locationPage * itemsPerPage, paginatedLocationOptions.totalItems)} trong tổng số {paginatedLocationOptions.totalItems} mục</div>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => setLocationPage(p => Math.max(1, p - 1))} disabled={locationPage === 1}>Trước</Button>
                      <Button variant="outline" size="sm" onClick={() => setLocationPage(p => Math.min(p + 1, paginatedLocationOptions.totalPages))} disabled={locationPage === paginatedLocationOptions.totalPages}>Tiếp</Button>
                    </div>
                  </div>
                )}
              </div>
            </TabsContent>

            {/* Sources Tab */}
            <TabsContent value="sources" className="mt-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold">Quản lý nguồn ứng viên</h3>
                    <p className="text-sm text-muted-foreground">Quản lý các nguồn tuyển dụng ứng viên</p>
                  </div>
                  <div>
                    {can.addMasterData() && (
                      <Button onClick={handleSourceAdd} className="min-h-[40px]"><Plus className="h-4 w-4 mr-2" />Thêm</Button>
                    )}
                  </div>
                </div>

                {/* Search and Filters */}
                <div className="flex flex-col md:flex-row gap-4 mb-6">
                  <div className="flex-1 relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Tìm kiếm nguồn ứng viên..."
                      value={sourceSearch}
                      onChange={(e) => setSourceSearch(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  <Select value={sourceStatusFilter} onValueChange={setSourceStatusFilter}>
                    <SelectTrigger className="w-48">
                      <SelectValue placeholder="Trạng thái" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tất cả ({filteredSources.length})</SelectItem>
                      <SelectItem value="active">Hoạt động ({filteredSources.filter(s => s.is_active).length})</SelectItem>
                      <SelectItem value="inactive">Không hoạt động ({filteredSources.filter(s => !s.is_active).length})</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Bulk Actions */}
                {selectedSources.size > 0 && (
                  <div className="flex flex-wrap items-center gap-2 p-3 bg-blue-50 rounded-lg border border-blue-200">
                    <div className="text-sm text-blue-700">
                      Đã chọn {selectedSources.size} mục
                    </div>
                    <div className="flex gap-2 ml-auto">
                      <Button
                        onClick={() => handleSourceBulkEnable(true)}
                        size="sm"
                        variant="outline"
                        className="min-h-[36px]"
                      >
                        <CheckCircle className="h-4 w-4 mr-1" />
                        Bật ({selectedSources.size})
                      </Button>
                      <Button
                        onClick={() => handleSourceBulkEnable(false)}
                        size="sm"
                        variant="outline"
                        className="min-h-[36px]"
                      >
                        <XCircle className="h-4 w-4 mr-1" />
                        Tắt ({selectedSources.size})
                      </Button>
                      {can.deleteMasterData() && (
                        <Button
                          onClick={handleSourceBulkDelete}
                          size="sm"
                          variant="destructive"
                          className="min-h-[36px]"
                        >
                          <Trash2 className="h-4 w-4 mr-1" />
                          Xóa ({selectedSources.size})
                        </Button>
                      )}
                    </div>
                  </div>
                )}

                {/* Sources Table */}
                <div className="border rounded-lg">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-[50px]">
                          <Checkbox
                            checked={filteredSources.length > 0 && selectedSources.size === filteredSources.length}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                setSelectedSources(new Set(filteredSources.map(s => s.id)));
                              } else {
                                setSelectedSources(new Set());
                              }
                            }}
                            aria-label="Chọn tất cả nguồn"
                          />
                        </TableHead>
                        <TableHead>Tên nguồn</TableHead>
                        <TableHead>Mã nguồn</TableHead>
                        <TableHead>Trạng thái</TableHead>
                        <TableHead>Thứ tự</TableHead>
                        <TableHead className="w-[100px]">Thao tác</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {loading ? (
                        <TableRow>
                          <TableCell colSpan={6} className="text-center py-8">
                            <div className="flex justify-center">
                              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                            </div>
                          </TableCell>
                        </TableRow>
                      ) : (paginatedSources.items || []).length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                            Không có nguồn ứng viên nào
                          </TableCell>
                        </TableRow>
                      ) : (
                        (paginatedSources.items || []).map((source) => (
                          <TableRow key={source.id}>
                            <TableCell>
                              <Checkbox
                                checked={selectedSources.has(source.id)}
                                onCheckedChange={(checked) => {
                                  const newSelected = new Set(selectedSources);
                                  if (checked) {
                                    newSelected.add(source.id);
                                  } else {
                                    newSelected.delete(source.id);
                                  }
                                  setSelectedSources(newSelected);
                                }}
                                aria-label={`Chọn ${source.source_name}`}
                              />
                            </TableCell>
                            <TableCell className="font-medium">{source.label}</TableCell>
                            <TableCell>{source.code || "—"}</TableCell>
                            <TableCell>
                              <Badge variant={source.is_active ? "default" : "secondary"}>
                                {source.is_active ? "Hoạt động" : "Tạm dừng"}
                              </Badge>
                            </TableCell>
                            <TableCell>{source.sort_order || "—"}</TableCell>
                            <TableCell>
                              <div className="flex gap-1">
                                {can.editMasterData() && (
                                  <Button variant="ghost" size="sm" onClick={() => handleSourceEdit(source)}>
                                    <Edit className="h-4 w-4" />
                                  </Button>
                                )}
                                {can.deleteMasterData() && (
                                  <Button variant="ghost" size="sm" onClick={() => handleSourceDelete(source)}>
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        ))
                      )
                      }
                    </TableBody>
                  </Table>
                </div>

                {/* Pagination */}
                <div className="flex items-center justify-between">
                  <div className="text-sm text-muted-foreground">
                    Hiển thị {((sourcePage - 1) * itemsPerPage) + 1}-{Math.min(sourcePage * itemsPerPage, filteredSources.length)}
                    trong {filteredSources.length} nguồn
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSourcePage(p => Math.max(1, p - 1))}
                      disabled={sourcePage === 1}
                    >
                      Trước
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSourcePage(p => p + 1)}
                      disabled={sourcePage >= Math.ceil(filteredSources.length / itemsPerPage)}
                    >
                      Sau
                    </Button>
                  </div>
                </div>
              </div>
            </TabsContent>

            {/* Departments Tab - Table with bulk selection */}
            <TabsContent value="departments" className="mt-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold">Quản lý phòng ban</h3>
                    <p className="text-sm text-muted-foreground">Quản lý các phòng ban trong công ty</p>
                  </div>
                  <div>
                    {can.addMasterData() && (
                      <Button onClick={handleDepartmentAdd} className="min-h-[40px]"><Plus className="h-4 w-4 mr-2" />Thêm</Button>
                    )}
                  </div>
                </div>

                {/* Search and Filters */}
                <div className="flex flex-col md:flex-row gap-4 mb-6">
                  <div className="flex-1 relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Tìm kiếm phòng ban..."
                      value={departmentSearch}
                      onChange={(e) => setDepartmentSearch(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  <Select value={departmentStatusFilter} onValueChange={setDepartmentStatusFilter}>
                    <SelectTrigger className="w-48">
                      <SelectValue placeholder="Trạng thái" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tất cả ({filteredDepartments.length})</SelectItem>
                      <SelectItem value="active">Hoạt động ({filteredDepartments.filter(d => d.is_active).length})</SelectItem>
                      <SelectItem value="inactive">Không hoạt động ({filteredDepartments.filter(d => !d.is_active).length})</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {paginatedDepartments.items.length > 0 && (
                  <div className="flex items-center justify-between mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                    <div className="flex items-center space-x-4">
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          checked={paginatedDepartments.items.length > 0 && paginatedDepartments.items.filter(d => d.id !== undefined).every(d => selectedDepartments.has(d.id!))}
                          onCheckedChange={(checked) => {
                            const allIds = paginatedDepartments.items.filter(d => d.id !== undefined).map(d => d.id as string | number);
                            if (checked) setSelectedDepartments(new Set([...(selectedDepartments || new Set()), ...allIds]));
                            else setSelectedDepartments(prev => { const s = new Set(prev); allIds.forEach(id => s.delete(id)); return s; });
                          }}
                          aria-label="Chọn tất cả phòng ban"
                        />
                        <span className="text-sm font-medium">{selectedDepartments.size > 0 ? `Đã chọn ${selectedDepartments.size} / ${paginatedDepartments.totalItems}` : 'Chọn tất cả trang này'}</span>
                      </div>
                    </div>

                    {selectedDepartments.size > 0 && (
                      <div className="flex items-center space-x-2">
                        <Button onClick={async () => { await handleDepartmentBulkEnable([...(selectedDepartments || new Set())], true); setSelectedDepartments(new Set()); }} variant="outline" size="sm">Bật {selectedDepartments.size}</Button>
                        <Button onClick={async () => { await handleDepartmentBulkEnable([...(selectedDepartments || new Set())], false); setSelectedDepartments(new Set()); }} variant="outline" size="sm">Tắt {selectedDepartments.size}</Button>
                        {can.deleteMasterData() && (
                          <Button onClick={async () => { await handleDepartmentBulkDelete([...(selectedDepartments || new Set())]); setSelectedDepartments(new Set()); }} variant="destructive" size="sm"><Trash2 className="h-4 w-4 mr-2" />Xóa {selectedDepartments.size}</Button>
                        )}
                      </div>
                    )}
                  </div>
                )}

                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-12">
                          <Checkbox
                            checked={paginatedDepartments.items.length > 0 && paginatedDepartments.items.filter(d => d.id !== undefined).every(d => selectedDepartments.has(d.id!))}
                            onCheckedChange={(checked) => {
                              const allIds = paginatedDepartments.items.filter(d => d.id !== undefined).map(d => d.id as string | number);
                              if (checked) setSelectedDepartments(new Set([...(selectedDepartments || new Set()), ...allIds]));
                              else setSelectedDepartments(prev => { const s = new Set(prev); allIds.forEach(id => s.delete(id)); return s; });
                            }}
                            aria-label="Chọn tất cả phòng ban"
                          />
                        </TableHead>
                        <TableHead>Mã</TableHead>
                        <TableHead>Tên</TableHead>
                        <TableHead>Công ty</TableHead>
                        <TableHead>Thứ tự</TableHead>
                        <TableHead>Trạng thái</TableHead>
                        <TableHead>Thao tác</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {(paginatedDepartments.items || []).map((dept) => (
                        <TableRow key={dept.id}>
                          <TableCell>
                            <Checkbox
                              checked={dept.id !== undefined && selectedDepartments.has(dept.id)}
                              onCheckedChange={() => {
                                if (dept.id === undefined) return;
                                setSelectedDepartments(prev => {
                                  const s = new Set(prev);
                                  if (s.has(dept.id!)) s.delete(dept.id!); else s.add(dept.id!);
                                  return s;
                                });
                              }}
                              aria-label={`Chọn ${dept.name}`}
                            />
                          </TableCell>
                          <TableCell className="font-mono text-sm">{dept.code}</TableCell>
                          <TableCell className="font-medium">{dept.name}</TableCell>
                          <TableCell>{dept.company_info?.company_name || '-'}</TableCell>
                          <TableCell>{dept.sort_order}</TableCell>
                          <TableCell><Badge variant={dept.is_active ? 'default' : 'secondary'}>{dept.is_active ? 'Hoạt động' : 'Không hoạt động'}</Badge></TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              {can.editMasterData() && (
                                <Button variant="ghost" size="sm" onClick={() => handleDepartmentEdit(dept)} className="min-h-[40px]"><Edit className="h-4 w-4" /></Button>
                              )}
                              {can.deleteMasterData() && (
                                <Button variant="ghost" size="sm" onClick={() => handleDepartmentDelete(dept)} className="text-red-600 min-h-[40px]"><Trash2 className="h-4 w-4" /></Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {paginatedDepartments.totalPages > 1 && (
                  <div className="flex items-center justify-between mt-4">
                    <div className="text-sm text-muted-foreground">Hiển thị {((departmentPage - 1) * itemsPerPage) + 1}-{Math.min(departmentPage * itemsPerPage, paginatedDepartments.totalItems)} trong tổng số {paginatedDepartments.totalItems} mục</div>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => setDepartmentPage(p => Math.max(1, p - 1))} disabled={departmentPage === 1}>Trước</Button>
                      <Button variant="outline" size="sm" onClick={() => setDepartmentPage(p => Math.min(p + 1, paginatedDepartments.totalPages))} disabled={departmentPage === paginatedDepartments.totalPages}>Tiếp</Button>
                    </div>
                  </div>
                )}
              </div>
            </TabsContent>

            {/* New Warehouse Tab Content */}
            <TabsContent value="positions" className="space-y-4">
              <SimplePositionsManagement />
            </TabsContent>

            <TabsContent value="warehouses" className="space-y-4">
              <WarehouseManagement />
            </TabsContent>

            {/* Interviewers Tab - Table with bulk selection */}
            <TabsContent value="interviewers" className="space-y-4">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold">Quản lý người phỏng vấn</h3>
                    <p className="text-sm text-muted-foreground">Quản lý danh sách người phỏng vấn từ bảng Company Contacts</p>
                  </div>
                  <div className="flex gap-2">
                    <CreateInterviewerFromEmployeeDialog onInterviewerCreated={fetchCompanyContacts} />
                    {can.addMasterData() && (
                      <Button onClick={handleContactAdd} className="min-h-[40px]"><Plus className="h-4 w-4 mr-2" />Thêm</Button>
                    )}
                  </div>
                </div>

                {/* Search and Filters */}
                <div className="flex flex-col md:flex-row gap-4 mb-6">
                  <div className="flex-1 relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Tìm kiếm người phỏng vấn..."
                      value={interviewerSearch}
                      onChange={(e) => setInterviewerSearch(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  <Select value={interviewerStatusFilter} onValueChange={setInterviewerStatusFilter}>
                    <SelectTrigger className="w-48">
                      <SelectValue placeholder="Trạng thái" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tất cả ({filteredInterviewers.length})</SelectItem>
                      <SelectItem value="active">Hoạt động ({filteredInterviewers.filter(i => i.is_active).length})</SelectItem>
                      <SelectItem value="inactive">Không hoạt động ({filteredInterviewers.filter(i => !i.is_active).length})</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={interviewerDepartmentFilter} onValueChange={setInterviewerDepartmentFilter}>
                    <SelectTrigger className="w-48">
                      <SelectValue placeholder="Phòng ban" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tất cả phòng ban</SelectItem>
                      {departments.map((dept) => (
                        <SelectItem key={dept.id} value={dept.id.toString()}>
                          {dept.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {paginatedInterviewers.items.length > 0 && (
                  <div className="flex items-center justify-between mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                    <div className="flex items-center space-x-4">
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          checked={paginatedInterviewers.items.length > 0 && paginatedInterviewers.items.filter(i => i.id !== undefined).every(i => selectedInterviewers.has(i.id!))}
                          onCheckedChange={(checked) => {
                            const allIds = paginatedInterviewers.items.filter(i => i.id !== undefined).map(i => i.id as string | number);
                            if (checked) setSelectedInterviewers(new Set([...(selectedInterviewers || new Set()), ...allIds]));
                            else setSelectedInterviewers(prev => { const s = new Set(prev); allIds.forEach(id => s.delete(id)); return s; });
                          }}
                          aria-label="Chọn tất cả người phỏng vấn"
                        />
                        <span className="text-sm font-medium">{selectedInterviewers.size > 0 ? `Đã chọn ${selectedInterviewers.size} / ${paginatedInterviewers.totalItems}` : 'Chọn tất cả trang này'}</span>
                      </div>
                    </div>

                    {selectedInterviewers.size > 0 && (
                      <div className="flex items-center space-x-2">
                        <Button onClick={async () => { await handleInterviewerBulkSync([...(selectedInterviewers || new Set())]); setSelectedInterviewers(new Set()); }} variant="default" size="sm"><RefreshCw className="h-4 w-4 mr-2" />Đồng bộ từ NV ({selectedInterviewers.size})</Button>
                        <Button onClick={async () => { await handleInterviewerBulkEnable([...(selectedInterviewers || new Set())], true); setSelectedInterviewers(new Set()); }} variant="outline" size="sm">Bật {selectedInterviewers.size}</Button>
                        <Button onClick={async () => { await handleInterviewerBulkEnable([...(selectedInterviewers || new Set())], false); setSelectedInterviewers(new Set()); }} variant="outline" size="sm">Tắt {selectedInterviewers.size}</Button>
                        {can.deleteMasterData() && (
                          <Button onClick={async () => { await handleInterviewerBulkDelete([...(selectedInterviewers || new Set())]); setSelectedInterviewers(new Set()); }} variant="destructive" size="sm"><Trash2 className="h-4 w-4 mr-2" />Xóa {selectedInterviewers.size}</Button>
                        )}
                      </div>
                    )}
                  </div>
                )}

                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-12">
                          <Checkbox
                            checked={paginatedInterviewers.items.length > 0 && paginatedInterviewers.items.filter(i => i.id !== undefined).every(i => selectedInterviewers.has(i.id!))}
                            onCheckedChange={(checked) => {
                              const allIds = paginatedInterviewers.items.filter(i => i.id !== undefined).map(i => i.id as string | number);
                              if (checked) setSelectedInterviewers(new Set([...(selectedInterviewers || new Set()), ...allIds]));
                              else setSelectedInterviewers(prev => { const s = new Set(prev); allIds.forEach(id => s.delete(id)); return s; });
                            }}
                            aria-label="Chọn tất cả người phỏng vấn"
                          />
                        </TableHead>
                        <TableHead>Mã</TableHead>
                        <TableHead>Họ tên</TableHead>
                        <TableHead>Phòng ban</TableHead>
                        <TableHead>Trạng thái</TableHead>
                        <TableHead>Thao tác</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {(paginatedInterviewers.items || []).map((iv) => (
                        <TableRow key={iv.id}>
                          <TableCell>
                            <Checkbox
                              checked={iv.id !== undefined && selectedInterviewers.has(iv.id)}
                              onCheckedChange={() => {
                                if (iv.id === undefined) return;
                                setSelectedInterviewers(prev => {
                                  const s = new Set(prev);
                                  if (s.has(iv.id!)) s.delete(iv.id!); else s.add(iv.id!);
                                  return s;
                                });
                              }}
                              aria-label={`Chọn ${iv.full_name || iv.name}`}
                            />
                          </TableCell>
                          <TableCell className="font-mono text-sm">{iv.employee_code || '—'}</TableCell>
                          <TableCell className="font-medium">{iv.full_name || iv.name || 'Chưa có tên'}</TableCell>
                          <TableCell>{iv.department_name || iv.department || '—'}</TableCell>
                          <TableCell><Badge variant={iv.is_active ? 'default' : 'secondary'}>{iv.is_active ? 'Hoạt động' : 'Không hoạt động'}</Badge></TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              {can.editMasterData() && (
                                <Button variant="ghost" size="sm" onClick={() => handleContactEdit(iv)} className="min-h-[40px]"><Edit className="h-4 w-4" /></Button>
                              )}
                              {can.deleteMasterData() && (
                                <Button variant="ghost" size="sm" onClick={async () => { const { error } = await supabase.from('company_contacts').delete().eq('id', iv.id); if (error) throw error; await fetchCompanyContacts(); }} className="text-red-600 min-h-[40px]"><Trash2 className="h-4 w-4" /></Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {paginatedInterviewers.totalPages > 1 && (
                  <div className="flex items-center justify-between mt-4">
                    <div className="text-sm text-muted-foreground">Hiển thị {((interviewerPage - 1) * itemsPerPage) + 1}-{Math.min(interviewerPage * itemsPerPage, paginatedInterviewers.totalItems)} trong tổng số {paginatedInterviewers.totalItems} mục</div>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => setInterviewerPage(p => Math.max(1, p - 1))} disabled={interviewerPage === 1}>Trước</Button>
                      <Button variant="outline" size="sm" onClick={() => setInterviewerPage(p => Math.min(p + 1, paginatedInterviewers.totalPages))} disabled={interviewerPage === paginatedInterviewers.totalPages}>Tiếp</Button>
                    </div>
                  </div>
                )}
              </div>
            </TabsContent>

            {/* Company Info Tab */}
            <TabsContent value="company" className="mt-6">
              <Card>
                <CardContent className="p-6">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between mb-6">
                      <div>
                        <h3 className="text-lg font-semibold">Thông tin công ty</h3>
                        <p className="text-sm text-muted-foreground">Quản lý thông tin doanh nghiệp cho email templates</p>
                      </div>
                      <div className="flex gap-2">
                        {can.addMasterData() && (
                          <Button onClick={handleCompanyInfoAdd} className="min-h-[40px]">
                            <Plus className="h-4 w-4 mr-2" />
                            Thêm mới
                          </Button>
                        )}
                      </div>
                    </div>

                    {/* Company Information Display - Professional Table View */}
                    {companyInfo && companyInfo.length > 0 ? (
                      <div className="rounded-md border border-gray-200 overflow-hidden shadow-sm">
                        <table className="w-full text-sm text-left">
                          <thead className="bg-gray-50 text-gray-700 uppercase text-[11px] font-bold border-b">
                            <tr>
                              <th className="px-4 py-3">Logo</th>
                              <th className="px-4 py-3">Tên Công ty</th>
                              <th className="px-4 py-3">Mã số thuế / MST</th>
                              <th className="px-4 py-3">Liên hệ</th>
                              <th className="px-4 py-3">Trạng thái</th>
                              <th className="px-4 py-3 text-right">Thao tác</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100 bg-white">
                            {companyInfo.map((company) => (
                              <tr key={company.id} className="hover:bg-gray-50/50 transition-colors">
                                <td className="px-4 py-3">
                                  {company.company_logo_url ? (
                                    <div className="w-10 h-10 rounded border border-gray-100 bg-white p-1 flex items-center justify-center shrink-0">
                                      <img
                                        src={company.company_logo_url}
                                        alt="Logo"
                                        className="max-w-full max-h-full object-contain"
                                        onError={(e) => {
                                          e.currentTarget.onerror = null;
                                          e.currentTarget.style.display = 'none';
                                        }}
                                      />
                                    </div>
                                  ) : (
                                    <div className="w-10 h-10 rounded bg-gray-100 flex items-center justify-center text-gray-400">
                                      <Building className="h-5 w-5" />
                                    </div>
                                  )}
                                </td>
                                <td className="px-4 py-3">
                                  <div className="font-semibold text-gray-900">{company.company_name}</div>
                                  <div className="text-[11px] text-gray-500 line-clamp-1 truncate max-w-[200px]" title={company.company_address}>
                                    📍 {company.company_address || 'N/A'}
                                  </div>
                                </td>
                                <td className="px-4 py-3 font-mono text-gray-600">
                                  {company.company_tax_code || '-'}
                                </td>
                                <td className="px-4 py-3">
                                  <div className="text-gray-700">{company.company_phone || '-'}</div>
                                  <div className="text-[11px] text-gray-500">{company.company_email || '-'}</div>
                                </td>
                                <td className="px-4 py-3">
                                  <div className="flex items-center">
                                    <Switch
                                      checked={company.is_active}
                                      onCheckedChange={() => toggleCompanyStatus(company)}
                                      className="scale-75 origin-left"
                                    />
                                    <span className={`ml-2 text-[10px] font-bold uppercase tracking-wider ${company.is_active
                                      ? 'text-green-700'
                                      : 'text-zinc-500'
                                      }`}>
                                      {company.is_active ? 'Kích hoạt' : 'Ngừng'}
                                    </span>
                                  </div>
                                </td>
                                <td className="px-4 py-3 text-right space-x-1 shrink-0 whitespace-nowrap">
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                                    onClick={() => {
                                      setSelectedCompanyInfo(company);
                                      setCompanyInfoFormData({
                                        company_name: company.company_name,
                                        company_full_name: company.company_full_name,
                                        address: company.company_address,
                                        branch_address: company.company_branch_address,
                                        tax_code: company.company_tax_code,
                                        phone: company.company_phone,
                                        email: company.company_email,
                                        website: company.company_website,
                                        logo_url: company.company_logo_url,
                                        is_active: company.is_active
                                      });
                                      setIsCompanyInfoDialogOpen(true);
                                    }}
                                  >
                                    <Pencil className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 text-red-500 hover:text-red-700 hover:bg-red-50"
                                    onClick={() => handleCompanyInfoDelete(company)}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="text-center py-12">
                        <Building className="mx-auto h-16 w-16 text-gray-400 mb-4" />
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">Chưa có thông tin công ty</h3>
                        <p className="text-gray-600 mb-6">
                          Thêm thông tin công ty để sử dụng trong email templates và hệ thống
                        </p>
                        <div className="flex justify-center gap-4">
                          {can.addMasterData() && (
                            <Button
                              onClick={handleCreateCompanyInfoTable}
                              disabled={loading}
                            >
                              <Plus className="h-4 w-4 mr-2" />
                              Tạo bảng Company Info
                            </Button>
                          )}
                          {can.addMasterData() && (
                            <Button
                              onClick={handleCompanyInfoAdd}
                              variant="outline"
                              disabled={loading}
                            >
                              <Building className="h-4 w-4 mr-2" />
                              Thêm thông tin công ty
                            </Button>
                          )}
                          <Button
                            onClick={handleVerifyCompanyTable}
                            variant="outline"
                            disabled={loading}
                          >
                            <CheckCircle className="h-4 w-4 mr-2" />
                            Kiểm tra bảng
                          </Button>
                        </div>
                      </div>
                    )}

                    <div className="mt-6">
                      <h4 className="font-medium mb-3">💡 Hướng dẫn:</h4>
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                        <ol className="text-sm space-y-2">
                          <li><strong>1.</strong> Click "Create Table" để tạo company_info table</li>
                          <li><strong>2.</strong> Data sẽ được migrate từ company_contacts tự động</li>
                          <li><strong>3.</strong> Email templates sẽ lấy company info từ table mới</li>
                          <li><strong>4.</strong> company_contacts chỉ còn employee data</li>
                        </ol>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent >

            {/* Email Templates Tab */}
            < TabsContent value="emails" className="mt-6" >
              <EmailTemplateManager />
            </TabsContent >

            {/* App Configuration Tab */}
            < TabsContent value="configs" className="mt-6" >
              <EnhancedAppConfigManager />
            </TabsContent >

          </Tabs >
        </div >
      </ResponsiveContainer >

      {/* Gender Options Dialog */}
      < Dialog open={isGenderDialogOpen} onOpenChange={setIsGenderDialogOpen} >
        <DialogContent className="max-w-[95vw] sm:max-w-[800px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {selectedGender ? "Sửa tùy chọn giới tính" : "Thêm tùy chọn giới tính"}
            </DialogTitle>
            <DialogDescription>
              Nhập thông tin cho tùy chọn giới tính
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="gender-code">Mã giới tính *</Label>
              <Input
                id="gender-code"
                value={genderFormData.code || ""}
                onChange={(e) => setGenderFormData(prev => ({ ...prev, code: e.target.value }))}
                placeholder="male, female, other..."
                className="min-h-[44px] md:min-h-[40px]"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="gender-label">Tên hiển thị *</Label>
              <Input
                id="gender-label"
                value={genderFormData.label || ""}
                onChange={(e) => setGenderFormData(prev => ({ ...prev, label: e.target.value }))}
                placeholder="Nam, Nữ, Khác..."
                className="min-h-[44px] md:min-h-[40px]"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="gender-sort">Thứ tự sắp xếp</Label>
              <Input
                id="gender-sort"
                type="number"
                value={genderFormData.sort_order || ""}
                onChange={(e) => setGenderFormData(prev => ({ ...prev, sort_order: parseInt(e.target.value) || 0 }))}
                placeholder="1, 2, 3..."
              />
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="gender-active"
                checked={genderFormData.is_active !== false}
                onCheckedChange={(checked) => setGenderFormData(prev => ({ ...prev, is_active: checked }))}
              />
              <Label htmlFor="gender-active">Kích hoạt</Label>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsGenderDialogOpen(false)}>
              <X className="w-4 h-4 mr-2" />
              Hủy
            </Button>
            <Button onClick={handleGenderSave} disabled={saving}>
              {saving ? (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent mr-2" />
              ) : (
                <Save className="w-4 h-4 mr-2" />
              )}
              {saving ? "Đang lưu..." : "Lưu"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog >

      {/* Location Options Dialog */}
      < Dialog open={isLocationDialogOpen} onOpenChange={setIsLocationDialogOpen} >
        <DialogContent className="max-w-[95vw] sm:max-w-[800px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {selectedLocation ? "Sửa địa điểm" : "Thêm địa điểm"}
            </DialogTitle>
            <DialogDescription>
              Nhập thông tin cho địa điểm
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="location-code">Mã địa điểm *</Label>
              <Input
                id="location-code"
                value={locationFormData.code || ""}
                onChange={(e) => setLocationFormData(prev => ({ ...prev, code: e.target.value }))}
                placeholder="hanoi, hcm, danang..."
                className="min-h-[44px] md:min-h-[40px]"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="location-label">Tên hiển thị *</Label>
              <Input
                id="location-label"
                value={locationFormData.label || ""}
                onChange={(e) => setLocationFormData(prev => ({ ...prev, label: e.target.value }))}
                placeholder="Hà Nội, Hồ Chí Minh..."
                className="min-h-[44px] md:min-h-[40px]"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="location-sort">Thứ tự sắp xếp</Label>
              <Input
                id="location-sort"
                type="number"
                value={locationFormData.sort_order || ""}
                onChange={(e) => setLocationFormData(prev => ({ ...prev, sort_order: parseInt(e.target.value) || 0 }))}
                placeholder="1, 2, 3..."
              />
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="location-active"
                checked={locationFormData.is_active !== false}
                onCheckedChange={(checked) => setLocationFormData(prev => ({ ...prev, is_active: checked }))}
              />
              <Label htmlFor="location-active">Kích hoạt</Label>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsLocationDialogOpen(false)}>
              <X className="w-4 h-4 mr-2" />
              Hủy
            </Button>
            <Button onClick={handleLocationSave} disabled={saving}>
              {saving ? (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent mr-2" />
              ) : (
                <Save className="w-4 h-4 mr-2" />
              )}
              {saving ? "Đang lưu..." : "Lưu"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog >

      {/* Candidate Sources Dialog */}
      < Dialog open={isSourceDialogOpen} onOpenChange={setIsSourceDialogOpen} >
        <DialogContent className="max-w-[95vw] sm:max-w-[800px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {selectedSource ? "Sửa nguồn ứng viên" : "Thêm nguồn ứng viên"}
            </DialogTitle>
            <DialogDescription>
              Nhập thông tin cho nguồn ứng viên
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="source-code">Mã nguồn *</Label>
              <Input
                id="source-code"
                value={sourceFormData.code || ""}
                onChange={(e) => setSourceFormData(prev => ({ ...prev, code: e.target.value.toUpperCase() }))}
                className="min-h-[44px] md:min-h-[40px]"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="source-label">Tên hiển thị *</Label>
              <Input
                id="source-label"
                value={sourceFormData.label || ""}
                onChange={(e) => setSourceFormData(prev => ({ ...prev, label: e.target.value }))}
                placeholder="Website, LinkedIn, Giới thiệu..."
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="source-description">Mô tả</Label>
              <Textarea
                id="source-description"
                value={sourceFormData.description || ""}
                onChange={(e) => setSourceFormData(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Mô tả chi tiết về nguồn ứng viên..."
                rows={3}
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="source-sort">Thứ tự sắp xếp</Label>
              <Input
                id="source-sort"
                type="number"
                value={sourceFormData.sort_order || ""}
                onChange={(e) => setSourceFormData(prev => ({ ...prev, sort_order: parseInt(e.target.value) || 0 }))}
                placeholder="1, 2, 3..."
              />
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="source-active"
                checked={sourceFormData.is_active !== false}
                onCheckedChange={(checked) => setSourceFormData(prev => ({ ...prev, is_active: checked }))}
              />
              <Label htmlFor="source-active">Kích hoạt</Label>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsSourceDialogOpen(false)}>
              <X className="w-4 h-4 mr-2" />
              Hủy
            </Button>
            <Button onClick={handleSourceSave} disabled={saving}>
              {saving ? (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent mr-2" />
              ) : (
                <Save className="w-4 h-4 mr-2" />
              )}
              {saving ? "Đang lưu..." : "Lưu"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog >

      {/* Department Dialog */}
      < Dialog open={isDepartmentDialogOpen} onOpenChange={setIsDepartmentDialogOpen} >
        <DialogContent className="max-w-[95vw] sm:max-w-[800px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {selectedDepartment ? "Chỉnh sửa phòng ban" : "Thêm phòng ban mới"}
            </DialogTitle>
            <DialogDescription>
              Nhập thông tin phòng ban
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="dept-name">Tên phòng ban *</Label>
              <Input
                id="dept-name"
                value={departmentFormData.name || ""}
                onChange={(e) => setDepartmentFormData(prev => ({ ...prev, name: e.target.value }))}
                placeholder="Ví dụ: Sales Department, HR Department..."
                className="min-h-[44px] md:min-h-[40px]"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="dept-company">Công ty</Label>
              <Select
                value={departmentFormData.company_id || ""}
                onValueChange={(value) => setDepartmentFormData(prev => ({ ...prev, company_id: value }))}
              >
                <SelectTrigger id="dept-company">
                  <SelectValue placeholder="Chọn công ty..." />
                </SelectTrigger>
                <SelectContent>
                  {(companyInfo || []).map((company: any) => (
                    <SelectItem key={company.id} value={company.id}>
                      {company.company_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="dept-sort">Thứ tự sắp xếp</Label>
              <Input
                id="dept-sort"
                type="number"
                value={departmentFormData.sort_order || ""}
                onChange={(e) => setDepartmentFormData(prev => ({ ...prev, sort_order: parseInt(e.target.value) || 0 }))}
                placeholder="1, 2, 3..."
              />
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="dept-active"
                checked={departmentFormData.is_active !== false}
                onCheckedChange={(checked) => setDepartmentFormData(prev => ({ ...prev, is_active: checked }))}
              />
              <Label htmlFor="dept-active">Kích hoạt</Label>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDepartmentDialogOpen(false)}>
              <X className="w-4 h-4 mr-2" />
              Hủy
            </Button>
            <Button onClick={handleDepartmentSave} disabled={saving}>
              {saving ? (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent mr-2" />
              ) : (
                <Save className="w-4 h-4 mr-2" />
              )}
              {saving ? "Đang lưu..." : "Lưu"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog >

      {/* Company Contact Dialog - Enhanced */}
      < EnhancedDialog
        open={isContactDialogOpen}
        onOpenChange={setIsContactDialogOpen}
        title={selectedContact ? "Chỉnh sửa người phỏng vấn" : "Thêm người phỏng vấn mới"}
        description="Quản lý thông tin nhân viên có thể tham gia phỏng vấn ứng viên"
        maxWidth="md"
      >

        <FormContainer
          onSubmit={(e) => {
            e.preventDefault();
            handleContactSave();
          }}
          loading={saving}
          onCancel={() => setIsContactDialogOpen(false)}
          submitText="Lưu thông tin"
        >
          {/* Quick fill options */}
          {!selectedContact && (
            <div className="mb-4 space-y-2">
              {/* Option 1: From existing employee */}
              <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-medium text-green-900">Chọn từ nhân viên hiện có</h4>
                    <p className="text-sm text-green-700 mt-1">Tự động điền thông tin từ nhân viên đang làm việc</p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleOpenEmployeeSelector}
                    className="bg-white border-green-300 text-green-700 hover:bg-green-100"
                  >
                    <Users className="h-4 w-4 mr-2" />
                    Chọn nhân viên
                  </Button>
                </div>
              </div>

              {/* Option 2: From accepted candidate */}
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-medium text-blue-900">Chọn từ ứng viên đã pass</h4>
                    <p className="text-sm text-blue-700 mt-1">Tự động điền thông tin từ ứng viên đã được chấp nhận</p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleOpenCandidateSelector}
                    className="bg-white border-blue-300 text-blue-700 hover:bg-blue-100"
                  >
                    <Users className="h-4 w-4 mr-2" />
                    Chọn ứng viên
                  </Button>
                </div>
              </div>
            </div>
          )}

          <FormSection title="Thông tin cơ bản" columns={2}>
            <FormField label="Họ tên" required>
              <EnhancedInput
                value={contactFormData.full_name || ""}
                onChange={(e) => setContactFormData(prev => ({ ...prev, full_name: e.target.value }))}
                placeholder="Nguyễn Văn A"
              />
            </FormField>

            <FormField label="Email" required>
              <EnhancedInput
                type="email"
                value={contactFormData.email || ""}
                onChange={(e) => setContactFormData(prev => ({ ...prev, email: e.target.value }))}
                placeholder="nguyen.vana@company.com"
              />
            </FormField>

            <FormField label="Chức vụ">
              <EnhancedSelect
                value={contactFormData.position_title || ''}
                onValueChange={(value) => setContactFormData(prev => ({ ...prev, position_title: value }))}
                placeholder="Chọn vị trí tuyển dụng"
              >
                {positions.map((pos) => (
                  <SelectItem key={pos.id} value={pos.position_name}>
                    {pos.position_name}
                  </SelectItem>
                ))}
              </EnhancedSelect>
            </FormField>

            <FormField label="Điện thoại">
              <EnhancedInput
                value={contactFormData.phone || ""}
                onChange={(e) => setContactFormData(prev => ({ ...prev, phone: e.target.value }))}
                placeholder="0901 234 567"
              />
            </FormField>

            <FormField label="Bộ phận (Department)">
              <EnhancedSelect
                value={contactFormData.department_id?.toString() || ''}
                onValueChange={(value) => setContactFormData(prev => ({ ...prev, department_id: parseInt(value) }))}
                placeholder="Chọn bộ phận"
              >
                {departments.map((dept) => (
                  <SelectItem key={dept.id} value={dept.id.toString()}>
                    {dept.name}
                  </SelectItem>
                ))}
              </EnhancedSelect>
            </FormField>

            <FormField label="Team (Nhóm)" hint="Có thể chọn hoặc nhập tay">
              <EnhancedInput
                value={contactFormData.team || ""}
                onChange={(e) => setContactFormData(prev => ({ ...prev, team: e.target.value }))}
                placeholder="Backend, Frontend, QA..."
                list="team-suggestions"
              />
              <datalist id="team-suggestions">
                {employeeTeams.map((team) => (
                  <option key={team} value={team} />
                ))}
              </datalist>
            </FormField>
          </FormSection>

          <FormSection title="Quyền hạn & Vai trò">
            <SwitchField
              label="Có thể phỏng vấn"
              description="Cho phép nhân viên này thực hiện phỏng vấn ứng viên"
              checked={contactFormData.can_be_interviewer !== false}
              onCheckedChange={(checked) => setContactFormData(prev => ({ ...prev, can_be_interviewer: checked }))}
            />

            <SwitchField
              label="Liên hệ HR"
              description="Đánh dấu là người liên hệ chính của phòng HR"
              checked={contactFormData.can_be_hr_contact === true}
              onCheckedChange={(checked) => setContactFormData(prev => ({ ...prev, can_be_hr_contact: checked }))}
            />

            <SwitchField
              label="Gửi email"
              description="Cho phép gửi email thông báo đến người này"
              checked={contactFormData.can_send_emails === true}
              onCheckedChange={(checked) => setContactFormData(prev => ({ ...prev, can_send_emails: checked }))}
            />

            <SwitchField
              label="Trạng thái hoạt động"
              description="Kích hoạt tài khoản trong hệ thống"
              checked={contactFormData.is_active !== false}
              onCheckedChange={(checked) => setContactFormData(prev => ({ ...prev, is_active: checked }))}
            />
          </FormSection>

        </FormContainer>
      </EnhancedDialog >

      {/* Company Info Dialog - Enhanced */}
      < EnhancedDialog
        open={isCompanyInfoDialogOpen}
        onOpenChange={setIsCompanyInfoDialogOpen}
        title={selectedCompanyInfo ? "Sửa thông tin công ty" : "Thêm thông tin công ty"}
        description="Cập nhật thông tin doanh nghiệp và liên hệ chính thức"
        maxWidth="md"
      >
        <FormContainer
          onSubmit={(e) => {
            e.preventDefault();
            handleCompanyInfoSave();
          }}
          loading={saving}
          onCancel={() => setIsCompanyInfoDialogOpen(false)}
          submitText="Lưu"
        >
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="company-name">Tên công ty *</Label>
              <Input
                id="company-name"
                value={companyInfoFormData.company_name || ""}
                onChange={(e) => setCompanyInfoFormData(prev => ({ ...prev, company_name: e.target.value }))}
                placeholder="CÔNG TY TNHH KIÊN THÀNH TÍN"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="company-full-name">Tên công ty đầy đủ</Label>
              <Input
                id="company-full-name"
                value={companyInfoFormData.company_full_name || ""}
                onChange={(e) => setCompanyInfoFormData(prev => ({ ...prev, company_full_name: e.target.value }))}
                placeholder="CÔNG TY TRÁCH NHIỆM HỮU HẠN KIÊN THÀNH TÍN"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="company-address">Địa chỉ</Label>
                <Input
                  id="company-address"
                  value={companyInfoFormData.address || ""}
                  onChange={(e) => setCompanyInfoFormData(prev => ({ ...prev, address: e.target.value }))}
                  placeholder="30 Đường số 5, Phường Bình Phú, TP.HCM"
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="company-branch">Chi nhánh</Label>
                <Input
                  id="company-branch"
                  value={companyInfoFormData.branch_address || ""}
                  onChange={(e) => setCompanyInfoFormData(prev => ({ ...prev, branch_address: e.target.value }))}
                  placeholder="66 An Dương Vương, Phường An Lạc, TP.HCM"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="company-tax">Mã số thuế</Label>
                <Input
                  id="company-tax"
                  value={companyInfoFormData.tax_code || ""}
                  onChange={(e) => setCompanyInfoFormData(prev => ({ ...prev, tax_code: e.target.value }))}
                  placeholder="0311814107"
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="company-phone">Điện thoại</Label>
                <Input
                  id="company-phone"
                  value={companyInfoFormData.phone || ""}
                  onChange={(e) => setCompanyInfoFormData(prev => ({ ...prev, phone: e.target.value }))}
                  placeholder="(028) 3751 9135"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="company-email">Email</Label>
                <Input
                  id="company-email"
                  type="email"
                  value={companyInfoFormData.email || ""}
                  onChange={(e) => setCompanyInfoFormData(prev => ({ ...prev, email: e.target.value }))}
                  placeholder="nhansu@kienthanhtin.com"
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="company-website">Website</Label>
                <Input
                  id="company-website"
                  value={companyInfoFormData.website || ""}
                  onChange={(e) => setCompanyInfoFormData(prev => ({ ...prev, website: e.target.value }))}
                  placeholder="https://example.com"
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="company-logo">Link Logo (URL)</Label>
                <Input
                  id="company-logo"
                  value={companyInfoFormData.logo_url || ""}
                  onChange={(e) => setCompanyInfoFormData(prev => ({ ...prev, logo_url: e.target.value }))}
                  placeholder="https://example.com/logo.png"
                />
                {companyInfoFormData.logo_url && (
                  <div className="mt-2 p-2 border rounded-lg bg-gray-50 flex justify-center">
                    <img 
                      src={companyInfoFormData.logo_url} 
                      alt="Logo Preview" 
                      className="h-12 object-contain" 
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  </div>
                )}
              </div>
            </div>



            <div className="flex items-center space-x-2">
              <Switch
                id="company-active"
                checked={companyInfoFormData.is_active !== false}
                onCheckedChange={(checked) => setCompanyInfoFormData(prev => ({ ...prev, is_active: checked }))}
              />
              <Label htmlFor="company-active">Kích hoạt</Label>
            </div>
          </div>
        </FormContainer>
      </EnhancedDialog >

      {/* Candidate Selector Dialog */}
      < Dialog open={isCandidateSelectorOpen} onOpenChange={setIsCandidateSelectorOpen} >
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Chọn ứng viên đã pass phỏng vấn</DialogTitle>
            <DialogDescription>
              Chọn ứng viên đã được chấp nhận để tự động điền thông tin vào form nhân viên
            </DialogDescription>
          </DialogHeader>

          {/* Search input */}
          <div className="mb-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Tìm kiếm theo tên, email, số điện thoại..."
                value={candidateSelectorSearch}
                onChange={(e) => setCandidateSelectorSearch(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          {/* Candidates list */}
          <div className="space-y-2">
            {(acceptedCandidates || [])
              .filter(candidate => {
                const search = candidateSelectorSearch.toLowerCase();
                return (
                  candidate.full_name?.toLowerCase().includes(search) ||
                  candidate.email?.toLowerCase().includes(search) ||
                  candidate.phone?.toLowerCase().includes(search) ||
                  candidate.position?.toLowerCase().includes(search)
                );
              })
              .map((candidate) => (
                <Card
                  key={candidate.id}
                  className="cursor-pointer hover:bg-gray-50 transition-colors"
                  onClick={() => handleSelectCandidate(candidate)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <h4 className="font-medium text-gray-900">{candidate.full_name}</h4>
                          <Badge variant="outline" className="bg-green-50 text-green-700">
                            ✅ Đã chấp nhận
                          </Badge>
                        </div>
                        <div className="mt-2 space-y-1 text-sm text-gray-600">
                          {candidate.email && (
                            <div className="flex items-center gap-2">
                              <Mail className="h-4 w-4" />
                              {candidate.email}
                            </div>
                          )}
                          {candidate.phone && (
                            <div className="flex items-center gap-2">
                              <Phone className="h-4 w-4" />
                              {candidate.phone}
                            </div>
                          )}
                          {candidate.position && (
                            <div className="flex items-center gap-2">
                              <Building className="h-4 w-4" />
                              Vị trí: {candidate.position}
                            </div>
                          )}
                          {candidate.location && (
                            <div className="flex items-center gap-2">
                              <MapPin className="h-4 w-4" />
                              {candidate.location}
                            </div>
                          )}
                          {candidate.experience_years && (
                            <div className="text-xs text-gray-500">
                              Kinh nghiệm: {candidate.experience_years} năm
                            </div>
                          )}
                        </div>
                      </div>
                      <Button variant="ghost" size="sm">
                        Chọn →
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}

            {(acceptedCandidates || []).filter(candidate => {
              const search = candidateSelectorSearch.toLowerCase();
              return (
                candidate.full_name?.toLowerCase().includes(search) ||
                candidate.email?.toLowerCase().includes(search) ||
                candidate.phone?.toLowerCase().includes(search) ||
                candidate.position?.toLowerCase().includes(search)
              );
            }).length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  <Users className="h-12 w-12 mx-auto mb-2 opacity-50" />
                  <p>Không tìm thấy ứng viên nào</p>
                  <p className="text-sm mt-1">
                    {candidateSelectorSearch ? 'Thử tìm kiếm với từ khóa khác' : 'Chưa có ứng viên nào được chấp nhận'}
                  </p>
                </div>
              )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCandidateSelectorOpen(false)}>
              <X className="h-4 w-4 mr-2" />
              Đóng
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog >

      {/* Employee Selector Dialog */}
      < Dialog open={isEmployeeSelectorOpen} onOpenChange={setIsEmployeeSelectorOpen} >
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Chọn từ nhân viên hiện có</DialogTitle>
            <DialogDescription>
              Chọn nhân viên để tự động điền thông tin vào form người phỏng vấn
            </DialogDescription>
          </DialogHeader>

          {/* Search input */}
          <div className="mb-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Tìm kiếm theo tên, email, mã nhân viên..."
                value={employeeSelectorSearch}
                onChange={(e) => setEmployeeSelectorSearch(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          {/* Employees list */}
          <div className="space-y-2">
            {(employees || [])
              .filter(employee => {
                const search = employeeSelectorSearch.toLowerCase();
                return (
                  employee.full_name?.toLowerCase().includes(search) ||
                  employee.email?.toLowerCase().includes(search) ||
                  employee.employee_code?.toLowerCase().includes(search) ||
                  employee.department?.toLowerCase().includes(search) ||
                  employee.position?.toLowerCase().includes(search)
                );
              })
              .map((employee) => (
                <Card
                  key={employee.id}
                  className="cursor-pointer hover:bg-gray-50 transition-colors"
                  onClick={() => handleSelectEmployee(employee)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <h4 className="font-medium text-gray-900">{employee.full_name}</h4>
                          {employee.employee_code && (
                            <Badge variant="outline" className="bg-blue-50 text-blue-700">
                              {employee.employee_code}
                            </Badge>
                          )}
                        </div>
                        <div className="mt-2 space-y-1 text-sm text-gray-600">
                          {employee.email && (
                            <div className="flex items-center gap-2">
                              <Mail className="h-4 w-4" />
                              {employee.email}
                            </div>
                          )}
                          {employee.phone && (
                            <div className="flex items-center gap-2">
                              <Phone className="h-4 w-4" />
                              {employee.phone}
                            </div>
                          )}
                          {employee.position && (
                            <div className="flex items-center gap-2">
                              <Building className="h-4 w-4" />
                              Chức vụ: {employee.position}
                            </div>
                          )}
                          {employee.department && (
                            <div className="flex items-center gap-2">
                              <Building className="h-4 w-4" />
                              Bộ phận: {employee.department}
                            </div>
                          )}
                          {employee.team && (
                            <div className="text-xs text-gray-500">
                              Team: {employee.team}
                            </div>
                          )}
                          {employee.office_location && (
                            <div className="flex items-center gap-2">
                              <MapPin className="h-4 w-4" />
                              {employee.office_location}
                            </div>
                          )}
                        </div>
                      </div>
                      <Button variant="ghost" size="sm">
                        Chọn →
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}

            {(employees || []).filter(employee => {
              const search = employeeSelectorSearch.toLowerCase();
              return (
                employee.full_name?.toLowerCase().includes(search) ||
                employee.email?.toLowerCase().includes(search) ||
                employee.employee_code?.toLowerCase().includes(search) ||
                employee.department?.toLowerCase().includes(search) ||
                employee.position?.toLowerCase().includes(search)
              );
            }).length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  <Users className="h-12 w-12 mx-auto mb-2 opacity-50" />
                  <p>Không tìm thấy nhân viên nào</p>
                  <p className="text-sm mt-1">
                    {employeeSelectorSearch ? 'Thử tìm kiếm với từ khóa khác' : 'Chưa có nhân viên nào trong hệ thống'}
                  </p>
                </div>
              )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEmployeeSelectorOpen(false)}>
              <X className="h-4 w-4 mr-2" />
              Đóng
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog >

      {/* Delete Confirmation Dialog */}
      < AlertDialog open={!!itemToDelete} onOpenChange={() => setItemToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xác nhận xóa</AlertDialogTitle>
            <AlertDialogDescription>
              Bạn có chắc chắn muốn xóa mục này?
              Hành động này không thể hoàn tác.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-red-600 hover:bg-red-700">
              Xóa
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog >

    </div >
  );
};

export default ImprovedMasterDataManagement;