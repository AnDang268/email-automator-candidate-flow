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

  // Delete confirmation state
  const [itemToDelete, setItemToDelete] = useState<{
    type: 'source' | 'gender' | 'location';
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
      
      const [genderResponse, locationResponse, sourcesResponse] = await Promise.all([
        supabase.from("gender_options").select("*").order("sort_order"),
        supabase.from("location_options").select("*").order("sort_order"),
        supabase.from("candidate_sources").select("*").order("name")
      ]);

      // Handle missing tables gracefully
      if (genderResponse.error && genderResponse.error.code === '42P01') {
        console.warn("gender_options table does not exist");
        setGenderOptions([]);
      } else if (genderResponse.error) {
        throw genderResponse.error;
      } else {
        setGenderOptions(genderResponse.data || []);
      }

      if (locationResponse.error && locationResponse.error.code === '42P01') {
        console.warn("location_options table does not exist");
        setLocationOptions([]);
      } else if (locationResponse.error) {
        throw locationResponse.error;
      } else {
        setLocationOptions(locationResponse.data || []);
      }

      if (sourcesResponse.error && sourcesResponse.error.code === '42P01') {
        console.warn("candidate_sources table does not exist");
        setCandidateSources([]);
      } else if (sourcesResponse.error) {
        throw sourcesResponse.error;
      } else {
        setCandidateSources(sourcesResponse.data || []);
      }

    } catch (error) {
      console.error("Error fetching master data:", error);
      toast({
        title: "Lỗi",
        description: "Không thể tải dữ liệu danh mục",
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
      
      toast({
        title: "Chẩn đoán hoàn thành",
        description: "Kiểm tra console để xem báo cáo chi tiết",
      });
      
      // Also show key issues in toast if any
      if (!health.connected) {
        toast({
          title: "Lỗi kết nối",
          description: "Không thể kết nối đến database",
          variant: "destructive",
        });
      } else {
        const missingTables = Object.entries(health.tables || {})
          .filter(([_, info]) => !info.exists)
          .map(([name, _]) => name);
        
        if (missingTables.length > 0) {
          toast({
            title: `Thiếu ${missingTables.length} bảng`,
            description: `Bảng thiếu: ${missingTables.join(', ')}`,
            variant: "destructive",
          });
        }
      }
    } catch (error) {
      console.error("Database diagnostic error:", error);
      toast({
        title: "Lỗi chẩn đoán",
        description: "Không thể chạy chẩn đoán database",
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
              value={candidateSources.length}
              description="Tổng số nguồn"
              icon={<Users className="h-4 w-4" />}
              loading={loading}
            />
            <StatsCard
              title="Tùy chọn giới tính"
              value={genderOptions.length}
              description="Tổng số tùy chọn"
              icon={<Users className="h-4 w-4" />}
              loading={loading}
            />
            <StatsCard
              title="Địa điểm"
              value={locationOptions.length}
              description="Tổng số địa điểm"
              icon={<MapPin className="h-4 w-4" />}
              loading={loading}
            />
            <StatsCard
              title="Đang hoạt động"
              value={
                candidateSources.filter(s => s.is_active).length + 
                genderOptions.filter(g => g.is_active).length +
                locationOptions.filter(l => l.is_active).length
              }
              description="Tổng số đang dùng"
              icon={<CheckCircle className="h-4 w-4" />}
              loading={loading}
            />
          </ResponsiveGrid>

          {/* Main Content Tabs */}
          <Tabs defaultValue="genders" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="genders">Giới tính ({genderOptions.length})</TabsTrigger>
              <TabsTrigger value="locations">Địa điểm ({locationOptions.length})</TabsTrigger>
              <TabsTrigger value="sources">Nguồn ứng viên ({candidateSources.length})</TabsTrigger>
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
              Bạn có chắc chắn muốn xóa "{(itemToDelete?.item as any)?.label || 'mục này'}"? 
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
    </div>
  );
};

export default ImprovedMasterDataManagement;