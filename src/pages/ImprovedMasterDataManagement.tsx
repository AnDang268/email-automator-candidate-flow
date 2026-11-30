import { useState, useEffect, useCallback } from "react";
import { useTranslation } from "react-i18next";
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
  SwitchField,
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
  FileText,
  Search,
  Phone,
  Pencil,
  Upload,
  Loader2,
} from "lucide-react";
import SimplePositionsManagement from "@/components/SimplePositionsManagement";
import SimpleEventTypesManagement from "@/components/SimpleEventTypesManagement";
import { CreateInterviewerFromEmployeeDialog } from "@/components/CreateInterviewerFromEmployeeDialog";
import { positionsService, PositionOption } from "@/services/positionsService";
import {
  PageHeader,
  ResponsiveContainer,
} from "@/components/ui/responsive-layout";
import { PaginationControls } from "@/components/ui/pagination-controls";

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
  const { t, i18n } = useTranslation();

  const [themeConfig, setThemeConfig] = useState<any>(() => {
    try {
      const stored = localStorage.getItem("bod-report-theme-config");
      return stored
        ? JSON.parse(stored)
        : { borderRadius: "Mặc định", primaryColor: "Xanh lam" };
    } catch {
      return { borderRadius: "Mặc định", primaryColor: "Xanh lam" };
    }
  });

  useEffect(() => {
    const handleThemeChange = (e: Event) => {
      const customEvent = e as CustomEvent;
      if (customEvent.detail) {
        setThemeConfig(customEvent.detail);
      }
    };
    window.addEventListener("bod-theme-changed", handleThemeChange);
    return () =>
      window.removeEventListener("bod-theme-changed", handleThemeChange);
  }, []);

  const radii: Record<string, string> = {
    "Sắc cạnh": "0px",
    "Hơi bo": "6px",
    "Mặc định": "12px",
    "Bo nhiều": "24px",
  };

  const colors: Record<string, { primary: string; gradient: string }> = {
    "Đỏ Kiên Thành Tín": {
      primary: "0 100% 31%",
      gradient: "linear-gradient(135deg, #990000 0%, #660000 100%)",
    },
    "Xám tối giản": {
      primary: "215 25% 27%",
      gradient: "linear-gradient(135deg, #334155 0%, #1e293b 100%)",
    },
    "Xanh lam": {
      primary: "220 79% 15%",
      gradient: "linear-gradient(135deg, #0f1b3d 0%, #0a1026 100%)",
    },
    "Xanh lục bảo": {
      primary: "161 94% 20%",
      gradient: "linear-gradient(135deg, #064e3b 0%, #022c22 100%)",
    },
    "Xanh chàm": {
      primary: "243 75% 30%",
      gradient: "linear-gradient(135deg, #312e81 0%, #1e1b4b 100%)",
    },
  };

  const themeRadius = radii[themeConfig.borderRadius] || radii["Mặc định"];
  const colorScheme = colors[themeConfig.primaryColor] || colors["Xanh lam"];
  const { profile } = useAuth();
  const { can } = usePermissions();
  const { toast } = useToast();

  // Candidate Sources State
  const [candidateSources, setCandidateSources] = useState<CandidateSource[]>(
    [],
  );
  const [selectedSource, setSelectedSource] = useState<CandidateSource | null>(
    null,
  );
  const [isSourceDialogOpen, setIsSourceDialogOpen] = useState(false);
  const [sourceFormData, setSourceFormData] = useState<
    Partial<CandidateSource>
  >({});

  // Tab State
  const [activeTab, setActiveTab] = useState("sources");

  // Company Info State
  const [companyInfo, setCompanyInfo] = useState<any[]>([]);
  const [selectedCompanyInfo, setSelectedCompanyInfo] = useState<any | null>(
    null,
  );
  const [isCompanyInfoDialogOpen, setIsCompanyInfoDialogOpen] = useState(false);
  const [companyInfoFormData, setCompanyInfoFormData] = useState<any>({});
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast({
        title: "Lỗi định dạng",
        description: "Chỉ chấp nhận file ảnh",
        variant: "destructive",
      });
      return;
    }

    try {
      setUploadingLogo(true);
      const ext = file.name.split(".").pop();
      const codePart =
        companyInfoFormData.code?.trim().toLowerCase() || "company";
      const path = `company-logos/${codePart}-logo-${Date.now()}.${ext}`;

      const { error: upErr } = await supabase.storage
        .from("handover-docs")
        .upload(path, file, { upsert: true });
      if (upErr) throw upErr;

      const { data: urlData } = supabase.storage
        .from("handover-docs")
        .getPublicUrl(path);

      setCompanyInfoFormData((prev: any) => ({
        ...prev,
        logo_url: urlData.publicUrl,
      }));

      toast({
        title: "Thành công",
        description: "Đã tải lên logo thành công!",
      });
    } catch (err) {
      console.error("Error uploading logo:", err);
      toast({
        title: "Lỗi tải lên",
        description: "Có lỗi xảy ra khi tải lên logo",
        variant: "destructive",
      });
    } finally {
      setUploadingLogo(false);
    }
  };

  // Debug candidate sources state changes
  useEffect(() => {
    console.log(
      "🔄 Candidate sources state updated:",
      candidateSources?.length || 0,
      "items",
    );
    if (candidateSources && candidateSources.length > 0) {
      console.log(
        "Sample sources:",
        candidateSources
          .slice(0, 2)
          .map((s) => ({ code: s.code, label: s.label })),
      );
    }
  }, [candidateSources]);

  // Header logic handled by sticky positioning in the layout
  useEffect(() => {
    // Ensure any parent overflow that might block sticky is minimized
    const main = document.querySelector("main");
    if (main) main.style.overflow = "visible";
  }, []);

  // Individual fetch functions
  const fetchGenderOptions = async () => {
    try {
      const { data, error } = await supabase
        .from("gender_options")
        .select("*")
        .order("sort_order");

      if (error) throw error;
      setGenderOptions(data || []);
    } catch (error) {
      console.error("Error fetching gender options:", error);
      setGenderOptions([]);
    }
  };

  const fetchLocationOptions = async () => {
    try {
      const { data, error } = await supabase
        .from("location_options")
        .select("*")
        .order("sort_order");

      if (error) throw error;
      setLocationOptions(data || []);
    } catch (error) {
      console.error("Error fetching location options:", error);
      setLocationOptions([]);
    }
  };

  const fetchCandidateSources = async () => {
    try {
      const { data, error } = await supabase
        .from("candidate_sources")
        .select("*")
        .order("sort_order");

      if (error) throw error;

      // If no data exists, initialize with default sources
      if (!data || data.length === 0) {
        console.log(
          "🔄 No candidate sources found, initializing default sources...",
        );
        const initResult =
          await CandidateSourceInitializer.initializeCandidateSources();
        if (initResult.success) {
          // Fetch again after initialization
          const { data: newData, error: newError } = await supabase
            .from("candidate_sources")
            .select("*")
            .order("sort_order");

          if (newError) throw newError;
          setCandidateSources(newData || []);
        } else {
          console.error(
            "Failed to initialize candidate sources:",
            initResult.message,
          );
          setCandidateSources([]);
        }
      } else {
        setCandidateSources(data);
      }
    } catch (error) {
      console.error("Error fetching candidate sources:", error);
      setCandidateSources([]);
    }
  };

  // Bulk operations for Gender Options
  const handleGenderBulkEnable = async (
    ids: (string | number)[],
    enabled: boolean,
  ) => {
    try {
      console.log("🔄 Gender bulk enable:", { ids, enabled });

      for (const id of ids) {
        const { error } = await supabase
          .from("gender_options")
          .update({ is_active: enabled })
          .eq("id", id);

        if (error) {
          console.error(`❌ Error updating gender option ${id}:`, error);
          throw error;
        }
      }

      console.log("✅ Gender bulk update successful, refreshing data...");
      await fetchGenderOptions();

      toast({
        title: "Success",
        description: `Updated ${ids.length} gender options`,
      });
    } catch (error) {
      console.error("❌ Bulk gender enable error:", error);
      toast({
        title: "Error",
        description: "Unable to update gender options",
        variant: "destructive",
      });
      throw error;
    }
  };

  const handleGenderBulkDelete = async (ids: (string | number)[]) => {
    console.log(
      `🔄 Starting bulk delete for ${ids.length} gender option(s):`,
      ids,
    );
    try {
      let successCount = 0;
      let errorCount = 0;

      for (const id of ids) {
        try {
          const { error } = await supabase
            .from("gender_options")
            .delete()
            .eq("id", id);

          if (error) {
            console.error(`❌ Error deleting gender option ${id}:`, error);
            errorCount++;
          } else {
            console.log(`✅ Successfully deleted gender option ${id}`);
            successCount++;
          }
        } catch (itemError) {
          console.error(
            `❌ Exception deleting gender option ${id}:`,
            itemError,
          );
          errorCount++;
        }
      }

      await fetchGenderOptions();

      // Show success/error feedback
      if (successCount > 0) {
        toast({
          title: "Success",
          description: `Deleted ${successCount} gender options`,
        });
      }
      if (errorCount > 0) {
        toast({
          title: "Error",
          description: `Error deleting ${errorCount} gender options`,
          variant: "destructive",
        });
      }

      console.log(
        `✅ Bulk gender delete completed: ${successCount} success, ${errorCount} errors`,
      );
    } catch (error) {
      console.error(`❌ Bulk gender delete error:`, error);
      toast({
        title: "System Error",
        description: `Could not delete gender options: ${error instanceof Error ? error.message : String(error)}`,
        variant: "destructive",
      });
      throw error;
    }
  };

  // Bulk operations for Location Options
  const handleLocationBulkEnable = async (
    ids: (string | number)[],
    enabled: boolean,
  ) => {
    try {
      console.log("🔄 Location bulk enable:", { ids, enabled });

      for (const id of ids) {
        const { error } = await supabase
          .from("location_options")
          .update({ is_active: enabled })
          .eq("id", id);

        if (error) {
          console.error(`❌ Error updating location option ${id}:`, error);
          throw error;
        }
      }

      console.log("✅ Location bulk update successful, refreshing data...");
      await fetchLocationOptions();

      toast({
        title: "Success",
        description: `Updated ${ids.length} locations`,
      });
    } catch (error) {
      console.error("❌ Bulk location enable error:", error);
      toast({
        title: "Error",
        description: "Unable to update locations",
        variant: "destructive",
      });
      throw error;
    }
  };

  const handleLocationBulkDelete = async (ids: (string | number)[]) => {
    console.log(
      `🔄 Starting bulk delete for ${ids.length} location option(s):`,
      ids,
    );
    try {
      let successCount = 0;
      let errorCount = 0;

      for (const id of ids) {
        try {
          const { error } = await supabase
            .from("location_options")
            .delete()
            .eq("id", id);

          if (error) {
            console.error(`❌ Error deleting location option ${id}:`, error);
            errorCount++;
          } else {
            console.log(`✅ Successfully deleted location option ${id}`);
            successCount++;
          }
        } catch (itemError) {
          console.error(
            `❌ Exception deleting location option ${id}:`,
            itemError,
          );
          errorCount++;
        }
      }

      await fetchLocationOptions();

      // Show success/error feedback
      if (successCount > 0) {
        toast({
          title: "Success",
          description: `Deleted ${successCount} locations`,
        });
      }
      if (errorCount > 0) {
        toast({
          title: "Error",
          description: `Error deleting ${errorCount} locations`,
          variant: "destructive",
        });
      }

      console.log(
        `✅ Bulk location delete completed: ${successCount} success, ${errorCount} errors`,
      );
    } catch (error) {
      console.error(`❌ Bulk location delete error:`, error);
      toast({
        title: "System Error",
        description: `Could not delete locations: ${error instanceof Error ? error.message : String(error)}`,
        variant: "destructive",
      });
      throw error;
    }
  };

  // Bulk operations for Departments
  const handleDepartmentBulkEnable = async (
    ids: (string | number)[],
    enabled: boolean,
  ) => {
    try {
      console.log("🔄 Department bulk enable:", { ids, enabled });

      for (const id of ids) {
        const { error } = await supabase
          .from("departments")
          .update({ is_active: enabled })
          .eq("id", id);

        if (error) {
          console.error(`❌ Error updating department ${id}:`, error);
          throw error;
        }
      }

      console.log("✅ Department bulk update successful, refreshing data...");
      await fetchDepartments();

      toast({
        title: "Success",
        description: `Updated ${ids.length} departments`,
      });
    } catch (error) {
      console.error("❌ Bulk department enable error:", error);
      toast({
        title: "Error",
        description: "Unable to update departments",
        variant: "destructive",
      });
      throw error;
    }
  };

  const handleDepartmentBulkDelete = async (ids: (string | number)[]) => {
    console.log(
      `🔄 Starting bulk delete for ${ids.length} department(s):`,
      ids,
    );
    try {
      let successCount = 0;
      let errorCount = 0;

      for (const id of ids) {
        try {
          const { error } = await supabase
            .from("departments")
            .delete()
            .eq("id", id);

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
          title: "Success",
          description: `Deleted ${successCount} departments`,
        });
      }
      if (errorCount > 0) {
        toast({
          title: "Error",
          description: `Error deleting ${errorCount} departments`,
          variant: "destructive",
        });
      }

      console.log(
        `✅ Bulk department delete completed: ${successCount} success, ${errorCount} errors`,
      );
    } catch (error) {
      console.error(`❌ Bulk department delete error:`, error);
      toast({
        title: "System Error",
        description: `Could not delete departments: ${error instanceof Error ? error.message : String(error)}`,
        variant: "destructive",
      });
      throw error;
    }
  };

  // Interviewer Bulk Handlers
  const handleInterviewerBulkEnable = async (
    ids: (string | number)[],
    enabled: boolean,
  ) => {
    console.log(
      `🔄 Starting bulk ${enabled ? "enable" : "disable"} for ${ids.length} interviewer(s):`,
      ids,
    );
    try {
      let successCount = 0;
      let errorCount = 0;

      for (const id of ids) {
        try {
          const { error } = await supabase
            .from("company_contacts")
            .update({ is_active: enabled })
            .eq("id", id);

          if (error) {
            console.error(`❌ Error updating interviewer ${id}:`, error);
            errorCount++;
          } else {
            console.log(
              `✅ Successfully ${enabled ? "enabled" : "disabled"} interviewer ${id}`,
            );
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
          title: "Success",
          description: `Updated ${successCount} interviewers`,
        });
      }
      if (errorCount > 0) {
        toast({
          title: "Error",
          description: `Error updating ${errorCount} interviewers`,
          variant: "destructive",
        });
      }

      console.log(
        `✅ Bulk interviewer ${enabled ? "enable" : "disable"} completed: ${successCount} success, ${errorCount} errors`,
      );
    } catch (error) {
      console.error(
        `❌ Bulk interviewer ${enabled ? "enable" : "disable"} error:`,
        error,
      );
      toast({
        title: "System Error",
        description: `Could not update interviewers: ${error instanceof Error ? error.message : String(error)}`,
        variant: "destructive",
      });
      throw error;
    }
  };

  const handleInterviewerBulkDelete = async (ids: (string | number)[]) => {
    console.log(
      `🔄 Starting bulk delete for ${ids.length} interviewer(s):`,
      ids,
    );
    try {
      let successCount = 0;
      let errorCount = 0;

      for (const id of ids) {
        try {
          const { error } = await supabase
            .from("company_contacts")
            .delete()
            .eq("id", id);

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
          title: "Success",
          description: `Deleted ${successCount} interviewers`,
        });
      }
      if (errorCount > 0) {
        toast({
          title: "Error",
          description: `Error deleting ${errorCount} interviewers`,
          variant: "destructive",
        });
      }

      console.log(
        `✅ Bulk interviewer delete completed: ${successCount} success, ${errorCount} errors`,
      );
    } catch (error) {
      console.error(`❌ Bulk interviewer delete error:`, error);
      toast({
        title: "System Error",
        description: `Could not delete interviewers: ${error instanceof Error ? error.message : String(error)}`,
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
            .from("company_contacts")
            .select("*")
            .eq("id", id)
            .single();

          if (fetchError || !interviewer) {
            console.error(`❌ Error fetching interviewer ${id}:`, fetchError);
            errorCount++;
            continue;
          }

          // Try to find matching employee by email or user_id
          let employeeQuery = supabase.from("profiles").select("*");

          if (interviewer.user_id) {
            employeeQuery = employeeQuery.eq("user_id", interviewer.user_id);
          } else if (interviewer.email) {
            employeeQuery = employeeQuery.eq("email", interviewer.email);
          } else {
            console.warn(
              `⚠️ Interviewer ${id} has no email or user_id, skipping`,
            );
            notFoundCount++;
            continue;
          }

          const { data: employee, error: empError } =
            await employeeQuery.maybeSingle();

          if (empError) {
            console.error(
              `❌ Error fetching employee for interviewer ${id}:`,
              empError,
            );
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
          if (employee.department_id)
            updateData.department_id = employee.department_id;
          if (employee.user_id) updateData.user_id = employee.user_id;

          const { error: updateError } = await supabase
            .from("company_contacts")
            .update(updateData)
            .eq("id", id);

          if (updateError) {
            console.error(`❌ Error updating interviewer ${id}:`, updateError);
            errorCount++;
          } else {
            console.log(
              `✅ Successfully synced interviewer ${id} from employee`,
            );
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
          title: "Sync Successful",
          description: `Synced ${successCount} interviewers from employee data${notFoundCount > 0 ? `. ${notFoundCount} employees not found` : ""}`,
        });
      }
      if (errorCount > 0) {
        toast({
          title: "Error",
          description: `Error syncing ${errorCount} interviewers`,
          variant: "destructive",
        });
      }
      if (successCount === 0 && notFoundCount > 0) {
        toast({
          title: "Not Found",
          description: `${notFoundCount} interviewers have no corresponding employees in the system`,
          variant: "destructive",
        });
      }

      console.log(
        `✅ Bulk interviewer sync completed: ${successCount} success, ${errorCount} errors, ${notFoundCount} not found`,
      );
    } catch (error) {
      console.error(`❌ Bulk interviewer sync error:`, error);
      toast({
        title: "System Error",
        description: `Could not sync interviewers: ${error instanceof Error ? error.message : String(error)}`,
        variant: "destructive",
      });
      throw error;
    }
  };

  // Bulk operations for Sources
  const handleSourceBulkEnable = async (
    ids: (string | number)[],
    enabled: boolean,
  ) => {
    console.log(
      `🔄 Starting bulk ${enabled ? "enable" : "disable"} for ${ids.length} source(s):`,
      ids,
    );
    try {
      let successCount = 0;
      let errorCount = 0;

      for (const id of ids) {
        try {
          const { error } = await supabase
            .from("candidate_sources")
            .update({ is_active: enabled })
            .eq("id", id);

          if (error) {
            console.error(`❌ Error updating source ${id}:`, error);
            errorCount++;
          } else {
            console.log(
              `✅ Successfully ${enabled ? "enabled" : "disabled"} source ${id}`,
            );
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
          title: "Success",
          description: `Enabled/Disabled ${successCount} candidate sources`,
        });
      }
      if (errorCount > 0) {
        toast({
          title: "Error",
          description: `Error updating ${errorCount} candidate sources`,
          variant: "destructive",
        });
      }

      console.log(
        `✅ Bulk source ${enabled ? "enable" : "disable"} completed: ${successCount} success, ${errorCount} errors`,
      );
    } catch (error) {
      console.error(
        `❌ Bulk source ${enabled ? "enable" : "disable"} error:`,
        error,
      );
      toast({
        title: "System Error",
        description: `Could not update candidate sources: ${error instanceof Error ? error.message : String(error)}`,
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
            .from("candidate_sources")
            .delete()
            .eq("id", id);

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
          title: "Success",
          description: `Deleted ${successCount} candidate sources`,
        });
      }
      if (errorCount > 0) {
        toast({
          title: "Error",
          description: `Error deleting ${errorCount} candidate sources`,
          variant: "destructive",
        });
      }

      console.log(
        `✅ Bulk source delete completed: ${successCount} success, ${errorCount} errors`,
      );
    } catch (error) {
      console.error(`❌ Bulk source delete error:`, error);
      toast({
        title: "System Error",
        description: `Could not delete candidate source: ${error instanceof Error ? error.message : String(error)}`,
        variant: "destructive",
      });
      throw error;
    }
  };

  // Individual fetch function for departments
  const fetchDepartments = async () => {
    try {
      const { data, error } = await supabase
        .from("departments")
        .select(
          `
          *,
          company_info:company_id(
            id,
            company_name
          )
        `,
        )
        .order("sort_order");

      if (error) throw error;
      setDepartments(data || []);
    } catch (error) {
      console.error("Error fetching departments:", error);
      setDepartments([]);
    }
  };

  // Fetch positions for dropdown
  const fetchPositions = async () => {
    try {
      console.log("🔍 Fetching positions...");
      const result = await positionsService.getActivePositions();
      if (result.success && result.data) {
        console.log("✅ Loaded", result.data.length, "positions");
        setPositions(result.data);
        return { success: true };
      }
      return { success: false };
    } catch (error) {
      console.error("💥 Error fetching positions:", error);
      return { success: false, error };
    }
  };

  // Fetch distinct departments & teams from employees (profiles table)
  const fetchEmployeeDepartmentsAndTeams = async () => {
    try {
      console.log("🔍 Fetching employee departments & teams...");

      const { data, error } = await supabase
        .from("profiles")
        .select("department, team")
        .not("department", "is", null)
        .not("team", "is", null);

      if (error) {
        console.error("❌ Error fetching employee data:", error);
        return { success: false, error };
      }

      // Extract distinct departments & teams
      const teams = [
        ...new Set(
          (data || []).map((p) => p.team).filter((t) => t && t.trim() !== ""),
        ),
      ] as string[];

      console.log("✅ Found", teams.length, "teams from employees");
      setEmployeeTeams(teams.sort());
      return { success: true };
    } catch (error) {
      console.error("💥 Exception fetching employee departments/teams:", error);
      return { success: false, error };
    }
  };

  // Individual fetch function for company contacts
  const fetchCompanyContacts = async () => {
    try {
      console.log("🔍 Fetching company contacts (interviewers)...");

      const { data, error } = await supabase
        .from("company_contacts")
        .select(
          `
          *,
          departments:department_id(
            name
          )
        `,
        )
        .limit(50);

      if (error) {
        console.error("❌ company_contacts table error:", error);
        setCompanyContacts([]);
        return;
      }

      const processedData = (data || []).map((item) => ({
        ...item,
        department_name: item.departments?.name || item.department_name,
        // Generate employee_code if missing based on name
        employee_code:
          item.employee_code ||
          (item.full_name
            ? item.full_name.toUpperCase().replace(/\s+/g, "_")
            : `EMP_${item.id}`),
      }));

      console.log("✅ Loaded", processedData.length, "company contacts");
      setCompanyContacts(processedData);
    } catch (error) {
      console.error("💥 Exception fetching company_contacts:", error);
      setCompanyContacts([]);
    }
  };

  // Gender Options State
  const [genderOptions, setGenderOptions] = useState<GenderOption[]>([]);
  const [selectedGender, setSelectedGender] = useState<GenderOption | null>(
    null,
  );
  const [isGenderDialogOpen, setIsGenderDialogOpen] = useState(false);
  const [genderFormData, setGenderFormData] = useState<Partial<GenderOption>>(
    {},
  );

  // Location Options State
  const [locationOptions, setLocationOptions] = useState<LocationOption[]>([]);
  const [selectedLocation, setSelectedLocation] =
    useState<LocationOption | null>(null);
  const [isLocationDialogOpen, setIsLocationDialogOpen] = useState(false);
  const [locationFormData, setLocationFormData] = useState<
    Partial<LocationOption>
  >({});

  // Department State
  const [selectedDepartment, setSelectedDepartment] = useState<any>(null);
  const [isDepartmentDialogOpen, setIsDepartmentDialogOpen] = useState(false);
  const [departmentFormData, setDepartmentFormData] = useState<any>({});

  // Department State
  const [departments, setDepartments] = useState<any[]>([]);

  // Employee Departments & Teams (from profiles table)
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
  const [candidateSelectorSearch, setCandidateSelectorSearch] = useState("");

  // Employee Selector for Company Contact (Interviewer) Creation
  const [isEmployeeSelectorOpen, setIsEmployeeSelectorOpen] = useState(false);
  const [employees, setEmployees] = useState<any[]>([]);
  const [employeeSelectorSearch, setEmployeeSelectorSearch] = useState("");

  // Selection state for table-based bulk operations
  const [selectedGenders, setSelectedGenders] = useState<Set<string | number>>(
    new Set(),
  );
  const [selectedLocations, setSelectedLocations] = useState<
    Set<string | number>
  >(new Set());
  const [selectedDepartments, setSelectedDepartments] = useState<
    Set<string | number>
  >(new Set());
  const [selectedInterviewers, setSelectedInterviewers] = useState<
    Set<string | number>
  >(new Set());
  const [selectedSources, setSelectedSources] = useState<Set<string | number>>(
    new Set(),
  );

  // Pagination State
  const [genderPage, setGenderPage] = useState(1);
  const [locationPage, setLocationPage] = useState(1);
  const [departmentPage, setDepartmentPage] = useState(1);
  const [interviewerPage, setInterviewerPage] = useState(1);
  const [companyPage, setCompanyPage] = useState(1);
  const [sourcePage, setSourcePage] = useState(1);
  const itemsPerPage = 10;

  // Filter State
  const [genderSearch, setGenderSearch] = useState("");
  const [genderStatusFilter, setGenderStatusFilter] = useState("all");
  const [locationSearch, setLocationSearch] = useState("");
  const [locationStatusFilter, setLocationStatusFilter] = useState("all");
  const [departmentSearch, setDepartmentSearch] = useState("");
  const [departmentStatusFilter, setDepartmentStatusFilter] = useState("all");
  const [interviewerSearch, setInterviewerSearch] = useState("");
  const [interviewerStatusFilter, setInterviewerStatusFilter] = useState("all");
  const [interviewerDepartmentFilter, setInterviewerDepartmentFilter] =
    useState("all");
  const [sourceSearch, setSourceSearch] = useState("");
  const [sourceStatusFilter, setSourceStatusFilter] = useState("all");

  // Delete confirmation state
  const [itemToDelete, setItemToDelete] = useState<{
    type: "source" | "gender" | "location" | "email_template";
    item: Record<string, unknown>;
  } | null>(null);

  // Loading states
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Define fetchAllMasterData function
  const fetchAllMasterData = useCallback(async () => {
    try {
      console.log("📊 Starting fetchAllMasterData...");
      setLoading(true);

      // Check if we have auth context first
      if (!profile) {
        console.log("⚠️ No profile available, skipping data fetch");
        setLoading(false);
        return;
      }

      // Fetch each table separately to handle errors individually
      const fetchTable = async (
        tableName: string,
        setter: (data: unknown[]) => void,
      ) => {
        try {
          const { data, error } = await supabase
            .from(tableName)
            .select("*")
            .order(
              tableName === "candidate_sources"
                ? "sort_order"
                : tableName === "email_templates"
                  ? "created_at"
                  : "sort_order",
            );

          if (error) {
            if (error.code === "42P01") {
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

      // Fetch candidate sources specifically with proper typing
      const fetchCandidateSources = async () => {
        try {
          console.log("🔍 Fetching candidate sources...");
          console.log("👤 Current user profile:", profile);
          console.log(
            "🔑 Can access admin features:",
            can.accessAdminFeatures(),
          );

          const { data, error } = await supabase
            .from("candidate_sources")
            .select("*")
            .order("sort_order");

          if (error) {
            console.error("❌ Error fetching candidate_sources:", error);
            if (error.code === "42P01") {
              console.warn(`candidate_sources table does not exist`);
              setCandidateSources([]);
              return { success: true, missing: true };
            } else {
              console.error(`Error fetching candidate_sources:`, error);
              setCandidateSources([]);
              return { success: false, error };
            }
          } else {
            console.log(
              "✅ Fetched candidate sources successfully:",
              data?.length || 0,
              "records",
            );
            console.log("First few records:", data?.slice(0, 3));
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
          console.log("🔍 Fetching company contacts (interviewers)...");

          // Step 1: Try to get all company_contacts first to check if table exists and has data
          console.log("📋 Step 1: Checking company_contacts table...");
          const { data: allData, error: allError } = await supabase
            .from("company_contacts")
            .select(
              `
              *,
              departments:department_id(
                name
              )
            `,
            )
            .limit(50);

          if (allError) {
            console.error("❌ company_contacts table error:", allError);
            setCompanyContacts([]);
            return { success: false, error: allError };
          }

          console.log(
            "📊 Total company_contacts records:",
            allData?.length || 0,
          );
          if (allData && allData.length > 0) {
            console.log("📋 Sample record:", allData[0]);
            console.log("🔍 Available columns:", Object.keys(allData[0]));
          }

          // Step 2: Try to filter for interviewers if we have data
          let data = allData;
          if (allData && allData.length > 0) {
            console.log("📋 Step 2: Filtering for interviewers...");

            // Try different filtering approaches based on available columns
            const firstRecord = allData[0];
            const hasCanBeInterviewer = "can_be_interviewer" in firstRecord;
            const hasIsActive = "is_active" in firstRecord;

            if (hasCanBeInterviewer) {
              console.log("✅ Found can_be_interviewer column, filtering...");
              const filteredData = allData
                .filter(
                  (contact) =>
                    contact.can_be_interviewer === true &&
                    (!hasIsActive || contact.is_active !== false),
                )
                .map((item) => ({
                  ...item,
                  department_name:
                    item.departments?.name || item.department_name,
                }));
              console.log(
                "🎯 Filtered interviewers count:",
                filteredData.length,
              );
              data = filteredData;
            } else {
              console.log(
                "⚠️ No can_be_interviewer column found, using all contacts",
              );
              // Use all data as fallback with department mapping
              data = allData.map((item) => ({
                ...item,
                department_name: item.departments?.name || item.department_name,
              }));
            }
          }

          // Step 3: Try v_interviewers view as alternative
          if (!data || data.length === 0) {
            console.log("📋 Step 3: Trying v_interviewers view...");
            const { data: viewData, error: viewError } = await supabase
              .from("v_interviewers")
              .select(
                `
                *,
                departments:department_id(
                  name
                )
              `,
              )
              .order("sort_order");

            if (!viewError && viewData && viewData.length > 0) {
              console.log(
                "✅ Loaded from v_interviewers view:",
                viewData.length,
              );
              // Map department name to department_name field
              data = viewData.map((item) => ({
                ...item,
                department_name: item.departments?.name || item.department_name,
              }));
            }
          }

          console.log(
            "✅ Final result: Loaded",
            data?.length || 0,
            "company contacts",
          );
          setCompanyContacts(data || []);
          return { success: true, missing: false };
        } catch (error) {
          console.error("💥 Exception fetching company_contacts:", error);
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

          if (error && error.code === "42P01") {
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

          if (error && error.code === "42P01") {
            console.log("⚠️ company_info table does not exist");
            setCompanyInfo([]);
            return { success: true, missing: true };
          } else if (error) {
            console.error("Error loading company info:", error);
            setCompanyInfo([]);
            return { success: false, error };
          } else if (!data || data.length === 0) {
            console.log("⚠️ company_info table exists but has no active data");
            setCompanyInfo([]);
            return { success: true, missing: true };
          } else {
            console.log("✅ Company info loaded:", data);
            setCompanyInfo(data);
            return { success: true, missing: false };
          }
        } catch (error) {
          console.error("Exception in fetchCompanyInfo:", error);
          setCompanyInfo([]);
          return { success: false, error };
        }
      };

      const [
        genderResult,
        locationResult,
        sourcesResult,
        contactsResult,
        departmentsResult,
        employeeDataResult,
        positionsResult,
        companyInfoResult,
      ] = await Promise.all([
        fetchTable("gender_options", (data) =>
          setGenderOptions(data as GenderOption[]),
        ),
        fetchTable("location_options", (data) =>
          setLocationOptions(data as LocationOption[]),
        ),
        fetchCandidateSources(),
        fetchCompanyContacts(),
        fetchDepartments(),
        fetchEmployeeDepartmentsAndTeams(),
        fetchPositions(),
        fetchCompanyInfo(),
      ]);

      // Check if all failed
      const allFailed =
        !genderResult.success &&
        !locationResult.success &&
        !sourcesResult.success &&
        !contactsResult.success &&
        !departmentsResult.success &&
        !employeeDataResult.success &&
        !positionsResult.success &&
        !companyInfoResult.success;
      const someSucceeded =
        genderResult.success ||
        locationResult.success ||
        sourcesResult.success ||
        contactsResult.success ||
        departmentsResult.success ||
        employeeDataResult.success ||
        positionsResult.success ||
        companyInfoResult.success;

      if (allFailed) {
        toast({
          title: "Connection Error",
          description:
            "Could not connect to the database. Please check your network or contact admin.",
          variant: "destructive",
        });
      } else if (!someSucceeded) {
        toast({
          title: "Warning",
          description:
            "Some data tables have not been created. Try initializing default data.",
          variant: "destructive",
        });
      } else {
        // Show success message if at least some data loaded
        const missingTables = [];
        if (genderResult.missing) missingTables.push("gender_options");
        if (locationResult.missing) missingTables.push("location_options");
        if (sourcesResult.missing) missingTables.push("candidate_sources");

        if (contactsResult.missing) missingTables.push("company_contacts");
        if (departmentsResult.missing) missingTables.push("departments");

        if (missingTables.length > 0) {
          toast({
            title: "Data Loaded successfully",
            description: `Some tables do not exist yet: ${missingTables.join(", ")}. Please initialize default data.`,
          });
        }
      }
    } catch (error) {
      console.error("Unexpected error fetching master data:", error);
      toast({
        title: "Unknown Error",
        description: "An unexpected error occurred while loading data",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [toast, can, profile]);

  // Fetch data on component mount with error handling
  useEffect(() => {
    console.log(
      "🚀 ImprovedMasterDataManagement component mounted, starting data fetch...",
    );

    const initializeComponent = async () => {
      try {
        await fetchAllMasterData();
      } catch (error) {
        console.error("💥 Critical error in component initialization:", error);
        toast({
          title: "Initialization Error",
          description: "Could not load data. Please refresh the page.",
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
  const paginateData = <T,>(
    data: T[],
    page: number,
    perPage: number = itemsPerPage,
  ) => {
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
      hasPrev: page > 1,
    };
  };

  // Filter functions
  const getFilteredGenders = () => {
    return genderOptions.filter((gender) => {
      const matchesSearch =
        genderSearch === "" ||
        gender.label.toLowerCase().includes(genderSearch.toLowerCase()) ||
        gender.code.toLowerCase().includes(genderSearch.toLowerCase());
      const matchesStatus =
        genderStatusFilter === "all" ||
        (genderStatusFilter === "active"
          ? gender.is_active
          : !gender.is_active);
      return matchesSearch && matchesStatus;
    });
  };

  const getFilteredLocations = () => {
    if (!locationOptions || !Array.isArray(locationOptions)) return [];
    return locationOptions.filter((location) => {
      const matchesSearch =
        locationSearch === "" ||
        (location.label || "")
          .toLowerCase()
          .includes(locationSearch.toLowerCase()) ||
        (location.code || "")
          .toLowerCase()
          .includes(locationSearch.toLowerCase());
      const matchesStatus =
        locationStatusFilter === "all" ||
        (locationStatusFilter === "active"
          ? location.is_active
          : !location.is_active);
      return matchesSearch && matchesStatus;
    });
  };

  const getFilteredDepartments = () => {
    if (!departments || !Array.isArray(departments)) return [];
    return departments.filter((dept) => {
      const matchesSearch =
        departmentSearch === "" ||
        (dept.name || "")
          .toLowerCase()
          .includes(departmentSearch.toLowerCase()) ||
        (dept.code || "")
          .toLowerCase()
          .includes(departmentSearch.toLowerCase());
      const matchesStatus =
        departmentStatusFilter === "all" ||
        (departmentStatusFilter === "active"
          ? dept.is_active
          : !dept.is_active);
      return matchesSearch && matchesStatus;
    });
  };

  const getFilteredInterviewers = () => {
    if (!companyContacts || !Array.isArray(companyContacts)) return [];
    return companyContacts.filter((interviewer) => {
      const matchesSearch =
        interviewerSearch === "" ||
        (interviewer.full_name || interviewer.name || "")
          .toLowerCase()
          .includes(interviewerSearch.toLowerCase()) ||
        (interviewer.employee_code || "")
          .toLowerCase()
          .includes(interviewerSearch.toLowerCase()) ||
        (interviewer.position_title || "")
          .toLowerCase()
          .includes(interviewerSearch.toLowerCase());
      const matchesStatus =
        interviewerStatusFilter === "all" ||
        (interviewerStatusFilter === "active"
          ? interviewer.is_active
          : !interviewer.is_active);
      const matchesDepartment =
        interviewerDepartmentFilter === "all" ||
        interviewer.department_id?.toString() === interviewerDepartmentFilter;
      return matchesSearch && matchesStatus && matchesDepartment;
    });
  };

  const getFilteredSources = () => {
    return candidateSources.filter((source) => {
      const matchesSearch =
        sourceSearch === "" ||
        (source.label || "")
          .toLowerCase()
          .includes(sourceSearch.toLowerCase()) ||
        (source.code || "").toLowerCase().includes(sourceSearch.toLowerCase());
      const matchesStatus =
        sourceStatusFilter === "all" ||
        (sourceStatusFilter === "active"
          ? source.is_active
          : !source.is_active);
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
  const paginatedLocationOptions = paginateData(
    filteredLocations,
    locationPage,
  );
  const paginatedDepartments = paginateData(
    filteredDepartments,
    departmentPage,
  );
  const paginatedInterviewers = paginateData(
    filteredInterviewers,
    interviewerPage,
  );
  const paginatedSources = paginateData(filteredSources, sourcePage);
  const paginatedCompanyInfo = paginateData(companyInfo || [], companyPage);

  // Check if auth is still loading
  if (!profile && loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-red-50 flex items-center justify-center">
        <div className="text-center max-w-md mx-auto">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-red-600 border-t-transparent mx-auto mb-4" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  // Check permissions
  if (!can.accessAdminFeatures()) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-red-50">
        <PageHeader
          title="Access Denied"
          description="You need admin permissions to access this page"
        />
        <ResponsiveContainer>
          <Card className="mt-8">
            <CardContent className="pt-6 text-center">
              <AlertTriangle className="mx-auto h-12 w-12 text-yellow-500 mb-4" />
              <p className="text-muted-foreground">
                You do not have permission to access the Master Data management
                page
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
          title: "Validation Error",
          description: "Please fill in both the code and the gender label",
          variant: "destructive",
        });
        return;
      }

      const genderData = {
        code: genderFormData.code.trim(),
        label: genderFormData.label.trim(),
        is_active: genderFormData.is_active ?? true,
        sort_order:
          genderFormData.sort_order || (genderOptions?.length || 0) + 1,
      };

      // Use safe upsert to avoid conflicts
      const result = await safeUpsert({
        tableName: "gender_options",
        data: genderData,
        conflictFields: ["code"],
        existingId: selectedGender?.id,
      });

      const { error } = result;

      if (error) {
        // If table doesn't exist, create the data in memory for now
        if ((error as any).code === "42P01") {
          const newId =
            Math.max(...(genderOptions || []).map((g) => g.id || 0), 0) + 1;
          const newGender = { ...genderData, id: newId } as GenderOption;

          if (selectedGender) {
            setGenderOptions((prev) =>
              prev.map((g) => (g.id === selectedGender.id ? newGender : g)),
            );
          } else {
            setGenderOptions((prev) => [...prev, newGender]);
          }

          toast({
            title: "Temporary Save",
            description: "Data saved temporarily (table does not exist)",
            variant: "default",
          });
        } else {
          throw error;
        }
      } else {
        fetchAllMasterData();
        toast({
          title: "Success",
          description: selectedGender
            ? "Gender updated successfully"
            : "New gender created successfully",
        });
      }

      setIsGenderDialogOpen(false);
      setSelectedGender(null);
      setGenderFormData({});
    } catch (error) {
      console.error("Error saving gender:", error);
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      toast({
        title: "Error saving gender",
        description: `Could not save gender option: ${errorMessage}`,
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
      code: "",
      label: "",
      is_active: true,
      sort_order: (genderOptions?.length || 0) + 1,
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
        if (error.code === "42P01") {
          // Table doesn't exist, remove from memory
          setGenderOptions((prev) => prev.filter((g) => g.id !== gender.id));
        } else {
          throw error;
        }
      } else {
        fetchAllMasterData();
      }

      toast({
        title: "Success",
        description: "Gender option deleted correctly",
      });
    } catch (error) {
      console.error("Error deleting gender:", error);
      toast({
        title: "Error",
        description: "Could not delete gender option",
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
          title: "Validation Error",
          description: "Please enter the department name",
          variant: "destructive",
        });
        return;
      }

      // Generate a code if it's a new department
      const deptCode =
        selectedDepartment?.code ||
        departmentFormData.name
          .trim()
          .toUpperCase()
          .replace(/\s+/g, "_")
          .substring(0, 50);

      const departmentData = {
        code: deptCode,
        name: departmentFormData.name.trim(),
        active: departmentFormData.is_active ?? true,
        sort_order: departmentFormData.sort_order || departments.length + 1,
      };

      // Use safe upsert to avoid conflicts
      const result = await safeUpsert({
        tableName: "departments",
        data: departmentData,
        conflictFields: ["name"],
        idField: "code",
        existingId: selectedDepartment?.code,
      });

      const { error } = result;

      if (error) {
        console.error("Department save error details:", {
          message: error.message,
          code: (error as any).code,
          details: (error as any).details,
          hint: (error as any).hint,
        });

        // Handle specific error cases
        if (error.message?.includes("violates unique constraint")) {
          throw new Error(
            "Department already exists. Please choose a different name.",
          );
        } else if ((error as any).code === "PGRST116") {
          throw new Error(
            "No permission to create department. Please contact admin.",
          );
        } else {
          throw new Error(`Database error: ${error.message}`);
        }
      }

      toast({
        title: "Success",
        description: selectedDepartment
          ? "Department updated"
          : "New department created",
      });

      setIsDepartmentDialogOpen(false);
      setSelectedDepartment(null);
      setDepartmentFormData({});
      fetchAllMasterData();
    } catch (error) {
      console.error("Error saving department:", error);

      // Show detailed error message for debugging
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      const errorDetails = JSON.stringify(error, null, 2);
      console.error("Department save error details:", errorDetails);

      toast({
        title: "Error saving department",
        description: `Could not save department: ${errorMessage}`,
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
      name: "",
      company_id:
        companyInfo && companyInfo.length > 0 ? companyInfo[0].id : "",
      is_active: true,
      sort_order: departments.length + 1,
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
        title: "Success",
        description: "Department deleted",
      });
      fetchAllMasterData();
    } catch (error) {
      console.error("Error deleting department:", error);
      toast({
        title: "Error",
        description: "Could not delete department",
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
          title: "Validation Error",
          description: `Please fill in: ${missingFields.join(", ")}`,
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
        sort_order:
          contactFormData.sort_order || (companyContacts?.length || 0) + 1,
      };

      const { error } = await supabase
        .from("company_contacts")
        .upsert(
          selectedContact
            ? { ...contactData, id: selectedContact.id }
            : contactData,
        );

      if (error) {
        throw error;
      }

      toast({
        title: "Success",
        description: selectedContact
          ? "Interviewer updated"
          : "New interviewer created",
      });

      setIsContactDialogOpen(false);
      setSelectedContact(null);
      setContactFormData({});
      fetchAllMasterData();
    } catch (error) {
      console.error("Error saving contact:", error);
      toast({
        title: "Error",
        description: "Could not save interviewer information",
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
        .from("candidates")
        .select(
          "id, full_name, email, phone, position, experience_years, location, applications!inner(status)",
        )
        .eq("converted_to_employee", false)
        .eq("applications.status", "ACCEPT")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setAcceptedCandidates(data || []);
    } catch (error) {
      console.error("Error loading accepted candidates:", error);
      toast({
        title: "Error",
        description: "Could not load accepted candidates",
        variant: "destructive",
      });
    }
  };

  const handleSelectCandidate = (candidate: any) => {
    // Auto-fill form with candidate data
    setContactFormData({
      ...contactFormData,
      full_name: candidate.full_name || "",
      email: candidate.email || "",
      phone: candidate.phone || "",
      position_title: candidate.position || "",
      // Store candidate_id for linking
      candidate_id: candidate.id,
    });
    setIsCandidateSelectorOpen(false);
    toast({
      title: "Candidate selected",
      description: `Information for ${candidate.full_name} has been pre-filled`,
    });
  };

  const handleOpenCandidateSelector = async () => {
    await loadAcceptedCandidates();
    setIsCandidateSelectorOpen(true);
  };

  const loadEmployees = async () => {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select(
          "id, full_name, email, phone, department, position, employee_code, office_location, team",
        )
        .eq("employment_status", "ACTIVE")
        .order("full_name", { ascending: true });

      if (error) throw error;
      setEmployees(data || []);
    } catch (error) {
      console.error("Error loading employees:", error);
      toast({
        title: "Error",
        description: "Could not load employees",
        variant: "destructive",
      });
    }
  };

  const handleSelectEmployee = (employee: any) => {
    // Auto-fill form with employee data
    setContactFormData({
      ...contactFormData,
      full_name: employee.full_name || "",
      email: employee.email || "",
      phone: employee.phone || "",
      position_title: employee.position || "",
      department_id:
        departments.find((d) => d.name === employee.department)?.id || null,
      team: employee.team || "",
      office_location: employee.office_location || "",
      // Store employee profile_id for reference
      employee_profile_id: employee.id,
    });
    setIsEmployeeSelectorOpen(false);
    toast({
      title: "Employee selected",
      description: `Information for ${employee.full_name} has been pre-filled`,
    });
  };

  const handleOpenEmployeeSelector = async () => {
    await loadEmployees();
    setIsEmployeeSelectorOpen(true);
  };

  const handleContactAdd = () => {
    setSelectedContact(null);
    setContactFormData({
      full_name: "",
      email: "",
      position_title: "",
      phone: "",
      department_id: null,
      can_be_interviewer: true,
      can_be_hr_contact: false,
      can_send_emails: false,
      is_active: true,
      sort_order: (companyContacts?.length || 0) + 1,
    });
    setIsContactDialogOpen(true);
  };

  // Location Options CRUD Functions
  const handleLocationSave = async () => {
    try {
      setSaving(true);

      // Better validation with trimming
      if (!locationFormData.code?.trim() || !locationFormData.label?.trim()) {
        toast({
          title: "Validation Error",
          description: "Please fill in both the code and the location name",
          variant: "destructive",
        });
        return;
      }

      const locationData = {
        code: locationFormData.code.trim(),
        label: locationFormData.label.trim(),
        is_active: locationFormData.is_active ?? true,
        sort_order:
          locationFormData.sort_order || (locationOptions?.length || 0) + 1,
      };

      const { error } = await supabase
        .from("location_options")
        .upsert(
          selectedLocation
            ? { ...locationData, id: selectedLocation.id }
            : locationData,
        );

      if (error) {
        if (error.code === "42P01") {
          // Table doesn't exist - handle in memory
          const newId =
            Math.max(...(locationOptions || []).map((l) => l.id || 0), 0) + 1;
          const newLocation = { ...locationData, id: newId } as LocationOption;

          if (selectedLocation) {
            setLocationOptions((prev) =>
              prev.map((l) => (l.id === selectedLocation.id ? newLocation : l)),
            );
          } else {
            setLocationOptions((prev) => [...prev, newLocation]);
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
          description: selectedLocation
            ? "Cập nhật địa điểm thành công"
            : "Tạo địa điểm mới thành công",
        });
      }

      setIsLocationDialogOpen(false);
      setSelectedLocation(null);
      setLocationFormData({});
    } catch (error) {
      console.error("Error saving location:", error);
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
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
        sort_order:
          sourceFormData.sort_order || (candidateSources?.length || 0) + 1,
      };

      const { error } = await supabase
        .from("candidate_sources")
        .upsert(
          selectedSource
            ? { ...sourceData, id: selectedSource.id }
            : sourceData,
        );

      if (error) {
        if (error.code === "42P01") {
          // Table doesn't exist - handle in memory for now
          const newId =
            Math.max(...(candidateSources || []).map((s) => s.id || 0), 0) + 1;
          const newSource = { ...sourceData, id: newId } as CandidateSource;

          if (selectedSource) {
            setCandidateSources((prev) =>
              prev.map((s) => (s.id === selectedSource.id ? newSource : s)),
            );
          } else {
            setCandidateSources((prev) => [...prev, newSource]);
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
          title: "Success",
          description: selectedSource
            ? "Source updated successfully"
            : "Source created successfully",
        });
      }

      setIsSourceDialogOpen(false);
      setSelectedSource(null);
      setSourceFormData({});
    } catch (error) {
      console.error("Error saving source:", error);
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      toast({
        title: "Error saving source",
        description: `Could not save candidate source: ${errorMessage}`,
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
      code: "",
      label: "",
      description: "",
      is_active: true,
      sort_order: (candidateSources?.length || 0) + 1,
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
        if (error.code === "42P01") {
          // Table doesn't exist, remove from memory
          setCandidateSources((prev) => prev.filter((s) => s.id !== source.id));
        } else {
          throw error;
        }
      } else {
        fetchAllMasterData();
      }

      toast({
        title: "Success",
        description: "Candidate source deleted successfully",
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

  // Company Info CRUD functions

  const handleCompanyInfoAdd = () => {
    setSelectedCompanyInfo(null);
    setCompanyInfoFormData({
      company_name: "",
      company_full_name: "",
      address: "",
      branch_address: "",
      tax_code: "",
      phone: "",
      email: "",
      website: "",
      logo_url: "",
      code: "",
      doc_prefix: "",
      color_theme: "#000000",
      is_default: false,
      is_active: true,
    });
    setIsCompanyInfoDialogOpen(true);
  };

  const handleCompanyInfoSave = async () => {
    try {
      setSaving(true);

      if (!companyInfoFormData.company_name?.trim()) {
        toast({
          title: "Validation Error",
          description: "Please enter the company name",
          variant: "destructive",
        });
        return;
      }

      const companyData = {
        company_name: companyInfoFormData.company_name.trim(),
        company_full_name:
          companyInfoFormData.company_full_name?.trim() || null,
        company_address: companyInfoFormData.address?.trim() || null,
        company_branch_address:
          companyInfoFormData.branch_address?.trim() || null,
        company_tax_code: companyInfoFormData.tax_code?.trim() || null,
        company_phone: companyInfoFormData.phone?.trim() || null,
        company_email: companyInfoFormData.email?.trim() || null,
        company_website: companyInfoFormData.website?.trim() || null,
        company_logo_url: companyInfoFormData.logo_url?.trim() || null,
        code: companyInfoFormData.code?.trim().toUpperCase() || null,
        doc_prefix: companyInfoFormData.doc_prefix?.trim() || null,
        color_theme: companyInfoFormData.color_theme || "#000000",
        is_default: companyInfoFormData.is_default ?? false,
        is_active: companyInfoFormData.is_active ?? true,
      };

      const { error } = await supabase
        .from("company_info")
        .upsert(
          selectedCompanyInfo
            ? { ...companyData, id: selectedCompanyInfo.id }
            : companyData,
        );

      if (error) {
        throw error;
      }

      toast({
        title: "Success",
        description: selectedCompanyInfo
          ? "Company info updated"
          : "New company info created",
      });

      setIsCompanyInfoDialogOpen(false);
      setSelectedCompanyInfo(null);
      setCompanyInfoFormData({});
      fetchAllMasterData();
    } catch (error) {
      console.error("Error saving company info:", error);
      toast({
        title: "Error",
        description: "Could not save company information",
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
        title: "Success",
        description: "Company info deleted",
      });
      fetchAllMasterData();
    } catch (error) {
      console.error("Error deleting company info:", error);
      toast({
        title: "Error",
        description: "Could not delete company info",
        variant: "destructive",
      });
    }
  };

  const confirmDelete = async () => {
    if (!itemToDelete) return;

    try {
      const { type, item } = itemToDelete;

      switch (type) {
        case "gender":
          await handleGenderDelete(item as unknown as GenderOption);
          break;
        case "location": {
          const { error } = await supabase
            .from("location_options")
            .delete()
            .eq("id", (item as unknown as LocationOption).id);

          if (error) {
            if (error.code === "42P01") {
              setLocationOptions((prev) =>
                prev.filter(
                  (l) => l.id !== (item as unknown as LocationOption).id,
                ),
              );
            } else {
              throw error;
            }
          } else {
            fetchAllMasterData();
          }

          toast({
            title: "Success",
            description: "Location deleted successfully",
          });
          break;
        }
        case "source":
          await handleSourceDelete(item as unknown as CandidateSource);
          break;
      }
    } catch (error) {
      console.error("Error deleting item:", error);
      toast({
        title: "Error",
        description: "Could not delete this item",
        variant: "destructive",
      });
    } finally {
      setItemToDelete(null);
    }
  };

  return (
    <Tabs
      value={activeTab}
      onValueChange={setActiveTab}
      className="page-container master-data-tabs bod-report-theme-root flex flex-col h-screen overflow-hidden"
      style={
        {
          "--theme-border-radius": themeRadius,
          "--radius": themeRadius,
          "--primary": colorScheme.primary,
          "--ring": colorScheme.primary,
        } as React.CSSProperties
      }
    >
      <div className="page-header-wrapper sticky top-0 z-[50] bg-background shadow-md border-b flex-shrink-0">
        <PageHeader
          title={t("masterData.title")}
          description={t("masterData.description")}
          badge="ADMIN"
          breadcrumbs={[
            { label: "Dashboard", href: "/" },
            { label: t("masterData.title"), href: "/master-data" },
          ]}
        >
          <div className="flex items-center gap-3 mt-2">
            <Button
              onClick={fetchAllMasterData}
              variant="outline"
              size="sm"
              className="bg-white/20 border-white/40 text-white hover:bg-white/30 transition-all font-medium py-2 px-4"
            >
              <RefreshCw className="h-4 w-4 mr-2" /> {t("hr.refreshBtn")}
            </Button>
            <div className="h-4 w-[1px] bg-white/20 mx-1" />
            <Badge
              variant="outline"
              className="text-white/90 border-white/30 bg-white/5"
            >
              {candidateSources.length}{" "}
              {i18n.language === "vi" ? "Nguồn" : "Sources"}
            </Badge>
          </div>
        </PageHeader>

        <div className="bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/60 border-t border-gray-100 px-6 py-3 flex-shrink-0">
          <TabsList className="flex w-fit overflow-x-auto scrollbar-hide bg-slate-100/80 dark:bg-slate-800/50 p-1 rounded-xl border border-slate-200/40 dark:border-slate-800/50 justify-start items-center gap-1 h-auto shadow-sm">
            <TabsTrigger
              value="sources"
              className="shrink-0 whitespace-nowrap px-4 py-2 rounded-lg text-sm font-semibold transition-all data-[state=active]:bg-white dark:data-[state=active]:bg-slate-900 data-[state=active]:text-primary data-[state=active]:shadow-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 border-none shadow-none font-heading"
            >
              👤 {t("masterData.tabs.sources")}
            </TabsTrigger>
            <TabsTrigger
              value="locations"
              className="shrink-0 whitespace-nowrap px-4 py-2 rounded-lg text-sm font-semibold transition-all data-[state=active]:bg-white dark:data-[state=active]:bg-slate-900 data-[state=active]:text-primary data-[state=active]:shadow-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 border-none shadow-none font-heading"
            >
              📍 {t("masterData.tabs.locations", "Địa điểm")}
            </TabsTrigger>
            <TabsTrigger
              value="genders"
              className="shrink-0 whitespace-nowrap px-4 py-2 rounded-lg text-sm font-semibold transition-all data-[state=active]:bg-white dark:data-[state=active]:bg-slate-900 data-[state=active]:text-primary data-[state=active]:shadow-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 border-none shadow-none font-heading"
            >
              ⚧️ {t("masterData.tabs.genders", "Giới tính")}
            </TabsTrigger>
            <TabsTrigger
              value="positions"
              className="shrink-0 whitespace-nowrap px-4 py-2 rounded-lg text-sm font-semibold transition-all data-[state=active]:bg-white dark:data-[state=active]:bg-slate-900 data-[state=active]:text-primary data-[state=active]:shadow-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 border-none shadow-none font-heading"
            >
              👔 {t("masterData.tabs.positions")}
            </TabsTrigger>
            <TabsTrigger
              value="departments"
              className="shrink-0 whitespace-nowrap px-4 py-2 rounded-lg text-sm font-semibold transition-all data-[state=active]:bg-white dark:data-[state=active]:bg-slate-900 data-[state=active]:text-primary data-[state=active]:shadow-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 border-none shadow-none font-heading"
            >
              🏢 {t("masterData.tabs.departments")}
            </TabsTrigger>
            <TabsTrigger
              value="warehouses"
              className="shrink-0 whitespace-nowrap px-4 py-2 rounded-lg text-sm font-semibold transition-all data-[state=active]:bg-white dark:data-[state=active]:bg-slate-900 data-[state=active]:text-primary data-[state=active]:shadow-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 border-none shadow-none font-heading"
            >
              🏭 {t("masterData.tabs.warehouses")}
            </TabsTrigger>
            <TabsTrigger
              value="interviewers"
              className="shrink-0 whitespace-nowrap px-4 py-2 rounded-lg text-sm font-semibold transition-all data-[state=active]:bg-white dark:data-[state=active]:bg-slate-900 data-[state=active]:text-primary data-[state=active]:shadow-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 border-none shadow-none font-heading"
            >
              👨‍💼 {t("masterData.tabs.interviewers")}
            </TabsTrigger>
            <TabsTrigger
              value="company"
              className="shrink-0 whitespace-nowrap px-4 py-2 rounded-lg text-sm font-semibold transition-all data-[state=active]:bg-white dark:data-[state=active]:bg-slate-900 data-[state=active]:text-primary data-[state=active]:shadow-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 border-none shadow-none font-heading"
            >
              🏢 {t("masterData.tabs.company")}
            </TabsTrigger>
            <TabsTrigger
              value="emails"
              className="shrink-0 whitespace-nowrap px-4 py-2 rounded-lg text-sm font-semibold transition-all data-[state=active]:bg-white dark:data-[state=active]:bg-slate-900 data-[state=active]:text-primary data-[state=active]:shadow-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 border-none shadow-none font-heading"
            >
              📧 {t("masterData.tabs.templates")}
            </TabsTrigger>
            <TabsTrigger
              value="event-types"
              className="shrink-0 whitespace-nowrap px-4 py-2 rounded-lg text-sm font-semibold transition-all data-[state=active]:bg-white dark:data-[state=active]:bg-slate-900 data-[state=active]:text-primary data-[state=active]:shadow-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 border-none shadow-none font-heading"
            >
              📅 {t("masterData.tabs.eventTypes", "Loại sự kiện")}
            </TabsTrigger>
            <TabsTrigger
              value="configs"
              className="shrink-0 whitespace-nowrap px-4 py-2 rounded-lg text-sm font-semibold transition-all data-[state=active]:bg-white dark:data-[state=active]:bg-slate-900 data-[state=active]:text-primary data-[state=active]:shadow-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 border-none shadow-none font-heading"
            >
              ⚙️ {t("masterData.tabs.configs")}
            </TabsTrigger>
          </TabsList>
        </div>
      </div>
      <div className="page-body p-6 overflow-y-auto">
        {/* Gender Options Tab - Table with bulk selection */}
        <TabsContent value="genders" className="mt-6">
          <div className="space-y-4">
            {/* Unified Action Toolbar */}
            <div className="bg-slate-50/70 dark:bg-slate-900/30 border border-slate-200/80 dark:border-slate-800 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 shadow-sm">
              {/* Left: Search & Status Filter */}
              <div className="flex items-center gap-2.5 flex-1 min-w-[260px] max-w-md">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder={t("masterData.searchGenders", "Tìm kiếm giới tính...")}
                    value={genderSearch}
                    onChange={(e) => setGenderSearch(e.target.value)}
                    className="pl-9 h-9 text-xs sm:text-sm bg-white dark:bg-slate-950 rounded-lg border-border"
                  />
                </div>
                <Select
                  value={genderStatusFilter}
                  onValueChange={setGenderStatusFilter}
                >
                  <SelectTrigger className="w-36 h-9 text-xs rounded-lg bg-white dark:bg-slate-950 border-border">
                    <SelectValue placeholder="Trạng thái" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">
                      Tất cả ({filteredGenders.length})
                    </SelectItem>
                    <SelectItem value="active">
                      Hoạt động ({filteredGenders.filter((g) => g.is_active).length})
                    </SelectItem>
                    <SelectItem value="inactive">
                      Tạm dừng ({filteredGenders.filter((g) => !g.is_active).length})
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Right: Bulk Selection & Add Button */}
              <div className="flex items-center gap-2">
                {selectedGenders.size > 0 && (
                  <div className="flex items-center gap-1.5 bg-blue-50/80 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 px-2.5 py-1 rounded-lg">
                    <span className="text-xs font-semibold text-blue-700 dark:text-blue-300">
                      Đã chọn {selectedGenders.size}
                    </span>
                    <Button
                      onClick={async () => {
                        await handleGenderBulkEnable(
                          [...(selectedGenders || new Set())],
                          true,
                        );
                        setSelectedGenders(new Set());
                      }}
                      size="sm"
                      variant="outline"
                      className="h-7 px-2 text-xs rounded-md bg-white dark:bg-slate-900 border-blue-200"
                    >
                      <CheckCircle className="h-3.5 w-3.5 mr-1 text-emerald-600" />
                      Kích hoạt
                    </Button>
                    <Button
                      onClick={async () => {
                        await handleGenderBulkEnable(
                          [...(selectedGenders || new Set())],
                          false,
                        );
                        setSelectedGenders(new Set());
                      }}
                      size="sm"
                      variant="outline"
                      className="h-7 px-2 text-xs rounded-md bg-white dark:bg-slate-900 border-blue-200"
                    >
                      <XCircle className="h-3.5 w-3.5 mr-1 text-amber-600" />
                      Tạm dừng
                    </Button>
                    {can.deleteMasterData() && (
                      <Button
                        onClick={async () => {
                          await handleGenderBulkDelete([
                            ...(selectedGenders || new Set()),
                          ]);
                          setSelectedGenders(new Set());
                        }}
                        size="sm"
                        variant="destructive"
                        className="h-7 px-2 text-xs rounded-md"
                      >
                        <Trash2 className="h-3.5 w-3.5 mr-1" />
                        Xóa
                      </Button>
                    )}
                  </div>
                )}

                {can.addMasterData() && (
                  <Button
                    onClick={handleGenderAdd}
                    className="h-9 gap-1.5 text-xs font-semibold rounded-lg shadow-sm"
                  >
                    <Plus className="h-4 w-4" />
                    Thêm giới tính
                  </Button>
                )}
              </div>
            </div>

            {/* Table */}
            <div className="bg-white dark:bg-slate-950 border border-border rounded-xl overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50/80 dark:bg-slate-900/50">
                      <TableHead className="w-[50px] text-center">
                        <Checkbox
                          checked={
                            paginatedGenderOptions.items.length > 0 &&
                            paginatedGenderOptions.items
                              .filter((g) => g.id !== undefined)
                              .every((g) => selectedGenders.has(g.id!))
                          }
                          onCheckedChange={(checked) => {
                            const allIds = paginatedGenderOptions.items
                              .filter((g) => g.id !== undefined)
                              .map((g) => g.id as string | number);
                            if (checked) {
                              setSelectedGenders(
                                new Set([
                                  ...(selectedGenders || new Set()),
                                  ...allIds,
                                ]),
                              );
                            } else {
                              setSelectedGenders((prev) => {
                                const s = new Set(prev);
                                allIds.forEach((id) => s.delete(id));
                                return s;
                              });
                            }
                          }}
                          aria-label="Select all genders"
                        />
                      </TableHead>
                      <TableHead className="w-[55px] text-center font-mono text-xs font-semibold uppercase text-muted-foreground">
                        STT
                      </TableHead>
                      <TableHead className="font-semibold text-xs uppercase text-muted-foreground">
                        Mã
                      </TableHead>
                      <TableHead className="font-semibold text-xs uppercase text-muted-foreground">
                        Tên giới tính
                      </TableHead>
                      <TableHead className="text-center font-semibold text-xs uppercase text-muted-foreground">
                        Thứ tự
                      </TableHead>
                      <TableHead className="text-center font-semibold text-xs uppercase text-muted-foreground">
                        Trạng thái
                      </TableHead>
                      <TableHead className="w-[100px] text-right font-semibold text-xs uppercase text-muted-foreground">
                        Thao tác
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(paginatedGenderOptions.items || []).length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={7}
                          className="text-center py-8 text-muted-foreground"
                        >
                          Không tìm thấy dữ liệu giới tính nào
                        </TableCell>
                      </TableRow>
                    ) : (
                      paginatedGenderOptions.items.map((gender, idx) => (
                        <TableRow
                          key={gender.id}
                          className="hover:bg-slate-50/80 dark:hover:bg-slate-900/40 transition-colors"
                        >
                          <TableCell className="text-center">
                            <Checkbox
                              checked={
                                gender.id !== undefined &&
                                selectedGenders.has(gender.id)
                              }
                              onCheckedChange={() => {
                                if (gender.id === undefined) return;
                                setSelectedGenders((prev) => {
                                  const s = new Set(prev);
                                  if (s.has(gender.id!)) s.delete(gender.id!);
                                  else s.add(gender.id!);
                                  return s;
                                });
                              }}
                              aria-label={`Select ${gender.label}`}
                            />
                          </TableCell>
                          <TableCell className="text-center font-mono text-xs text-muted-foreground">
                            {((genderPage - 1) * itemsPerPage) + idx + 1}
                          </TableCell>
                          <TableCell className="font-mono text-xs text-slate-600 dark:text-slate-400">
                            {gender.code}
                          </TableCell>
                          <TableCell className="font-medium text-slate-900 dark:text-slate-100">
                            {gender.label}
                          </TableCell>
                          <TableCell className="text-center font-mono text-xs text-slate-600 dark:text-slate-400">
                            {gender.sort_order ?? "—"}
                          </TableCell>
                          <TableCell className="text-center">
                            <Badge
                              variant="outline"
                              className={
                                gender.is_active
                                  ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800"
                                  : "bg-slate-100 dark:bg-slate-800 text-slate-500 border-slate-200"
                              }
                            >
                              {gender.is_active ? "Hoạt động" : "Tạm dừng"}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              {can.editMasterData() && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleGenderEdit(gender)}
                                  className="h-8 w-8 p-0 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"
                                  title="Chỉnh sửa"
                                >
                                  <Edit className="h-3.5 w-3.5" />
                                </Button>
                              )}
                              {can.deleteMasterData() && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleGenderDelete(gender)}
                                  className="h-8 w-8 p-0 rounded-lg hover:bg-red-50 text-red-600 dark:hover:bg-red-950/40"
                                  title="Xóa"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>

            {/* Pagination Controls */}
            <PaginationControls
              currentPage={genderPage}
              totalPages={paginatedGenderOptions.totalPages}
              onPageChange={setGenderPage}
              totalItems={paginatedGenderOptions.totalItems}
              itemsPerPage={itemsPerPage}
              label="gender options"
            />
          </div>
        </TabsContent>

        {/* Positions Management Tab */}
        <TabsContent value="positions" className="mt-6">
          <SimplePositionsManagement />
        </TabsContent>

        {/* Warehouse Management Tab */}
        <TabsContent value="warehouses" className="mt-6">
          <WarehouseManagement isEmbedded={true} />
        </TabsContent>

        {/* Location Options Tab - Table with bulk selection */}
        <TabsContent value="locations" className="mt-6">
          <div className="space-y-4">
            {/* Header + Unified Action Toolbar */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold tracking-tight">Location Options</h3>
                <p className="text-xs text-muted-foreground">
                  Quản lý danh mục địa điểm làm việc / phỏng vấn
                </p>
              </div>
              <div className="flex items-center gap-2">
                {can.addMasterData() && (
                  <Button
                    size="sm"
                    onClick={() => {
                      setSelectedLocation(null);
                      setLocationFormData({
                        code: "",
                        label: "",
                        is_active: true,
                        sort_order: (locationOptions?.length || 0) + 1,
                      });
                      setIsLocationDialogOpen(true);
                    }}
                    className="h-8 gap-1.5 text-xs font-medium"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Thêm địa điểm
                  </Button>
                )}
              </div>
            </div>

            {/* Single-row Filter & Actions Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-slate-50/70 dark:bg-slate-900/40 border border-slate-200/80 dark:border-slate-800 rounded-xl">
              <div className="flex flex-wrap items-center gap-2 flex-1">
                <div className="relative w-full max-w-xs">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                  <Input
                    placeholder="Tìm kiếm địa điểm..."
                    value={locationSearch}
                    onChange={(e) => setLocationSearch(e.target.value)}
                    className="h-8 pl-8 text-xs bg-white dark:bg-slate-950"
                  />
                </div>
                <Select
                  value={locationStatusFilter}
                  onValueChange={setLocationStatusFilter}
                >
                  <SelectTrigger className="h-8 w-36 text-xs bg-white dark:bg-slate-950">
                    <SelectValue placeholder="Trạng thái" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all" className="text-xs">
                      Tất cả ({filteredLocations.length})
                    </SelectItem>
                    <SelectItem value="active" className="text-xs">
                      Đang dùng ({filteredLocations.filter((l) => l.is_active).length})
                    </SelectItem>
                    <SelectItem value="inactive" className="text-xs">
                      Ngừng dùng ({filteredLocations.filter((l) => !l.is_active).length})
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Bulk Actions */}
              {selectedLocations.size > 0 && (
                <div className="flex items-center gap-1.5 bg-blue-50/80 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 px-2.5 py-1 rounded-lg">
                  <span className="text-[11px] font-medium text-blue-700 dark:text-blue-300">
                    Đã chọn: {selectedLocations.size}
                  </span>
                  <div className="h-3.5 w-[1px] bg-blue-200 dark:bg-blue-800 mx-1" />
                  <Button
                    onClick={async () => {
                      await handleLocationBulkEnable(
                        [...(selectedLocations || new Set())],
                        true,
                      );
                      setSelectedLocations(new Set());
                    }}
                    variant="ghost"
                    size="sm"
                    className="h-6 px-2 text-[11px] text-blue-700 hover:bg-blue-100 dark:text-blue-300 dark:hover:bg-blue-900/50"
                  >
                    Bật
                  </Button>
                  <Button
                    onClick={async () => {
                      await handleLocationBulkEnable(
                        [...(selectedLocations || new Set())],
                        false,
                      );
                      setSelectedLocations(new Set());
                    }}
                    variant="ghost"
                    size="sm"
                    className="h-6 px-2 text-[11px] text-slate-600 hover:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    Tắt
                  </Button>
                  {can.deleteMasterData() && (
                    <Button
                      onClick={async () => {
                        await handleLocationBulkDelete([
                          ...(selectedLocations || new Set()),
                        ]);
                        setSelectedLocations(new Set());
                      }}
                      variant="ghost"
                      size="sm"
                      className="h-6 px-2 text-[11px] text-red-600 hover:bg-red-100 dark:text-red-400 dark:hover:bg-red-950/50"
                    >
                      <Trash2 className="h-3 w-3 mr-1" />
                      Xóa
                    </Button>
                  )}
                </div>
              )}
            </div>

            <div className="overflow-x-auto rounded-lg border border-slate-200/80 dark:border-slate-800">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50/60 dark:bg-slate-900/60">
                    <TableHead className="w-10">
                      {(() => {
                        const selectableItems =
                          paginatedLocationOptions.items.filter(
                            (l) => l.id !== undefined,
                          );
                        const selectableIds = selectableItems.map(
                          (l) => l.id as string | number,
                        );
                        const allSelected =
                          selectableItems.length > 0 &&
                          selectableItems.every((l) =>
                            selectedLocations.has(l.id!),
                          );

                        return (
                          <Checkbox
                            checked={allSelected}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                setSelectedLocations(
                                  new Set([
                                    ...(selectedLocations || new Set()),
                                    ...selectableIds,
                                  ]),
                                );
                              } else {
                                setSelectedLocations((prev) => {
                                  const newSet = new Set(prev);
                                  selectableIds.forEach((id) =>
                                    newSet.delete(id),
                                  );
                                  return newSet;
                                });
                              }
                            }}
                            aria-label="Chọn tất cả địa điểm"
                          />
                        );
                      })()}
                    </TableHead>
                    <TableHead className="w-[55px] text-center font-medium">STT</TableHead>
                    <TableHead>Mã</TableHead>
                    <TableHead>Tên địa điểm</TableHead>
                    <TableHead className="w-20 text-center">Thứ tự</TableHead>
                    <TableHead className="w-28 text-center">Trạng thái</TableHead>
                    <TableHead className="w-24 text-right">Thao tác</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedLocationOptions.items.map((loc, idx) => (
                    <TableRow key={loc.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/50">
                      <TableCell>
                        <Checkbox
                          checked={
                            loc.id !== undefined &&
                            selectedLocations.has(loc.id)
                          }
                          onCheckedChange={(checked) => {
                            if (loc.id === undefined) return;

                            setSelectedLocations((prev) => {
                              const newSet = new Set(prev);
                              if (checked) {
                                newSet.add(loc.id!);
                              } else {
                                newSet.delete(loc.id!);
                              }
                              return newSet;
                            });
                          }}
                          aria-label={`Select ${loc.label}`}
                        />
                      </TableCell>
                      <TableCell className="text-center font-mono text-xs text-muted-foreground">
                        {((locationPage - 1) * itemsPerPage) + idx + 1}
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {loc.code}
                      </TableCell>
                      <TableCell className="font-medium text-xs">{loc.label}</TableCell>
                      <TableCell className="text-center text-xs">{loc.sort_order}</TableCell>
                      <TableCell className="text-center">
                        <Badge
                          variant={loc.is_active ? "default" : "secondary"}
                          className="text-[10px] font-normal"
                        >
                          {loc.is_active ? "Đang dùng" : "Ngừng dùng"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          {can.editMasterData() && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setSelectedLocation(loc);
                                setLocationFormData({
                                  code: loc.code,
                                  label: loc.label,
                                  is_active: loc.is_active,
                                  sort_order: loc.sort_order,
                                });
                                setIsLocationDialogOpen(true);
                              }}
                              className="h-8 w-8 p-0"
                              aria-label="Sửa địa điểm"
                            >
                              <Edit className="h-3.5 w-3.5 text-slate-600 dark:text-slate-300" />
                            </Button>
                          )}
                          {can.deleteMasterData() && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={async () => {
                                const { error } = await supabase
                                  .from("location_options")
                                  .delete()
                                  .eq("id", loc.id);
                                if (error) throw error;
                                await fetchLocationOptions();
                              }}
                              className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/40"
                              aria-label="Xóa địa điểm"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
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
                <div className="text-sm text-muted-foreground">
                  Showing {(locationPage - 1) * itemsPerPage + 1}-
                  {Math.min(
                    locationPage * itemsPerPage,
                    paginatedLocationOptions.totalItems,
                  )}{" "}
                  of {paginatedLocationOptions.totalItems} items
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setLocationPage((p) => Math.max(1, p - 1))}
                    disabled={locationPage === 1}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setLocationPage((p) =>
                        Math.min(p + 1, paginatedLocationOptions.totalPages),
                      )
                    }
                    disabled={
                      locationPage === paginatedLocationOptions.totalPages
                    }
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </div>
        </TabsContent>

        {/* Sources Tab */}
        <TabsContent value="sources" className="mt-6">
          <div className="space-y-4">
            {/* Unified Action Toolbar */}
            <div className="bg-slate-50/70 dark:bg-slate-900/30 border border-slate-200/80 dark:border-slate-800 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 shadow-sm">
              {/* Left: Search & Status Filter */}
              <div className="flex items-center gap-2.5 flex-1 min-w-[260px] max-w-md">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder={t("masterData.searchSources", "Tìm kiếm nguồn ứng viên...")}
                    value={sourceSearch}
                    onChange={(e) => setSourceSearch(e.target.value)}
                    className="pl-9 h-9 text-xs sm:text-sm bg-white dark:bg-slate-950 rounded-lg border-border"
                  />
                </div>
                <Select
                  value={sourceStatusFilter}
                  onValueChange={setSourceStatusFilter}
                >
                  <SelectTrigger className="w-36 h-9 text-xs rounded-lg bg-white dark:bg-slate-950 border-border">
                    <SelectValue placeholder="Trạng thái" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">
                      Tất cả ({filteredSources.length})
                    </SelectItem>
                    <SelectItem value="active">
                      Hoạt động ({filteredSources.filter((s) => s.is_active).length})
                    </SelectItem>
                    <SelectItem value="inactive">
                      Tạm dừng ({filteredSources.filter((s) => !s.is_active).length})
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Right: Bulk Selection & Add Button */}
              <div className="flex items-center gap-2">
                {selectedSources.size > 0 && (
                  <div className="flex items-center gap-1.5 bg-blue-50/80 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 px-2.5 py-1 rounded-lg">
                    <span className="text-xs font-semibold text-blue-700 dark:text-blue-300">
                      Đã chọn {selectedSources.size}
                    </span>
                    <Button
                      onClick={() =>
                        handleSourceBulkEnable(Array.from(selectedSources), true)
                      }
                      size="sm"
                      variant="outline"
                      className="h-7 px-2 text-xs rounded-md bg-white dark:bg-slate-900 border-blue-200"
                    >
                      <CheckCircle className="h-3.5 w-3.5 mr-1 text-emerald-600" />
                      Kích hoạt
                    </Button>
                    <Button
                      onClick={() =>
                        handleSourceBulkEnable(Array.from(selectedSources), false)
                      }
                      size="sm"
                      variant="outline"
                      className="h-7 px-2 text-xs rounded-md bg-white dark:bg-slate-900 border-blue-200"
                    >
                      <XCircle className="h-3.5 w-3.5 mr-1 text-amber-600" />
                      Tạm dừng
                    </Button>
                    {can.deleteMasterData() && (
                      <Button
                        onClick={() =>
                          handleSourceBulkDelete(Array.from(selectedSources))
                        }
                        size="sm"
                        variant="destructive"
                        className="h-7 px-2 text-xs rounded-md"
                      >
                        <Trash2 className="h-3.5 w-3.5 mr-1" />
                        Xóa
                      </Button>
                    )}
                  </div>
                )}

                {can.addMasterData() && (
                  <Button
                    onClick={handleSourceAdd}
                    className="h-9 gap-1.5 text-xs font-semibold rounded-lg shadow-sm"
                  >
                    <Plus className="h-4 w-4" />
                    Thêm nguồn
                  </Button>
                )}
              </div>
            </div>

            {/* Sources Table */}
            <div className="bg-white dark:bg-slate-950 border border-border rounded-xl overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50/80 dark:bg-slate-900/50">
                      <TableHead className="w-[50px] text-center">
                        <Checkbox
                          checked={
                            filteredSources.length > 0 &&
                            selectedSources.size === filteredSources.length
                          }
                          onCheckedChange={(checked) => {
                            if (checked) {
                              setSelectedSources(
                                new Set(filteredSources.map((s) => s.id)),
                              );
                            } else {
                              setSelectedSources(new Set());
                            }
                          }}
                          aria-label="Select all sources"
                        />
                      </TableHead>
                      <TableHead className="w-[55px] text-center font-mono text-xs font-semibold uppercase text-muted-foreground">
                        STT
                      </TableHead>
                      <TableHead className="font-semibold text-xs uppercase text-muted-foreground">
                        Tên nguồn ứng viên
                      </TableHead>
                      <TableHead className="font-semibold text-xs uppercase text-muted-foreground">
                        Mã nguồn
                      </TableHead>
                      <TableHead className="text-center font-semibold text-xs uppercase text-muted-foreground">
                        Trạng thái
                      </TableHead>
                      <TableHead className="text-center font-semibold text-xs uppercase text-muted-foreground">
                        Thứ tự
                      </TableHead>
                      <TableHead className="w-[100px] text-right font-semibold text-xs uppercase text-muted-foreground">
                        Thao tác
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-8">
                          <div className="flex justify-center">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : (paginatedSources.items || []).length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={7}
                          className="text-center py-8 text-muted-foreground"
                        >
                          Không tìm thấy nguồn ứng viên nào
                        </TableCell>
                      </TableRow>
                    ) : (
                      (paginatedSources.items || []).map((source, idx) => (
                        <TableRow
                          key={source.id}
                          className="hover:bg-slate-50/80 dark:hover:bg-slate-900/40 transition-colors"
                        >
                          <TableCell className="text-center">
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
                              aria-label={`Chọn ${source.label}`}
                            />
                          </TableCell>
                          <TableCell className="text-center font-mono text-xs text-muted-foreground">
                            {((sourcePage - 1) * itemsPerPage) + idx + 1}
                          </TableCell>
                          <TableCell className="font-medium text-slate-900 dark:text-slate-100">
                            {source.label}
                          </TableCell>
                          <TableCell className="font-mono text-xs text-slate-600 dark:text-slate-400">
                            {source.code || "—"}
                          </TableCell>
                          <TableCell className="text-center">
                            <Badge
                              variant="outline"
                              className={
                                source.is_active
                                  ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800"
                                  : "bg-slate-100 dark:bg-slate-800 text-slate-500 border-slate-200"
                              }
                            >
                              {source.is_active ? "Hoạt động" : "Tạm dừng"}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-center font-mono text-xs text-slate-600 dark:text-slate-400">
                            {source.sort_order || "—"}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              {can.editMasterData() && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleSourceEdit(source)}
                                  className="h-8 w-8 p-0 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"
                                  title="Chỉnh sửa"
                                >
                                  <Edit className="h-3.5 w-3.5" />
                                </Button>
                              )}
                              {can.deleteMasterData() && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleSourceDelete(source)}
                                  className="h-8 w-8 p-0 rounded-lg hover:bg-red-50 text-red-600 dark:hover:bg-red-950/40"
                                  title="Xóa"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>

            {/* Pagination */}
            <PaginationControls
              currentPage={sourcePage}
              totalPages={Math.ceil(filteredSources.length / itemsPerPage)}
              onPageChange={setSourcePage}
              totalItems={filteredSources.length}
              itemsPerPage={itemsPerPage}
              label="nguồn"
            />
          </div>
        </TabsContent>

        {/* Departments Tab - Table with bulk selection */}
        <TabsContent value="departments" className="mt-6">
          <div className="space-y-4">
            {/* Unified Action Toolbar */}
            <div className="bg-slate-50/70 dark:bg-slate-900/30 border border-slate-200/80 dark:border-slate-800 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 shadow-sm">
              {/* Left: Search & Status Filter */}
              <div className="flex items-center gap-2.5 flex-1 min-w-[260px] max-w-md">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder={t("masterData.searchDepartments", "Tìm kiếm phòng ban...")}
                    value={departmentSearch}
                    onChange={(e) => setDepartmentSearch(e.target.value)}
                    className="pl-9 h-9 text-xs sm:text-sm bg-white dark:bg-slate-950 rounded-lg border-border"
                  />
                </div>
                <Select
                  value={departmentStatusFilter}
                  onValueChange={setDepartmentStatusFilter}
                >
                  <SelectTrigger className="w-36 h-9 text-xs rounded-lg bg-white dark:bg-slate-950 border-border">
                    <SelectValue placeholder="Trạng thái" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">
                      Tất cả ({filteredDepartments.length})
                    </SelectItem>
                    <SelectItem value="active">
                      Hoạt động ({filteredDepartments.filter((d) => d.is_active).length})
                    </SelectItem>
                    <SelectItem value="inactive">
                      Tạm dừng ({filteredDepartments.filter((d) => !d.is_active).length})
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Right: Bulk Selection & Add Button */}
              <div className="flex items-center gap-2">
                {selectedDepartments.size > 0 && (
                  <div className="flex items-center gap-1.5 bg-blue-50/80 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 px-2.5 py-1 rounded-lg">
                    <span className="text-xs font-semibold text-blue-700 dark:text-blue-300">
                      Đã chọn {selectedDepartments.size}
                    </span>
                    <Button
                      onClick={async () => {
                        await handleDepartmentBulkEnable(
                          [...(selectedDepartments || new Set())],
                          true,
                        );
                        setSelectedDepartments(new Set());
                      }}
                      size="sm"
                      variant="outline"
                      className="h-7 px-2 text-xs rounded-md bg-white dark:bg-slate-900 border-blue-200"
                    >
                      <CheckCircle className="h-3.5 w-3.5 mr-1 text-emerald-600" />
                      Kích hoạt
                    </Button>
                    <Button
                      onClick={async () => {
                        await handleDepartmentBulkEnable(
                          [...(selectedDepartments || new Set())],
                          false,
                        );
                        setSelectedDepartments(new Set());
                      }}
                      size="sm"
                      variant="outline"
                      className="h-7 px-2 text-xs rounded-md bg-white dark:bg-slate-900 border-blue-200"
                    >
                      <XCircle className="h-3.5 w-3.5 mr-1 text-amber-600" />
                      Tạm dừng
                    </Button>
                    {can.deleteMasterData() && (
                      <Button
                        onClick={async () => {
                          await handleDepartmentBulkDelete([
                            ...(selectedDepartments || new Set()),
                          ]);
                          setSelectedDepartments(new Set());
                        }}
                        size="sm"
                        variant="destructive"
                        className="h-7 px-2 text-xs rounded-md"
                      >
                        <Trash2 className="h-3.5 w-3.5 mr-1" />
                        Xóa
                      </Button>
                    )}
                  </div>
                )}

                {can.addMasterData() && (
                  <Button
                    onClick={handleDepartmentAdd}
                    className="h-9 gap-1.5 text-xs font-semibold rounded-lg shadow-sm"
                  >
                    <Plus className="h-4 w-4" />
                    Thêm phòng ban
                  </Button>
                )}
              </div>
            </div>

            {/* Departments Table */}
            <div className="bg-white dark:bg-slate-950 border border-border rounded-xl overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50/80 dark:bg-slate-900/50">
                      <TableHead className="w-[50px] text-center">
                        <Checkbox
                          checked={
                            paginatedDepartments.items.length > 0 &&
                            paginatedDepartments.items
                              .filter((d) => d.id !== undefined)
                              .every((d) => selectedDepartments.has(d.id!))
                          }
                          onCheckedChange={(checked) => {
                            const allIds = paginatedDepartments.items
                              .filter((d) => d.id !== undefined)
                              .map((d) => d.id as string | number);
                            if (checked)
                              setSelectedDepartments(
                                new Set([
                                  ...(selectedDepartments || new Set()),
                                  ...allIds,
                                ]),
                              );
                            else
                              setSelectedDepartments((prev) => {
                                const s = new Set(prev);
                                allIds.forEach((id) => s.delete(id));
                                return s;
                              });
                          }}
                          aria-label="Select all departments"
                        />
                      </TableHead>
                      <TableHead className="w-[55px] text-center font-mono text-xs font-semibold uppercase text-muted-foreground">
                        STT
                      </TableHead>
                      <TableHead className="font-semibold text-xs uppercase text-muted-foreground">
                        Mã phòng ban
                      </TableHead>
                      <TableHead className="font-semibold text-xs uppercase text-muted-foreground">
                        Tên phòng ban
                      </TableHead>
                      <TableHead className="font-semibold text-xs uppercase text-muted-foreground">
                        Công ty
                      </TableHead>
                      <TableHead className="text-center font-semibold text-xs uppercase text-muted-foreground">
                        Thứ tự
                      </TableHead>
                      <TableHead className="text-center font-semibold text-xs uppercase text-muted-foreground">
                        Trạng thái
                      </TableHead>
                      <TableHead className="w-[100px] text-right font-semibold text-xs uppercase text-muted-foreground">
                        Thao tác
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(paginatedDepartments.items || []).length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={8}
                          className="text-center py-8 text-muted-foreground"
                        >
                          Không tìm thấy phòng ban nào
                        </TableCell>
                      </TableRow>
                    ) : (
                      (paginatedDepartments.items || []).map((dept, idx) => (
                        <TableRow
                          key={dept.id}
                          className="hover:bg-slate-50/80 dark:hover:bg-slate-900/40 transition-colors"
                        >
                          <TableCell className="text-center">
                            <Checkbox
                              checked={
                                dept.id !== undefined &&
                                selectedDepartments.has(dept.id)
                              }
                              onCheckedChange={() => {
                                if (dept.id === undefined) return;
                                setSelectedDepartments((prev) => {
                                  const s = new Set(prev);
                                  if (s.has(dept.id!)) s.delete(dept.id!);
                                  else s.add(dept.id!);
                                  return s;
                                });
                              }}
                              aria-label={`Select ${dept.name}`}
                            />
                          </TableCell>
                          <TableCell className="text-center font-mono text-xs text-muted-foreground">
                            {((departmentPage - 1) * itemsPerPage) + idx + 1}
                          </TableCell>
                          <TableCell className="font-mono text-xs text-slate-600 dark:text-slate-400">
                            {dept.code}
                          </TableCell>
                          <TableCell className="font-medium text-slate-900 dark:text-slate-100">
                            {dept.name}
                          </TableCell>
                          <TableCell className="text-slate-600 dark:text-slate-400 text-sm">
                            {dept.company_info?.company_name || "—"}
                          </TableCell>
                          <TableCell className="text-center font-mono text-xs text-slate-600 dark:text-slate-400">
                            {dept.sort_order ?? "—"}
                          </TableCell>
                          <TableCell className="text-center">
                            <Badge
                              variant="outline"
                              className={
                                dept.is_active
                                  ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800"
                                  : "bg-slate-100 dark:bg-slate-800 text-slate-500 border-slate-200"
                              }
                            >
                              {dept.is_active ? "Hoạt động" : "Tạm dừng"}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              {can.editMasterData() && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleDepartmentEdit(dept)}
                                  className="h-8 w-8 p-0 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"
                                  title="Chỉnh sửa"
                                >
                                  <Edit className="h-3.5 w-3.5" />
                                </Button>
                              )}
                              {can.deleteMasterData() && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleDepartmentDelete(dept)}
                                  className="h-8 w-8 p-0 rounded-lg hover:bg-red-50 text-red-600 dark:hover:bg-red-950/40"
                                  title="Xóa"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>

            {paginatedDepartments.totalPages > 1 && (
              <div className="flex items-center justify-between mt-4">
                <div className="text-sm text-muted-foreground">
                  Showing {(departmentPage - 1) * itemsPerPage + 1}-
                  {Math.min(
                    departmentPage * itemsPerPage,
                    paginatedDepartments.totalItems,
                  )}{" "}
                  of {paginatedDepartments.totalItems} items
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setDepartmentPage((p) => Math.max(1, p - 1))}
                    disabled={departmentPage === 1}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setDepartmentPage((p) =>
                        Math.min(p + 1, paginatedDepartments.totalPages),
                      )
                    }
                    disabled={
                      departmentPage === paginatedDepartments.totalPages
                    }
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </div>
        </TabsContent>

        {/* Interviewers Tab - Table with bulk selection */}
        <TabsContent value="interviewers" className="space-y-4">
          <div className="space-y-4">
            {/* Header + Actions */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold tracking-tight">Manage Interviewers</h3>
                <p className="text-xs text-muted-foreground">
                  Danh sách người phỏng vấn & liên hệ công ty từ danh mục nhân sự
                </p>
              </div>
              <div className="flex items-center gap-2">
                <CreateInterviewerFromEmployeeDialog
                  onInterviewerCreated={fetchCompanyContacts}
                />
                {can.addMasterData() && (
                  <Button onClick={handleContactAdd} size="sm" className="h-8 gap-1.5 text-xs font-medium">
                    <Plus className="h-3.5 w-3.5" />
                    Thêm người liên hệ
                  </Button>
                )}
              </div>
            </div>

            {/* Single-row Filter & Actions Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-slate-50/70 dark:bg-slate-900/40 border border-slate-200/80 dark:border-slate-800 rounded-xl">
              <div className="flex flex-wrap items-center gap-2 flex-1">
                <div className="relative w-full max-w-xs">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                  <Input
                    placeholder="Tìm kiếm người phỏng vấn..."
                    value={interviewerSearch}
                    onChange={(e) => setInterviewerSearch(e.target.value)}
                    className="h-8 pl-8 text-xs bg-white dark:bg-slate-950"
                  />
                </div>
                <Select
                  value={interviewerStatusFilter}
                  onValueChange={setInterviewerStatusFilter}
                >
                  <SelectTrigger className="h-8 w-36 text-xs bg-white dark:bg-slate-950">
                    <SelectValue placeholder="Trạng thái" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all" className="text-xs">
                      Tất cả ({filteredInterviewers.length})
                    </SelectItem>
                    <SelectItem value="active" className="text-xs">
                      Đang dùng ({filteredInterviewers.filter((i) => i.is_active).length})
                    </SelectItem>
                    <SelectItem value="inactive" className="text-xs">
                      Ngừng dùng ({filteredInterviewers.filter((i) => !i.is_active).length})
                    </SelectItem>
                  </SelectContent>
                </Select>
                <Select
                  value={interviewerDepartmentFilter}
                  onValueChange={setInterviewerDepartmentFilter}
                >
                  <SelectTrigger className="h-8 w-44 text-xs bg-white dark:bg-slate-950">
                    <SelectValue placeholder="Phòng ban" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all" className="text-xs">Tất cả phòng ban</SelectItem>
                    {departments.map((dept) => (
                      <SelectItem key={dept.id} value={dept.id.toString()} className="text-xs">
                        {dept.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Bulk Actions */}
              {selectedInterviewers.size > 0 && (
                <div className="flex items-center gap-1.5 bg-blue-50/80 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 px-2.5 py-1 rounded-lg">
                  <span className="text-[11px] font-medium text-blue-700 dark:text-blue-300">
                    Đã chọn: {selectedInterviewers.size}
                  </span>
                  <div className="h-3.5 w-[1px] bg-blue-200 dark:bg-blue-800 mx-1" />
                  <Button
                    onClick={async () => {
                      await handleInterviewerBulkSync([
                        ...(selectedInterviewers || new Set()),
                      ]);
                      setSelectedInterviewers(new Set());
                    }}
                    variant="ghost"
                    size="sm"
                    className="h-6 px-2 text-[11px] text-primary hover:bg-primary/10"
                  >
                    <RefreshCw className="h-3 w-3 mr-1" />
                    Đồng bộ
                  </Button>
                  <Button
                    onClick={async () => {
                      await handleInterviewerBulkEnable(
                        [...(selectedInterviewers || new Set())],
                        true,
                      );
                      setSelectedInterviewers(new Set());
                    }}
                    variant="ghost"
                    size="sm"
                    className="h-6 px-2 text-[11px] text-blue-700 hover:bg-blue-100 dark:text-blue-300 dark:hover:bg-blue-900/50"
                  >
                    Bật
                  </Button>
                  <Button
                    onClick={async () => {
                      await handleInterviewerBulkEnable(
                        [...(selectedInterviewers || new Set())],
                        false,
                      );
                      setSelectedInterviewers(new Set());
                    }}
                    variant="ghost"
                    size="sm"
                    className="h-6 px-2 text-[11px] text-slate-600 hover:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    Tắt
                  </Button>
                  {can.deleteMasterData() && (
                    <Button
                      onClick={async () => {
                        await handleInterviewerBulkDelete([
                          ...(selectedInterviewers || new Set()),
                        ]);
                        setSelectedInterviewers(new Set());
                      }}
                      variant="ghost"
                      size="sm"
                      className="h-6 px-2 text-[11px] text-red-600 hover:bg-red-100 dark:text-red-400 dark:hover:bg-red-950/50"
                    >
                      <Trash2 className="h-3 w-3 mr-1" />
                      Xóa
                    </Button>
                  )}
                </div>
              )}
            </div>

            <div className="overflow-x-auto rounded-lg border border-slate-200/80 dark:border-slate-800">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50/60 dark:bg-slate-900/60">
                    <TableHead className="w-10">
                      <Checkbox
                        checked={
                          paginatedInterviewers.items.length > 0 &&
                          paginatedInterviewers.items
                            .filter((i) => i.id !== undefined)
                            .every((i) => selectedInterviewers.has(i.id!))
                        }
                        onCheckedChange={(checked) => {
                          const allIds = paginatedInterviewers.items
                            .filter((i) => i.id !== undefined)
                            .map((i) => i.id as string | number);
                          if (checked)
                            setSelectedInterviewers(
                              new Set([
                                ...(selectedInterviewers || new Set()),
                                ...allIds,
                              ]),
                            );
                          else
                            setSelectedInterviewers((prev) => {
                              const s = new Set(prev);
                              allIds.forEach((id) => s.delete(id));
                              return s;
                            });
                        }}
                        aria-label="Chọn tất cả người phỏng vấn"
                      />
                    </TableHead>
                    <TableHead className="w-[55px] text-center font-medium">STT</TableHead>
                    <TableHead>Mã NV</TableHead>
                    <TableHead>Họ và tên</TableHead>
                    <TableHead>Phòng ban</TableHead>
                    <TableHead className="w-28 text-center">Trạng thái</TableHead>
                    <TableHead className="w-24 text-right">Thao tác</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(paginatedInterviewers.items || []).map((iv, idx) => (
                    <TableRow key={iv.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/50">
                      <TableCell>
                        <Checkbox
                          checked={
                            iv.id !== undefined &&
                            selectedInterviewers.has(iv.id)
                          }
                          onCheckedChange={() => {
                            if (iv.id === undefined) return;
                            setSelectedInterviewers((prev) => {
                              const s = new Set(prev);
                              if (s.has(iv.id!)) s.delete(iv.id!);
                              else s.add(iv.id!);
                              return s;
                            });
                          }}
                          aria-label={`Select ${iv.full_name || iv.name}`}
                        />
                      </TableCell>
                      <TableCell className="text-center font-mono text-xs text-muted-foreground">
                        {((interviewerPage - 1) * itemsPerPage) + idx + 1}
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {iv.employee_code || "—"}
                      </TableCell>
                      <TableCell className="font-medium text-xs">
                        {iv.full_name || iv.name || "Chưa có tên"}
                      </TableCell>
                      <TableCell className="text-xs">
                        {iv.department_name || iv.department || "—"}
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge
                          variant={iv.is_active ? "default" : "secondary"}
                          className="text-[10px] font-normal"
                        >
                          {iv.is_active ? "Đang dùng" : "Ngừng dùng"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          {can.editMasterData() && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleContactEdit(iv)}
                              className="h-8 w-8 p-0"
                              aria-label="Sửa người liên hệ"
                            >
                              <Edit className="h-3.5 w-3.5 text-slate-600 dark:text-slate-300" />
                            </Button>
                          )}
                          {can.deleteMasterData() && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={async () => {
                                const { error } = await supabase
                                  .from("company_contacts")
                                  .delete()
                                  .eq("id", iv.id);
                                if (error) throw error;
                                await fetchCompanyContacts();
                              }}
                              className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/40"
                              aria-label="Xóa người liên hệ"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* Pagination Controls */}
            <PaginationControls
              currentPage={interviewerPage}
              totalPages={paginatedInterviewers.totalPages}
              onPageChange={setInterviewerPage}
              totalItems={paginatedInterviewers.totalItems}
              itemsPerPage={itemsPerPage}
              label="interviewers"
            />
          </div>
        </TabsContent>

        {/* Company Info Tab */}
        <TabsContent value="company" className="mt-6">
          <Card>
            <CardContent className="p-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-semibold">Company Info</h3>
                      <Badge
                        variant="secondary"
                        className="bg-blue-50 text-blue-600 border-blue-100"
                      >
                        v2.1 (Branding Update)
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Manage business information for email templates
                    </p>
                  </div>
                  <div className="flex gap-2">
                    {can.addMasterData() && (
                      <div className="flex gap-2">
                        <Button
                          onClick={handleCompanyInfoAdd}
                          className="min-h-[40px] bg-indigo-600 hover:bg-indigo-700 shadow-md"
                        >
                          <Plus className="h-4 w-4 mr-2" />
                          Add New
                        </Button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Company Information Display - Professional Table View */}
                {companyInfo && companyInfo.length > 0 ? (
                  <div className="space-y-4">
                    <div className="rounded-md border border-gray-200 overflow-hidden shadow-sm">
                      <table className="w-full text-sm text-left">
                        <thead className="bg-gray-50 text-gray-700 uppercase text-[11px] font-bold border-b">
                          <tr>
                            <th className="px-4 py-3">Logo</th>
                            <th className="px-4 py-3">Code/Company</th>
                            <th className="px-4 py-3">
                              Form Template / Tax ID
                            </th>
                            <th className="px-4 py-3">Contact</th>
                            <th className="px-4 py-3">Default</th>
                            <th className="px-4 py-3 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 bg-white">
                          {paginatedCompanyInfo.items.map((company: any) => (
                            <tr
                              key={company.id}
                              className="hover:bg-gray-50/50 transition-colors"
                            >
                              <td className="px-4 py-3">
                                {company.company_logo_url ? (
                                  <div className="w-10 h-10 rounded border border-gray-100 bg-white p-1 flex items-center justify-center shrink-0">
                                    <img
                                      src={company.company_logo_url}
                                      alt="Logo"
                                      className="max-w-full max-h-full object-contain"
                                      onError={(e) => {
                                        e.currentTarget.onerror = null;
                                        e.currentTarget.style.display = "none";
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
                                <div className="font-semibold text-gray-900">
                                  {company.code && (
                                    <Badge
                                      variant="outline"
                                      className="mr-2 border-zinc-200"
                                    >
                                      {company.code}
                                    </Badge>
                                  )}
                                  {company.company_name}
                                </div>
                                <div
                                  className="text-[11px] text-gray-500 line-clamp-1 truncate max-w-[200px]"
                                  title={company.company_address}
                                >
                                  📍 {company.company_address || "N/A"}
                                </div>
                              </td>
                              <td className="px-4 py-3">
                                <div className="font-mono text-[11px] font-bold text-zinc-600 bg-zinc-50 px-2 py-0.5 rounded border border-zinc-100 flex items-center w-fit mb-1">
                                  <FileText className="w-3 h-3 mr-1" />
                                  {company.doc_prefix || "Chưa thiết lập"}
                                </div>
                                <div className="text-[11px] font-mono text-gray-400">
                                  MST: {company.company_tax_code || "-"}
                                </div>
                              </td>
                              <td className="px-4 py-3">
                                <div className="text-gray-700">
                                  {company.company_phone || "-"}
                                </div>
                                <div className="text-[11px] text-gray-500">
                                  {company.company_email || "-"}
                                </div>
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex items-center">
                                  {company.is_default ? (
                                    <Badge className="bg-green-100 text-green-700 hover:bg-green-100 border-green-200">
                                      Default
                                    </Badge>
                                  ) : (
                                    <Badge
                                      variant="outline"
                                      className="text-gray-400"
                                    >
                                      Standard
                                    </Badge>
                                  )}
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
                                      company_full_name:
                                        company.company_full_name,
                                      address: company.company_address,
                                      branch_address:
                                        company.company_branch_address,
                                      tax_code: company.company_tax_code,
                                      phone: company.company_phone,
                                      email: company.company_email,
                                      website: company.company_website,
                                      logo_url: company.company_logo_url,
                                      code: company.code,
                                      doc_prefix: company.doc_prefix,
                                      color_theme: company.color_theme,
                                      is_default: company.is_default,
                                      is_active: company.is_active,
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
                                  onClick={() =>
                                    handleCompanyInfoDelete(company)
                                  }
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Pagination Controls */}
                    <PaginationControls
                      currentPage={companyPage}
                      totalPages={paginatedCompanyInfo.totalPages}
                      onPageChange={setCompanyPage}
                      totalItems={paginatedCompanyInfo.totalItems}
                      itemsPerPage={itemsPerPage}
                      label="mục"
                    />
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <Building className="mx-auto h-16 w-16 text-gray-400 mb-4" />
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                      No company info found
                    </h3>
                    <p className="text-gray-600 mb-6">
                      Add company info to use in email templates and system
                    </p>
                    <div className="flex justify-center gap-4">
                      {can.addMasterData() && (
                        <Button
                          onClick={handleCompanyInfoAdd}
                          variant="default"
                          className="bg-indigo-600 hover:bg-indigo-700 shadow-md"
                          disabled={loading}
                        >
                          <Plus className="h-4 w-4 mr-2" />
                          Khởi tạo / Thêm thông tin công ty
                        </Button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Email Templates Tab */}
        <TabsContent value="emails" className="mt-6">
          <EmailTemplateManager />
        </TabsContent>

        {/* Event Types Management Tab */}
        <TabsContent value="event-types" className="mt-6">
          <SimpleEventTypesManagement />
        </TabsContent>

        {/* App Configuration Tab */}
        <TabsContent value="configs" className="mt-6">
          <EnhancedAppConfigManager />
        </TabsContent>

        {/* Master Data Dialogs */}

        {/* Gender Options Dialog */}
        <Dialog open={isGenderDialogOpen} onOpenChange={setIsGenderDialogOpen}>
          <DialogContent className="w-full max-w-[95vw] sm:max-w-md max-h-[90vh] overflow-y-auto rounded-xl p-6 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xl">
            <DialogHeader className="space-y-1.5 pb-2 border-b border-slate-100 dark:border-slate-800">
              <DialogTitle className="text-base font-semibold tracking-tight">
                {selectedGender
                  ? i18n.language === "vi"
                    ? "Chỉnh sửa tùy chọn giới tính"
                    : "Edit Gender Option"
                  : i18n.language === "vi"
                    ? "Thêm tùy chọn giới tính"
                    : "Add Gender Option"}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                {i18n.language === "vi"
                  ? "Nhập thông tin cho tùy chọn giới tính"
                  : "Enter information for gender option"}
              </DialogDescription>
            </DialogHeader>

            <div className="grid gap-3.5 py-4">
              <div className="grid gap-1.5">
                <Label htmlFor="gender-code" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  {i18n.language === "vi" ? "Mã giới tính *" : "Gender Code *"}
                </Label>
                <Input
                  id="gender-code"
                  value={genderFormData.code || ""}
                  onChange={(e) =>
                    setGenderFormData((prev) => ({
                      ...prev,
                      code: e.target.value,
                    }))
                  }
                  placeholder="male, female, other..."
                  className="h-9 text-xs rounded-lg bg-slate-50/50 dark:bg-slate-950/50 focus:bg-white dark:focus:bg-slate-950"
                />
              </div>

              <div className="grid gap-1.5">
                <Label htmlFor="gender-label" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  {i18n.language === "vi" ? "Tên hiển thị *" : "Display Name *"}
                </Label>
                <Input
                  id="gender-label"
                  value={genderFormData.label || ""}
                  onChange={(e) =>
                    setGenderFormData((prev) => ({
                      ...prev,
                      label: e.target.value,
                    }))
                  }
                  placeholder="Nam, Nữ, Khác..."
                  className="h-9 text-xs rounded-lg bg-slate-50/50 dark:bg-slate-950/50 focus:bg-white dark:focus:bg-slate-950"
                />
              </div>

              <div className="grid gap-1.5">
                <Label htmlFor="gender-sort" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  {i18n.language === "vi" ? "Thứ tự sắp xếp" : "Sort Order"}
                </Label>
                <Input
                  id="gender-sort"
                  type="number"
                  value={genderFormData.sort_order || ""}
                  onChange={(e) =>
                    setGenderFormData((prev) => ({
                      ...prev,
                      sort_order: parseInt(e.target.value) || 0,
                    }))
                  }
                  placeholder="1, 2, 3..."
                  className="h-9 text-xs rounded-lg bg-slate-50/50 dark:bg-slate-950/50 focus:bg-white dark:focus:bg-slate-950"
                />
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50/70 dark:bg-slate-950/50 border border-slate-100 dark:border-slate-800">
                <div>
                  <Label htmlFor="gender-active" className="text-xs font-medium cursor-pointer">
                    {i18n.language === "vi" ? "Trạng thái hoạt động" : "Active Status"}
                  </Label>
                  <p className="text-[11px] text-muted-foreground">
                    {genderFormData.is_active !== false
                      ? i18n.language === "vi" ? "Đang cho phép sử dụng" : "Currently enabled"
                      : i18n.language === "vi" ? "Đang tạm ngừng sử dụng" : "Currently disabled"}
                  </p>
                </div>
                <Switch
                  id="gender-active"
                  checked={genderFormData.is_active !== false}
                  onCheckedChange={(checked) =>
                    setGenderFormData((prev) => ({
                      ...prev,
                      is_active: checked,
                    }))
                  }
                />
              </div>
            </div>

            <DialogFooter className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsGenderDialogOpen(false)}
                className="h-8 px-3 text-xs rounded-lg"
              >
                <X className="w-3.5 h-3.5 mr-1" />
                {i18n.language === "vi" ? "Hủy" : "Cancel"}
              </Button>
              <Button
                onClick={handleGenderSave}
                disabled={saving}
                size="sm"
                className="h-8 px-3 text-xs rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground font-medium"
              >
                {saving ? (
                  <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent mr-1" />
                ) : (
                  <Save className="w-3.5 h-3.5 mr-1" />
                )}
                {saving
                  ? i18n.language === "vi"
                    ? "Đang lưu..."
                    : "Saving..."
                  : i18n.language === "vi"
                    ? "Lưu"
                    : "Save"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Location Options Dialog */}
        <Dialog
          open={isLocationDialogOpen}
          onOpenChange={setIsLocationDialogOpen}
        >
          <DialogContent className="w-full max-w-[95vw] sm:max-w-md max-h-[90vh] overflow-y-auto rounded-xl p-6 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xl">
            <DialogHeader className="space-y-1.5 pb-2 border-b border-slate-100 dark:border-slate-800">
              <DialogTitle className="text-base font-semibold tracking-tight">
                {selectedLocation
                  ? i18n.language === "vi"
                    ? "Chỉnh sửa địa điểm"
                    : "Edit Location"
                  : i18n.language === "vi"
                    ? "Thêm địa điểm mới"
                    : "Add Location"}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                {i18n.language === "vi"
                  ? "Nhập thông tin cho địa điểm làm việc"
                  : "Enter information for location"}
              </DialogDescription>
            </DialogHeader>

            <div className="grid gap-3.5 py-4">
              <div className="grid gap-1.5">
                <Label htmlFor="location-code" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  {i18n.language === "vi" ? "Mã địa điểm *" : "Location Code *"}
                </Label>
                <Input
                  id="location-code"
                  value={locationFormData.code || ""}
                  onChange={(e) =>
                    setLocationFormData((prev) => ({
                      ...prev,
                      code: e.target.value,
                    }))
                  }
                  placeholder="hanoi, hcm, danang..."
                  className="h-9 text-xs rounded-lg bg-slate-50/50 dark:bg-slate-950/50 focus:bg-white dark:focus:bg-slate-950"
                />
              </div>

              <div className="grid gap-1.5">
                <Label htmlFor="location-label" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  {i18n.language === "vi" ? "Tên hiển thị *" : "Display Name *"}
                </Label>
                <Input
                  id="location-label"
                  value={locationFormData.label || ""}
                  onChange={(e) =>
                    setLocationFormData((prev) => ({
                      ...prev,
                      label: e.target.value,
                    }))
                  }
                  placeholder="Hanoi, Ho Chi Minh City..."
                  className="h-9 text-xs rounded-lg bg-slate-50/50 dark:bg-slate-950/50 focus:bg-white dark:focus:bg-slate-950"
                />
              </div>

              <div className="grid gap-1.5">
                <Label htmlFor="location-sort" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  {i18n.language === "vi" ? "Thứ tự sắp xếp" : "Sort Order"}
                </Label>
                <Input
                  id="location-sort"
                  type="number"
                  value={locationFormData.sort_order || ""}
                  onChange={(e) =>
                    setLocationFormData((prev) => ({
                      ...prev,
                      sort_order: parseInt(e.target.value) || 0,
                    }))
                  }
                  placeholder="1, 2, 3..."
                  className="h-9 text-xs rounded-lg bg-slate-50/50 dark:bg-slate-950/50 focus:bg-white dark:focus:bg-slate-950"
                />
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50/70 dark:bg-slate-950/50 border border-slate-100 dark:border-slate-800">
                <div>
                  <Label htmlFor="location-active" className="text-xs font-medium cursor-pointer">
                    {i18n.language === "vi" ? "Trạng thái hoạt động" : "Active Status"}
                  </Label>
                  <p className="text-[11px] text-muted-foreground">
                    {locationFormData.is_active !== false
                      ? i18n.language === "vi" ? "Đang cho phép sử dụng" : "Currently enabled"
                      : i18n.language === "vi" ? "Đang tạm ngừng sử dụng" : "Currently disabled"}
                  </p>
                </div>
                <Switch
                  id="location-active"
                  checked={locationFormData.is_active !== false}
                  onCheckedChange={(checked) =>
                    setLocationFormData((prev) => ({
                      ...prev,
                      is_active: checked,
                    }))
                  }
                />
              </div>
            </div>

            <DialogFooter className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsLocationDialogOpen(false)}
                className="h-8 px-3 text-xs rounded-lg"
              >
                <X className="w-3.5 h-3.5 mr-1" />
                {i18n.language === "vi" ? "Hủy" : "Cancel"}
              </Button>
              <Button
                onClick={handleLocationSave}
                disabled={saving}
                size="sm"
                className="h-8 px-3 text-xs rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground font-medium"
              >
                {saving ? (
                  <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent mr-1" />
                ) : (
                  <Save className="w-3.5 h-3.5 mr-1" />
                )}
                {saving
                  ? i18n.language === "vi"
                    ? "Đang lưu..."
                    : "Saving..."
                  : i18n.language === "vi"
                    ? "Lưu"
                    : "Save"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Candidate Sources Dialog */}
        <Dialog open={isSourceDialogOpen} onOpenChange={setIsSourceDialogOpen}>
          <DialogContent className="w-full max-w-[95vw] sm:max-w-md max-h-[90vh] overflow-y-auto rounded-xl p-6 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xl">
            <DialogHeader className="space-y-1.5 pb-2 border-b border-slate-100 dark:border-slate-800">
              <DialogTitle className="text-base font-semibold tracking-tight">
                {selectedSource
                  ? i18n.language === "vi"
                    ? "Chỉnh sửa nguồn ứng viên"
                    : "Edit Candidate Source"
                  : i18n.language === "vi"
                    ? "Thêm nguồn ứng viên mới"
                    : "Add Candidate Source"}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                {i18n.language === "vi"
                  ? "Nhập thông tin cho kênh / nguồn tuyển dụng"
                  : "Enter information for candidate source"}
              </DialogDescription>
            </DialogHeader>

            <div className="grid gap-3.5 py-4">
              <div className="grid gap-1.5">
                <Label htmlFor="source-code" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  {i18n.language === "vi" ? "Mã nguồn *" : "Source Code *"}
                </Label>
                <Input
                  id="source-code"
                  value={sourceFormData.code || ""}
                  onChange={(e) =>
                    setSourceFormData((prev) => ({
                      ...prev,
                      code: e.target.value.toUpperCase(),
                    }))
                  }
                  placeholder="WEB, LINKEDIN, FB..."
                  className="h-9 text-xs rounded-lg bg-slate-50/50 dark:bg-slate-950/50 focus:bg-white dark:focus:bg-slate-950"
                />
              </div>

              <div className="grid gap-1.5">
                <Label htmlFor="source-label" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  {i18n.language === "vi" ? "Tên hiển thị *" : "Display Name *"}
                </Label>
                <Input
                  id="source-label"
                  value={sourceFormData.label || ""}
                  onChange={(e) =>
                    setSourceFormData((prev) => ({
                      ...prev,
                      label: e.target.value,
                    }))
                  }
                  placeholder="Website, LinkedIn, Giới thiệu..."
                  className="h-9 text-xs rounded-lg bg-slate-50/50 dark:bg-slate-950/50 focus:bg-white dark:focus:bg-slate-950"
                />
              </div>

              <div className="grid gap-1.5">
                <Label htmlFor="source-description" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  {i18n.language === "vi" ? "Mô tả nguồn" : "Description"}
                </Label>
                <Textarea
                  id="source-description"
                  value={sourceFormData.description || ""}
                  onChange={(e) =>
                    setSourceFormData((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                  placeholder={
                    i18n.language === "vi"
                      ? "Mô tả chi tiết về kênh tuyển dụng này..."
                      : "Detailed description of candidate source..."
                  }
                  rows={2}
                  className="text-xs rounded-lg bg-slate-50/50 dark:bg-slate-950/50 focus:bg-white dark:focus:bg-slate-950 resize-none"
                />
              </div>

              <div className="grid gap-1.5">
                <Label htmlFor="source-sort" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  {i18n.language === "vi" ? "Thứ tự sắp xếp" : "Sort Order"}
                </Label>
                <Input
                  id="source-sort"
                  type="number"
                  value={sourceFormData.sort_order || ""}
                  onChange={(e) =>
                    setSourceFormData((prev) => ({
                      ...prev,
                      sort_order: parseInt(e.target.value) || 0,
                    }))
                  }
                  placeholder="1, 2, 3..."
                  className="h-9 text-xs rounded-lg bg-slate-50/50 dark:bg-slate-950/50 focus:bg-white dark:focus:bg-slate-950"
                />
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50/70 dark:bg-slate-950/50 border border-slate-100 dark:border-slate-800">
                <div>
                  <Label htmlFor="source-active" className="text-xs font-medium cursor-pointer">
                    {i18n.language === "vi" ? "Trạng thái hoạt động" : "Active Status"}
                  </Label>
                  <p className="text-[11px] text-muted-foreground">
                    {sourceFormData.is_active !== false
                      ? i18n.language === "vi" ? "Đang cho phép sử dụng" : "Currently enabled"
                      : i18n.language === "vi" ? "Đang tạm ngừng sử dụng" : "Currently disabled"}
                  </p>
                </div>
                <Switch
                  id="source-active"
                  checked={sourceFormData.is_active !== false}
                  onCheckedChange={(checked) =>
                    setSourceFormData((prev) => ({
                      ...prev,
                      is_active: checked,
                    }))
                  }
                />
              </div>
            </div>

            <DialogFooter className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsSourceDialogOpen(false)}
                className="h-8 px-3 text-xs rounded-lg"
              >
                <X className="w-3.5 h-3.5 mr-1" />
                {i18n.language === "vi" ? "Hủy" : "Cancel"}
              </Button>
              <Button
                onClick={handleSourceSave}
                disabled={saving}
                size="sm"
                className="h-8 px-3 text-xs rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground font-medium"
              >
                {saving ? (
                  <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent mr-1" />
                ) : (
                  <Save className="w-3.5 h-3.5 mr-1" />
                )}
                {saving
                  ? i18n.language === "vi"
                    ? "Đang lưu..."
                    : "Saving..."
                  : i18n.language === "vi"
                    ? "Lưu"
                    : "Save"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Department Dialog */}
        <Dialog
          open={isDepartmentDialogOpen}
          onOpenChange={setIsDepartmentDialogOpen}
        >
          <DialogContent className="w-full max-w-[95vw] sm:max-w-md max-h-[90vh] overflow-y-auto rounded-xl p-6 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xl">
            <DialogHeader className="space-y-1.5 pb-2 border-b border-slate-100 dark:border-slate-800">
              <DialogTitle className="text-base font-semibold tracking-tight">
                {selectedDepartment
                  ? i18n.language === "vi"
                    ? "Chỉnh sửa phòng ban"
                    : "Edit Department"
                  : i18n.language === "vi"
                    ? "Thêm phòng ban mới"
                    : "Add New Department"}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                {i18n.language === "vi"
                  ? "Nhập thông tin chi tiết của phòng ban"
                  : "Enter department information"}
              </DialogDescription>
            </DialogHeader>

            <div className="grid gap-3.5 py-4">
              <div className="grid gap-1.5">
                <Label htmlFor="dept-name" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  {i18n.language === "vi" ? "Tên phòng ban *" : "Department Name *"}
                </Label>
                <Input
                  id="dept-name"
                  value={departmentFormData.name || ""}
                  onChange={(e) =>
                    setDepartmentFormData(
                      (prev: typeof departmentFormData) => ({
                        ...prev,
                        name: e.target.value,
                      }),
                    )
                  }
                  placeholder={
                    i18n.language === "vi"
                      ? "VD: Phòng Kinh doanh, Phòng Nhân sự..."
                      : "Example: Sales Department, HR Department..."
                  }
                  className="h-9 text-xs rounded-lg bg-slate-50/50 dark:bg-slate-950/50 focus:bg-white dark:focus:bg-slate-950"
                />
              </div>

              <div className="grid gap-1.5">
                <Label htmlFor="dept-company" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  {i18n.language === "vi" ? "Công ty trực thuộc" : "Company"}
                </Label>
                <Select
                  value={departmentFormData.company_id || ""}
                  onValueChange={(value) =>
                    setDepartmentFormData(
                      (prev: typeof departmentFormData) => ({
                        ...prev,
                        company_id: value,
                      }),
                    )
                  }
                >
                  <SelectTrigger id="dept-company" className="h-9 text-xs rounded-lg bg-slate-50/50 dark:bg-slate-950/50">
                    <SelectValue
                      placeholder={
                        i18n.language === "vi"
                          ? "Chọn công ty..."
                          : "Select company..."
                      }
                    />
                  </SelectTrigger>
                  <SelectContent className="rounded-lg">
                    {(companyInfo || []).map((company: any) => (
                      <SelectItem key={company.id} value={company.id} className="text-xs">
                        {company.company_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-1.5">
                <Label htmlFor="dept-sort" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  {i18n.language === "vi" ? "Thứ tự sắp xếp" : "Sort Order"}
                </Label>
                <Input
                  id="dept-sort"
                  type="number"
                  value={departmentFormData.sort_order || ""}
                  onChange={(e) =>
                    setDepartmentFormData(
                      (prev: typeof departmentFormData) => ({
                        ...prev,
                        sort_order: parseInt(e.target.value) || 0,
                      }),
                    )
                  }
                  placeholder="1, 2, 3..."
                  className="h-9 text-xs rounded-lg bg-slate-50/50 dark:bg-slate-950/50 focus:bg-white dark:focus:bg-slate-950"
                />
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50/70 dark:bg-slate-950/50 border border-slate-100 dark:border-slate-800">
                <div>
                  <Label htmlFor="dept-active" className="text-xs font-medium cursor-pointer">
                    {i18n.language === "vi" ? "Trạng thái hoạt động" : "Active Status"}
                  </Label>
                  <p className="text-[11px] text-muted-foreground">
                    {departmentFormData.is_active !== false
                      ? i18n.language === "vi" ? "Đang cho phép sử dụng" : "Currently enabled"
                      : i18n.language === "vi" ? "Đang tạm ngừng sử dụng" : "Currently disabled"}
                  </p>
                </div>
                <Switch
                  id="dept-active"
                  checked={departmentFormData.is_active !== false}
                  onCheckedChange={(checked) =>
                    setDepartmentFormData(
                      (prev: typeof departmentFormData) => ({
                        ...prev,
                        is_active: checked,
                      }),
                    )
                  }
                />
              </div>
            </div>

            <DialogFooter className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsDepartmentDialogOpen(false)}
                className="h-8 px-3 text-xs rounded-lg"
              >
                <X className="w-3.5 h-3.5 mr-1" />
                {i18n.language === "vi" ? "Hủy" : "Cancel"}
              </Button>
              <Button
                onClick={handleDepartmentSave}
                disabled={saving}
                size="sm"
                className="h-8 px-3 text-xs rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground font-medium"
              >
                {saving ? (
                  <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent mr-1" />
                ) : (
                  <Save className="w-3.5 h-3.5 mr-1" />
                )}
                {saving
                  ? i18n.language === "vi"
                    ? "Đang lưu..."
                    : "Saving..."
                  : i18n.language === "vi"
                    ? "Lưu"
                    : "Save"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Company Contact Dialog - Enhanced */}
        <EnhancedDialog
          open={isContactDialogOpen}
          onOpenChange={setIsContactDialogOpen}
          title={selectedContact ? "Edit Interviewer" : "Add New Interviewer"}
          description="Manage info for employees who can participate in interviews"
          maxWidth="md"
        >
          <FormContainer
            onSubmit={(e) => {
              e.preventDefault();
              handleContactSave();
            }}
            loading={saving}
            onCancel={() => setIsContactDialogOpen(false)}
            submitText="Save Information"
          >
            {/* Quick fill options */}
            {!selectedContact && (
              <div className="mb-4 space-y-2">
                {/* Option 1: From existing employee */}
                <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-medium text-green-900">
                        Choose from existing employees
                      </h4>
                      <p className="text-sm text-green-700 mt-1">
                        Auto-fill info from active employees
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleOpenEmployeeSelector}
                      className="bg-white border-green-300 text-green-700 hover:bg-green-100"
                    >
                      <Users className="h-4 w-4 mr-2" />
                      Select Employee
                    </Button>
                  </div>
                </div>

                {/* Option 2: From accepted candidate */}
                <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-medium text-blue-900">
                        Choose from hired candidates
                      </h4>
                      <p className="text-sm text-blue-700 mt-1">
                        Auto-fill info from accepted candidates
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleOpenCandidateSelector}
                      className="bg-white border-blue-300 text-blue-700 hover:bg-blue-100"
                    >
                      <Users className="h-4 w-4 mr-2" />
                      Select Candidate
                    </Button>
                  </div>
                </div>
              </div>
            )}

            <FormSection title="Basic Information" columns={2}>
              <FormField label="Full Name" required>
                <EnhancedInput
                  value={contactFormData.full_name || ""}
                  onChange={(e) =>
                    setContactFormData((prev: any) => ({
                      ...prev,
                      full_name: e.target.value,
                    }))
                  }
                  placeholder="John Doe"
                />
              </FormField>

              <FormField label="Email" required>
                <EnhancedInput
                  type="email"
                  value={contactFormData.email || ""}
                  onChange={(e) =>
                    setContactFormData((prev: any) => ({
                      ...prev,
                      email: e.target.value,
                    }))
                  }
                  placeholder="nguyen.vana@company.com"
                />
              </FormField>

              <FormField label="Position">
                <EnhancedSelect
                  value={contactFormData.position_title || ""}
                  onValueChange={(value) =>
                    setContactFormData((prev: any) => ({
                      ...prev,
                      position_title: value,
                    }))
                  }
                  placeholder="Select recruitment position"
                >
                  {positions.map((pos) => (
                    <SelectItem key={pos.id} value={pos.position_name}>
                      {pos.position_name}
                    </SelectItem>
                  ))}
                </EnhancedSelect>
              </FormField>

              <FormField label="Phone">
                <EnhancedInput
                  value={contactFormData.phone || ""}
                  onChange={(e) =>
                    setContactFormData((prev: any) => ({
                      ...prev,
                      phone: e.target.value,
                    }))
                  }
                  placeholder="0901 234 567"
                />
              </FormField>

              <FormField label="Department">
                <EnhancedSelect
                  value={contactFormData.department_id?.toString() || ""}
                  onValueChange={(value) =>
                    setContactFormData((prev: any) => ({
                      ...prev,
                      department_id: parseInt(value),
                    }))
                  }
                  placeholder="Select department"
                >
                  {departments.map((dept) => (
                    <SelectItem key={dept.id} value={dept.id.toString()}>
                      {dept.name}
                    </SelectItem>
                  ))}
                </EnhancedSelect>
              </FormField>

              <FormField label="Team">
                <EnhancedInput
                  value={contactFormData.team || ""}
                  onChange={(e) =>
                    setContactFormData((prev: any) => ({
                      ...prev,
                      team: e.target.value,
                    }))
                  }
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

            <FormSection title="Permissions & Roles">
              <SwitchField
                label="Can interview"
                description="Allow this employee to perform interviews"
                checked={contactFormData.can_be_interviewer !== false}
                onCheckedChange={(checked) =>
                  setContactFormData((prev: any) => ({
                    ...prev,
                    can_be_interviewer: checked,
                  }))
                }
              />

              <SwitchField
                label="HR Contact"
                description="Mark as primary contact for HR department"
                checked={contactFormData.can_be_hr_contact === true}
                onCheckedChange={(checked) =>
                  setContactFormData((prev: any) => ({
                    ...prev,
                    can_be_hr_contact: checked,
                  }))
                }
              />

              <SwitchField
                label="Send email"
                description="Allow sending notifications to this person"
                checked={contactFormData.can_send_emails === true}
                onCheckedChange={(checked) =>
                  setContactFormData((prev: any) => ({
                    ...prev,
                    can_send_emails: checked,
                  }))
                }
              />

              <SwitchField
                label="Active Status"
                description="Activate account in the system"
                checked={contactFormData.is_active !== false}
                onCheckedChange={(checked) =>
                  setContactFormData((prev: any) => ({
                    ...prev,
                    is_active: checked,
                  }))
                }
              />
            </FormSection>
          </FormContainer>
        </EnhancedDialog>

        {/* Company Info Dialog - Enhanced */}
        <EnhancedDialog
          open={isCompanyInfoDialogOpen}
          onOpenChange={setIsCompanyInfoDialogOpen}
          title={selectedCompanyInfo ? "Edit Company Info" : "Add Company Info"}
          description="Update business info and official contacts"
          maxWidth="md"
        >
          <FormContainer
            onSubmit={(e) => {
              e.preventDefault();
              handleCompanyInfoSave();
            }}
            loading={saving}
            onCancel={() => setIsCompanyInfoDialogOpen(false)}
            submitText="Save"
          >
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="company-name">Company Name *</Label>
                <Input
                  id="company-name"
                  value={companyInfoFormData.company_name || ""}
                  onChange={(e) =>
                    setCompanyInfoFormData((prev: any) => ({
                      ...prev,
                      company_name: e.target.value,
                    }))
                  }
                  placeholder="Kien Thanh Tin Co., Ltd"
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="company-full-name">Full Company Name</Label>
                <Input
                  id="company-full-name"
                  value={companyInfoFormData.company_full_name || ""}
                  onChange={(e) =>
                    setCompanyInfoFormData((prev: any) => ({
                      ...prev,
                      company_full_name: e.target.value,
                    }))
                  }
                  placeholder="Kien Thanh Tin Company Limited"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="company-address">Address</Label>
                  <Input
                    id="company-address"
                    value={companyInfoFormData.address || ""}
                    onChange={(e) =>
                      setCompanyInfoFormData((prev: any) => ({
                        ...prev,
                        address: e.target.value,
                      }))
                    }
                    placeholder="30 Đường số 5, Phường Bình Phú, TP.HCM"
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="company-branch">Branch</Label>
                  <Input
                    id="company-branch"
                    value={companyInfoFormData.branch_address || ""}
                    onChange={(e) =>
                      setCompanyInfoFormData((prev: any) => ({
                        ...prev,
                        branch_address: e.target.value,
                      }))
                    }
                    placeholder="66 An Dương Vương, Phường An Lạc, TP.HCM"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="company-tax">Tax Code</Label>
                  <Input
                    id="company-tax"
                    value={companyInfoFormData.tax_code || ""}
                    onChange={(e) =>
                      setCompanyInfoFormData((prev: any) => ({
                        ...prev,
                        tax_code: e.target.value,
                      }))
                    }
                    placeholder="0311814107"
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="company-phone">Phone</Label>
                  <Input
                    id="company-phone"
                    value={companyInfoFormData.phone || ""}
                    onChange={(e) =>
                      setCompanyInfoFormData((prev: any) => ({
                        ...prev,
                        phone: e.target.value,
                      }))
                    }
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
                    onChange={(e) =>
                      setCompanyInfoFormData((prev: any) => ({
                        ...prev,
                        email: e.target.value,
                      }))
                    }
                    placeholder="nhansu@kienthanhtin.com"
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="company-website">Website</Label>
                  <Input
                    id="company-website"
                    value={companyInfoFormData.website || ""}
                    onChange={(e) =>
                      setCompanyInfoFormData((prev: any) => ({
                        ...prev,
                        website: e.target.value,
                      }))
                    }
                    placeholder="https://example.com"
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="company-logo">
                    Logo Link (URL) hoặc Tải lên tệp
                  </Label>
                  <div className="flex gap-2 items-center">
                    <Input
                      id="company-logo"
                      className="flex-1"
                      value={companyInfoFormData.logo_url || ""}
                      onChange={(e) =>
                        setCompanyInfoFormData((prev: any) => ({
                          ...prev,
                          logo_url: e.target.value,
                        }))
                      }
                      placeholder="https://example.com/logo.png"
                    />
                    <div className="relative">
                      <input
                        type="file"
                        id="company-logo-upload"
                        className="hidden"
                        accept="image/*"
                        onChange={handleLogoUpload}
                        disabled={uploadingLogo}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        disabled={uploadingLogo}
                        onClick={() =>
                          document
                            .getElementById("company-logo-upload")
                            ?.click()
                        }
                        className="flex items-center gap-2"
                      >
                        {uploadingLogo ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Upload className="h-4 w-4" />
                        )}
                        <span>Tải lên</span>
                      </Button>
                    </div>
                  </div>
                  {companyInfoFormData.logo_url && (
                    <div className="mt-2 p-2 border rounded-lg bg-gray-50 flex justify-center">
                      <img
                        src={companyInfoFormData.logo_url}
                        alt="Logo Preview"
                        className="h-12 object-contain"
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.style.display = "none";
                        }}
                      />
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 bg-zinc-50 p-4 rounded-xl border border-zinc-100">
                <div className="grid gap-2">
                  <Label
                    htmlFor="company-code"
                    className="text-xs font-bold text-zinc-500 uppercase"
                  >
                    System Code (Template)*
                  </Label>
                  <Input
                    id="company-code"
                    value={companyInfoFormData.code || ""}
                    onChange={(e) =>
                      setCompanyInfoFormData((prev: any) => ({
                        ...prev,
                        code: e.target.value.toUpperCase(),
                      }))
                    }
                    placeholder="Example: KTT, TFLEX..."
                    className="font-bold border-zinc-200"
                  />
                  <p className="text-[10px] text-zinc-400">
                    This code is used to identify the template in the system.
                  </p>
                </div>

                <div className="grid gap-2">
                  <Label
                    htmlFor="doc-prefix"
                    className="text-xs font-bold text-zinc-500 uppercase"
                  >
                    Document Code (Doc Prefix)
                  </Label>
                  <Input
                    id="doc-prefix"
                    value={companyInfoFormData.doc_prefix || ""}
                    onChange={(e) =>
                      setCompanyInfoFormData((prev: any) => ({
                        ...prev,
                        doc_prefix: e.target.value,
                      }))
                    }
                    placeholder="KTT-P.NSHC-QT01-F06"
                    className="font-mono border-zinc-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="color-theme">Brand Color (Hex)</Label>
                  <div className="flex gap-2">
                    <Input
                      id="color-theme"
                      type="color"
                      value={companyInfoFormData.color_theme || "#000000"}
                      onChange={(e) =>
                        setCompanyInfoFormData((prev: any) => ({
                          ...prev,
                          color_theme: e.target.value,
                        }))
                      }
                      className="w-12 p-1 h-10"
                    />
                    <Input
                      value={companyInfoFormData.color_theme || "#000000"}
                      onChange={(e) =>
                        setCompanyInfoFormData((prev: any) => ({
                          ...prev,
                          color_theme: e.target.value,
                        }))
                      }
                      placeholder="#000000"
                      className="flex-1"
                    />
                  </div>
                </div>

                <div className="flex items-center space-x-2 pt-8">
                  <Switch
                    id="is-default"
                    checked={companyInfoFormData.is_default === true}
                    onCheckedChange={(checked) =>
                      setCompanyInfoFormData((prev: any) => ({
                        ...prev,
                        is_default: checked,
                      }))
                    }
                  />
                  <Label htmlFor="is-default">Set as default</Label>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  id="company-active"
                  checked={companyInfoFormData.is_active !== false}
                  onCheckedChange={(checked) =>
                    setCompanyInfoFormData(
                      (prev: typeof companyInfoFormData) => ({
                        ...prev,
                        is_active: checked,
                      }),
                    )
                  }
                />
                <Label htmlFor="company-active">Activate</Label>
              </div>
            </div>
          </FormContainer>
        </EnhancedDialog>

        {/* Candidate Selector Dialog */}
        <Dialog
          open={isCandidateSelectorOpen}
          onOpenChange={setIsCandidateSelectorOpen}
        >
          <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {i18n.language === "vi"
                  ? "Chọn ứng viên từ danh sách trúng tuyển"
                  : "Select Candidate from Hired List"}
              </DialogTitle>
              <DialogDescription>
                {i18n.language === "vi"
                  ? "Chọn ứng viên đã trúng tuyển để tự động điền thông tin"
                  : "Select an accepted candidate to auto-fill the personnel form"}
              </DialogDescription>
            </DialogHeader>

            {/* Search input */}
            <div className="mb-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder={
                    i18n.language === "vi"
                      ? "Tìm theo tên, email, sđt..."
                      : "Search by name, email, phone..."
                  }
                  value={candidateSelectorSearch}
                  onChange={(e) => setCandidateSelectorSearch(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            {/* Candidates list */}
            <div className="space-y-2">
              {(acceptedCandidates || [])
                .filter((candidate) => {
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
                            <h4 className="font-medium text-gray-900">
                              {candidate.full_name}
                            </h4>
                            <Badge
                              variant="outline"
                              className="bg-green-50 text-green-700"
                            >
                              ✅{" "}
                              {i18n.language === "vi"
                                ? "Trúng tuyển"
                                : "Accepted"}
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
                                {i18n.language === "vi"
                                  ? "Vị trí:"
                                  : "Position:"}{" "}
                                {candidate.position}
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
                                {i18n.language === "vi"
                                  ? "Kinh nghiệm:"
                                  : "Experience:"}{" "}
                                {candidate.experience_years}{" "}
                                {i18n.language === "vi" ? "năm" : "years"}
                              </div>
                            )}
                          </div>
                        </div>
                        <Button variant="ghost" size="sm">
                          {i18n.language === "vi" ? "Chọn →" : "Select →"}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}

              {(acceptedCandidates || []).filter((candidate) => {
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
                  <p>
                    {i18n.language === "vi"
                      ? "Không tìm thấy ứng viên"
                      : "No candidates found"}
                  </p>
                  <p className="text-sm mt-1">
                    {candidateSelectorSearch
                      ? i18n.language === "vi"
                        ? "Thử tìm kiếm bằng từ khóa khác"
                        : "Try searching with a different keyword"
                      : i18n.language === "vi"
                        ? "Chưa có ứng viên nào trúng tuyển"
                        : "No candidates have been accepted yet"}
                  </p>
                </div>
              )}
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setIsCandidateSelectorOpen(false)}
              >
                <X className="h-4 w-4 mr-2" />
                {i18n.language === "vi" ? "Đóng" : "Close"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Employee Selector Dialog */}
        <Dialog
          open={isEmployeeSelectorOpen}
          onOpenChange={setIsEmployeeSelectorOpen}
        >
          <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {i18n.language === "vi"
                  ? "Chọn từ nhân viên hiện tại"
                  : "Choose from existing employees"}
              </DialogTitle>
              <DialogDescription>
                {i18n.language === "vi"
                  ? "Chọn nhân viên để tự động điền thông tin người phỏng vấn"
                  : "Select an employee to auto-fill the interviewer form"}
              </DialogDescription>
            </DialogHeader>

            {/* Search input */}
            <div className="mb-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder={
                    i18n.language === "vi"
                      ? "Tìm theo tên, email, mã nhân viên..."
                      : "Search by name, email, employee code..."
                  }
                  value={employeeSelectorSearch}
                  onChange={(e) => setEmployeeSelectorSearch(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            {/* Employees list */}
            <div className="space-y-2">
              {(employees || [])
                .filter((employee) => {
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
                            <h4 className="font-medium text-gray-900">
                              {employee.full_name}
                            </h4>
                            {employee.employee_code && (
                              <Badge
                                variant="outline"
                                className="bg-blue-50 text-blue-700"
                              >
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
                                {i18n.language === "vi"
                                  ? "Chức vụ:"
                                  : "Position:"}{" "}
                                {employee.position}
                              </div>
                            )}
                            {employee.department && (
                              <div className="flex items-center gap-2">
                                <Building className="h-4 w-4" />
                                {i18n.language === "vi"
                                  ? "Bộ phận:"
                                  : "Department:"}{" "}
                                {employee.department}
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
                          {i18n.language === "vi" ? "Chọn →" : "Select →"}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}

              {(employees || []).filter((employee) => {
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
                  <p>
                    {i18n.language === "vi"
                      ? "Không tìm thấy nhân viên"
                      : "No employees found"}
                  </p>
                  <p className="text-sm mt-1">
                    {employeeSelectorSearch
                      ? i18n.language === "vi"
                        ? "Thử tìm kiếm bằng từ khóa khác"
                        : "Try searching with a different keyword"
                      : i18n.language === "vi"
                        ? "Không có nhân viên nào trong hệ thống"
                        : "No employees in the system"}
                  </p>
                </div>
              )}
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setIsEmployeeSelectorOpen(false)}
              >
                <X className="h-4 w-4 mr-2" />
                {i18n.language === "vi" ? "Đóng" : "Close"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <AlertDialog
          open={!!itemToDelete}
          onOpenChange={() => setItemToDelete(null)}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                {i18n.language === "vi" ? "Xác nhận xóa" : "Confirm Delete"}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {i18n.language === "vi"
                  ? "Bạn có chắc chắn muốn xóa mục này? Hành động này không thể hoàn tác."
                  : "Are you sure you want to delete this item? This action cannot be undone."}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>
                {i18n.language === "vi" ? "Hủy" : "Cancel"}
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={confirmDelete}
                className="bg-red-600 hover:bg-red-700"
              >
                {i18n.language === "vi" ? "Xóa" : "Delete"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>{" "}
      {/* end page-body */}
    </Tabs>
  );
};

export default ImprovedMasterDataManagement;
