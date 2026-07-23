/**
 * ⚙️ App Configuration Manager - Complete CRUD Management
 *
 * Full CRUD operations for application configuration settings
 */

import { useState, useEffect, useCallback } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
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
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Plus,
  Edit,
  Trash2,
  Save,
  X,
  Settings,
  Search,
  RefreshCw,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  Database,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";

interface AppConfig {
  id: string;
  key: string;
  value?: string;
  encrypted_value?: string;
  description?: string;
  category: string;
  data_type: "string" | "number" | "boolean" | "json";
  is_encrypted: boolean;
  is_public: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  created_by?: string;
  updated_by?: string;
}

type FormData = {
  key: string;
  value: string;
  description: string;
  category: string;
  data_type: "string" | "number" | "boolean" | "json";
  is_encrypted: boolean;
  is_public: boolean;
  is_active: boolean;
};

const defaultFormData: FormData = {
  key: "",
  value: "",
  description: "",
  category: "general",
  data_type: "string",
  is_encrypted: false,
  is_public: false,
  is_active: true,
};

const categoryOptions = [
  { value: "general", label: "General", icon: "⚙️" },
  { value: "ui", label: "UI/UX", icon: "🎨" },
  { value: "email", label: "Email", icon: "📧" },
  { value: "security", label: "Security", icon: "🔒" },
  { value: "supabase", label: "Supabase", icon: "🗄️" },
  { value: "excel", label: "Excel", icon: "📊" },
  { value: "ai", label: "AI/ML", icon: "🤖" },
  { value: "webhook", label: "Webhooks", icon: "🔗" },
];

const dataTypeOptions = [
  { value: "string", label: "String (Text)", icon: "📝" },
  { value: "number", label: "Number", icon: "🔢" },
  { value: "boolean", label: "Boolean (True/False)", icon: "✓" },
  { value: "json", label: "JSON Object", icon: "{ }" },
];

export const AppConfigManager = () => {
  const { user } = useAuth();
  const { toast } = useToast();

  // State
  const [configs, setConfigs] = useState<AppConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingConfig, setEditingConfig] = useState<AppConfig | null>(null);
  const [formData, setFormData] = useState<FormData>(defaultFormData);
  const [saving, setSaving] = useState(false);
  const [showSensitive, setShowSensitive] = useState(false);

  // Load configs
  const loadConfigs = useCallback(async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("app_config")
        .select("*")
        .order("category", { ascending: true })
        .order("key", { ascending: true });

      if (error) throw error;
      setConfigs(data || []);
    } catch (error) {
      console.error("Error loading app configs:", error);
      toast({
        title: "Lỗi tải dữ liệu",
        description: "Không thể tải cấu hình ứng dụng",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadConfigs();
  }, [loadConfigs]);

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      setSaving(true);

      // Validate JSON if data_type is json
      if (formData.data_type === "json") {
        try {
          JSON.parse(formData.value);
        } catch {
          throw new Error("Invalid JSON format");
        }
      }

      const configData = {
        key: formData.key,
        value: formData.is_encrypted ? null : formData.value,
        encrypted_value: formData.is_encrypted ? formData.value : null,
        description: formData.description,
        category: formData.category,
        data_type: formData.data_type,
        is_encrypted: formData.is_encrypted,
        is_public: formData.is_public,
        is_active: formData.is_active,
        updated_at: new Date().toISOString(),
        updated_by: user.id,
      };

      if (editingConfig) {
        // Update existing config
        const { error } = await supabase
          .from("app_config")
          .update(configData)
          .eq("id", editingConfig.id);

        if (error) throw error;

        toast({
          title: "Cập nhật thành công",
          description: "Cấu hình đã được cập nhật",
        });
      } else {
        // Create new config
        const { error } = await supabase.from("app_config").insert([
          {
            ...configData,
            created_by: user.id,
            created_at: new Date().toISOString(),
          },
        ]);

        if (error) throw error;

        toast({
          title: "Tạo thành công",
          description: "Cấu hình mới đã được tạo",
        });
      }

      await loadConfigs();
      handleCloseDialog();
    } catch (error) {
      console.error("Error saving app config:", error);
      toast({
        title: "Lỗi lưu dữ liệu",
        description: error.message || "Không thể lưu cấu hình",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  // Handle delete
  const handleDelete = async (configId: string) => {
    try {
      const { error } = await supabase
        .from("app_config")
        .delete()
        .eq("id", configId);

      if (error) throw error;

      toast({
        title: "Xóa thành công",
        description: "Cấu hình đã được xóa",
      });

      await loadConfigs();
    } catch (error) {
      console.error("Error deleting app config:", error);
      toast({
        title: "Lỗi xóa dữ liệu",
        description: "Không thể xóa cấu hình",
        variant: "destructive",
      });
    }
  };

  // Handle dialog actions
  const handleOpenDialog = (config?: AppConfig) => {
    if (config) {
      setEditingConfig(config);
      setFormData({
        key: config.key,
        value: config.value || config.encrypted_value || "",
        description: config.description || "",
        category: config.category,
        data_type: config.data_type,
        is_encrypted: config.is_encrypted,
        is_public: config.is_public,
        is_active: config.is_active,
      });
    } else {
      setEditingConfig(null);
      setFormData(defaultFormData);
    }
    setIsDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    setEditingConfig(null);
    setFormData(defaultFormData);
  };

  // Filter configs
  const filteredConfigs = configs.filter((config) => {
    const matchesSearch =
      config.key.toLowerCase().includes(searchTerm.toLowerCase()) ||
      config.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      config.category.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCategory =
      selectedCategory === "all" || config.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  // Get category info
  const getCategoryInfo = (category: string) => {
    return (
      categoryOptions.find((opt) => opt.value === category) || {
        value: category,
        label: category,
        icon: "📁",
      }
    );
  };

  // Format value for display
  const formatValue = (config: AppConfig) => {
    const value = config.value || config.encrypted_value || "";

    if (config.is_encrypted && !showSensitive) {
      return "••••••••";
    }

    if (config.data_type === "json") {
      try {
        return JSON.stringify(JSON.parse(value), null, 2);
      } catch {
        return value;
      }
    }

    return value;
  };

  // Get configs by category for tabs
  const configsByCategory = configs.reduce(
    (acc, config) => {
      if (!acc[config.category]) {
        acc[config.category] = [];
      }
      acc[config.category].push(config);
      return acc;
    },
    {} as Record<string, AppConfig[]>,
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center gap-4">
        <div className="flex-1 min-w-0 app-config-header">
          <h2 className="text-xl lg:text-2xl font-bold truncate">
            ⚙️ Quản Lý Cấu Hình
          </h2>
          <p className="text-sm text-muted-foreground truncate max-w-full">
            Quản lý thiết lập hệ thống
          </p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <Button
            onClick={() => setShowSensitive(!showSensitive)}
            variant="outline"
            size="sm"
            className="text-xs lg:text-sm"
          >
            {showSensitive ? (
              <EyeOff className="h-4 w-4 mr-1" />
            ) : (
              <Eye className="h-4 w-4 mr-1" />
            )}
            <span className="hidden sm:inline">
              {showSensitive ? "Ẩn" : "Hiện"} Sensitive
            </span>
            <span className="sm:hidden">{showSensitive ? "Ẩn" : "Hiện"}</span>
          </Button>
          <Button
            onClick={() => loadConfigs()}
            variant="outline"
            size="sm"
            className="text-xs lg:text-sm"
          >
            <RefreshCw className="h-4 w-4 mr-1" />
            <span className="hidden sm:inline">Refresh</span>
          </Button>
          <Button
            onClick={() => handleOpenDialog()}
            size="sm"
            className="text-xs lg:text-sm"
          >
            <Plus className="h-4 w-4 mr-1" />
            <span className="hidden sm:inline">Thêm Config</span>
            <span className="sm:hidden">Thêm</span>
          </Button>
        </div>
      </div>

      {/* Search and Filter */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Tìm kiếm cấu hình..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <div>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="px-3 py-2 border rounded-md bg-background"
              >
                <option value="all">Tất cả danh mục</option>
                {categoryOptions.map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {cat.icon} {cat.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabs by Category */}
      <Tabs defaultValue="all" className="w-full">
        <TabsList className="grid grid-cols-4 lg:grid-cols-8 gap-1">
          <TabsTrigger value="all">All ({configs.length})</TabsTrigger>
          {Object.entries(configsByCategory).map(
            ([category, categoryConfigs]) => {
              const info = getCategoryInfo(category);
              return (
                <TabsTrigger key={category} value={category}>
                  {info.icon} {info.label} ({categoryConfigs.length})
                </TabsTrigger>
              );
            },
          )}
        </TabsList>

        <TabsContent value="all">
          <ConfigTable
            configs={filteredConfigs}
            onEdit={handleOpenDialog}
            onDelete={handleDelete}
            formatValue={formatValue}
            getCategoryInfo={getCategoryInfo}
          />
        </TabsContent>

        {Object.entries(configsByCategory).map(
          ([category, categoryConfigs]) => (
            <TabsContent key={category} value={category}>
              <ConfigTable
                configs={categoryConfigs.filter(
                  (config) =>
                    config.key
                      .toLowerCase()
                      .includes(searchTerm.toLowerCase()) ||
                    config.description
                      ?.toLowerCase()
                      .includes(searchTerm.toLowerCase()),
                )}
                onEdit={handleOpenDialog}
                onDelete={handleDelete}
                formatValue={formatValue}
                getCategoryInfo={getCategoryInfo}
              />
            </TabsContent>
          ),
        )}
      </Tabs>

      {/* Create/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingConfig ? "Sửa Cấu Hình" : "Thêm Cấu Hình"}
            </DialogTitle>
            <DialogDescription>
              {editingConfig
                ? "Cập nhật thông tin cấu hình ứng dụng"
                : "Tạo cấu hình ứng dụng mới"}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="key">Config Key *</Label>
                <Input
                  id="key"
                  value={formData.key}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, key: e.target.value }))
                  }
                  placeholder="e.g., app.feature.enabled"
                  disabled={!!editingConfig}
                  required
                />
              </div>

              <div>
                <Label htmlFor="category">Danh mục *</Label>
                <select
                  id="category"
                  value={formData.category}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      category: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 border rounded-md"
                  required
                >
                  {categoryOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.icon} {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <Label htmlFor="description">Mô tả</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    description: e.target.value,
                  }))
                }
                placeholder="Mô tả ý nghĩa và cách sử dụng của config này..."
                rows={2}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="data_type">Kiểu dữ liệu *</Label>
                <select
                  id="data_type"
                  value={formData.data_type}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      data_type: e.target.value as FormData["data_type"],
                    }))
                  }
                  className="w-full px-3 py-2 border rounded-md"
                  required
                >
                  {dataTypeOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.icon} {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <Label htmlFor="value">Giá trị *</Label>
              <Textarea
                id="value"
                value={formData.value}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, value: e.target.value }))
                }
                placeholder={
                  formData.data_type === "json"
                    ? '{"key": "value"}'
                    : formData.data_type === "boolean"
                      ? "true hoặc false"
                      : formData.data_type === "number"
                        ? "123"
                        : "text value"
                }
                rows={formData.data_type === "json" ? 4 : 2}
                required
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="flex items-center space-x-2">
                <Switch
                  id="is_active"
                  checked={formData.is_active}
                  onCheckedChange={(checked) =>
                    setFormData((prev) => ({ ...prev, is_active: checked }))
                  }
                />
                <Label htmlFor="is_active">Kích hoạt</Label>
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  id="is_public"
                  checked={formData.is_public}
                  onCheckedChange={(checked) =>
                    setFormData((prev) => ({ ...prev, is_public: checked }))
                  }
                />
                <Label htmlFor="is_public">Public (Client access)</Label>
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  id="is_encrypted"
                  checked={formData.is_encrypted}
                  onCheckedChange={(checked) =>
                    setFormData((prev) => ({ ...prev, is_encrypted: checked }))
                  }
                />
                <Label htmlFor="is_encrypted">Mã hóa (Sensitive)</Label>
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={handleCloseDialog}
              >
                <X className="h-4 w-4 mr-2" />
                Hủy
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? (
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Save className="h-4 w-4 mr-2" />
                )}
                {editingConfig ? "Cập nhật" : "Tạo mới"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

// Separate ConfigTable component to reduce complexity
const ConfigTable = ({
  configs,
  onEdit,
  onDelete,
  formatValue,
  getCategoryInfo,
}: {
  configs: AppConfig[];
  onEdit: (config: AppConfig) => void;
  onDelete: (id: string) => void;
  formatValue: (config: AppConfig) => string;
  getCategoryInfo: (category: string) => {
    value: string;
    label: string;
    icon: string;
  };
}) => {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Danh Sách Cấu Hình</CardTitle>
        <CardDescription>
          {configs.length} cấu hình được tìm thấy
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Key</TableHead>
                <TableHead>Danh mục</TableHead>
                <TableHead>Giá trị</TableHead>
                <TableHead>Kiểu</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead>Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {configs.map((config) => {
                const categoryInfo = getCategoryInfo(config.category);
                return (
                  <TableRow key={config.id}>
                    <TableCell>
                      <div>
                        <div className="font-mono text-sm">{config.key}</div>
                        {config.description && (
                          <div className="text-xs text-muted-foreground max-w-xs truncate">
                            {config.description}
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="gap-1">
                        <span>{categoryInfo.icon}</span>
                        {categoryInfo.label}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="max-w-xs">
                        <code className="text-xs bg-muted p-1 rounded truncate block">
                          {formatValue(config)}
                        </code>
                        <div className="flex gap-1 mt-1">
                          {config.is_encrypted && (
                            <Badge variant="secondary" className="text-xs">
                              <Lock className="h-3 w-3 mr-1" />
                              Encrypted
                            </Badge>
                          )}
                          {config.is_public && (
                            <Badge variant="secondary" className="text-xs">
                              <Unlock className="h-3 w-3 mr-1" />
                              Public
                            </Badge>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{config.data_type}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={config.is_active ? "default" : "secondary"}
                      >
                        {config.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => onEdit(config)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button size="sm" variant="outline">
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Xác nhận xóa</AlertDialogTitle>
                              <AlertDialogDescription>
                                Bạn có chắc chắn muốn xóa cấu hình "{config.key}
                                "? Hành động này không thể hoàn tác.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Hủy</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => onDelete(config.id)}
                              >
                                Xóa
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>

          {configs.length === 0 && (
            <div className="text-center py-8">
              <p className="text-muted-foreground">
                Không tìm thấy cấu hình nào
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
