/**
 * 👥 Interviewer Multi-Select Component
 *
 * Allows selecting multiple interviewers from company_contacts for a routing round
 */

import { useState, useEffect } from "react";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Users, Loader2, AlertCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface Interviewer {
  id: string;
  full_name: string;
  email: string;
  position_title: string | null;
  department: string | null;
}

interface InterviewerMultiSelectProps {
  selectedInterviewerIds: string[];
  onChange: (ids: string[]) => void;
  departmentId?: number | null;
  loadAllDepartments?: boolean; // If true, ignore departmentId filter and load ALL interviewers
}

export function InterviewerMultiSelect({
  selectedInterviewerIds,
  onChange,
  departmentId,
  loadAllDepartments = false,
}: InterviewerMultiSelectProps) {
  const [interviewers, setInterviewers] = useState<Interviewer[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadInterviewers();
  }, [departmentId, loadAllDepartments]);

  const loadInterviewers = async () => {
    setIsLoading(true);
    setError(null);

    try {
      let query = supabase
        .from("company_contacts")
        .select(
          `
          id,
          full_name,
          email,
          position_title,
          department_id,
          departments:department_id(name)
        `,
        )
        .eq("is_active", true)
        .eq("can_be_interviewer", true)
        .order("full_name", { ascending: true });

      // Filter by department if specified (unless loadAllDepartments is true)
      if (departmentId && !loadAllDepartments) {
        console.log(
          "[InterviewerMultiSelect] Filtering by department:",
          departmentId,
        );
        query = query.eq("department_id", departmentId);
      } else if (loadAllDepartments) {
        console.log(
          "[InterviewerMultiSelect] Loading ALL interviewers (ignoring department filter)",
        );
      }

      const { data, error: fetchError } = await query;

      if (fetchError) {
        console.error(
          "[InterviewerMultiSelect] Error loading interviewers:",
          fetchError,
        );
        throw fetchError;
      }

      console.log(
        "[InterviewerMultiSelect] Loaded interviewers:",
        data?.length || 0,
      );

      // Map the data to include department name from the join
      const mappedData =
        data?.map((item) => ({
          id: item.id,
          full_name: item.full_name,
          email: item.email,
          position_title: item.position_title,
          department: (item.departments as any)?.name || null,
        })) || [];

      setInterviewers(mappedData);
    } catch (err: any) {
      console.error("Error loading interviewers:", err);
      const errorMessage =
        err?.message || "Không thể tải danh sách người phỏng vấn";
      setError(`Lỗi: ${errorMessage}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggle = (interviewerId: string) => {
    if (selectedInterviewerIds.includes(interviewerId)) {
      onChange(selectedInterviewerIds.filter((id) => id !== interviewerId));
    } else {
      onChange([...selectedInterviewerIds, interviewerId]);
    }
  };

  const handleSelectAll = () => {
    if (selectedInterviewerIds.length === interviewers.length) {
      onChange([]);
    } else {
      onChange(interviewers.map((i) => i.id));
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-4">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        <span className="ml-2 text-sm text-muted-foreground">Đang tải...</span>
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  if (interviewers.length === 0) {
    return (
      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          {departmentId
            ? `Chưa có người phỏng vấn nào cho phòng ban này. Vui lòng thêm người phỏng vấn trong phần Quản lý Nhân sự và đánh dấu "can_be_interviewer = true".`
            : `Chưa có người phỏng vấn nào trong hệ thống. Vui lòng:
              1. Vào phần Quản lý Nhân sự (company_contacts)
              2. Thêm người phỏng vấn
              3. Đánh dấu "can_be_interviewer = true"`}
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Label className="flex items-center gap-2">
          <Users className="h-4 w-4" />
          Người phỏng vấn được phép ({selectedInterviewerIds.length}/
          {interviewers.length})
        </Label>
        <button
          type="button"
          onClick={handleSelectAll}
          className="text-xs text-blue-600 hover:underline"
        >
          {selectedInterviewerIds.length === interviewers.length
            ? "Bỏ chọn tất cả"
            : "Chọn tất cả"}
        </button>
      </div>

      <div className="border rounded-lg max-h-60 overflow-y-auto">
        <div className="divide-y">
          {interviewers.map((interviewer) => (
            <div
              key={interviewer.id}
              className="flex items-start gap-3 p-3 hover:bg-accent transition-colors"
            >
              <Checkbox
                id={`interviewer-${interviewer.id}`}
                checked={selectedInterviewerIds.includes(interviewer.id)}
                onCheckedChange={() => handleToggle(interviewer.id)}
              />
              <label
                htmlFor={`interviewer-${interviewer.id}`}
                className="flex-1 cursor-pointer"
              >
                <div className="font-medium text-sm">
                  {interviewer.full_name}
                </div>
                <div className="text-xs text-muted-foreground space-y-0.5">
                  {interviewer.position_title && (
                    <div>📋 {interviewer.position_title}</div>
                  )}
                  {interviewer.department && (
                    <div>🏢 {interviewer.department}</div>
                  )}
                  <div>✉️ {interviewer.email}</div>
                </div>
              </label>
            </div>
          ))}
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        💡 Để trống = cho phép tất cả người có role phù hợp. Chọn cụ thể = chỉ
        những người này được phỏng vấn.
      </p>
    </div>
  );
}
