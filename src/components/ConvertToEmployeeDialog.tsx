/**
 * 🎯 CONVERT CANDIDATE TO EMPLOYEE DIALOG
 *
 * Dialog for converting hired candidates into employee profiles
 * - Shows candidate information
 * - Allows editing employee details
 * - Preserves interview history
 */

import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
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
import { useToast } from "@/hooks/use-toast";
import {
  candidateToEmployeeService,
  CandidateToEmployeeData,
} from "@/services/candidateToEmployeeService";
import { positionsService, PositionOption } from "@/services/positionsService";
import { supabase } from "@/integrations/supabase/client";
import { UserPlus, Loader2, History } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface ConvertToEmployeeDialogProps {
  candidate: any;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function ConvertToEmployeeDialog({
  candidate,
  open,
  onOpenChange,
  onSuccess,
}: ConvertToEmployeeDialogProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [positions, setPositions] = useState<PositionOption[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [candidateHistory, setCandidateHistory] = useState<any>(null);

  const [formData, setFormData] = useState<Partial<CandidateToEmployeeData>>({
    candidateId: candidate?.id,
    full_name: candidate?.full_name || "",
    email: candidate?.email || "",
    phone: candidate?.phone || "",
    position: candidate?.position || "",
    employee_code: "",
    hire_date: new Date().toISOString().split("T")[0],
    employment_status: "ACTIVE",
    department: "",
    team: "",
    job_title: candidate?.position || "",
    office_location: "",
    interview_notes: "",
  });

  // Load positions and departments
  useEffect(() => {
    const loadData = async () => {
      // Load positions
      const posResult = await positionsService.getActivePositions();
      if (posResult.success && posResult.data) {
        setPositions(posResult.data);
      }

      // Load departments
      const { data: depts } = await supabase
        .from("departments")
        .select("*")
        .eq("is_active", true)
        .order("sort_order");
      if (depts) setDepartments(depts);
    };

    if (open) {
      loadData();
      loadCandidateHistory();
    }
  }, [open]);

  // Load candidate interview history
  const loadCandidateHistory = async () => {
    if (!candidate?.id) return;

    setLoadingHistory(true);
    try {
      const result = await candidateToEmployeeService.getCandidateHistory(
        candidate.id,
      );
      if (result.success && result.data) {
        setCandidateHistory(result.data);
        // Auto-fill interview notes
        setFormData((prev) => ({
          ...prev,
          interview_notes: result.data.summary || "",
        }));
      }
    } catch (error) {
      console.error("Error loading candidate history:", error);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.employee_code || !formData.position || !formData.hire_date) {
      toast({
        title: "Thiếu thông tin",
        description:
          "Vui lòng điền đầy đủ Mã nhân viên, Vị trí và Ngày vào làm",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const result = await candidateToEmployeeService.convertToEmployee(
        formData as CandidateToEmployeeData,
      );

      if (!result.success) {
        throw new Error(result.error || "Conversion failed");
      }

      toast({
        title: "✅ Thành công",
        description: `Đã tạo nhân viên ${result.data?.full_name} (${result.data?.employee_code})`,
      });

      onOpenChange(false);
      onSuccess?.();
    } catch (error: any) {
      toast({
        title: "Lỗi",
        description: error.message || "Không thể tạo nhân viên",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[95vw] sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserPlus className="h-5 w-5" />
            Tạo nhân viên từ ứng viên
          </DialogTitle>
          <DialogDescription>
            Chuyển ứng viên đã pass phỏng vấn thành nhân viên chính thức
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Candidate Info Summary */}
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg space-y-2">
            <h4 className="font-semibold text-sm flex items-center gap-2">
              <History className="h-4 w-4" />
              Thông tin ứng viên
            </h4>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div>
                <span className="text-muted-foreground">Họ tên:</span>{" "}
                <span className="font-medium">{candidate?.full_name}</span>
              </div>
              <div>
                <span className="text-muted-foreground">Email:</span>{" "}
                <span className="font-medium">{candidate?.email}</span>
              </div>
              <div>
                <span className="text-muted-foreground">Vị trí ứng tuyển:</span>{" "}
                <span className="font-medium">
                  {candidate?.position || "N/A"}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground">Trạng thái:</span>{" "}
                <Badge
                  variant={
                    candidate?.status === "accepted" ? "default" : "secondary"
                  }
                >
                  {candidate?.status === "accepted"
                    ? "Đã pass"
                    : candidate?.status}
                </Badge>
              </div>
              {candidateHistory && candidateHistory.evaluations?.length > 0 && (
                <div className="col-span-2">
                  <span className="text-muted-foreground">Số vòng PV:</span>{" "}
                  <span className="font-medium">
                    {candidateHistory.evaluations.length} vòng
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Employee Details */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="employee_code">Mã nhân viên *</Label>
              <Input
                id="employee_code"
                value={formData.employee_code}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    employee_code: e.target.value,
                  }))
                }
                placeholder="EMP001"
                required
              />
            </div>

            <div>
              <Label htmlFor="hire_date">Ngày vào làm *</Label>
              <Input
                id="hire_date"
                type="date"
                value={formData.hire_date}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    hire_date: e.target.value,
                  }))
                }
                required
              />
            </div>

            <div>
              <Label htmlFor="position">Vị trí tuyển dụng *</Label>
              <Select
                value={formData.position}
                onValueChange={(value) =>
                  setFormData((prev) => ({
                    ...prev,
                    position: value,
                    job_title: value,
                  }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Chọn vị trí" />
                </SelectTrigger>
                <SelectContent>
                  {positions.map((pos) => (
                    <SelectItem key={pos.id} value={pos.position_name}>
                      {pos.position_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="department">Bộ phận</Label>
              <Select
                value={formData.department}
                onValueChange={(value) =>
                  setFormData((prev) => ({ ...prev, department: value }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Chọn bộ phận" />
                </SelectTrigger>
                <SelectContent>
                  {departments.map((dept) => (
                    <SelectItem key={dept.id} value={dept.name}>
                      {dept.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="team">Team</Label>
              <Input
                id="team"
                value={formData.team}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, team: e.target.value }))
                }
                placeholder="Backend, Frontend, QA..."
              />
            </div>

            <div>
              <Label htmlFor="office_location">Văn phòng</Label>
              <Input
                id="office_location"
                value={formData.office_location}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    office_location: e.target.value,
                  }))
                }
                placeholder="Hà Nội, TP.HCM..."
              />
            </div>
          </div>

          <div>
            <Label htmlFor="interview_notes">Ghi chú lịch sử phỏng vấn</Label>
            <Textarea
              id="interview_notes"
              value={formData.interview_notes}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  interview_notes: e.target.value,
                }))
              }
              placeholder="Tóm tắt quá trình phỏng vấn..."
              rows={6}
              disabled={loadingHistory}
            />
            {loadingHistory && (
              <p className="text-sm text-muted-foreground mt-1">
                <Loader2 className="h-3 w-3 inline animate-spin mr-1" />
                Đang tải lịch sử phỏng vấn...
              </p>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Hủy
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Đang tạo...
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4 mr-2" />
                  Tạo nhân viên
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
