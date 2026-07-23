/**
 * 🎯 Edit Routing Template Dialog
 *
 * Dialog to edit an existing routing template and its interview rounds
 */

import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { Loader2, Trash2, Plus } from "lucide-react";
import {
  InterviewRoundForm,
  type InterviewRoundFormData,
} from "./InterviewRoundForm";
import { Card } from "@/components/ui/card";
import type { RoutingTemplate } from "@/services/routingTemplateService";

interface EditRoutingTemplateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  template: RoutingTemplate;
  onSuccess: () => void;
}

interface Department {
  id: number;
  name: string;
  company_id?: string | null;
}

interface Company {
  id: string;
  name: string;
  code: string;
}

interface InterviewRound {
  id: string;
  stage: string;
  stage_name: string;
  requires_interviewer: boolean;
  default_roles: string[];
  min_interviewers: number | null;
  max_interviewers: number | null;
  auto_assign: boolean;
  display_order: number;
  is_final_stage: boolean;
  assigned_interviewer_ids?: string[];
  auto_select_from_pool?: boolean;
}

export function EditRoutingTemplateDialog({
  open,
  onOpenChange,
  template,
  onSuccess,
}: EditRoutingTemplateDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingRounds, setIsLoadingRounds] = useState(false);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);

  // Basic info state
  const [name, setName] = useState(template.name);
  const [description, setDescription] = useState(template.description || "");
  const [companyId, setCompanyId] = useState(
    (template as any).company_id?.toString() || "__none__",
  );
  const [departmentId, setDepartmentId] = useState(
    template.department_id?.toString() || "__none__",
  );
  const [positionPattern, setPositionPattern] = useState(
    template.position_pattern || "",
  );

  // Rounds state
  const [rounds, setRounds] = useState<InterviewRound[]>([]);
  const [editingRoundIndex, setEditingRoundIndex] = useState<number | null>(
    null,
  );

  // Sync state when template changes
  useEffect(() => {
    setName(template.name);
    setDescription(template.description || "");
    setCompanyId((template as any).company_id?.toString() || "__none__");
    setDepartmentId(template.department_id?.toString() || "__none__");
    setPositionPattern(template.position_pattern || "");
  }, [template]);

  useEffect(() => {
    if (open) {
      loadCompanies();
      loadDepartments();
      loadRounds();
    }
  }, [open, template.id]);

  // Load departments when company changes
  useEffect(() => {
    if (open && companyId && companyId !== "__none__") {
      loadDepartments(companyId);
    }
  }, [companyId, open]);

  const loadCompanies = async () => {
    try {
      const { data, error } = await supabase
        .from("company_info")
        .select("id, company_name")
        .eq("is_active", true);

      if (error) throw error;

      // Map company_info to Company interface
      const mappedCompanies = (data || []).map((c) => ({
        id: c.id,
        name: c.company_name,
        code: c.id, // Use id as code for now
      }));

      setCompanies(mappedCompanies);
    } catch (error) {
      console.error("Error loading companies:", error);
      toast.error("Không thể tải danh sách công ty");
    }
  };

  const loadDepartments = async (filterCompanyId?: string) => {
    try {
      let query = supabase
        .from("departments")
        .select("id, name, company_id")
        .eq("is_active", true);

      // Filter by company if specified
      if (filterCompanyId) {
        query = query.eq("company_id", filterCompanyId);
      }

      const { data, error } = await query.order("name");

      if (error) throw error;
      setDepartments(data || []);
    } catch (error) {
      console.error("Error loading departments:", error);
      toast.error("Không thể tải danh sách phòng ban");
    }
  };

  const loadRounds = async () => {
    setIsLoadingRounds(true);
    try {
      console.log(
        "[EditRoutingTemplateDialog] Loading rounds for template:",
        template.id,
      );

      const { data, error } = await supabase
        .from("interview_routing_rules")
        .select("*")
        .eq("routing_template_id", template.id)
        .eq("is_active", true)
        .order("display_order");

      if (error) {
        console.error(
          "[EditRoutingTemplateDialog] Error loading rounds:",
          error,
        );
        throw error;
      }

      console.log(
        "[EditRoutingTemplateDialog] Loaded rounds:",
        data?.length || 0,
        "rounds",
      );
      if (data && data.length > 0) {
        console.log("[EditRoutingTemplateDialog] First round sample:", data[0]);
      }

      setRounds(data || []);
    } catch (error: any) {
      console.error("[EditRoutingTemplateDialog] Error loading rounds:", error);
      toast.error(
        `Không thể tải danh sách vòng phỏng vấn: ${error?.message || "Unknown error"}`,
      );
    } finally {
      setIsLoadingRounds(false);
    }
  };

  const handleUpdateBasicInfo = async () => {
    setIsSubmitting(true);
    try {
      const { error } = await supabase
        .from("routing_templates")
        .update({
          name: name.trim(),
          description: description.trim() || null,
          company_id: companyId && companyId !== "__none__" ? companyId : null,
          department_id:
            departmentId && departmentId !== "__none__"
              ? parseInt(departmentId)
              : null,
          position_pattern: positionPattern.trim() || null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", template.id);

      if (error) throw error;

      toast.success("Đã cập nhật thông tin template");
      onSuccess();
    } catch (error) {
      console.error("Error updating template:", error);
      toast.error("Không thể cập nhật template");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddRound = async (roundData: InterviewRoundFormData) => {
    if (editingRoundIndex !== null) {
      // Update existing round
      const roundToUpdate = rounds[editingRoundIndex];
      try {
        console.log(
          "[EditRoutingTemplateDialog] Updating round:",
          roundToUpdate.id,
        );
        console.log("[EditRoutingTemplateDialog] Update data:", {
          stage: roundData.stage,
          stage_name: roundData.stage_name,
          requires_interviewer: roundData.requires_interviewer,
          default_roles: roundData.default_roles,
          min_interviewers: roundData.min_interviewers,
          max_interviewers: roundData.max_interviewers,
          auto_assign: roundData.auto_assign,
          is_final_stage: roundData.is_final_stage,
          assigned_interviewer_ids: roundData.assigned_interviewer_ids || [],
          auto_select_from_pool: roundData.auto_select_from_pool ?? true,
        });

        const { error } = await supabase
          .from("interview_routing_rules")
          .update({
            stage: roundData.stage,
            stage_name: roundData.stage_name,
            requires_interviewer: roundData.requires_interviewer,
            default_roles: roundData.default_roles,
            min_interviewers: roundData.min_interviewers,
            max_interviewers: roundData.max_interviewers,
            auto_assign: roundData.auto_assign,
            is_final_stage: roundData.is_final_stage,
            assigned_interviewer_ids: roundData.assigned_interviewer_ids || [],
            auto_select_from_pool: roundData.auto_select_from_pool ?? true,
          })
          .eq("id", roundToUpdate.id);

        if (error) {
          console.error("[EditRoutingTemplateDialog] Update error:", error);
          throw error;
        }

        console.log("[EditRoutingTemplateDialog] Update successful");
        toast.success("Đã cập nhật vòng phỏng vấn");
        loadRounds();
        setEditingRoundIndex(null);
      } catch (error: any) {
        console.error(
          "[EditRoutingTemplateDialog] Error updating round:",
          error,
        );
        const errorMsg = error?.message || "Không thể cập nhật vòng phỏng vấn";
        toast.error(`Lỗi: ${errorMsg}`);
      }
    } else {
      // Add new round
      try {
        const nextDisplayOrder =
          rounds.length > 0
            ? Math.max(...rounds.map((r) => r.display_order)) + 1
            : 1;

        console.log("[EditRoutingTemplateDialog] Adding new round:", {
          routing_template_id: template.id,
          stage: roundData.stage,
          stage_name: roundData.stage_name,
          display_order: nextDisplayOrder,
        });

        const { error } = await supabase
          .from("interview_routing_rules")
          .insert({
            routing_template_id: template.id,
            stage: roundData.stage,
            stage_name: roundData.stage_name,
            next_stage: null,
            requires_interviewer: roundData.requires_interviewer,
            default_roles: roundData.default_roles,
            min_interviewers: roundData.min_interviewers,
            max_interviewers: roundData.max_interviewers,
            auto_assign: roundData.auto_assign,
            display_order: nextDisplayOrder,
            is_final_stage: roundData.is_final_stage,
            is_active: true,
            department_id:
              departmentId && departmentId !== "__none__"
                ? parseInt(departmentId)
                : null,
            assigned_interviewer_ids: roundData.assigned_interviewer_ids || [],
            auto_select_from_pool: roundData.auto_select_from_pool ?? true,
          });

        if (error) {
          console.error("[EditRoutingTemplateDialog] Insert error:", error);
          throw error;
        }

        console.log("[EditRoutingTemplateDialog] Round added successfully");
        toast.success("Đã thêm vòng phỏng vấn");
        loadRounds();
      } catch (error: any) {
        console.error("[EditRoutingTemplateDialog] Error adding round:", error);
        const errorMsg = error?.message || "Không thể thêm vòng phỏng vấn";
        toast.error(`Lỗi: ${errorMsg}`);
      }
    }
  };

  const handleRemoveRound = async (roundId: string) => {
    try {
      const { error } = await supabase
        .from("interview_routing_rules")
        .delete()
        .eq("id", roundId);

      if (error) throw error;

      toast.success("Đã xóa vòng phỏng vấn");
      loadRounds();
    } catch (error) {
      console.error("Error removing round:", error);
      toast.error("Không thể xóa vòng phỏng vấn");
    }
  };

  const handleEditRound = (index: number) => {
    setEditingRoundIndex(index);
  };

  const moveRound = async (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= rounds.length) return;

    try {
      const round1 = rounds[index];
      const round2 = rounds[targetIndex];

      // Swap display_order
      await supabase
        .from("interview_routing_rules")
        .update({ display_order: round2.display_order })
        .eq("id", round1.id);

      await supabase
        .from("interview_routing_rules")
        .update({ display_order: round1.display_order })
        .eq("id", round2.id);

      loadRounds();
    } catch (error) {
      console.error("Error moving round:", error);
      toast.error("Không thể di chuyển vòng phỏng vấn");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle>Sửa Routing Template</DialogTitle>
          <DialogDescription>
            Chỉnh sửa thông tin và cấu hình vòng phỏng vấn
          </DialogDescription>
        </DialogHeader>

        <Tabs
          defaultValue="basic"
          className="w-full flex-1 min-h-0 flex flex-col overflow-hidden px-6"
        >
          <TabsList className="grid w-full grid-cols-2 flex-shrink-0">
            <TabsTrigger value="basic">Thông tin cơ bản</TabsTrigger>
            <TabsTrigger value="rounds">
              Vòng phỏng vấn ({rounds.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent
            value="basic"
            className="space-y-4 mt-4 overflow-y-auto pr-2 flex-1 min-h-0"
          >
            <div>
              <Label htmlFor="name">Tên Template *</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="description">Mô tả</Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
              />
            </div>

            <div>
              <Label htmlFor="company">Công ty *</Label>
              <Select
                value={companyId}
                onValueChange={(value) => {
                  setCompanyId(value);
                  setDepartmentId("__none__"); // Reset department when company changes
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Chọn công ty" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">Chọn công ty</SelectItem>
                  {companies.map((company) => (
                    <SelectItem key={company.id} value={company.id}>
                      {company.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground mt-1">
                Chọn công ty để áp dụng routing template cho công ty hoặc phòng
                ban thuộc công ty
              </p>
            </div>

            <div>
              <Label htmlFor="department">Phòng ban</Label>
              <Select
                value={departmentId}
                onValueChange={setDepartmentId}
                disabled={!companyId || companyId === "__none__"}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Chọn phòng ban (để trống nếu áp dụng cho toàn công ty)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">
                    Không chọn (Áp dụng cho toàn công ty)
                  </SelectItem>
                  {departments.map((dept) => (
                    <SelectItem key={dept.id} value={dept.id.toString()}>
                      {dept.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground mt-1">
                {!companyId || companyId === "__none__"
                  ? "Vui lòng chọn công ty trước"
                  : "Nếu không chọn phòng ban, template sẽ áp dụng cho toàn công ty"}
              </p>
            </div>

            <div>
              <Label htmlFor="position_pattern">Position Pattern</Label>
              <Input
                id="position_pattern"
                value={positionPattern}
                onChange={(e) => setPositionPattern(e.target.value)}
                placeholder="%marketing%, %manager%"
              />
            </div>

            <Button onClick={handleUpdateBasicInfo} disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Đang cập nhật...
                </>
              ) : (
                "Lưu thay đổi"
              )}
            </Button>
          </TabsContent>

          <TabsContent
            value="rounds"
            className="space-y-4 mt-4 overflow-y-auto pr-2 flex-1 min-h-0"
          >
            {isLoadingRounds ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin" />
              </div>
            ) : (
              <>
                {/* Rounds List */}
                {rounds.length > 0 && (
                  <div className="space-y-2">
                    {rounds.map((round, index) => (
                      <Card key={round.id} className="p-3">
                        <div className="flex items-center gap-3">
                          <div className="flex flex-col gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => moveRound(index, "up")}
                              disabled={index === 0}
                              className="h-6 px-2"
                            >
                              ↑
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => moveRound(index, "down")}
                              disabled={index === rounds.length - 1}
                              className="h-6 px-2"
                            >
                              ↓
                            </Button>
                          </div>

                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-medium">
                                {index + 1}. {round.stage_name}
                              </span>
                              {round.is_final_stage && (
                                <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded">
                                  Vòng cuối
                                </span>
                              )}
                              {round.requires_interviewer && (
                                <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded">
                                  Cần interviewer
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground">
                              Stage: {round.stage}
                            </p>
                          </div>

                          <div className="flex gap-1">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleEditRound(index)}
                            >
                              Sửa
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleRemoveRound(round.id)}
                              className="text-red-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                )}

                {/* Add/Edit Round Form */}
                <InterviewRoundForm
                  onSubmit={handleAddRound}
                  onCancel={() => setEditingRoundIndex(null)}
                  initialData={
                    editingRoundIndex !== null
                      ? {
                          stage: rounds[editingRoundIndex].stage,
                          stage_name: rounds[editingRoundIndex].stage_name,
                          requires_interviewer:
                            rounds[editingRoundIndex].requires_interviewer,
                          default_roles:
                            rounds[editingRoundIndex].default_roles,
                          min_interviewers:
                            rounds[editingRoundIndex].min_interviewers,
                          max_interviewers:
                            rounds[editingRoundIndex].max_interviewers,
                          auto_assign: rounds[editingRoundIndex].auto_assign,
                          is_final_stage:
                            rounds[editingRoundIndex].is_final_stage,
                          assigned_interviewer_ids:
                            rounds[editingRoundIndex]
                              .assigned_interviewer_ids || [],
                          auto_select_from_pool:
                            rounds[editingRoundIndex].auto_select_from_pool ??
                            true,
                        }
                      : undefined
                  }
                  isEditing={editingRoundIndex !== null}
                  departmentId={
                    departmentId && departmentId !== "__none__"
                      ? parseInt(departmentId)
                      : null
                  }
                />
              </>
            )}
          </TabsContent>
        </Tabs>

        <DialogFooter className="px-6 pb-6 flex-shrink-0">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Đóng
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
