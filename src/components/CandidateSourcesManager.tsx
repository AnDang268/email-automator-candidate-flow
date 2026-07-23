/**
 * 🎯 Candidate Sources Manager - Complete CRUD Management
 *
 * Full CRUD operations for candidate sources with enhanced UI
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
import {
  Plus,
  Edit,
  Trash2,
  Save,
  X,
  Check,
  MapPin,
  Users,
  RefreshCw,
  Search,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";

interface CandidateSource {
  id: string;
  name: string;
  description?: string;
  source_type:
    | "WEBSITE"
    | "SOCIAL_MEDIA"
    | "REFERRAL"
    | "AGENCY"
    | "EVENT"
    | "OTHER";
  website_url?: string;
  contact_info?: string;
  is_active: boolean;
  priority: number;
  created_at: string;
  updated_at: string;
  created_by: string;
}

type FormData = Omit<
  CandidateSource,
  "id" | "created_at" | "updated_at" | "created_by"
>;

const defaultFormData: FormData = {
  name: "",
  description: "",
  source_type: "WEBSITE",
  website_url: "",
  contact_info: "",
  is_active: true,
  priority: 1,
};

const sourceTypeOptions = [
  { value: "WEBSITE", label: "Website", icon: "🌐" },
  { value: "SOCIAL_MEDIA", label: "Social Media", icon: "📱" },
  { value: "REFERRAL", label: "Referral", icon: "👥" },
  { value: "AGENCY", label: "Agency", icon: "🏢" },
  { value: "EVENT", label: "Event", icon: "🎯" },
  { value: "OTHER", label: "Other", icon: "📂" },
];

export const CandidateSourcesManager = () => {
  const { user } = useAuth();
  const { toast } = useToast();

  // State
  const [sources, setSources] = useState<CandidateSource[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingSource, setEditingSource] = useState<CandidateSource | null>(
    null,
  );
  const [formData, setFormData] = useState<FormData>(defaultFormData);
  const [saving, setSaving] = useState(false);

  // Load sources
  const loadSources = useCallback(async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("candidate_sources")
        .select("*")
        .order("priority", { ascending: true })
        .order("name", { ascending: true });

      if (error) throw error;
      setSources(data || []);
    } catch (error) {
      console.error("Error loading candidate sources:", error);
      toast({
        title: "Lỗi tải dữ liệu",
        description: "Không thể tải danh sách nguồn ứng viên",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadSources();
  }, [loadSources]);

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      setSaving(true);

      if (editingSource) {
        // Update existing source
        const { error } = await supabase
          .from("candidate_sources")
          .update({
            ...formData,
            updated_at: new Date().toISOString(),
          })
          .eq("id", editingSource.id);

        if (error) throw error;

        toast({
          title: "Cập nhật thành công",
          description: "Nguồn ứng viên đã được cập nhật",
        });
      } else {
        // Create new source
        const { error } = await supabase.from("candidate_sources").insert([
          {
            ...formData,
            created_by: user.id,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
        ]);

        if (error) throw error;

        toast({
          title: "Tạo thành công",
          description: "Nguồn ứng viên mới đã được tạo",
        });
      }

      await loadSources();
      handleCloseDialog();
    } catch (error) {
      console.error("Error saving candidate source:", error);
      toast({
        title: "Lỗi lưu dữ liệu",
        description: "Không thể lưu nguồn ứng viên",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  // Handle delete
  const handleDelete = async (sourceId: string) => {
    try {
      const { error } = await supabase
        .from("candidate_sources")
        .delete()
        .eq("id", sourceId);

      if (error) throw error;

      toast({
        title: "Xóa thành công",
        description: "Nguồn ứng viên đã được xóa",
      });

      await loadSources();
    } catch (error) {
      console.error("Error deleting candidate source:", error);
      toast({
        title: "Lỗi xóa dữ liệu",
        description: "Không thể xóa nguồn ứng viên",
        variant: "destructive",
      });
    }
  };

  // Handle dialog actions
  const handleOpenDialog = (source?: CandidateSource) => {
    if (source) {
      setEditingSource(source);
      setFormData({
        name: source.name,
        description: source.description || "",
        source_type: source.source_type,
        website_url: source.website_url || "",
        contact_info: source.contact_info || "",
        is_active: source.is_active,
        priority: source.priority,
      });
    } else {
      setEditingSource(null);
      setFormData(defaultFormData);
    }
    setIsDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    setEditingSource(null);
    setFormData(defaultFormData);
  };

  // Filter sources
  const filteredSources = sources.filter(
    (source) =>
      source.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      source.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      source.source_type.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  // Get source type info
  const getSourceTypeInfo = (type: string) => {
    return (
      sourceTypeOptions.find((opt) => opt.value === type) ||
      sourceTypeOptions[sourceTypeOptions.length - 1]
    );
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
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">🎯 Quản Lý Nguồn Ứng Viên</h2>
          <p className="text-muted-foreground">
            Quản lý các nguồn tuyển dụng và thu thập ứng viên
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => loadSources()} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button onClick={() => handleOpenDialog()}>
            <Plus className="h-4 w-4 mr-2" />
            Thêm Nguồn
          </Button>
        </div>
      </div>

      {/* Search */}
      <Card>
        <CardContent className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Tìm kiếm nguồn ứng viên..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      {/* Sources Table */}
      <Card>
        <CardHeader>
          <CardTitle>Danh Sách Nguồn Ứng Viên</CardTitle>
          <CardDescription>
            {filteredSources.length} nguồn được tìm thấy
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tên</TableHead>
                  <TableHead>Loại</TableHead>
                  <TableHead>Mô tả</TableHead>
                  <TableHead>Độ ưu tiên</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <TableHead>Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredSources.map((source) => {
                  const typeInfo = getSourceTypeInfo(source.source_type);
                  return (
                    <TableRow key={source.id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{source.name}</div>
                          {source.website_url && (
                            <div className="text-xs text-muted-foreground">
                              {source.website_url}
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="gap-1">
                          <span>{typeInfo.icon}</span>
                          {typeInfo.label}
                        </Badge>
                      </TableCell>
                      <TableCell className="max-w-xs">
                        <div className="truncate" title={source.description}>
                          {source.description || "-"}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            source.priority <= 3 ? "default" : "secondary"
                          }
                        >
                          {source.priority}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={source.is_active ? "default" : "secondary"}
                        >
                          {source.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleOpenDialog(source)}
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
                                <AlertDialogTitle>
                                  Xác nhận xóa
                                </AlertDialogTitle>
                                <AlertDialogDescription>
                                  Bạn có chắc chắn muốn xóa nguồn "{source.name}
                                  "? Hành động này không thể hoàn tác.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Hủy</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handleDelete(source.id)}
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

            {filteredSources.length === 0 && (
              <div className="text-center py-8">
                <p className="text-muted-foreground">
                  Không tìm thấy nguồn ứng viên nào
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Create/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingSource ? "Sửa Nguồn Ứng Viên" : "Thêm Nguồn Ứng Viên"}
            </DialogTitle>
            <DialogDescription>
              {editingSource
                ? "Cập nhật thông tin nguồn ứng viên"
                : "Tạo nguồn ứng viên mới"}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="name">Tên nguồn *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, name: e.target.value }))
                  }
                  required
                />
              </div>

              <div>
                <Label htmlFor="source_type">Loại nguồn *</Label>
                <select
                  id="source_type"
                  value={formData.source_type}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      source_type: e.target.value as FormData["source_type"],
                    }))
                  }
                  className="w-full px-3 py-2 border rounded-md"
                  required
                >
                  {sourceTypeOptions.map((option) => (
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
                rows={3}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="website_url">Website URL</Label>
                <Input
                  id="website_url"
                  type="url"
                  value={formData.website_url}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      website_url: e.target.value,
                    }))
                  }
                />
              </div>

              <div>
                <Label htmlFor="priority">Độ ưu tiên</Label>
                <Input
                  id="priority"
                  type="number"
                  min="1"
                  max="10"
                  value={formData.priority}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      priority: parseInt(e.target.value),
                    }))
                  }
                />
              </div>
            </div>

            <div>
              <Label htmlFor="contact_info">Thông tin liên hệ</Label>
              <Textarea
                id="contact_info"
                value={formData.contact_info}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    contact_info: e.target.value,
                  }))
                }
                placeholder="Email, phone, người liên hệ..."
                rows={2}
              />
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="is_active"
                checked={formData.is_active}
                onCheckedChange={(checked) =>
                  setFormData((prev) => ({ ...prev, is_active: checked }))
                }
              />
              <Label htmlFor="is_active">Kích hoạt nguồn</Label>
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
                {editingSource ? "Cập nhật" : "Tạo mới"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
