import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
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
  DialogFooter,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { usePermissions } from "@/hooks/usePermissions";
import { CalendarEventService } from "@/services/calendarEventService";
import {
  Plus,
  Edit,
  RefreshCw,
  Trash2,
  Search,
  MoreVertical,
  SlidersHorizontal,
  Video,
  Users,
  Calendar,
  Clock,
  UserPlus,
  Star,
  Briefcase,
  Gift,
  Award,
  Bell,
  AlertCircle,
  HelpCircle,
  Folder,
} from "lucide-react";
import { PaginationControls } from "@/components/ui/pagination-controls";

// Mapping from icon name string to Lucide component
const ICON_COMPONENTS: Record<string, any> = {
  video: Video,
  users: Users,
  calendar: Calendar,
  clock: Clock,
  "user-plus": UserPlus,
  star: Star,
  briefcase: Briefcase,
  gift: Gift,
  award: Award,
  bell: Bell,
  "alert-circle": AlertCircle,
  "help-circle": HelpCircle,
  folder: Folder,
};

const PRESET_COLORS = [
  { value: "#3b82f6", name: "Xanh dương" },
  { value: "#8b5cf6", name: "Tím" },
  { value: "#ef4444", name: "Đỏ" },
  { value: "#f59e0b", name: "Cam" },
  { value: "#10b981", name: "Xanh lá" },
  { value: "#06b6d4", name: "Xanh ngọc" },
  { value: "#ec4899", name: "Hồng" },
  { value: "#14b8a6", name: "Teal" },
  { value: "#a855f7", name: "Tím đậm" },
  { value: "#f43f5e", name: "Rose" },
];

export default function SimpleEventTypesManagement() {
  const { toast } = useToast();
  const { can } = usePermissions();

  // State
  const [eventTypes, setEventTypes] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedTypes, setSelectedTypes] = useState<Set<string>>(new Set());
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingType, setEditingType] = useState<any | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Form state
  const [formData, setFormData] = useState({
    code: "",
    name: "",
    description: "",
    color: "#3b82f6",
    icon: "calendar",
    is_active: true,
  });

  const [isCodeManuallyEdited, setIsCodeManuallyEdited] = useState(false);

  useEffect(() => {
    fetchEventTypes();
  }, []);

  const fetchEventTypes = async () => {
    try {
      setLoading(true);
      const data = await CalendarEventService.getAllEventTypes();
      setEventTypes(data || []);
    } catch (error) {
      console.error("Error fetching event types:", error);
      toast({
        title: "Lỗi",
        description: "Không thể tải danh sách loại sự kiện",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const generateSlug = (text: string) => {
    return text
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "") // remove accents
      .replace(/[đĐ]/g, "d")
      .replace(/[^a-z0-9\s_-]/g, "") // remove special chars
      .trim()
      .replace(/[\s_-]+/g, "_"); // replace spaces/dashes with underscore
  };

  const handleNameChange = (nameVal: string) => {
    setFormData((prev) => {
      const updated = { ...prev, name: nameVal };
      if (!editingType && !isCodeManuallyEdited) {
        updated.code = generateSlug(nameVal);
      }
      return updated;
    });
  };

  const handleOpenAddDialog = () => {
    setEditingType(null);
    setFormData({
      code: "",
      name: "",
      description: "",
      color: "#3b82f6",
      icon: "calendar",
      is_active: true,
    });
    setIsCodeManuallyEdited(false);
    setIsDialogOpen(true);
  };

  const handleOpenEditDialog = (type: any) => {
    setEditingType(type);
    setFormData({
      code: type.code,
      name: type.name,
      description: type.description || "",
      color: type.color || "#3b82f6",
      icon: type.icon || "calendar",
      is_active: type.is_active !== false,
    });
    setIsCodeManuallyEdited(true);
    setIsDialogOpen(true);
  };

  const handleSave = async () => {
    if (!formData.name.trim()) {
      toast({
        title: "Cảnh báo",
        description: "Vui lòng nhập tên loại sự kiện",
        variant: "destructive",
      });
      return;
    }

    if (!formData.code.trim()) {
      toast({
        title: "Cảnh báo",
        description: "Vui lòng nhập mã loại sự kiện",
        variant: "destructive",
      });
      return;
    }

    try {
      setLoading(true);
      if (editingType) {
        // Update
        await CalendarEventService.updateEventType(editingType.code, {
          name: formData.name,
          description: formData.description,
          color: formData.color,
          icon: formData.icon,
          is_active: formData.is_active,
        });
        toast({
          title: "Thành công",
          description: "Đã cập nhật loại sự kiện",
        });
      } else {
        // Check duplicate code
        const duplicate = eventTypes.find((t) => t.code === formData.code);
        if (duplicate) {
          toast({
            title: "Lỗi",
            description: "Mã loại sự kiện đã tồn tại. Vui lòng nhập mã khác.",
            variant: "destructive",
          });
          setLoading(false);
          return;
        }

        // Create
        await CalendarEventService.createEventType(formData);
        toast({
          title: "Thành công",
          description: "Đã tạo loại sự kiện mới",
        });
      }
      setIsDialogOpen(false);
      fetchEventTypes();
    } catch (error: any) {
      console.error("Error saving event type:", error);
      toast({
        title: "Lỗi",
        description: error.message || "Đã xảy ra lỗi khi lưu",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (code: string) => {
    if (!window.confirm("Bạn có chắc chắn muốn xóa loại sự kiện này? Hành động này không thể hoàn tác.")) {
      return;
    }

    try {
      setLoading(true);
      await CalendarEventService.deleteEventType(code);
      toast({
        title: "Thành công",
        description: "Đã xóa loại sự kiện",
      });
      fetchEventTypes();
    } catch (error: any) {
      console.error("Error deleting event type:", error);
      toast({
        title: "Lỗi",
        description: "Không thể xóa loại sự kiện. Có thể loại sự kiện này đang được sử dụng.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStatus = async (type: any, newStatus: boolean) => {
    try {
      await CalendarEventService.updateEventType(type.code, {
        is_active: newStatus,
      });
      toast({
        title: "Thành công",
        description: `Đã ${newStatus ? "kích hoạt" : "khóa"} loại sự kiện`,
      });
      fetchEventTypes();
    } catch (error) {
      console.error("Error toggling event type status:", error);
      toast({
        title: "Lỗi",
        description: "Không thể thay đổi trạng thái",
        variant: "destructive",
      });
    }
  };

  const handleToggleSelectAll = () => {
    if (selectedTypes.size === filteredTypes.length) {
      setSelectedTypes(new Set());
    } else {
      setSelectedTypes(new Set(filteredTypes.map((t) => t.code)));
    }
  };

  const handleToggleSelect = (code: string) => {
    const next = new Set(selectedTypes);
    if (next.has(code)) {
      next.delete(code);
    } else {
      next.add(code);
    }
    setSelectedTypes(next);
  };

  const handleBulkDelete = async () => {
    if (selectedTypes.size === 0) return;

    if (
      !window.confirm(
        `Bạn có chắc chắn muốn xóa ${selectedTypes.size} loại sự kiện đã chọn?`
      )
    ) {
      return;
    }

    try {
      setLoading(true);
      const codes = Array.from(selectedTypes);
      let successCount = 0;
      let failCount = 0;

      for (const code of codes) {
        try {
          await CalendarEventService.deleteEventType(code);
          successCount++;
        } catch {
          failCount++;
        }
      }

      toast({
        title: "Kết quả",
        description: `Đã xóa thành công ${successCount} loại sự kiện.${
          failCount > 0 ? ` Thất bại ${failCount} loại sự kiện do đang được sử dụng.` : ""
        }`,
      });

      setSelectedTypes(new Set());
      fetchEventTypes();
    } catch (error) {
      console.error("Error in bulk delete:", error);
    } finally {
      setLoading(false);
    }
  };

  // Filters
  const filteredTypes = eventTypes.filter((type) => {
    const matchesSearch =
      type.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      type.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (type.description &&
        type.description.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && type.is_active !== false) ||
      (statusFilter === "inactive" && type.is_active === false);

    return matchesSearch && matchesStatus;
  });

  // Pagination
  const totalPages = Math.ceil(filteredTypes.length / itemsPerPage);
  const paginatedTypes = filteredTypes.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const getIconComponent = (iconName: string) => {
    const IconComp = ICON_COMPONENTS[iconName] || HelpCircle;
    return <IconComp className="w-4 h-4 text-slate-500" />;
  };

  return (
    <div className="space-y-4">
      {/* 3. Compact & Unified Dashboard Toolbar (as per AGENTS.md rules) */}
      <div className="bg-slate-50/50 border border-slate-200/60 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Left grouping */}
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative w-full max-w-md">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              type="text"
              placeholder="Tìm theo tên, mã hoặc mô tả loại sự kiện..."
              className="pl-9 h-9 text-xs"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
            />
          </div>

          <Select
            value={statusFilter}
            onValueChange={(val) => {
              setStatusFilter(val);
              setCurrentPage(1);
            }}
          >
            <SelectTrigger className="w-[150px] h-9 text-xs">
              <SlidersHorizontal className="w-3.5 h-3.5 mr-2 text-slate-400" />
              <SelectValue placeholder="Trạng thái" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all" className="text-xs">Tất cả trạng thái</SelectItem>
              <SelectItem value="active" className="text-xs">Đang hoạt động</SelectItem>
              <SelectItem value="inactive" className="text-xs">Đang khóa</SelectItem>
            </SelectContent>
          </Select>

          {selectedTypes.size > 0 && can.deleteMasterData() && (
            <Button
              variant="destructive"
              size="sm"
              onClick={handleBulkDelete}
              className="h-9 text-xs px-3 font-semibold"
            >
              <Trash2 className="w-3.5 h-3.5 mr-1.5" />
              Xóa đã chọn ({selectedTypes.size})
            </Button>
          )}
        </div>

        {/* Right grouping */}
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchEventTypes}
            disabled={loading}
            className="h-9 text-xs px-3"
          >
            <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${loading ? "animate-spin" : ""}`} />
            Làm mới
          </Button>

          {can.addMasterData() && (
            <Button
              size="sm"
              onClick={handleOpenAddDialog}
              className="h-9 text-xs px-3 font-semibold"
            >
              <Plus className="w-3.5 h-3.5 mr-1.5" />
              Thêm loại sự kiện
            </Button>
          )}
        </div>
      </div>

      {/* Table grid */}
      <Card className="border border-slate-100 shadow-sm rounded-xl overflow-hidden">
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-slate-50/75 border-b border-slate-100">
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-[40px] text-center">
                  <Checkbox
                    checked={
                      filteredTypes.length > 0 &&
                      selectedTypes.size === filteredTypes.length
                    }
                    onCheckedChange={handleToggleSelectAll}
                  />
                </TableHead>
                {/* 1. STT column (Index) standard as per AGENTS.md */}
                <TableHead className="w-[60px] text-center font-bold text-slate-700">STT</TableHead>
                <TableHead className="w-[120px] font-bold text-slate-700">Mã loại</TableHead>
                <TableHead className="w-[180px] font-bold text-slate-700">Tên hiển thị</TableHead>
                <TableHead className="w-[100px] text-center font-bold text-slate-700">Icon & Màu</TableHead>
                <TableHead className="font-bold text-slate-700">Mô tả</TableHead>
                <TableHead className="w-[140px] text-center font-bold text-slate-700">Trạng thái</TableHead>
                <TableHead className="w-[100px] text-center font-bold text-slate-700">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-slate-400">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-slate-300" />
                    Đang tải dữ liệu...
                  </TableCell>
                </TableRow>
              ) : paginatedTypes.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-slate-400">
                    Không tìm thấy loại sự kiện nào
                  </TableCell>
                </TableRow>
              ) : (
                paginatedTypes.map((type, idx) => {
                  const sttIndex = (currentPage - 1) * itemsPerPage + idx + 1;
                  return (
                    <TableRow key={type.code} className="hover:bg-slate-50/40">
                      <TableCell className="text-center">
                        <Checkbox
                          checked={selectedTypes.has(type.code)}
                          onCheckedChange={() => handleToggleSelect(type.code)}
                        />
                      </TableCell>
                      {/* Dynamic STT rendering */}
                      <TableCell className="text-center text-slate-500 font-medium">
                        {sttIndex}
                      </TableCell>
                      <TableCell className="font-semibold text-slate-800">
                        <code>{type.code}</code>
                      </TableCell>
                      <TableCell className="font-medium text-slate-800">
                        {type.name}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-center gap-2">
                          <div className="p-1.5 rounded-lg border border-slate-100 bg-slate-50 flex items-center justify-center">
                            {getIconComponent(type.icon)}
                          </div>
                          <div
                            className="w-4 h-4 rounded-full border border-white shadow-sm shrink-0"
                            style={{ backgroundColor: type.color }}
                            title={type.color}
                          />
                        </div>
                      </TableCell>
                      <TableCell className="text-slate-500 text-xs max-w-xs truncate" title={type.description || ""}>
                        {type.description || <span className="italic text-slate-300">Không có mô tả</span>}
                      </TableCell>
                      {/* 2. Toggle directly in Trạng thái column (as per AGENTS.md) */}
                      <TableCell className="text-center">
                        <div className="flex items-center justify-center gap-2">
                          <Switch
                            checked={type.is_active !== false}
                            onCheckedChange={(checked) => handleToggleStatus(type, checked)}
                            disabled={!can.editMasterData()}
                          />
                          <Badge
                            variant={type.is_active !== false ? "success" : "secondary"}
                            className="text-[10px] px-1.5 py-0"
                          >
                            {type.is_active !== false ? "Đang hoạt động" : "Đã khóa"}
                          </Badge>
                        </div>
                      </TableCell>
                      {/* 2. Decluttering Table Actions: Sửa is standalone, other actions in DropdownMenu */}
                      <TableCell className="text-center">
                        <div className="flex items-center justify-center gap-1">
                          {can.editMasterData() ? (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg"
                              onClick={() => handleOpenEditDialog(type)}
                              title="Chỉnh sửa"
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                          ) : (
                            <span className="text-xs text-slate-300">-</span>
                          )}

                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg"
                              >
                                <MoreVertical className="w-4 h-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-[140px]">
                              {type.is_active !== false ? (
                                <DropdownMenuItem
                                  className="text-xs font-medium cursor-pointer"
                                  onClick={() => handleToggleStatus(type, false)}
                                  disabled={!can.editMasterData()}
                                >
                                  Khóa
                                </DropdownMenuItem>
                              ) : (
                                <DropdownMenuItem
                                  className="text-xs font-medium cursor-pointer"
                                  onClick={() => handleToggleStatus(type, true)}
                                  disabled={!can.editMasterData()}
                                >
                                  Kích hoạt
                                </DropdownMenuItem>
                              )}
                              {can.deleteMasterData() && (
                                <DropdownMenuItem
                                  className="text-xs font-medium text-red-600 hover:text-red-700 hover:bg-red-50 focus:text-red-700 focus:bg-red-50 cursor-pointer"
                                  onClick={() => handleDelete(type.code)}
                                >
                                  Xóa
                                </DropdownMenuItem>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>

          {totalPages > 1 && (
            <div className="p-4 border-t border-slate-100">
              <PaginationControls
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="w-[95vw] sm:max-w-[550px] rounded-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingType ? "Chỉnh sửa loại sự kiện" : "Thêm loại sự kiện mới"}
            </DialogTitle>
            <DialogDescription>
              Loại sự kiện sẽ hiển thị trên lịch làm việc của công ty và phân loại các cuộc hẹn.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="type_name" className="text-xs font-semibold">Tên loại sự kiện *</Label>
                <Input
                  id="type_name"
                  value={formData.name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="Ví dụ: Hội thảo, Seminar..."
                  className="h-10 text-xs"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="type_code" className="text-xs font-semibold">Mã loại sự kiện *</Label>
                <Input
                  id="type_code"
                  value={formData.code}
                  onChange={(e) => {
                    setFormData({ ...formData, code: generateSlug(e.target.value) });
                    setIsCodeManuallyEdited(true);
                  }}
                  disabled={!!editingType}
                  placeholder="Ví dụ: hoi_thao"
                  className="h-10 text-xs font-mono bg-slate-50 disabled:opacity-75"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="type_desc" className="text-xs font-semibold">Mô tả chi tiết</Label>
              <Input
                id="type_desc"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Ghi chú thêm về loại sự kiện..."
                className="h-10 text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs font-semibold">Màu sắc hiển thị</Label>
                <Select
                  value={formData.color}
                  onValueChange={(val) => setFormData({ ...formData, color: val })}
                >
                  <SelectTrigger className="h-10 text-xs">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-3.5 h-3.5 rounded-full border border-slate-200"
                        style={{ backgroundColor: formData.color }}
                      />
                      <SelectValue placeholder="Chọn màu" />
                    </div>
                  </SelectTrigger>
                  <SelectContent>
                    {PRESET_COLORS.map((c) => (
                      <SelectItem key={c.value} value={c.value} className="text-xs">
                        <div className="flex items-center gap-2">
                          <div
                            className="w-3.5 h-3.5 rounded-full border border-slate-200"
                            style={{ backgroundColor: c.value }}
                          />
                          <span>{c.name}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-semibold">Biểu tượng (Icon)</Label>
                <Select
                  value={formData.icon}
                  onValueChange={(val) => setFormData({ ...formData, icon: val })}
                >
                  <SelectTrigger className="h-10 text-xs">
                    <div className="flex items-center gap-2">
                      <div className="p-1 rounded bg-slate-100 flex items-center justify-center shrink-0">
                        {getIconComponent(formData.icon)}
                      </div>
                      <span className="capitalize">{formData.icon.replace("-", " ")}</span>
                    </div>
                  </SelectTrigger>
                  <SelectContent>
                    {Object.keys(ICON_COMPONENTS).map((iconName) => {
                      const IconItem = ICON_COMPONENTS[iconName];
                      return (
                        <SelectItem key={iconName} value={iconName} className="text-xs">
                          <div className="flex items-center gap-2">
                            <IconItem className="w-4 h-4 text-slate-500" />
                            <span className="capitalize">{iconName.replace("-", " ")}</span>
                          </div>
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <Switch
                id="type_status"
                checked={formData.is_active}
                onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
              />
              <Label htmlFor="type_status" className="text-xs font-semibold cursor-pointer">
                Kích hoạt trạng thái hoạt động
              </Label>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0 mt-4">
            <Button
              variant="outline"
              onClick={() => setIsDialogOpen(false)}
              className="h-10 text-xs"
            >
              Hủy
            </Button>
            <Button
              onClick={handleSave}
              className="h-10 text-xs"
            >
              {editingType ? "Cập nhật" : "Tạo mới"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
