/**
 * 🎯 Create Routing Template Dialog
 *
 * Multi-step dialog to create a new routing template with interview rounds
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
import { toast } from "sonner";
import { Loader2, Plus, Trash2, ArrowRight, ArrowLeft } from "lucide-react";
import {
  InterviewRoundForm,
  type InterviewRoundFormData,
} from "./InterviewRoundForm";
import { Card } from "@/components/ui/card";

interface CreateRoutingTemplateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  hasDefaultTemplate?: boolean;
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

interface Position {
  id: string;
  position_code: string;
  position_name: string;
  department_id: number | null;
}

export function CreateRoutingTemplateDialog({
  open,
  onOpenChange,
  onSuccess,
  hasDefaultTemplate = true, // Default to true if not provided to avoid annoying users
}: CreateRoutingTemplateDialogProps) {
  const [step, setStep] = useState<"basic" | "rounds">("basic");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [positions, setPositions] = useState<Position[]>([]);

  // Basic info state
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [companyId, setCompanyId] = useState<string>("__none__");
  const [departmentId, setDepartmentId] = useState<string>("__none__");
  const [positionPattern, setPositionPattern] = useState("");

  // Rounds state
  const [rounds, setRounds] = useState<InterviewRoundFormData[]>([]);
  const [editingRoundIndex, setEditingRoundIndex] = useState<number | null>(
    null,
  );

  useEffect(() => {
    if (open) {
      loadCompanies();
      loadDepartments();
      resetForm();
    }
  }, [open]);

  // Load departments when company changes
  useEffect(() => {
    if (companyId && companyId !== "__none__") {
      loadDepartments(companyId);
    } else {
      loadDepartments();
    }
  }, [companyId]);

  // Load positions when department changes
  useEffect(() => {
    if (departmentId && departmentId !== "__none__") {
      loadPositions(parseInt(departmentId));
    } else {
      setPositions([]);
    }
  }, [departmentId]);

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

  const loadPositions = async (deptId: number) => {
    try {
      console.log(
        "[CreateRoutingTemplateDialog] Loading positions for department:",
        deptId,
      );

      const { data, error } = await supabase
        .from("positions")
        .select("id, position_code, position_name, department_id")
        .eq("department_id", deptId)
        .eq("status", "active")
        .order("position_name");

      if (error) {
        console.error(
          "[CreateRoutingTemplateDialog] Error loading positions:",
          error,
        );
        throw error;
      }

      console.log(
        "[CreateRoutingTemplateDialog] Loaded positions:",
        data?.length || 0,
      );
      setPositions(data || []);
    } catch (error) {
      console.error("Error loading positions:", error);
      toast.error("Không thể tải danh sách vị trí");
    }
  };

  const resetForm = () => {
    setStep("basic");
    setName("");
    setDescription("");
    setCompanyId("__none__");
    setDepartmentId("__none__");
    setPositionPattern("");
    setRounds([]);
    setEditingRoundIndex(null);
  };

  const handleAddRound = (roundData: InterviewRoundFormData) => {
    if (editingRoundIndex !== null) {
      // Update existing round
      const updatedRounds = [...rounds];
      updatedRounds[editingRoundIndex] = roundData;
      setRounds(updatedRounds);
      setEditingRoundIndex(null);
    } else {
      // Add new round
      setRounds([...rounds, roundData]);
    }
  };

  const handleRemoveRound = (index: number) => {
    setRounds(rounds.filter((_, i) => i !== index));
  };

  const handleEditRound = (index: number) => {
    setEditingRoundIndex(index);
  };

  const moveRound = (index: number, direction: "up" | "down") => {
    const newRounds = [...rounds];
    const targetIndex = direction === "up" ? index - 1 : index + 1;

    if (targetIndex < 0 || targetIndex >= rounds.length) return;

    [newRounds[index], newRounds[targetIndex]] = [
      newRounds[targetIndex],
      newRounds[index],
    ];
    setRounds(newRounds);
  };

  const validateBasicInfo = () => {
    if (!name.trim()) {
      toast.error("Vui lòng nhập tên routing template");
      return false;
    }
    if (!companyId || companyId === "__none__") {
      toast.error("Vui lòng chọn công ty");
      return false;
    }
    return true;
  };

  const validateRounds = () => {
    if (rounds.length === 0) {
      toast.error("Vui lòng thêm ít nhất 1 vòng phỏng vấn");
      return false;
    }

    // Check for duplicate stages
    const stageValues = rounds.map((r) => r.stage);
    const duplicates = stageValues.filter(
      (stage, index) => stageValues.indexOf(stage) !== index,
    );
    if (duplicates.length > 0) {
      toast.error(`Stage "${duplicates[0]}" bị trùng lặp`);
      return false;
    }

    // Ensure last round is marked as final
    const lastRound = rounds[rounds.length - 1];
    if (!lastRound.is_final_stage) {
      toast.error('Vòng cuối cùng phải được đánh dấu là "Vòng cuối"');
      return false;
    }

    return true;
  };

  const handleSubmit = async () => {
    if (!validateRounds()) return;

    setIsSubmitting(true);
    try {
      console.log("📝 Creating routing template...");

      // Create routing template
      const { data: template, error: templateError } = await supabase
        .from("routing_templates")
        .insert({
          name: name.trim(),
          description: description.trim() || null,
          company_id: companyId && companyId !== "__none__" ? companyId : null,
          department_id:
            departmentId && departmentId !== "__none__"
              ? parseInt(departmentId)
              : null,
          position_pattern: positionPattern.trim() || null,
          is_active: true,
        })
        .select()
        .single();

      if (templateError) throw templateError;

      console.log("✅ Created template:", template.id);

      // Create interview rounds
      const roundsToInsert = rounds.map((round, index) => ({
        routing_template_id: template.id,
        stage: round.stage,
        stage_name: round.stage_name,
        next_stage: index < rounds.length - 1 ? rounds[index + 1].stage : null,
        requires_interviewer: round.requires_interviewer,
        default_roles: round.default_roles,
        min_interviewers: round.min_interviewers,
        max_interviewers: round.max_interviewers,
        auto_assign: round.auto_assign,
        display_order: index + 1,
        is_final_stage: round.is_final_stage,
        is_active: true,
        department_id:
          departmentId && departmentId !== "__none__"
            ? parseInt(departmentId)
            : null,
        assigned_interviewer_ids: round.assigned_interviewer_ids || [],
        auto_select_from_pool: round.auto_select_from_pool ?? true,
      }));

      const { error: roundsError } = await supabase
        .from("interview_routing_rules")
        .insert(roundsToInsert);

      if (roundsError) throw roundsError;

      console.log("✅ Created", roundsToInsert.length, "rounds");

      toast.success("Đã tạo routing template thành công");
      onSuccess();
      onOpenChange(false);
    } catch (error) {
      console.error("❌ Error creating template:", error);
      toast.error("Không thể tạo routing template");
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderBasicInfoStep = () => (
    <div className="space-y-4">
      <div>
        <Label htmlFor="name">Tên Template *</Label>
        <Input
          id="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ví dụ: Route tuyển dụng Marketing"
        />
      </div>

      <div>
        <Label htmlFor="description">Mô tả</Label>
        <Textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Mô tả ngắn về quy trình phỏng vấn này..."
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
          Chọn công ty để tạo routing template cho công ty hoặc phòng ban thuộc
          công ty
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
            : "Nếu không chọn phòng ban, template sẽ áp dụng cho toàn công ty (Default)"}
        </p>

        {!hasDefaultTemplate &&
          (!departmentId || departmentId === "__none__") && (
            <div className="mt-2 text-xs text-yellow-600 bg-yellow-50 p-2 rounded flex items-start gap-2">
              <span>💡</span>
              <span>
                Hệ thống chưa có <strong>Routing Mặc định</strong>. Vui lòng giữ
                nguyên "Không chọn" ở mục Phòng ban để tạo template mặc định.
              </span>
            </div>
          )}
      </div>

      <div>
        <Label htmlFor="position_pattern">Position Pattern (Optional)</Label>
        <Input
          id="position_pattern"
          value={positionPattern}
          onChange={(e) => setPositionPattern(e.target.value)}
          placeholder="Ví dụ: %marketing%, %manager%"
        />
        <p className="text-xs text-muted-foreground mt-1">
          SQL LIKE pattern để match positions. Sử dụng % làm wildcard
        </p>

        {/* Debug info */}
        {departmentId && departmentId !== "__none__" && (
          <p className="text-xs text-blue-600 mt-1">
            🔍 Loading positions for department ID: {departmentId} | Found:{" "}
            {positions.length} positions
          </p>
        )}

        {/* Position list from database */}
        {positions.length > 0 && (
          <div className="mt-3 p-3 bg-muted rounded-md">
            <Label className="text-sm font-medium mb-2 block">
              Vị trí có sẵn trong phòng ban:
            </Label>
            <div className="space-y-1 max-h-40 overflow-y-auto">
              {positions.map((pos) => (
                <div
                  key={pos.id}
                  className="flex items-center gap-2 text-sm hover:bg-background p-1 rounded cursor-pointer transition-colors"
                  onClick={() => {
                    // Add position name to pattern
                    const newPattern = positionPattern
                      ? `${positionPattern}, %${pos.position_name}%`
                      : `%${pos.position_name}%`;
                    setPositionPattern(newPattern);
                    toast.success(`Đã thêm "${pos.position_name}" vào pattern`);
                  }}
                >
                  <code className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded">
                    {pos.position_code}
                  </code>
                  <span className="flex-1">{pos.position_name}</span>
                  <Plus className="h-3 w-3 text-muted-foreground" />
                </div>
              ))}
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              💡 Click vào vị trí để thêm vào pattern
            </p>
          </div>
        )}

        {/* No positions found message */}
        {departmentId &&
          departmentId !== "__none__" &&
          positions.length === 0 && (
            <div className="mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
              <p className="text-sm text-yellow-800">
                ⚠️ Không tìm thấy vị trí nào cho phòng ban này
              </p>
            </div>
          )}
      </div>
    </div>
  );

  const renderRoundsStep = () => (
    <div className="space-y-4">
      {/* Rounds List */}
      {rounds.length > 0 && (
        <div className="space-y-2">
          <Label>Các vòng phỏng vấn ({rounds.length})</Label>
          {rounds.map((round, index) => (
            <Card key={index} className="p-3">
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
                    onClick={() => handleRemoveRound(index)}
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
          editingRoundIndex !== null ? rounds[editingRoundIndex] : undefined
        }
        isEditing={editingRoundIndex !== null}
        departmentId={
          departmentId && departmentId !== "__none__"
            ? parseInt(departmentId)
            : null
        }
      />
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl h-[90vh] flex flex-col p-0">
        <DialogHeader className="px-6 pt-6">
          <DialogTitle>Tạo Routing Template Mới</DialogTitle>
          <DialogDescription>
            {step === "basic"
              ? "Nhập thông tin cơ bản của routing template"
              : "Thêm các vòng phỏng vấn cho routing template"}
          </DialogDescription>
        </DialogHeader>

        <div className="overflow-y-auto flex-1 min-h-0 px-6">
          {step === "basic" ? renderBasicInfoStep() : renderRoundsStep()}
        </div>

        <DialogFooter className="flex justify-between px-6 pb-6 flex-shrink-0">
          <div className="flex gap-2">
            {step === "rounds" && (
              <Button variant="outline" onClick={() => setStep("basic")}>
                <ArrowLeft className="h-4 w-4 mr-2" />
                Quay lại
              </Button>
            )}
          </div>

          <div className="flex gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Hủy
            </Button>

            {step === "basic" ? (
              <Button
                onClick={() => {
                  if (validateBasicInfo()) {
                    setStep("rounds");
                  }
                }}
              >
                Tiếp theo
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            ) : (
              <Button
                onClick={handleSubmit}
                disabled={isSubmitting || rounds.length === 0}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Đang tạo...
                  </>
                ) : (
                  "Tạo Template"
                )}
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
