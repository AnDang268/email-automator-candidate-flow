import { useState, useEffect, useCallback } from "react";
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
import { useToast } from "@/hooks/use-toast";
import { usePermissions } from "@/hooks/usePermissions";
import { supabase } from "@/integrations/supabase/client";
import CandidateSourceService, {
  CandidateSource,
} from "@/services/candidateSourceService";
import { CandidateSourceInitializer } from "@/services/candidateSourceInitializer";
import {
  Database,
  Plus,
  Edit,
  RefreshCw,
  CheckCircle,
  Users,
  MapPin,
  Building,
  Search,
} from "lucide-react";
import PositionsManagement from "@/components/PositionsManagement";
import { useTableExport } from "@/hooks/useTableExport";
import { TableActionButtons } from "@/components/ui/table-action-buttons";
import { formatters } from "@/utils/tableExport";

interface GenderOption {
  id: number;
  code: string;
  label: string;
  is_active: boolean;
  sort_order: number;
}

const MasterDataManagement = () => {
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

  // Candidate Sources Filter State
  const [sourceSearchTerm, setSourceSearchTerm] = useState("");
  const [sourceStatusFilter, setSourceStatusFilter] = useState("all");

  // Gender Options State
  const [genderOptions, setGenderOptions] = useState<GenderOption[]>([]);

  // Gender Filter State
  const [genderSearchTerm, setGenderSearchTerm] = useState("");
  const [genderStatusFilter, setGenderStatusFilter] = useState("all");

  // Loading states
  const [loading, setLoading] = useState(true);
  const [isInitializing, setIsInitializing] = useState(false);

  // Export functionality for Candidate Sources
  const sourcesExport = useTableExport({
    filename: "nguon-ung-vien",
    columns: [
      { key: "code", label: "Mã nguồn" },
      { key: "label", label: "Tên nguồn" },
      { key: "description", label: "Mô tả" },
      { key: "is_active", label: "Trạng thái", format: formatters.boolean },
      { key: "sort_order", label: "Thứ tự" },
    ],
  });

  // Export functionality for Gender Options
  const genderExport = useTableExport({
    filename: "tuy-chon-gioi-tinh",
    columns: [
      { key: "code", label: "Mã" },
      { key: "label", label: "Nhãn" },
      { key: "is_active", label: "Trạng thái", format: formatters.boolean },
      { key: "sort_order", label: "Thứ tự" },
    ],
  });

  const fetchAllMasterData = useCallback(async () => {
    try {
      setLoading(true);

      // Fetch candidate sources
      const sources = await CandidateSourceService.getAllSources();
      setCandidateSources(sources);

      // Fetch gender options
      const { data: genders, error: genderError } = await supabase
        .from("gender_options")
        .select("*")
        .order("sort_order");

      if (genderError) {
        console.warn("Gender options not found:", genderError);
        setGenderOptions([
          { id: 1, code: "male", label: "Nam", is_active: true, sort_order: 1 },
          {
            id: 2,
            code: "female",
            label: "Nữ",
            is_active: true,
            sort_order: 2,
          },
          {
            id: 3,
            code: "other",
            label: "Khác",
            is_active: true,
            sort_order: 3,
          },
        ]);
      } else {
        setGenderOptions(genders || []);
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

  useEffect(() => {
    if (can.accessAdminFeatures()) {
      fetchAllMasterData();
    }
  }, [can, fetchAllMasterData]);

  // Check permissions
  if (!can.accessAdminFeatures()) {
    return (
      <div className="flex items-center justify-center p-6">
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-muted-foreground">
              Bạn không có quyền truy cập trang này
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const handleInitializeSources = async () => {
    try {
      setIsInitializing(true);
      const result =
        await CandidateSourceInitializer.initializeCandidateSources();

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

  const handleSourceSave = async () => {
    try {
      if (!sourceFormData.code || !sourceFormData.label) {
        toast({
          title: "Lỗi",
          description: "Vui lòng điền đầy đủ thông tin",
          variant: "destructive",
        });
        return;
      }

      const { error } = await supabase.from("candidate_sources").upsert({
        ...sourceFormData,
        is_active: sourceFormData.is_active ?? true,
      });

      if (error) throw error;

      toast({
        title: "Thành công",
        description: selectedSource
          ? "Đã cập nhật nguồn thành công"
          : "Đã tạo nguồn mới thành công",
      });

      setIsSourceDialogOpen(false);
      setSelectedSource(null);
      setSourceFormData({});
      fetchAllMasterData();
    } catch (error) {
      console.error("Error saving source:", error);
      toast({
        title: "Lỗi",
        description: "Không thể lưu nguồn ứng viên",
        variant: "destructive",
      });
    }
  };

  const getStatusBadge = (isActive: boolean) => (
    <Badge variant={isActive ? "default" : "secondary"}>
      {isActive ? "Hoạt động" : "Tạm dừng"}
    </Badge>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center p-6">
        <div className="text-center">
          <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p>Đang tải dữ liệu...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-[1170px] p-6 space-y-6">
      <div className="flex justify-between items-center mb-8">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold flex items-center gap-3 text-primary">
            <Database className="h-8 w-8 text-accent" />
            Quản lý Danh mục
          </h1>
          <p className="text-muted-foreground text-lg">
            Quản lý các dữ liệu danh mục chính trong hệ thống HR
          </p>
        </div>
      </div>

      <Tabs defaultValue="sources" className="w-full">
        <div className="overflow-x-auto">
          <TabsList className="grid w-full grid-cols-4 min-w-[640px] h-20 p-2 bg-muted/50 rounded-xl border shadow-sm">
            <TabsTrigger
              value="sources"
              className="flex items-center gap-3 py-4 px-6 text-lg font-semibold data-[state=active]:bg-white data-[state=active]:shadow-md data-[state=active]:text-primary transition-all duration-200"
            >
              <Users className="h-6 w-6" />
              <span>Nguồn ứng viên</span>
            </TabsTrigger>
            <TabsTrigger
              value="positions"
              className="flex items-center gap-3 py-4 px-6 text-lg font-semibold data-[state=active]:bg-white data-[state=active]:shadow-md data-[state=active]:text-primary transition-all duration-200"
            >
              <Building className="h-6 w-6" />
              <span>Vị trí tuyển dụng</span>
            </TabsTrigger>
            <TabsTrigger
              value="genders"
              className="flex items-center gap-3 py-4 px-6 text-lg font-semibold data-[state=active]:bg-white data-[state=active]:shadow-md data-[state=active]:text-primary transition-all duration-200"
            >
              <Users className="h-6 w-6" />
              <span>Giới tính</span>
            </TabsTrigger>
            <TabsTrigger
              value="locations"
              className="flex items-center gap-3 py-4 px-6 text-lg font-semibold data-[state=active]:bg-white data-[state=active]:shadow-md data-[state=active]:text-primary transition-all duration-200"
            >
              <MapPin className="h-6 w-6" />
              <span>Địa điểm (Sắp có)</span>
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="sources" className="space-y-4 mt-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Nguồn ứng viên
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  Quản lý các nguồn tuyển dụng ứng viên
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={handleInitializeSources}
                  disabled={isInitializing}
                >
                  {isInitializing ? (
                    <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <CheckCircle className="h-4 w-4 mr-2" />
                  )}
                  Khởi tạo nguồn chuẩn
                </Button>
                <Dialog
                  open={isSourceDialogOpen}
                  onOpenChange={setIsSourceDialogOpen}
                >
                  <DialogTrigger asChild>
                    <Button
                      onClick={() => {
                        setSelectedSource(null);
                        setSourceFormData({
                          code: "",
                          label: "",
                          description: "",
                          is_active: true,
                          sort_order: 99,
                        });
                      }}
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Thêm nguồn
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-[95vw] sm:max-w-[800px] max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                      <DialogTitle>
                        {selectedSource ? "Chỉnh sửa nguồn" : "Thêm nguồn mới"}
                      </DialogTitle>
                      <DialogDescription>
                        Điền thông tin nguồn ứng viên
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="code">Mã nguồn</Label>
                          <Input
                            id="code"
                            value={sourceFormData.code || ""}
                            onChange={(e) =>
                              setSourceFormData({
                                ...sourceFormData,
                                code: e.target.value.toUpperCase(),
                              })
                            }
                            placeholder="VD: WEBSITE"
                            className="min-h-[44px] md:min-h-[40px]"
                          />
                        </div>
                        <div>
                          <Label htmlFor="label">Tên nguồn</Label>
                          <Input
                            id="label"
                            value={sourceFormData.label || ""}
                            onChange={(e) =>
                              setSourceFormData({
                                ...sourceFormData,
                                label: e.target.value,
                              })
                            }
                            placeholder="VD: Trang web công ty"
                            className="min-h-[44px] md:min-h-[40px]"
                          />
                        </div>
                      </div>
                      <div>
                        <Label htmlFor="description">Mô tả</Label>
                        <Textarea
                          id="description"
                          value={sourceFormData.description || ""}
                          onChange={(e) =>
                            setSourceFormData({
                              ...sourceFormData,
                              description: e.target.value,
                            })
                          }
                          placeholder="Mô tả chi tiết về nguồn này"
                        />
                      </div>
                      <div className="flex items-center space-x-2">
                        <Switch
                          id="is_active"
                          checked={sourceFormData.is_active ?? true}
                          onCheckedChange={(checked) =>
                            setSourceFormData({
                              ...sourceFormData,
                              is_active: checked,
                            })
                          }
                        />
                        <Label htmlFor="is_active">Kích hoạt</Label>
                      </div>
                    </div>
                    <DialogFooter className="flex-col-reverse sm:flex-row gap-2">
                      <Button
                        variant="outline"
                        onClick={() => setIsSourceDialogOpen(false)}
                        className="min-h-[44px] md:min-h-[40px] w-full sm:w-auto"
                      >
                        Hủy
                      </Button>
                      <Button
                        onClick={handleSourceSave}
                        className="min-h-[44px] md:min-h-[40px] w-full sm:w-auto"
                      >
                        Lưu
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent>
              {/* Search and Filters */}
              <div className="space-y-4 mb-6">
                <div className="flex flex-col md:flex-row gap-4">
                  <div className="flex-1 relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Tìm kiếm nguồn ứng viên..."
                      value={sourceSearchTerm}
                      onChange={(e) => setSourceSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  <select
                    value={sourceStatusFilter}
                    onChange={(e) => setSourceStatusFilter(e.target.value)}
                    className="px-3 py-2 border rounded-md bg-background"
                    aria-label="Lọc theo trạng thái"
                  >
                    <option value="all">Tất cả trạng thái</option>
                    <option value="active">Hoạt động</option>
                    <option value="inactive">Tạm dừng</option>
                  </select>
                </div>
                <div className="flex justify-end">
                  <TableActionButtons
                    onExportCSV={() =>
                      sourcesExport.exportCSV(
                        candidateSources.filter((source) => {
                          const matchesSearch =
                            sourceSearchTerm === "" ||
                            source.code
                              .toLowerCase()
                              .includes(sourceSearchTerm.toLowerCase()) ||
                            source.label
                              .toLowerCase()
                              .includes(sourceSearchTerm.toLowerCase()) ||
                            (source.description &&
                              source.description
                                .toLowerCase()
                                .includes(sourceSearchTerm.toLowerCase()));
                          const matchesStatus =
                            sourceStatusFilter === "all" ||
                            (sourceStatusFilter === "active" &&
                              source.is_active) ||
                            (sourceStatusFilter === "inactive" &&
                              !source.is_active);
                          return matchesSearch && matchesStatus;
                        }),
                      )
                    }
                    onExportExcel={() =>
                      sourcesExport.exportExcel(
                        candidateSources.filter((source) => {
                          const matchesSearch =
                            sourceSearchTerm === "" ||
                            source.code
                              .toLowerCase()
                              .includes(sourceSearchTerm.toLowerCase()) ||
                            source.label
                              .toLowerCase()
                              .includes(sourceSearchTerm.toLowerCase()) ||
                            (source.description &&
                              source.description
                                .toLowerCase()
                                .includes(sourceSearchTerm.toLowerCase()));
                          const matchesStatus =
                            sourceStatusFilter === "all" ||
                            (sourceStatusFilter === "active" &&
                              source.is_active) ||
                            (sourceStatusFilter === "inactive" &&
                              !source.is_active);
                          return matchesSearch && matchesStatus;
                        }),
                      )
                    }
                    showImport={false}
                    showResetColumns={false}
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Mã</TableHead>
                      <TableHead>Tên nguồn</TableHead>
                      <TableHead>Mô tả</TableHead>
                      <TableHead>Trạng thái</TableHead>
                      <TableHead>Thứ tự</TableHead>
                      <TableHead>Thao tác</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {candidateSources
                      .filter((source) => {
                        const matchesSearch =
                          sourceSearchTerm === "" ||
                          source.code
                            .toLowerCase()
                            .includes(sourceSearchTerm.toLowerCase()) ||
                          source.label
                            .toLowerCase()
                            .includes(sourceSearchTerm.toLowerCase()) ||
                          (source.description &&
                            source.description
                              .toLowerCase()
                              .includes(sourceSearchTerm.toLowerCase()));
                        const matchesStatus =
                          sourceStatusFilter === "all" ||
                          (sourceStatusFilter === "active" &&
                            source.is_active) ||
                          (sourceStatusFilter === "inactive" &&
                            !source.is_active);
                        return matchesSearch && matchesStatus;
                      })
                      .map((source) => (
                        <TableRow key={source.id}>
                          <TableCell className="font-mono text-sm">
                            {source.code}
                          </TableCell>
                          <TableCell className="font-medium">
                            {source.label}
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {source.description}
                          </TableCell>
                          <TableCell>
                            {getStatusBadge(source.is_active)}
                          </TableCell>
                          <TableCell>{source.sort_order}</TableCell>
                          <TableCell>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setSelectedSource(source);
                                setSourceFormData(source);
                                setIsSourceDialogOpen(true);
                              }}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="positions" className="space-y-4 mt-6">
          <PositionsManagement />
        </TabsContent>

        <TabsContent value="genders" className="space-y-4 mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Tùy chọn giới tính
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                Quản lý các lựa chọn giới tính cho ứng viên
              </p>
            </CardHeader>
            <CardContent>
              {/* Search and Filters */}
              <div className="space-y-4 mb-6">
                <div className="flex flex-col md:flex-row gap-4">
                  <div className="flex-1 relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Tìm kiếm giới tính..."
                      value={genderSearchTerm}
                      onChange={(e) => setGenderSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  <select
                    value={genderStatusFilter}
                    onChange={(e) => setGenderStatusFilter(e.target.value)}
                    className="px-3 py-2 border rounded-md bg-background"
                    aria-label="Lọc theo trạng thái"
                  >
                    <option value="all">Tất cả trạng thái</option>
                    <option value="active">Hoạt động</option>
                    <option value="inactive">Tạm dừng</option>
                  </select>
                </div>
                <div className="flex justify-end">
                  <TableActionButtons
                    onExportCSV={() =>
                      genderExport.exportCSV(
                        genderOptions.filter((gender) => {
                          const matchesSearch =
                            genderSearchTerm === "" ||
                            gender.code
                              .toLowerCase()
                              .includes(genderSearchTerm.toLowerCase()) ||
                            gender.label
                              .toLowerCase()
                              .includes(genderSearchTerm.toLowerCase());
                          const matchesStatus =
                            genderStatusFilter === "all" ||
                            (genderStatusFilter === "active" &&
                              gender.is_active) ||
                            (genderStatusFilter === "inactive" &&
                              !gender.is_active);
                          return matchesSearch && matchesStatus;
                        }),
                      )
                    }
                    onExportExcel={() =>
                      genderExport.exportExcel(
                        genderOptions.filter((gender) => {
                          const matchesSearch =
                            genderSearchTerm === "" ||
                            gender.code
                              .toLowerCase()
                              .includes(genderSearchTerm.toLowerCase()) ||
                            gender.label
                              .toLowerCase()
                              .includes(genderSearchTerm.toLowerCase());
                          const matchesStatus =
                            genderStatusFilter === "all" ||
                            (genderStatusFilter === "active" &&
                              gender.is_active) ||
                            (genderStatusFilter === "inactive" &&
                              !gender.is_active);
                          return matchesSearch && matchesStatus;
                        }),
                      )
                    }
                    showImport={false}
                    showResetColumns={false}
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Mã</TableHead>
                      <TableHead>Nhãn</TableHead>
                      <TableHead>Trạng thái</TableHead>
                      <TableHead>Thứ tự</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {genderOptions
                      .filter((gender) => {
                        const matchesSearch =
                          genderSearchTerm === "" ||
                          gender.code
                            .toLowerCase()
                            .includes(genderSearchTerm.toLowerCase()) ||
                          gender.label
                            .toLowerCase()
                            .includes(genderSearchTerm.toLowerCase());
                        const matchesStatus =
                          genderStatusFilter === "all" ||
                          (genderStatusFilter === "active" &&
                            gender.is_active) ||
                          (genderStatusFilter === "inactive" &&
                            !gender.is_active);
                        return matchesSearch && matchesStatus;
                      })
                      .map((gender) => (
                        <TableRow key={gender.id}>
                          <TableCell className="font-mono text-sm">
                            {gender.code}
                          </TableCell>
                          <TableCell className="font-medium">
                            {gender.label}
                          </TableCell>
                          <TableCell>
                            {getStatusBadge(gender.is_active)}
                          </TableCell>
                          <TableCell>{gender.sort_order}</TableCell>
                        </TableRow>
                      ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="locations" className="space-y-4 mt-6">
          <Card>
            <CardContent className="pt-6 text-center">
              <MapPin className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-medium mb-2">Quản lý địa điểm</h3>
              <p className="text-muted-foreground">
                Tính năng này sẽ được phát triển trong phiên bản tiếp theo
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default MasterDataManagement;
