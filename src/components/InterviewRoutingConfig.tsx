/**
 * 🔀 Interview Routing Configuration (Route-based)
 *
 * Redesigned UI with Route concept:
 * - Each Route contains multiple rounds for a specific department
 * - Setup all rounds and interviewers, then save once
 * - Easy to manage different routing flows per department
 */

import { useState, useEffect } from "react";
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
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { InterviewSchedulingService } from "@/services/interviewSchedulingService";
import {
  Plus,
  X,
  Save,
  RefreshCw,
  Edit2,
  Trash2,
  Search,
  ArrowUp,
  ArrowDown,
  ListChecks,
  Users,
  Building2,
} from "lucide-react";
import { cn } from "@/lib/utils";

// ========== Interfaces ==========

interface RoutingTemplate {
  id: string;
  name: string;
  description: string | null;
  department_id: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

interface RoutingRound {
  id?: string; // Optional for new rounds
  stage: string;
  stage_name: string;
  next_stage: string | null;
  requires_interviewer: boolean;
  default_roles: string[]; // Array of interviewer IDs
  min_interviewers: number;
  max_interviewers: number;
  auto_assign: boolean;
  description: string | null;
  display_order: number;
  is_final_stage: boolean;
}

interface Interviewer {
  id: string;
  employee_code: string | null;
  full_name: string;
  position_title: string | null;
  email: string | null;
  phone: string | null;
  department_id: number | null;
  can_be_interviewer: boolean;
}

interface Department {
  id: number;
  name: string;
  code: string;
}

interface RouteWithDepartment extends RoutingTemplate {
  department?: Department;
  rounds?: RoutingRound[];
}

// ========== Main Component ==========

export function InterviewRoutingConfig() {
  // State for routes list
  const [routes, setRoutes] = useState<RouteWithDepartment[]>([]);
  const [loading, setLoading] = useState(true);
  const [departments, setDepartments] = useState<Department[]>([]);

  // State for create/edit route dialog
  const [routeDialogOpen, setRouteDialogOpen] = useState(false);
  const [editingRoute, setEditingRoute] = useState<RouteWithDepartment | null>(
    null,
  );
  const [routeName, setRouteName] = useState("");
  const [routeDescription, setRouteDescription] = useState("");
  const [selectedDepartmentId, setSelectedDepartmentId] = useState<
    number | null
  >(null);
  const [rounds, setRounds] = useState<RoutingRound[]>([]);
  const [saving, setSaving] = useState(false);

  // State for interviewer selection
  const [interviewers, setInterviewers] = useState<Interviewer[]>([]);
  const [addInterviewerDialogOpen, setAddInterviewerDialogOpen] =
    useState(false);
  const [currentRoundIndex, setCurrentRoundIndex] = useState<number | null>(
    null,
  );
  const [searchTerm, setSearchTerm] = useState("");

  // ========== Load Data ==========

  useEffect(() => {
    loadDepartments();
    loadRoutes();
    loadInterviewers();
  }, []);

  const loadDepartments = async () => {
    try {
      const { data, error } = await supabase
        .from("departments")
        .select("id, name, code")
        .eq("is_active", true)
        .order("name", { ascending: true });

      if (error) throw error;
      setDepartments(data || []);
    } catch (error) {
      console.error("Error loading departments:", error);
      toast.error("Không thể tải danh sách bộ phận");
    }
  };

  const loadRoutes = async () => {
    setLoading(true);
    try {
      // Load routing templates with department info
      const { data: templates, error: templatesError } = await supabase
        .from("routing_templates")
        .select(
          `
          *,
          department:departments(id, name, code)
        `,
        )
        .eq("is_active", true)
        .order("created_at", { ascending: false });

      if (templatesError) throw templatesError;

      // Load rounds for each template
      const routesWithRounds = await Promise.all(
        (templates || []).map(async (template) => {
          const { data: rounds, error: roundsError } = await supabase
            .from("interview_routing_rules")
            .select("*")
            .eq("routing_template_id", template.id)
            .eq("is_active", true)
            .order("display_order", { ascending: true });

          if (roundsError) {
            console.error(
              "Error loading rounds for template",
              template.id,
              roundsError,
            );
            return { ...template, rounds: [] };
          }

          return {
            ...template,
            department: Array.isArray(template.department)
              ? template.department[0]
              : template.department,
            rounds: rounds || [],
          };
        }),
      );

      setRoutes(routesWithRounds);
    } catch (error) {
      console.error("Error loading routes:", error);
      toast.error("Không thể tải danh sách Route");
    } finally {
      setLoading(false);
    }
  };

  const loadInterviewers = async () => {
    try {
      console.log(
        "🔄 [v2024-11-14] Loading interviewers from company_contacts table...",
      );
      const { data, error } = await supabase
        .from("company_contacts")
        .select(
          "id, employee_code, full_name, position_title, email, phone, department_id, can_be_interviewer",
        )
        .eq("can_be_interviewer", true)
        .eq("is_active", true)
        .order("full_name", { ascending: true });

      if (error) {
        console.error("❌ Error loading interviewers:", error);
        throw error;
      }

      console.log("✅ Successfully loaded interviewers:", data?.length || 0);
      setInterviewers(data || []);
    } catch (error) {
      console.error("Error loading interviewers:", error);
      toast.error("Không thể tải danh sách người phỏng vấn");
    }
  };

  // ========== Route CRUD Operations ==========

  const openCreateRouteDialog = () => {
    setEditingRoute(null);
    setRouteName("");
    setRouteDescription("");
    setSelectedDepartmentId(departments.length > 0 ? departments[0].id : null);
    setRounds([]);
    setRouteDialogOpen(true);
  };

  const openEditRouteDialog = (route: RouteWithDepartment) => {
    setEditingRoute(route);
    setRouteName(route.name);
    setRouteDescription(route.description || "");
    setSelectedDepartmentId(route.department_id);
    setRounds(route.rounds || []);
    setRouteDialogOpen(true);
  };

  const saveRoute = async () => {
    // Validation
    if (!routeName.trim()) {
      toast.error("Vui lòng nhập tên Route");
      return;
    }
    if (!selectedDepartmentId) {
      toast.error("Vui lòng chọn bộ phận");
      return;
    }
    if (rounds.length === 0) {
      toast.error("Vui lòng thêm ít nhất 1 vòng phỏng vấn");
      return;
    }

    setSaving(true);
    let templateId = editingRoute?.id;
    let createdNewTemplate = false;

    try {
      console.log("💾 [saveRoute] Starting save...", {
        routeName,
        departmentId: selectedDepartmentId,
        roundsCount: rounds.length,
        isEdit: !!editingRoute,
      });

      // Step 1: Create or update routing template
      if (editingRoute) {
        console.log("📝 Updating existing template:", editingRoute.id);
        // Update existing template
        const { error } = await supabase
          .from("routing_templates")
          .update({
            name: routeName.trim(),
            description: routeDescription.trim() || null,
            department_id: selectedDepartmentId,
            updated_at: new Date().toISOString(),
          })
          .eq("id", editingRoute.id);

        if (error) {
          console.error("❌ Error updating template:", error);
          throw error;
        }
        console.log("✅ Template updated successfully");

        // Delete old rounds
        console.log("🗑️ Deleting old rounds...");
        const { error: deleteError } = await supabase
          .from("interview_routing_rules")
          .delete()
          .eq("routing_template_id", editingRoute.id);

        if (deleteError) {
          console.error("❌ Error deleting old rounds:", deleteError);
          throw deleteError;
        }
        console.log("✅ Old rounds deleted");
      } else {
        // Create new template
        console.log("➕ Creating new template...");
        const { data, error } = await supabase
          .from("routing_templates")
          .insert({
            name: routeName.trim(),
            description: routeDescription.trim() || null,
            department_id: selectedDepartmentId,
            is_active: true,
          })
          .select()
          .single();

        if (error) {
          console.error("❌ Error creating template:", error);
          throw error;
        }
        templateId = data.id;
        createdNewTemplate = true;
        console.log("✅ Template created successfully:", templateId);
      }

      // Step 2: Insert all rounds
      const roundsToInsert = rounds.map((round, index) => ({
        routing_template_id: templateId,
        stage: round.stage,
        stage_name: round.stage_name,
        next_stage: round.next_stage,
        requires_interviewer: round.requires_interviewer,
        default_roles: round.default_roles,
        min_interviewers: round.min_interviewers,
        max_interviewers: round.max_interviewers,
        auto_assign: round.auto_assign,
        description: round.description,
        display_order: index + 1,
        is_final_stage: index === rounds.length - 1,
        is_active: true,
        department_id: selectedDepartmentId, // Keep for backward compatibility
      }));

      console.log("💾 Inserting rounds...", {
        count: roundsToInsert.length,
        rounds: roundsToInsert,
      });
      const { data: insertedData, error: insertError } = await supabase
        .from("interview_routing_rules")
        .insert(roundsToInsert)
        .select();

      if (insertError) {
        console.error("❌ Error inserting rounds:", insertError);
        console.error("Detailed error:", {
          message: insertError.message,
          code: insertError.code,
          details: insertError.details,
          hint: insertError.hint,
        });

        // If we just created a new template, delete it to avoid orphaned template
        if (createdNewTemplate && templateId) {
          console.log("🧹 Rolling back: Deleting orphaned template...");
          await supabase
            .from("routing_templates")
            .delete()
            .eq("id", templateId);
        }

        throw insertError;
      }

      console.log(
        "✅ Rounds inserted successfully:",
        insertedData?.length || 0,
      );

      // Clear cache
      InterviewSchedulingService.clearRoutingCache();

      toast.success(editingRoute ? "Đã cập nhật Route" : "Đã tạo Route mới");
      setRouteDialogOpen(false);
      await loadRoutes();
    } catch (error: any) {
      console.error("❌ Error saving route:", error);

      // Show more specific error message
      let errorMessage = "Không thể lưu Route";
      if (error.message?.includes("row-level security")) {
        errorMessage =
          "Lỗi phân quyền: Bạn không có quyền tạo Route. Vui lòng kiểm tra RLS policies.";
      } else if (error.message) {
        errorMessage = error.message;
      }

      toast.error(errorMessage);
    } finally {
      setSaving(false);
    }
  };

  const deleteRoute = async (routeId: string, routeName: string) => {
    if (
      !confirm(
        `Bạn có chắc muốn xóa Route "${routeName}"?\n\nTất cả các vòng phỏng vấn trong Route này sẽ bị xóa.`,
      )
    ) {
      return;
    }

    try {
      const { error } = await supabase
        .from("routing_templates")
        .delete()
        .eq("id", routeId);

      if (error) throw error;

      toast.success("Đã xóa Route");
      await loadRoutes();
    } catch (error) {
      console.error("Error deleting route:", error);
      toast.error("Không thể xóa Route");
    }
  };

  // ========== Round Management ==========

  const addRound = () => {
    const newRound: RoutingRound = {
      stage: `round_${rounds.length + 1}`,
      stage_name: `Vòng ${rounds.length + 1}`,
      next_stage: null,
      requires_interviewer: true,
      default_roles: [],
      min_interviewers: 1,
      max_interviewers: 1,
      auto_assign: true,
      description: null,
      display_order: rounds.length + 1,
      is_final_stage: false,
    };
    setRounds([...rounds, newRound]);
  };

  const updateRound = (index: number, updates: Partial<RoutingRound>) => {
    const newRounds = [...rounds];
    newRounds[index] = { ...newRounds[index], ...updates };
    setRounds(newRounds);
  };

  const deleteRound = (index: number) => {
    const newRounds = rounds.filter((_, i) => i !== index);
    setRounds(newRounds);
  };

  const moveRound = (index: number, direction: "up" | "down") => {
    const newRounds = [...rounds];
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    [newRounds[index], newRounds[targetIndex]] = [
      newRounds[targetIndex],
      newRounds[index],
    ];
    setRounds(newRounds);
  };

  // ========== Interviewer Management ==========

  const openAddInterviewerDialog = (roundIndex: number) => {
    setCurrentRoundIndex(roundIndex);
    setSearchTerm("");
    setAddInterviewerDialogOpen(true);
  };

  const addInterviewerToRound = (interviewer: Interviewer) => {
    if (currentRoundIndex === null) return;

    const round = rounds[currentRoundIndex];
    if (round.default_roles.includes(interviewer.id)) {
      toast.warning("Người này đã được thêm vào rồi");
      return;
    }

    updateRound(currentRoundIndex, {
      default_roles: [...round.default_roles, interviewer.id],
    });

    toast.success(`Đã thêm ${interviewer.full_name}`);
  };

  const removeInterviewerFromRound = (
    roundIndex: number,
    interviewerId: string,
  ) => {
    const round = rounds[roundIndex];
    updateRound(roundIndex, {
      default_roles: round.default_roles.filter((id) => id !== interviewerId),
    });
  };

  const moveInterviewerInRound = (
    roundIndex: number,
    interviewerId: string,
    direction: "up" | "down",
  ) => {
    const round = rounds[roundIndex];
    const currentIndex = round.default_roles.indexOf(interviewerId);
    const targetIndex =
      direction === "up" ? currentIndex - 1 : currentIndex + 1;

    if (targetIndex < 0 || targetIndex >= round.default_roles.length) return;

    const newRoles = [...round.default_roles];
    [newRoles[currentIndex], newRoles[targetIndex]] = [
      newRoles[targetIndex],
      newRoles[currentIndex],
    ];

    updateRound(roundIndex, { default_roles: newRoles });
  };

  // ========== Helper Functions ==========

  const getInterviewerById = (id: string): Interviewer | undefined => {
    return interviewers.find((i) => i.id === id);
  };

  const filteredInterviewers = interviewers.filter((interviewer) => {
    const search = searchTerm.toLowerCase();
    return (
      interviewer.full_name.toLowerCase().includes(search) ||
      interviewer.employee_code?.toLowerCase().includes(search) ||
      interviewer.position_title?.toLowerCase().includes(search) ||
      interviewer.email?.toLowerCase().includes(search) ||
      interviewer.phone?.toLowerCase().includes(search)
    );
  });

  // ========== Render ==========

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Quản lý Route Phỏng vấn</h2>
          <p className="text-muted-foreground mt-1">
            Tạo và quản lý các Route phỏng vấn cho từng bộ phận
          </p>
        </div>
        <Button onClick={openCreateRouteDialog}>
          <Plus className="h-4 w-4 mr-2" />
          Tạo Route mới
        </Button>
      </div>

      {/* Routes List */}
      {routes.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center text-muted-foreground">
              <ListChecks className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>Chưa có Route nào. Hãy tạo Route đầu tiên!</p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {routes.map((route) => (
            <Card key={route.id}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="flex items-center gap-3">
                      <ListChecks className="h-5 w-5 text-primary" />
                      {route.name}
                      <Badge variant="outline" className="font-normal">
                        <Building2 className="h-3 w-3 mr-1" />
                        {route.department?.name || "N/A"}
                      </Badge>
                    </CardTitle>
                    {route.description && (
                      <CardDescription className="mt-2">
                        {route.description}
                      </CardDescription>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openEditRouteDialog(route)}
                    >
                      <Edit2 className="h-4 w-4 mr-2" />
                      Sửa
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => deleteRoute(route.id, route.name)}
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Xóa
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="text-sm font-medium text-muted-foreground">
                    {route.rounds?.length || 0} vòng phỏng vấn
                  </div>
                  {route.rounds && route.rounds.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {route.rounds.map((round, index) => (
                        <Badge key={round.id || index} variant="secondary">
                          #{index + 1} {round.stage_name}
                          <Users className="h-3 w-3 ml-1" />
                          {round.default_roles.length}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create/Edit Route Dialog */}
      <Dialog open={routeDialogOpen} onOpenChange={setRouteDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingRoute ? "Sửa Route" : "Tạo Route mới"}
            </DialogTitle>
            <DialogDescription>
              Thiết lập tên, bộ phận, các vòng phỏng vấn và người phỏng vấn. Sau
              đó bấm "Lưu Route".
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
            {/* Route Name */}
            <div className="space-y-2">
              <Label htmlFor="route-name">Tên Route *</Label>
              <Input
                id="route-name"
                placeholder="Ví dụ: Route tuyển dụng Kho"
                value={routeName}
                onChange={(e) => setRouteName(e.target.value)}
              />
            </div>

            {/* Department */}
            <div className="space-y-2">
              <Label htmlFor="department">Bộ phận *</Label>
              <select
                id="department"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                value={selectedDepartmentId || ""}
                onChange={(e) =>
                  setSelectedDepartmentId(parseInt(e.target.value))
                }
              >
                <option value="">-- Chọn bộ phận --</option>
                {departments.map((dept) => (
                  <option key={dept.id} value={dept.id}>
                    {dept.name} ({dept.code})
                  </option>
                ))}
              </select>
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label htmlFor="route-description">Mô tả</Label>
              <Textarea
                id="route-description"
                placeholder="Mô tả mục đích sử dụng Route này..."
                value={routeDescription}
                onChange={(e) => setRouteDescription(e.target.value)}
                rows={2}
              />
            </div>

            {/* Rounds */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label className="text-base">Các vòng phỏng vấn</Label>
                <Button onClick={addRound} size="sm" variant="outline">
                  <Plus className="h-4 w-4 mr-2" />
                  Thêm vòng
                </Button>
              </div>

              {rounds.length === 0 ? (
                <div className="text-center text-muted-foreground border-2 border-dashed rounded-lg p-6">
                  Chưa có vòng nào. Bấm "Thêm vòng" để bắt đầu.
                </div>
              ) : (
                <div className="space-y-4">
                  {rounds.map((round, index) => (
                    <Card key={index} className="border-2">
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-3">
                            <div className="flex flex-col gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-6 w-6 p-0"
                                onClick={() => moveRound(index, "up")}
                                disabled={index === 0}
                              >
                                <ArrowUp className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-6 w-6 p-0"
                                onClick={() => moveRound(index, "down")}
                                disabled={index === rounds.length - 1}
                              >
                                <ArrowDown className="h-4 w-4" />
                              </Button>
                            </div>
                            <Badge
                              variant="default"
                              className="text-base px-3 py-1"
                            >
                              Vòng #{index + 1}
                            </Badge>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => deleteRound(index)}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        {/* Round basic info */}
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label>Stage ID</Label>
                            <Input
                              placeholder="ví dụ: screening_kho"
                              value={round.stage}
                              onChange={(e) =>
                                updateRound(index, { stage: e.target.value })
                              }
                            />
                          </div>
                          <div className="space-y-2">
                            <Label>Tên vòng</Label>
                            <Input
                              placeholder="ví dụ: Sàng lọc hồ sơ"
                              value={round.stage_name}
                              onChange={(e) =>
                                updateRound(index, {
                                  stage_name: e.target.value,
                                })
                              }
                            />
                          </div>
                        </div>

                        {/* Round settings */}
                        <div className="grid grid-cols-3 gap-4">
                          <div className="space-y-2">
                            <Label>Số người tối thiểu</Label>
                            <Input
                              type="number"
                              min="1"
                              value={round.min_interviewers}
                              onChange={(e) =>
                                updateRound(index, {
                                  min_interviewers:
                                    parseInt(e.target.value) || 1,
                                })
                              }
                            />
                          </div>
                          <div className="space-y-2">
                            <Label>Số người tối đa</Label>
                            <Input
                              type="number"
                              min="1"
                              value={round.max_interviewers}
                              onChange={(e) =>
                                updateRound(index, {
                                  max_interviewers:
                                    parseInt(e.target.value) || 1,
                                })
                              }
                            />
                          </div>
                          <div className="flex items-center space-x-2 pt-7">
                            <Switch
                              checked={round.auto_assign}
                              onCheckedChange={(checked) =>
                                updateRound(index, { auto_assign: checked })
                              }
                            />
                            <Label>Tự động gán</Label>
                          </div>
                        </div>

                        {/* Interviewers */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <Label>
                              Người phỏng vấn ({round.default_roles.length})
                            </Label>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => openAddInterviewerDialog(index)}
                            >
                              <Plus className="h-4 w-4 mr-2" />
                              Thêm người
                            </Button>
                          </div>

                          {round.default_roles.length === 0 ? (
                            <div className="text-sm text-muted-foreground border rounded p-3 text-center">
                              Chưa có người phỏng vấn
                            </div>
                          ) : (
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead className="w-16">Thứ tự</TableHead>
                                  <TableHead>Họ tên</TableHead>
                                  <TableHead>Chức vụ</TableHead>
                                  <TableHead className="w-24 text-right">
                                    Hành động
                                  </TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {round.default_roles.map(
                                  (interviewerId, interviewerIndex) => {
                                    const interviewer =
                                      getInterviewerById(interviewerId);
                                    if (!interviewer) return null;

                                    return (
                                      <TableRow key={interviewerId}>
                                        <TableCell>
                                          <div className="flex items-center gap-1">
                                            <Badge variant="secondary">
                                              #{interviewerIndex + 1}
                                            </Badge>
                                            <div className="flex flex-col">
                                              <Button
                                                variant="ghost"
                                                size="sm"
                                                className="h-4 w-4 p-0"
                                                onClick={() =>
                                                  moveInterviewerInRound(
                                                    index,
                                                    interviewerId,
                                                    "up",
                                                  )
                                                }
                                                disabled={
                                                  interviewerIndex === 0
                                                }
                                              >
                                                <ArrowUp className="h-3 w-3" />
                                              </Button>
                                              <Button
                                                variant="ghost"
                                                size="sm"
                                                className="h-4 w-4 p-0"
                                                onClick={() =>
                                                  moveInterviewerInRound(
                                                    index,
                                                    interviewerId,
                                                    "down",
                                                  )
                                                }
                                                disabled={
                                                  interviewerIndex ===
                                                  round.default_roles.length - 1
                                                }
                                              >
                                                <ArrowDown className="h-3 w-3" />
                                              </Button>
                                            </div>
                                          </div>
                                        </TableCell>
                                        <TableCell className="font-medium">
                                          {interviewer.full_name}
                                        </TableCell>
                                        <TableCell className="text-muted-foreground">
                                          {interviewer.position_title || "N/A"}
                                        </TableCell>
                                        <TableCell className="text-right">
                                          <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() =>
                                              removeInterviewerFromRound(
                                                index,
                                                interviewerId,
                                              )
                                            }
                                          >
                                            <X className="h-4 w-4" />
                                          </Button>
                                        </TableCell>
                                      </TableRow>
                                    );
                                  },
                                )}
                              </TableBody>
                            </Table>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setRouteDialogOpen(false)}>
              Hủy
            </Button>
            <Button onClick={saveRoute} disabled={saving}>
              {saving ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Đang lưu...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Lưu Route
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Interviewer Dialog */}
      <Dialog
        open={addInterviewerDialogOpen}
        onOpenChange={setAddInterviewerDialogOpen}
      >
        <DialogContent className="max-w-5xl max-h-[85vh]">
          <DialogHeader>
            <DialogTitle>Thêm người phỏng vấn</DialogTitle>
            <DialogDescription>
              Chọn người phỏng vấn cho vòng này
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Search Box - Larger and more prominent */}
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                placeholder="Tìm theo tên, mã nhân viên, chức vụ, hoặc email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-12 h-12 text-base"
              />
            </div>

            {/* Results count */}
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>
                {filteredInterviewers.length === 0
                  ? "Không tìm thấy kết quả"
                  : `Tìm thấy ${filteredInterviewers.length} người phỏng vấn`}
              </span>
              {currentRoundIndex !== null && (
                <span className="text-primary font-medium">
                  Vòng #{currentRoundIndex + 1}:{" "}
                  {rounds[currentRoundIndex]?.stage_name}
                </span>
              )}
            </div>

            {/* Table with more information */}
            <div className="border rounded-md max-h-[500px] overflow-y-auto">
              <Table>
                <TableHeader className="sticky top-0 bg-background z-10">
                  <TableRow>
                    <TableHead className="w-[100px]">Mã NV</TableHead>
                    <TableHead className="w-[200px]">Họ tên</TableHead>
                    <TableHead className="w-[250px]">Chức vụ</TableHead>
                    <TableHead className="w-[220px]">Email</TableHead>
                    <TableHead className="w-[120px]">Điện thoại</TableHead>
                    <TableHead className="w-[100px] text-right">
                      Thao tác
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredInterviewers.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={6}
                        className="text-center text-muted-foreground py-8"
                      >
                        <Search className="h-12 w-12 mx-auto mb-2 opacity-30" />
                        <p>Không tìm thấy người phỏng vấn</p>
                        {searchTerm && (
                          <p className="text-sm mt-1">
                            Thử tìm kiếm với từ khóa khác
                          </p>
                        )}
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredInterviewers.map((interviewer) => (
                      <TableRow
                        key={interviewer.id}
                        className="hover:bg-muted/50"
                      >
                        <TableCell className="font-mono text-sm">
                          {interviewer.employee_code || "N/A"}
                        </TableCell>
                        <TableCell className="font-medium">
                          {interviewer.full_name}
                        </TableCell>
                        <TableCell className="text-muted-foreground text-sm">
                          {interviewer.position_title || "N/A"}
                        </TableCell>
                        <TableCell className="text-sm">
                          {interviewer.email ? (
                            <span className="text-blue-600">
                              {interviewer.email}
                            </span>
                          ) : (
                            <span className="text-muted-foreground">N/A</span>
                          )}
                        </TableCell>
                        <TableCell className="text-sm">
                          {interviewer.phone || (
                            <span className="text-muted-foreground">N/A</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            size="sm"
                            variant="default"
                            onClick={() => addInterviewerToRound(interviewer)}
                            className="gap-1"
                          >
                            <Plus className="h-4 w-4" />
                            Thêm
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setAddInterviewerDialogOpen(false)}
            >
              Đóng
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
