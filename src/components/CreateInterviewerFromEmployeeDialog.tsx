/**
 * 🎯 CREATE INTERVIEWER FROM EMPLOYEE DIALOG
 *
 * Dialog để tạo interviewer từ danh sách nhân viên hiện có
 * Sync data từ employees table sang company_contacts table
 */

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { UserPlus, Loader2, Check, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

interface Employee {
  id: string;
  employee_code: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  position: string | null;
  department: string | null;
}

interface CreateInterviewerFromEmployeeDialogProps {
  onInterviewerCreated?: () => void;
}

export function CreateInterviewerFromEmployeeDialog({
  onInterviewerCreated,
}: CreateInterviewerFromEmployeeDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<
    { id: number; name: string; code: string }[]
  >([]);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>("");
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(
    null,
  );
  const [interviewerTitle, setInterviewerTitle] = useState("");
  const [comboboxOpen, setComboboxOpen] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (open) {
      loadEligibleEmployees();
    }
  }, [open]);

  useEffect(() => {
    if (selectedEmployeeId) {
      const employee = employees.find((e) => e.id === selectedEmployeeId);
      if (employee) {
        setSelectedEmployee(employee);
        // Auto-fill interviewer title from employee position
        setInterviewerTitle(employee.position || "Interviewer");
      }
    }
  }, [selectedEmployeeId, employees]);

  const loadEligibleEmployees = async () => {
    try {
      setLoading(true);

      // Get all departments for mapping
      const { data: departmentsData } = await supabase
        .from("departments")
        .select("id, name, code");

      if (departmentsData) {
        setDepartments(departmentsData);
      }

      // Get all active employees
      const { data: employeesData, error: employeesError } = await supabase
        .from("employees")
        .select(
          "id, employee_code, full_name, email, phone, position, department",
        )
        .eq("employment_status", "ACTIVE")
        .order("full_name");

      if (employeesError) throw employeesError;

      // Get existing interviewers to exclude them
      // We check by employee_code since employee_id might not be linked in old records
      // or we check by email if employee_code is missing
      const { data: existingInterviewers, error: interviewersError } =
        await supabase
          .from("company_contacts")
          .select("employee_code, email")
          .eq("can_be_interviewer", true);

      if (interviewersError) throw interviewersError;

      // Filter out employees who are already interviewers
      const existingCodes = new Set(
        (existingInterviewers || [])
          .map((i) => i.employee_code)
          .filter(Boolean),
      );

      const existingEmails = new Set(
        (existingInterviewers || []).map((i) => i.email).filter(Boolean),
      );

      const eligibleEmployees = (employeesData || []).filter((emp) => {
        const hasCode =
          emp.employee_code && existingCodes.has(emp.employee_code);
        const hasEmail = emp.email && existingEmails.has(emp.email);
        return !hasCode && !hasEmail;
      });

      setEmployees(eligibleEmployees);
    } catch (error) {
      console.error("Error loading employees:", error);
      toast({
        title: "Lỗi",
        description: "Không thể tải danh sách nhân viên",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCreateInterviewer = async () => {
    if (!selectedEmployee) {
      toast({
        title: "Lỗi",
        description: "Vui lòng chọn nhân viên",
        variant: "destructive",
      });
      return;
    }

    if (!interviewerTitle.trim()) {
      toast({
        title: "Lỗi",
        description: "Vui lòng nhập chức danh người phỏng vấn",
        variant: "destructive",
      });
      return;
    }

    try {
      setLoading(true);

      // Find department ID
      const empDeptName = selectedEmployee.department;
      const department = departments.find(
        (d) =>
          d.name?.toLowerCase() === empDeptName?.toLowerCase() ||
          d.code?.toLowerCase() === empDeptName?.toLowerCase(),
      );
      const departmentId = department?.id;

      // Create interviewer in company_contacts
      const { error } = await supabase.from("company_contacts").insert([
        {
          full_name: selectedEmployee.full_name,
          position_title: interviewerTitle,
          email: selectedEmployee.email,
          phone: selectedEmployee.phone,
          department_id: departmentId,
          is_active: true,
          employee_code: selectedEmployee.employee_code,
          can_be_interviewer: true, // Mark as interviewer
          can_send_emails: true, // Allow sending emails
        },
      ]);

      if (error) throw error;

      toast({
        title: "Thành công",
        description: `Đã tạo người phỏng vấn từ nhân viên ${selectedEmployee.full_name}`,
      });

      // Reset form
      setSelectedEmployeeId("");
      setSelectedEmployee(null);
      setInterviewerTitle("");
      setOpen(false);

      // Callback to refresh list
      if (onInterviewerCreated) {
        onInterviewerCreated();
      }
    } catch (error) {
      console.error("Error creating interviewer:", error);
      toast({
        title: "Lỗi",
        description:
          error instanceof Error
            ? error.message
            : "Không thể tạo người phỏng vấn",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <UserPlus className="h-4 w-4 mr-2" />
          Tạo từ nhân viên
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Tạo người phỏng vấn từ nhân viên</DialogTitle>
          <DialogDescription>
            Chọn nhân viên hiện có để tạo thành người phỏng vấn. Thông tin sẽ
            được sync tự động.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Employee Selection */}
          <div className="space-y-2">
            <Label htmlFor="employee">Chọn nhân viên *</Label>
            <Popover open={comboboxOpen} onOpenChange={setComboboxOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  aria-expanded={comboboxOpen}
                  className="w-full justify-between"
                  disabled={loading}
                >
                  {selectedEmployee
                    ? `${selectedEmployee.full_name} (${selectedEmployee.employee_code})`
                    : "Tìm kiếm nhân viên..."}
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[450px] p-0" align="start">
                <Command>
                  <CommandInput placeholder="Tìm theo tên, mã NV, email hoặc bộ phận..." />
                  <CommandList>
                    <CommandEmpty>Không tìm thấy nhân viên nào.</CommandEmpty>
                    <CommandGroup heading="Danh sách nhân viên">
                      {employees.map((emp) => (
                        <CommandItem
                          key={emp.id}
                          value={`${emp.full_name} ${emp.employee_code} ${emp.email || ""} ${emp.department || ""}`}
                          onSelect={() => {
                            setSelectedEmployeeId(emp.id);
                            setComboboxOpen(false);
                          }}
                        >
                          <Check
                            className={cn(
                              "mr-2 h-4 w-4",
                              selectedEmployeeId === emp.id
                                ? "opacity-100"
                                : "opacity-0",
                            )}
                          />
                          <div className="flex flex-col">
                            <span>{emp.full_name}</span>
                            <span className="text-xs text-muted-foreground">
                              {emp.employee_code} -{" "}
                              {emp.position || "Chưa có chức vụ"}
                            </span>
                          </div>
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          </div>

          {/* Employee Info Preview */}
          {selectedEmployee && (
            <div className="rounded-lg border p-4 space-y-2 bg-muted/50">
              <div className="text-sm font-medium">Thông tin nhân viên:</div>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div className="text-muted-foreground">Mã NV:</div>
                <div className="font-medium">
                  {selectedEmployee.employee_code}
                </div>
                <div className="text-muted-foreground">Email:</div>
                <div className="font-medium">
                  {selectedEmployee.email || "Chưa có"}
                </div>
                <div className="text-muted-foreground">Điện thoại:</div>
                <div className="font-medium">
                  {selectedEmployee.phone || "Chưa có"}
                </div>
                <div className="text-muted-foreground">Bộ phận:</div>
                <div className="font-medium">
                  {selectedEmployee.department || "Chưa có"}
                </div>
              </div>
            </div>
          )}

          {/* Interviewer Title */}
          <div className="space-y-2">
            <Label htmlFor="title">Chức danh người phỏng vấn *</Label>
            <Input
              id="title"
              value={interviewerTitle}
              onChange={(e) => setInterviewerTitle(e.target.value)}
              placeholder="VD: Senior Developer, HR Manager..."
              disabled={loading || !selectedEmployee}
            />
            <p className="text-xs text-muted-foreground">
              Mặc định lấy từ chức vụ nhân viên, bạn có thể tùy chỉnh
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => setOpen(false)}
            disabled={loading}
          >
            Hủy
          </Button>
          <Button
            onClick={handleCreateInterviewer}
            disabled={loading || !selectedEmployee}
          >
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Tạo người phỏng vấn
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
