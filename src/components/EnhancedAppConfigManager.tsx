/**
 * Enhanced App Configuration Manager with Bulk Operations
 * Integrates BulkMasterDataList for bulk config management
 */

import { useState, useEffect, useCallback } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Plus, Search, Filter, Edit, Trash2 } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { supabase } from "@/integrations/supabase/client";
import BulkMasterDataList from "@/components/master-data/BulkMasterDataList";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

interface AppConfig {
  id?: string;
  key: string;
  value: string;
  data_type?: "string" | "number" | "boolean" | "json";
  category?: string;
  description?: string;
  is_active?: boolean;
  is_public?: boolean;
  is_encrypted?: boolean;
  created_at?: string;
  updated_at?: string;
}

interface FormData {
  key: string;
  value: string;
  data_type: "string" | "number" | "boolean" | "json";
  category: string;
  description: string;
  is_active: boolean;
  is_public: boolean;
}

const defaultFormData: FormData = {
  key: "",
  value: "",
  data_type: "string",
  category: "",
  description: "",
  is_active: true,
  is_public: false,
};

export default function EnhancedAppConfigManager() {
  const { toast } = useToast();

  // State
  const [configs, setConfigs] = useState<AppConfig[]>([]);
  const [filteredConfigs, setFilteredConfigs] = useState<AppConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingConfig, setEditingConfig] = useState<AppConfig | null>(null);
  const [formData, setFormData] = useState<FormData>(defaultFormData);
  const [saving, setSaving] = useState(false);

  const itemsPerPage = 15;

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
      console.error("Error loading configs:", error);
      toast({
        title: "Lỗi",
        description: "Không thể tải danh sách cấu hình",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  // Filter configs
  useEffect(() => {
    let filtered = configs;

    // Filter by category
    if (selectedCategory !== "all") {
      filtered = filtered.filter(
        (config) => config.category === selectedCategory,
      );
    }

    // Filter by search term
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (config) =>
          config.key.toLowerCase().includes(term) ||
          config.category.toLowerCase().includes(term) ||
          (config.description &&
            config.description.toLowerCase().includes(term)),
      );
    }

    setFilteredConfigs(filtered);
    setCurrentPage(1); // Reset to first page when filters change
  }, [configs, selectedCategory, searchTerm]);

  // Pagination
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

  const paginatedConfigs = paginateData(filteredConfigs, currentPage);

  // Get unique categories
  const categories = Array.from(
    new Set(configs.map((config) => config.category)),
  ).sort();

  // Load data on mount
  useEffect(() => {
    loadConfigs();
  }, [loadConfigs]);

  // Bulk handlers
  const handleBulkEnable = async (
    ids: (string | number)[],
    enabled: boolean,
  ) => {
    try {
      for (const id of ids) {
        const { error } = await supabase
          .from("app_config")
          .update({ is_active: enabled })
          .eq("id", id);

        if (error) {
          console.error(`Error updating config ${id}:`, error);
          throw error;
        }
      }
      await loadConfigs();
    } catch (error) {
      console.error("Bulk config enable error:", error);
      throw error;
    }
  };

  const handleBulkDelete = async (ids: (string | number)[]) => {
    try {
      for (const id of ids) {
        const { error } = await supabase
          .from("app_config")
          .delete()
          .eq("id", id);

        if (error) {
          console.error(`Error deleting config ${id}:`, error);
          throw error;
        }
      }
      await loadConfigs();
    } catch (error) {
      console.error("Bulk config delete error:", error);
      throw error;
    }
  };

  // Individual handlers
  const handleAdd = () => {
    setEditingConfig(null);
    setFormData(defaultFormData);
    setIsDialogOpen(true);
  };

  const handleEdit = (config: AppConfig) => {
    setEditingConfig(config);
    setFormData({
      key: config.key,
      value: config.value,
      data_type: config.data_type || "string",
      category: config.category || "",
      description: config.description || "",
      is_active: config.is_active || true,
      is_public: config.is_public || false,
    });
    setIsDialogOpen(true);
  };

  const handleSave = async () => {
    try {
      setSaving(true);

      const configData = {
        key: formData.key,
        value: formData.value,
        data_type: formData.data_type,
        category: formData.category,
        description: formData.description || null,
        is_active: formData.is_active,
        is_public: formData.is_public,
      };

      if (editingConfig) {
        // Update existing config
        const { error } = await supabase
          .from("app_config")
          .update(configData)
          .eq("id", editingConfig.id);

        if (error) throw error;

        toast({
          title: "Thành công",
          description: "Đã cập nhật cấu hình",
        });
      } else {
        // Create new config
        const { error } = await supabase
          .from("app_config")
          .insert([configData]);

        if (error) throw error;

        toast({
          title: "Thành công",
          description: "Đã tạo cấu hình mới",
        });
      }

      setIsDialogOpen(false);
      setFormData(defaultFormData);
      setEditingConfig(null);
      await loadConfigs();
    } catch (error) {
      console.error("Error saving config:", error);
      toast({
        title: "Lỗi",
        description: "Không thể lưu cấu hình",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string | number) => {
    try {
      const { error } = await supabase.from("app_config").delete().eq("id", id);

      if (error) throw error;

      toast({
        title: "Thành công",
        description: "Đã xóa cấu hình",
      });

      await loadConfigs();
    } catch (error) {
      console.error("Error deleting config:", error);
      toast({
        title: "Lỗi",
        description: "Không thể xóa cấu hình",
        variant: "destructive",
      });
    }
  };

  // Convert configs to BulkMasterDataList format
  const bulkListItems = paginatedConfigs.items.map((config) => ({
    id: config.id!,
    code: config.key,
    label: config.key,
    name: config.key,
    is_active: config.is_active,
    isDefault: false, // No default configs that can't be deleted
    sort_order: 0,
  }));

  // Custom render for config items
  const renderConfigItem = (item: any) => {
    const config = configs.find((c) => c.id === item.id);
    if (!config) return null;

    return (
      <Card key={item.id} className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <span className="font-mono text-sm font-medium">
                  {config.key}
                </span>
                <Badge variant="outline" className="text-xs">
                  {config.category}
                </Badge>
                <Badge variant="outline" className="text-xs">
                  {config.data_type}
                </Badge>
                <Badge variant={config.is_active ? "default" : "secondary"}>
                  {config.is_active ? "Hoạt động" : "Không hoạt động"}
                </Badge>
                {config.is_encrypted && (
                  <Badge variant="destructive" className="text-xs">
                    Encrypted
                  </Badge>
                )}
              </div>
              <div className="text-sm text-muted-foreground space-y-1">
                <p>
                  <strong>Giá trị:</strong>{" "}
                  {config.is_encrypted
                    ? "***"
                    : config.value.length > 50
                      ? `${config.value.substring(0, 50)}...`
                      : config.value}
                </p>
                {config.description && (
                  <p>
                    <strong>Mô tả:</strong> {config.description}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleEdit(config)}
              className="min-h-[40px]"
            >
              <Edit className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleDelete(config.id!)}
              className="min-h-[40px] text-red-600 hover:text-red-700"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </Card>
    );
  };

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Tìm kiếm config key, category, description..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
        <div className="flex gap-2">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-2 border rounded-md bg-background"
            aria-label="Chọn danh mục cấu hình"
          >
            <option value="all">Tất cả danh mục</option>
            {categories.map((category) => (
              <option key={category} value={category}>
                {category} (
                {configs.filter((c) => c.category === category).length})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Bulk Master Data List */}
      <BulkMasterDataList
        title="Quản lý cấu hình hệ thống"
        description={`Quản lý ${filteredConfigs.length} cấu hình trong ${categories.length} danh mục. Có thể xóa config thừa và chỉnh sửa hàng loạt.`}
        items={bulkListItems}
        loading={loading}
        currentPage={paginatedConfigs.currentPage}
        totalPages={paginatedConfigs.totalPages}
        onPageChange={setCurrentPage}
        onAdd={handleAdd}
        onEdit={(item) => {
          const config = configs.find((c) => c.id === item.id);
          if (config) handleEdit(config);
        }}
        onDelete={handleDelete}
        onBulkEnable={handleBulkEnable}
        onBulkDelete={handleBulkDelete}
        addButtonText="Thêm cấu hình"
        renderItem={renderConfigItem}
        emptyState={
          <div className="text-center py-12">
            <Filter className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold">Không tìm thấy cấu hình</h3>
            <p className="text-muted-foreground mb-4">
              {searchTerm || selectedCategory !== "all"
                ? "Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm"
                : "Chưa có cấu hình nào trong hệ thống"}
            </p>
            <Button onClick={handleAdd}>
              <Plus className="mr-2 h-4 w-4" />
              Thêm cấu hình đầu tiên
            </Button>
          </div>
        }
      />

      {/* Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>
              {editingConfig ? "Chỉnh sửa cấu hình" : "Thêm cấu hình mới"}
            </DialogTitle>
            <DialogDescription>
              {editingConfig
                ? "Cập nhật thông tin cấu hình hệ thống"
                : "Tạo cấu hình mới cho hệ thống"}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <Label htmlFor="key">Config Key *</Label>
              <Input
                id="key"
                value={formData.key}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, key: e.target.value }))
                }
                placeholder="email.smtp.host"
                className="font-mono"
              />
            </div>

            <div>
              <Label htmlFor="category">Category *</Label>
              <Input
                id="category"
                value={formData.category}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, category: e.target.value }))
                }
                placeholder="email"
              />
            </div>

            <div>
              <Label htmlFor="data_type">Type</Label>
              <select
                id="data_type"
                value={formData.data_type}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    data_type: e.target.value as any,
                  }))
                }
                className="w-full px-3 py-2 border rounded-md bg-background"
                aria-label="Chọn loại dữ liệu"
              >
                <option value="string">String</option>
                <option value="number">Number</option>
                <option value="boolean">Boolean</option>
                <option value="json">JSON</option>
              </select>
            </div>

            <div>
              <Label htmlFor="value">Value *</Label>
              <Textarea
                id="value"
                value={formData.value}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, value: e.target.value }))
                }
                placeholder="smtp.gmail.com"
                className="font-mono"
                rows={3}
              />
            </div>

            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    description: e.target.value,
                  }))
                }
                placeholder="SMTP server hostname for email sending"
                rows={2}
              />
            </div>

            <div className="flex items-center justify-between space-x-4">
              <div className="flex items-center space-x-2">
                <Switch
                  id="is_active"
                  checked={formData.is_active}
                  onCheckedChange={(checked) =>
                    setFormData((prev) => ({ ...prev, is_active: checked }))
                  }
                />
                <Label htmlFor="is_active">Hoạt động</Label>
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  id="is_public"
                  checked={formData.is_public}
                  onCheckedChange={(checked) =>
                    setFormData((prev) => ({ ...prev, is_public: checked }))
                  }
                />
                <Label htmlFor="is_public">Public</Label>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
              Hủy
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? "Đang lưu..." : editingConfig ? "Cập nhật" : "Tạo mới"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
