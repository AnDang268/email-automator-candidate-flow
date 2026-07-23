/**
 * Dialog to create employee from accepted candidate
 * Allows selecting a candidate (status=ACCEPT) and converting to employee
 */

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { UserPlus, Search } from "lucide-react";

interface Candidate {
  id: string;
  full_name: string;
  email: string;
  phone?: string;
  position?: string;
  department?: string;
}

interface CreateEmployeeFromCandidateDialogProps {
  onEmployeeCreated: () => void;
}

export function CreateEmployeeFromCandidateDialog({
  onEmployeeCreated,
}: CreateEmployeeFromCandidateDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(
    null,
  );
  const [employeeCode, setEmployeeCode] = useState("");
  const [hireDate, setHireDate] = useState(
    new Date().toISOString().split("T")[0],
  );

  useEffect(() => {
    if (open) {
      loadAcceptedCandidates();
    }
  }, [open]);

  const loadAcceptedCandidates = async () => {
    try {
      // Load candidates with ACCEPT status that haven't been converted to employees yet
      const { data: applications, error } = await supabase
        .from("applications")
        .select(
          `
          id,
          candidate_id,
          position,
          department,
          candidates:candidate_id (
            id,
            full_name,
            email,
            phone
          )
        `,
        )
        .eq("status", "ACCEPT")
        .order("updated_at", { ascending: false });

      if (error) throw error;

      // Check which candidates are already employees
      const candidateIds =
        applications?.map((app) => app.candidate_id).filter(Boolean) || [];

      const { data: existingEmployees } = await supabase
        .from("employees")
        .select("candidate_id")
        .in("candidate_id", candidateIds);

      const existingCandidateIds = new Set(
        existingEmployees?.map((e) => e.candidate_id) || [],
      );

      // Filter out candidates that are already employees
      const availableCandidates =
        applications
          ?.filter((app) => !existingCandidateIds.has(app.candidate_id))
          .map((app) => ({
            id: app.candidates.id,
            full_name: app.candidates.full_name,
            email: app.candidates.email,
            phone: app.candidates.phone,
            position: app.position,
            department: app.department,
          })) || [];

      setCandidates(availableCandidates);
    } catch (error: any) {
      toast.error("Không thể tải danh sách ứng viên");
      console.error(error);
    }
  };

  const filteredCandidates = candidates.filter(
    (cand) =>
      cand.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      cand.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      false ||
      cand.position?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      false,
  );

  const generateEmployeeCode = (name: string, dept: string) => {
    const deptCode = dept?.substring(0, 2).toUpperCase() || "EMP";
    const nameCode =
      name.split(" ").pop()?.substring(0, 3).toUpperCase() || "XXX";
    const timestamp = Date.now().toString().slice(-4);
    return `${deptCode}${nameCode}${timestamp}`;
  };

  const handleSelectCandidate = (candidate: Candidate) => {
    setSelectedCandidate(candidate);
    setEmployeeCode(
      generateEmployeeCode(candidate.full_name, candidate.department || ""),
    );
  };

  const handleCreateEmployee = async () => {
    if (!selectedCandidate || !employeeCode) {
      toast.error("Vui lòng chọn ứng viên và nhập mã nhân viên");
      return;
    }

    setLoading(true);
    try {
      // Create employee from candidate
      const { error: employeeError } = await supabase.from("employees").insert([
        {
          employee_code: employeeCode,
          full_name: selectedCandidate.full_name,
          email: selectedCandidate.email,
          phone: selectedCandidate.phone,
          position: selectedCandidate.position,
          department: selectedCandidate.department,
          hire_date: hireDate,
          employment_status: "ACTIVE",
          source: "FROM_CANDIDATE",
          candidate_id: selectedCandidate.id,
        },
      ]);

      if (employeeError) throw employeeError;

      toast.success(
        `Đã tạo nhân viên từ ứng viên ${selectedCandidate.full_name}`,
      );
      setOpen(false);
      setSelectedCandidate(null);
      setEmployeeCode("");
      onEmployeeCreated();
    } catch (error: any) {
      console.error("Employee creation error:", error);
      toast.error("Lỗi: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <UserPlus className="w-4 h-4 mr-2" />
          Tạo từ ứng viên
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Tạo nhân viên từ ứng viên</DialogTitle>
          <DialogDescription>
            Chọn ứng viên đã Accept để tạo hồ sơ nhân viên
          </DialogDescription>
        </DialogHeader>

        {!selectedCandidate ? (
          <div className="space-y-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Tìm theo tên, email, vị trí..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8"
              />
            </div>

            {/* Candidate list */}
            <div className="border rounded-lg max-h-[400px] overflow-y-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Họ tên</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Điện thoại</TableHead>
                    <TableHead>Vị trí</TableHead>
                    <TableHead>Bộ phận</TableHead>
                    <TableHead>Thao tác</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredCandidates.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={6}
                        className="text-center text-muted-foreground"
                      >
                        {searchTerm
                          ? "Không tìm thấy ứng viên"
                          : "Không có ứng viên ACCEPT nào chưa được tạo nhân viên"}
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredCandidates.map((candidate) => (
                      <TableRow key={candidate.id}>
                        <TableCell className="font-medium">
                          {candidate.full_name}
                        </TableCell>
                        <TableCell>{candidate.email}</TableCell>
                        <TableCell>{candidate.phone || "-"}</TableCell>
                        <TableCell>{candidate.position || "-"}</TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {candidate.department || "-"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Button
                            size="sm"
                            onClick={() => handleSelectCandidate(candidate)}
                          >
                            Chọn
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Selected candidate info */}
            <div className="bg-muted p-4 rounded-lg space-y-2">
              <h3 className="font-semibold">Ứng viên đã chọn:</h3>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <span className="text-muted-foreground">Họ tên:</span>{" "}
                  {selectedCandidate.full_name}
                </div>
                <div>
                  <span className="text-muted-foreground">Email:</span>{" "}
                  {selectedCandidate.email}
                </div>
                <div>
                  <span className="text-muted-foreground">Điện thoại:</span>{" "}
                  {selectedCandidate.phone || "-"}
                </div>
                <div>
                  <span className="text-muted-foreground">Vị trí:</span>{" "}
                  {selectedCandidate.position || "-"}
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedCandidate(null)}
              >
                Chọn lại
              </Button>
            </div>

            {/* Employee details */}
            <div className="space-y-4">
              <div>
                <Label htmlFor="employee_code">Mã nhân viên *</Label>
                <Input
                  id="employee_code"
                  value={employeeCode}
                  onChange={(e) => setEmployeeCode(e.target.value)}
                  placeholder="NV001"
                  required
                />
              </div>

              <div>
                <Label htmlFor="hire_date">Ngày vào làm *</Label>
                <Input
                  id="hire_date"
                  type="date"
                  value={hireDate}
                  onChange={(e) => setHireDate(e.target.value)}
                  required
                />
              </div>
            </div>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Hủy
          </Button>
          {selectedCandidate && (
            <Button
              onClick={handleCreateEmployee}
              disabled={loading || !employeeCode}
            >
              {loading ? "Đang tạo..." : "Tạo nhân viên"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
