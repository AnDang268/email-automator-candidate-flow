import React, { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { usePermissions } from "@/hooks/usePermissions";
import { supabase } from "@/integrations/supabase/client";
import CandidateSourceService, { CandidateSource } from "@/services/candidateSourceService";
import { CandidateSourceInitializer } from "@/services/candidateSourceInitializer";
import { MasterDataInitializer } from "@/utils/initializeMasterData";
import { DatabaseHealth } from "@/utils/databaseHealth";
import {
  Settings,
  Database,
  Plus,
  Edit,
  Trash2,
  RefreshCw,
  CheckCircle,
  AlertTriangle,
  Users,
  MapPin,
  Save,
  X,
  Zap,
  Activity,
  Mail,
  FileText,
  Template,
} from "lucide-react";
import { 
  PageHeader, 
  ResponsiveContainer, 
  ResponsiveGrid, 
  StatsCard, 
  ActionButtonGroup,
  ListView,
  MobileCard
} from "@/components/ui/responsive-layout";

interface GenderOption {
  id?: number;
  code: string;
  label: string;
  is_active: boolean;
  sort_order: number;
}

interface LocationOption {
  id?: number;
  code: string;
  label: string;
  is_active: boolean;
  sort_order: number;
}

interface EmailTemplate {
  id?: string;
  name: string;
  type: 'interview_invitation' | 'rejection' | 'offer' | 'follow_up' | 'reminder' | 'custom';
  subject: string;
  content: string;
  variables: string[];
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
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

  // Email Templates State
  const [emailTemplates, setEmailTemplates] = useState<EmailTemplate[]>([]);
  const [selectedEmailTemplate, setSelectedEmailTemplate] = useState<EmailTemplate | null>(null);
  const [isEmailTemplateDialogOpen, setIsEmailTemplateDialogOpen] = useState(false);
  const [emailTemplateFormData, setEmailTemplateFormData] = useState<Partial<EmailTemplate>>({});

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
      setLoading(true);
      
      // Fetch each table separately to handle errors individually
      const fetchTable = async (tableName: string, setter: (data: unknown[]) => void) => {
        try {
          const { data, error } = await supabase
            .from(tableName)
            .select("*")
            .order(tableName === "candidate_sources" ? "name" : "sort_order");
          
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

      // Fetch all tables
      const [genderResult, locationResult, sourcesResult, templatesResult] = await Promise.all([
        fetchTable("gender_options", setGenderOptions),
        fetchTable("location_options", setLocationOptions), 
        fetchTable("candidate_sources", setCandidateSources),
        fetchTable("email_templates", setEmailTemplates)
      ]);

      // Check if all failed
      const allFailed = !genderResult.success && !locationResult.success && !sourcesResult.success && !templatesResult.success;
      const someSucceeded = genderResult.success || locationResult.success || sourcesResult.success || templatesResult.success;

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
  }, [toast]);

  // Fetch data on component mount
  useEffect(() => {
    fetchAllMasterData();
  }, [fetchAllMasterData]);

  // Check permissions
  if (!can.accessAdminFeatures()) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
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
      
      if (!genderFormData.code || !genderFormData.label) {
        toast({
          title: "Lỗi",
          description: "Vui lòng điền đầy đủ mã và tên",
          variant: "destructive",
        });
        return;
      }

      const genderData = {
        ...genderFormData,
        is_active: genderFormData.is_active ?? true,
        sort_order: genderFormData.sort_order || genderOptions.length + 1
      };

      const { error } = await supabase
        .from("gender_options")
        .upsert(genderData);

      if (error) {
        // If table doesn't exist, create the data in memory for now
        if (error.code === '42P01') {
          const newId = Math.max(...genderOptions.map(g => g.id || 0), 0) + 1;
          const newGender = { ...genderData, id: newId } as GenderOption;
          
          if (selectedGender) {
            setGenderOptions(prev => prev.map(g => 
              g.id === selectedGender.id ? newGender : g
            ));
          } else {
            setGenderOptions(prev => [...prev, newGender]);
          }
        } else {
          throw error;
        }
      } else {
        fetchAllMasterData();
      }

      toast({
        title: "Thành công",
        description: selectedGender ? "Đã cập nhật giới tính thành công" : "Đã tạo giới tính mới thành công",
      });

      setIsGenderDialogOpen(false);
      setSelectedGender(null);
      setGenderFormData({});
      
    } catch (error) {
      console.error("Error saving gender:", error);
      toast({
        title: "Lỗi",
        description: "Không thể lưu tùy chọn giới tính",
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
      sort_order: genderOptions.length + 1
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

  // Location Options CRUD Functions
  const handleLocationSave = async () => {
    try {
      setSaving(true);
      
      if (!locationFormData.code || !locationFormData.label) {
        toast({
          title: "Lỗi",
          description: "Vui lòng điền đầy đủ mã và tên địa điểm",
          variant: "destructive",
        });
        return;
      }

      const locationData = {
        ...locationFormData,
        is_active: locationFormData.is_active ?? true,
        sort_order: locationFormData.sort_order || locationOptions.length + 1
      };

      const { error } = await supabase
        .from("location_options")
        .upsert(locationData);

      if (error) {
        if (error.code === '42P01') {
          const newId = Math.max(...locationOptions.map(l => l.id || 0), 0) + 1;
          const newLocation = { ...locationData, id: newId } as LocationOption;
          
          if (selectedLocation) {
            setLocationOptions(prev => prev.map(l => 
              l.id === selectedLocation.id ? newLocation : l
            ));
          } else {
            setLocationOptions(prev => [...prev, newLocation]);
          }
        } else {
          throw error;
        }
      } else {
        fetchAllMasterData();
      }

      toast({
        title: "Thành công",
        description: selectedLocation ? "Đã cập nhật địa điểm thành công" : "Đã tạo địa điểm mới thành công",
      });

      setIsLocationDialogOpen(false);
      setSelectedLocation(null);
      setLocationFormData({});
      
    } catch (error) {
      console.error("Error saving location:", error);
      toast({
        title: "Lỗi",
        description: "Không thể lưu tùy chọn địa điểm",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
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

  const getStatusBadge = (isActive: boolean) => (
    <Badge variant={isActive ? "default" : "secondary"}>
      {isActive ? "Hoạt động" : "Tạm dừng"}
    </Badge>
  );

  // Email template type labels
  const getEmailTypeLabel = (type: string) => {
    const types = {
      'interview_invitation': 'Mời phỏng vấn',
      'rejection': 'Từ chối',
      'offer': 'Chào mừng',
      'follow_up': 'Theo dõi',
      'reminder': 'Nhắc nhở',
      'custom': 'Tùy chỉnh'
    };
    return types[type as keyof typeof types] || type;
  };

  // Render functions
  const renderGenderItem = (gender: GenderOption, index: number) => (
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
          <Button
            size="sm"
            variant="outline"
            onClick={() => handleGenderEdit(gender)}
          >
            <Edit className="h-4 w-4" />
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setItemToDelete({ type: 'gender', item: gender as Record<string, unknown> })}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      }
    />
  );

  const renderLocationItem = (location: LocationOption, index: number) => (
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
          <Button
            size="sm"
            variant="outline"
            onClick={() => setItemToDelete({ type: 'location', item: location as Record<string, unknown> })}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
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
          await handleGenderDelete(item as GenderOption);
          break;
        case 'location':
          // Similar implementation for location delete
          break;
      }
    } finally {
      setItemToDelete(null);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <PageHeader
        title="Quản lý Danh mục"
        description="Quản lý các dữ liệu danh mục chính trong hệ thống HR"
        badge="ADMIN"
        breadcrumbs={[
          { label: "Dashboard", href: "/" },
          { label: "Danh mục", href: "/master-data" }
        ]}
        actions={
          <ActionButtonGroup 
            actions={[
              {
                label: "Khởi tạo dữ liệu",
                icon: <Zap className="w-4 h-4" />,
                onClick: handleInitializeAllMasterData,
                variant: "secondary" as const,
                loading: isInitializing,
                disabled: isInitializing
              },
              {
                label: "Chẩn đoán DB",
                icon: <Activity className="w-4 h-4" />,
                onClick: handleDatabaseDiagnostic,
                variant: "outline" as const,
                disabled: loading
              },
              {
                label: "Làm mới",
                icon: <RefreshCw className="w-4 h-4" />,
                onClick: fetchAllMasterData,
                variant: "outline" as const
              }
            ]}
            context="header"
          />
        }
      />

      <ResponsiveContainer>
        <div className="space-y-8 py-8">
          {/* Statistics */}
          <ResponsiveGrid cols={{ base: 2, sm: 3, lg: 4 }}>
            <StatsCard
              title="Nguồn ứng viên"
              value={candidateSources?.length || 0}
              description={`${candidateSources?.filter(s => s?.is_active)?.length || 0} đang hoạt động`}
              icon={<Users className="h-4 w-4" />}
              loading={loading}
              trend={(candidateSources?.length || 0) >= 5 ? "up" : "down"}
            />
            <StatsCard
              title="Tùy chọn giới tính"
              value={genderOptions?.length || 0}
              description={`${genderOptions?.filter(g => g?.is_active)?.length || 0} đang hoạt động`}
              icon={<Users className="h-4 w-4" />}
              loading={loading}
              trend={(genderOptions?.length || 0) >= 2 ? "up" : "down"}
            />
            <StatsCard
              title="Địa điểm"
              value={locationOptions?.length || 0}
              description={`${locationOptions?.filter(l => l?.is_active)?.length || 0} đang hoạt động`}
              icon={<MapPin className="h-4 w-4" />}
              loading={loading}
              trend={(locationOptions?.length || 0) >= 3 ? "up" : "down"}
            />
            <StatsCard
              title="Email Templates"
              value={emailTemplates?.length || 0}
              description={`${emailTemplates?.filter(t => t?.is_active)?.length || 0} đang hoạt động`}
              icon={<Mail className="h-4 w-4" />}
              loading={loading}
              trend={(emailTemplates?.length || 0) >= 3 ? "up" : "down"}
            />
            <StatsCard
              title="Tổng danh mục"
              value={
                (candidateSources?.length || 0) + 
                (genderOptions?.length || 0) +
                (locationOptions?.length || 0) +
                (emailTemplates?.length || 0)
              }
              description={`${
                (candidateSources?.filter(s => s?.is_active)?.length || 0) + 
                (genderOptions?.filter(g => g?.is_active)?.length || 0) +
                (locationOptions?.filter(l => l?.is_active)?.length || 0) +
                (emailTemplates?.filter(t => t?.is_active)?.length || 0)
              } đang sử dụng`}
              icon={<CheckCircle className="h-4 w-4" />}
              loading={loading}
              trend={(candidateSources?.length || 0) > 0 ? "up" : "down"}
            />
          </ResponsiveGrid>

          {/* Main Content Tabs */}
          <Tabs defaultValue="genders" className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="genders">Giới tính ({genderOptions?.length || 0})</TabsTrigger>
              <TabsTrigger value="locations">Địa điểm ({locationOptions?.length || 0})</TabsTrigger>
              <TabsTrigger value="sources">Nguồn ứng viên ({candidateSources?.length || 0})</TabsTrigger>
              <TabsTrigger value="emails">Email Templates ({emailTemplates?.length || 0})</TabsTrigger>
            </TabsList>
            
            {/* Gender Options Tab */}
            <TabsContent value="genders" className="mt-6">
              <ListView
                title="Tùy chọn giới tính"
                description="Quản lý các tùy chọn giới tính cho ứng viên"
                items={genderOptions}
                renderItem={renderGenderItem}
                loading={loading}
                actions={
                  <Button onClick={handleGenderAdd}>
                    <Plus className="w-4 h-4 mr-2" />
                    Thêm giới tính
                  </Button>
                }
                emptyState={
                  <div className="text-center py-12">
                    <Users className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                    <h3 className="text-lg font-semibold">Chưa có tùy chọn giới tính nào</h3>
                    <p className="text-muted-foreground mb-4">
                      Thêm các tùy chọn giới tính cho hệ thống hoặc khởi tạo dữ liệu mặc định
                    </p>
                    <div className="flex gap-2 justify-center">
                      <Button onClick={handleInitializeAllMasterData} disabled={isInitializing}>
                        {isInitializing ? (
                          <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent mr-2" />
                        ) : (
                          <Zap className="mr-2 h-4 w-4" />
                        )}
                        {isInitializing ? "Đang khởi tạo..." : "Khởi tạo mặc định"}
                      </Button>
                      <Button onClick={handleGenderAdd} variant="outline">
                        <Plus className="mr-2 h-4 w-4" />
                        Thêm thủ công
                      </Button>
                    </div>
                  </div>
                }
              />
            </TabsContent>

            {/* Location Options Tab */}
            <TabsContent value="locations" className="mt-6">
              <ListView
                title="Tùy chọn địa điểm"
                description="Quản lý các địa điểm cho ứng viên"
                items={locationOptions}
                renderItem={renderLocationItem}
                loading={loading}
                actions={
                  <Button onClick={() => {
                    setSelectedLocation(null);
                    setLocationFormData({
                      code: '',
                      label: '',
                      is_active: true,
                      sort_order: locationOptions.length + 1
                    });
                    setIsLocationDialogOpen(true);
                  }}>
                    <Plus className="w-4 h-4 mr-2" />
                    Thêm địa điểm
                  </Button>
                }
                emptyState={
                  <div className="text-center py-12">
                    <MapPin className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                    <h3 className="text-lg font-semibold">Chưa có địa điểm nào</h3>
                    <p className="text-muted-foreground mb-4">
                      Thêm các địa điểm cho hệ thống hoặc khởi tạo dữ liệu mặc định
                    </p>
                    <div className="flex gap-2 justify-center">
                      <Button onClick={handleInitializeAllMasterData} disabled={isInitializing}>
                        {isInitializing ? (
                          <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent mr-2" />
                        ) : (
                          <Zap className="mr-2 h-4 w-4" />
                        )}
                        {isInitializing ? "Đang khởi tạo..." : "Khởi tạo mặc định"}
                      </Button>
                      <Button 
                        onClick={() => {
                          setSelectedLocation(null);
                          setLocationFormData({
                            code: '',
                            label: '',
                            is_active: true,
                            sort_order: locationOptions.length + 1
                          });
                          setIsLocationDialogOpen(true);
                        }}
                        variant="outline"
                      >
                        <Plus className="mr-2 h-4 w-4" />
                        Thêm thủ công
                      </Button>
                    </div>
                  </div>
                }
              />
            </TabsContent>

            {/* Sources Tab */}
            <TabsContent value="sources" className="mt-6">
              <ListView
                title="Nguồn ứng viên"
                description="Quản lý các nguồn tuyển dụng ứng viên"
                items={Array.isArray(candidateSources) ? candidateSources : []}
                renderItem={(source: CandidateSource, index: number) => (
                  <MobileCard
                    key={source?.id || index}
                    title={source?.label || 'N/A'}
                    subtitle={source?.description || `Mã: ${source?.code || 'N/A'}`}
                    status={source?.is_active ? 
                      { label: "Hoạt động", variant: "default" } : 
                      { label: "Tạm dừng", variant: "secondary" }
                    }
                    metadata={[
                      { label: "Mã", value: source?.code || 'N/A' },
                      { label: "Thứ tự", value: source?.sort_order?.toString() || "0" }
                    ]}
                  />
                )}
                loading={loading}
                actions={
                  <div className="flex gap-2">
                    <Button
                      onClick={handleInitializeSources}
                      disabled={isInitializing}
                      variant="outline"
                    >
                      {isInitializing ? (
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent mr-2" />
                      ) : (
                        <Database className="w-4 h-4 mr-2" />
                      )}
                      {isInitializing ? "Đang khởi tạo..." : "Khởi tạo mặc định"}
                    </Button>
                  </div>
                }
                emptyState={
                  <div className="text-center py-12">
                    <Database className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                    <h3 className="text-lg font-semibold">Chưa có nguồn ứng viên nào</h3>
                    <p className="text-muted-foreground mb-4">
                      Khởi tạo dữ liệu mặc định để bắt đầu sử dụng
                    </p>
                    <Button onClick={handleInitializeSources}>
                      <Database className="mr-2 h-4 w-4" />
                      Khởi tạo nguồn mặc định
                    </Button>
                  </div>
                }
              />
            </TabsContent>

            {/* Email Templates Tab */}
            <TabsContent value="emails" className="mt-6">
              <ListView
                title="Email Templates"
                description="Quản lý mẫu email cho quy trình tuyển dụng"
                items={Array.isArray(emailTemplates) ? emailTemplates : []}
                renderItem={(template: EmailTemplate, index: number) => (
                  <MobileCard
                    key={template?.id || index}
                    title={template?.name || 'N/A'}
                    subtitle={template?.subject || 'Không có tiêu đề'}
                    status={template?.is_active ? 
                      { label: "Hoạt động", variant: "default" } : 
                      { label: "Tạm dừng", variant: "secondary" }
                    }
                    metadata={[
                      { label: "Loại", value: getEmailTypeLabel(template?.type || 'custom') },
                      { label: "Biến số", value: `${template?.variables?.length || 0} biến` }
                    ]}
                    actions={
                      <div className="flex gap-1">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setSelectedEmailTemplate(template);
                            setEmailTemplateFormData(template);
                            setIsEmailTemplateDialogOpen(true);
                          }}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                      </div>
                    }
                  />
                )}
                loading={loading}
                actions={
                  <Button onClick={() => {
                    setSelectedEmailTemplate(null);
                    setEmailTemplateFormData({
                      name: '',
                      type: 'custom',
                      subject: '',
                      content: '',
                      variables: [],
                      is_active: true
                    });
                    setIsEmailTemplateDialogOpen(true);
                  }}>
                    <Plus className="w-4 h-4 mr-2" />
                    Thêm mẫu email
                  </Button>
                }
                emptyState={
                  <div className="text-center py-12">
                    <Mail className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                    <h3 className="text-lg font-semibold">Chưa có mẫu email nào</h3>
                    <p className="text-muted-foreground mb-4">
                      Tạo mẫu email đầu tiên cho quy trình tuyển dụng
                    </p>
                    <Button onClick={() => {
                      setSelectedEmailTemplate(null);
                      setEmailTemplateFormData({
                        name: '',
                        type: 'custom',
                        subject: '',
                        content: '',
                        variables: [],
                        is_active: true
                      });
                      setIsEmailTemplateDialogOpen(true);
                    }}>
                      <Plus className="mr-2 h-4 w-4" />
                      Tạo mẫu email
                    </Button>
                  </div>
                }
              />
            </TabsContent>
          </Tabs>
        </div>
      </ResponsiveContainer>

      {/* Gender Options Dialog */}
      <Dialog open={isGenderDialogOpen} onOpenChange={setIsGenderDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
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
              />
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="gender-label">Tên hiển thị *</Label>
              <Input
                id="gender-label"
                value={genderFormData.label || ""}
                onChange={(e) => setGenderFormData(prev => ({ ...prev, label: e.target.value }))}
                placeholder="Nam, Nữ, Khác..."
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
      </Dialog>

      {/* Location Options Dialog */}
      <Dialog open={isLocationDialogOpen} onOpenChange={setIsLocationDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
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
              />
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="location-label">Tên hiển thị *</Label>
              <Input
                id="location-label"
                value={locationFormData.label || ""}
                onChange={(e) => setLocationFormData(prev => ({ ...prev, label: e.target.value }))}
                placeholder="Hà Nội, Hồ Chí Minh..."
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
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!itemToDelete} onOpenChange={() => setItemToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xác nhận xóa</AlertDialogTitle>
            <AlertDialogDescription>
              Bạn có chắc chắn muốn xóa "{(itemToDelete?.item as Record<string, unknown>)?.label || (itemToDelete?.item as Record<string, unknown>)?.name || 'mục này'}"? 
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
      </AlertDialog>

      {/* Email Template Dialog */}
      <Dialog open={isEmailTemplateDialogOpen} onOpenChange={setIsEmailTemplateDialogOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-auto">
          <DialogHeader>
            <DialogTitle>
              {selectedEmailTemplate ? "Sửa mẫu email" : "Thêm mẫu email"}
            </DialogTitle>
            <DialogDescription>
              Tạo hoặc chỉnh sửa mẫu email cho quy trình tuyển dụng
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="email-name">Tên mẫu *</Label>
                <Input
                  id="email-name"
                  value={emailTemplateFormData.name || ""}
                  onChange={(e) => setEmailTemplateFormData(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Ví dụ: Thư mời phỏng vấn"
                />
              </div>
              
              <div className="grid gap-2">
                <Label htmlFor="email-type">Loại mẫu</Label>
                <Select
                  value={emailTemplateFormData.type || "custom"}
                  onValueChange={(value) => setEmailTemplateFormData(prev => ({ ...prev, type: value as EmailTemplate['type'] }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="interview_invitation">Mời phỏng vấn</SelectItem>
                    <SelectItem value="rejection">Từ chối</SelectItem>
                    <SelectItem value="offer">Chào mừng</SelectItem>
                    <SelectItem value="follow_up">Theo dõi</SelectItem>
                    <SelectItem value="reminder">Nhắc nhở</SelectItem>
                    <SelectItem value="custom">Tùy chỉnh</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="email-subject">Tiêu đề email *</Label>
              <Input
                id="email-subject"
                value={emailTemplateFormData.subject || ""}
                onChange={(e) => setEmailTemplateFormData(prev => ({ ...prev, subject: e.target.value }))}
                placeholder="Ví dụ: Thư mời phỏng vấn - {{position}}"
              />
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="email-content">Nội dung email *</Label>
              <Textarea
                id="email-content"
                value={emailTemplateFormData.content || ""}
                onChange={(e) => setEmailTemplateFormData(prev => ({ ...prev, content: e.target.value }))}
                placeholder="Nhập nội dung email. Sử dụng {{tênBiến}} để tạo biến động..."
                rows={8}
                className="font-mono text-sm"
              />
              <p className="text-xs text-muted-foreground">
                Sử dụng {"{{"} và {"}}"} để tạo biến động. Ví dụ: {"{"}{"candidateName"}{"}"}
              </p>
            </div>
            
            <div className="flex items-center space-x-2">
              <Switch
                id="email-active"
                checked={emailTemplateFormData.is_active !== false}
                onCheckedChange={(checked) => setEmailTemplateFormData(prev => ({ ...prev, is_active: checked }))}
              />
              <Label htmlFor="email-active">Kích hoạt mẫu</Label>
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEmailTemplateDialogOpen(false)}>
              <X className="w-4 h-4 mr-2" />
              Hủy
            </Button>
            <Button onClick={() => {
              // Save email template logic here
              toast({
                title: "Thông báo",
                description: "Tính năng này sẽ được bổ sung sau khi setup database email_templates table",
              });
              setIsEmailTemplateDialogOpen(false);
            }}>
              <Save className="w-4 h-4 mr-2" />
              Lưu
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ImprovedMasterDataManagement;