/**
 * 🎯 Interview Round Form
 *
 * Form to add/edit interview rounds within a routing template
 */

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus } from "lucide-react";
import { InterviewerMultiSelect } from "./InterviewerMultiSelect";

export interface InterviewRoundFormData {
  stage: string;
  stage_name: string;
  requires_interviewer: boolean;
  default_roles: string[];
  min_interviewers: number | null;
  max_interviewers: number | null;
  auto_assign: boolean;
  is_final_stage: boolean;
  assigned_interviewer_ids?: string[];
  auto_select_from_pool?: boolean;
}

interface InterviewRoundFormProps {
  onSubmit: (data: InterviewRoundFormData) => void;
  onCancel?: () => void;
  initialData?: InterviewRoundFormData;
  isEditing?: boolean;
  departmentId?: number | null;
}

export function InterviewRoundForm({
  onSubmit,
  onCancel,
  initialData,
  isEditing = false,
  departmentId,
}: InterviewRoundFormProps) {
  const [formData, setFormData] = useState<InterviewRoundFormData>(
    initialData || {
      stage: "",
      stage_name: "",
      requires_interviewer: false,
      default_roles: [],
      min_interviewers: null,
      max_interviewers: null,
      auto_assign: false,
      is_final_stage: false,
      assigned_interviewer_ids: [],
      auto_select_from_pool: true,
    },
  );

  const [rolesInput, setRolesInput] = useState("");

  useEffect(() => {
    if (initialData) {
      setFormData(initialData);
      setRolesInput(initialData.default_roles.join(", "));
    }
  }, [initialData]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Parse roles from input
    const roles = rolesInput
      .split(",")
      .map((r) => r.trim())
      .filter((r) => r.length > 0);

    onSubmit({
      ...formData,
      default_roles: roles,
    });

    // Reset form if not editing
    if (!isEditing) {
      setFormData({
        stage: "",
        stage_name: "",
        requires_interviewer: false,
        default_roles: [],
        min_interviewers: null,
        max_interviewers: null,
        auto_assign: false,
        is_final_stage: false,
        assigned_interviewer_ids: [],
        auto_select_from_pool: true,
      });
      setRolesInput("");
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">
          {isEditing ? "Sửa vòng phỏng vấn" : "Thêm vòng phỏng vấn mới"}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="stage">Stage Value *</Label>
              <Input
                id="stage"
                value={formData.stage}
                onChange={(e) =>
                  setFormData({ ...formData, stage: e.target.value })
                }
                placeholder="screening, interview_r1, ..."
                required
              />
              <p className="text-xs text-muted-foreground mt-1">
                Giá trị kỹ thuật, không dấu, viết thường
              </p>
            </div>

            <div>
              <Label htmlFor="stage_name">Tên hiển thị *</Label>
              <Input
                id="stage_name"
                value={formData.stage_name}
                onChange={(e) =>
                  setFormData({ ...formData, stage_name: e.target.value })
                }
                placeholder="Sàng lọc CV, Phỏng vấn vòng 1, ..."
                required
              />
            </div>
          </div>

          <div>
            <Label htmlFor="roles">Default Roles</Label>
            <Input
              id="roles"
              value={rolesInput}
              onChange={(e) => setRolesInput(e.target.value)}
              placeholder="hr, recruiter, technical_lead"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Các role mặc định, ngăn cách bởi dấu phẩy
            </p>
          </div>

          <div className="flex items-center justify-between space-x-2 p-3 border rounded-lg">
            <div className="space-y-0.5">
              <Label htmlFor="requires_interviewer">Yêu cầu interviewer</Label>
              <p className="text-xs text-muted-foreground">
                Vòng này có cần phân công người phỏng vấn không?
              </p>
            </div>
            <Switch
              id="requires_interviewer"
              checked={formData.requires_interviewer}
              onCheckedChange={(checked) =>
                setFormData({ ...formData, requires_interviewer: checked })
              }
            />
          </div>

          {formData.requires_interviewer && (
            <div className="grid grid-cols-2 gap-4 p-3 bg-blue-50 rounded-lg">
              <div>
                <Label htmlFor="min_interviewers">
                  Số interviewer tối thiểu
                </Label>
                <Input
                  id="min_interviewers"
                  type="number"
                  min="0"
                  value={formData.min_interviewers || ""}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      min_interviewers: e.target.value
                        ? parseInt(e.target.value)
                        : null,
                    })
                  }
                />
              </div>

              <div>
                <Label htmlFor="max_interviewers">Số interviewer tối đa</Label>
                <Input
                  id="max_interviewers"
                  type="number"
                  min="0"
                  value={formData.max_interviewers || ""}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      max_interviewers: e.target.value
                        ? parseInt(e.target.value)
                        : null,
                    })
                  }
                />
              </div>

              <div className="col-span-2 flex items-center justify-between space-x-2">
                <div className="space-y-0.5">
                  <Label htmlFor="auto_assign">Tự động phân công</Label>
                  <p className="text-xs text-muted-foreground">
                    Tự động assign interviewer dựa trên default roles
                  </p>
                </div>
                <Switch
                  id="auto_assign"
                  checked={formData.auto_assign}
                  onCheckedChange={(checked) =>
                    setFormData({ ...formData, auto_assign: checked })
                  }
                />
              </div>
            </div>
          )}

          {formData.requires_interviewer && (
            <div className="p-4 border-2 border-indigo-200 rounded-lg bg-indigo-50 space-y-3">
              <InterviewerMultiSelect
                selectedInterviewerIds={formData.assigned_interviewer_ids || []}
                onChange={(ids) =>
                  setFormData({ ...formData, assigned_interviewer_ids: ids })
                }
                departmentId={departmentId}
                loadAllDepartments={true}
              />

              <div className="flex items-center justify-between space-x-2 p-3 bg-white rounded border">
                <div className="space-y-0.5">
                  <Label htmlFor="auto_select_from_pool">
                    Tự động chọn từ pool
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Tự động chọn người rảnh nhất từ danh sách được phép
                  </p>
                </div>
                <Switch
                  id="auto_select_from_pool"
                  checked={formData.auto_select_from_pool}
                  onCheckedChange={(checked) =>
                    setFormData({ ...formData, auto_select_from_pool: checked })
                  }
                />
              </div>
            </div>
          )}

          <div className="flex items-center justify-between space-x-2 p-3 border rounded-lg bg-green-50">
            <div className="space-y-0.5">
              <Label htmlFor="is_final_stage">Vòng cuối</Label>
              <p className="text-xs text-muted-foreground">
                Đây có phải là vòng phỏng vấn cuối cùng?
              </p>
            </div>
            <Switch
              id="is_final_stage"
              checked={formData.is_final_stage}
              onCheckedChange={(checked) =>
                setFormData({ ...formData, is_final_stage: checked })
              }
            />
          </div>

          <div className="flex gap-2 justify-end">
            {isEditing && onCancel && (
              <Button type="button" variant="outline" onClick={onCancel}>
                Hủy
              </Button>
            )}
            <Button type="submit">
              {isEditing ? (
                "Cập nhật"
              ) : (
                <>
                  <Plus className="h-4 w-4 mr-2" />
                  Thêm vòng
                </>
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
