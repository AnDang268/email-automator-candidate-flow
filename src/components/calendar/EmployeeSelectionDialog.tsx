import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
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
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Search, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface Employee {
  id: string;
  full_name: string;
  email: string | null;
  department: string | null;
  position: string | null;
  employment_status: string;
}

interface EmployeeSelectionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (emails: string[]) => void;
  selectedEmails?: string[];
}

export function EmployeeSelectionDialog({
  open,
  onOpenChange,
  onSelect,
  selectedEmails = [],
}: EmployeeSelectionDialogProps) {
  const { t } = useTranslation();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(false);
  const [checkedIds, setCheckedIds] = useState<Set<string>>(new Set());
  const [searchTerm, setSearchTerm] = useState("");
  const [showOnlySelected, setShowOnlySelected] = useState(false);

  // Load employees when dialog opens
  useEffect(() => {
    if (open) {
      loadEmployees();
      setShowOnlySelected(selectedEmails.length > 0);
    }
  }, [open]);

  const loadEmployees = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("employees")
        .select("id, full_name, email, department, position, employment_status")
        .eq("employment_status", "ACTIVE")
        .not("email", "is", null)
        .order("full_name");

      if (error) throw error;
      setEmployees(data || []);

      // Sync existing selection from props
      if (selectedEmails.length > 0 && data) {
        const found = data.filter(
          (e) => e.email && selectedEmails.includes(e.email),
        );
        const newSet = new Set(found.map((e) => e.id));
        setCheckedIds(newSet);
      }
    } catch (error) {
      console.error("Error loading employees:", error);
    } finally {
      setLoading(false);
    }
  };

  const filteredEmployees = employees.filter((emp) => {
    const matchesSearch =
      emp.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (emp.email &&
        emp.email.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (emp.department &&
        emp.department.toLowerCase().includes(searchTerm.toLowerCase()));

    if (!matchesSearch) return false;

    // Filter by selection status if toggled, but only if not searching
    if (showOnlySelected && !searchTerm.trim()) {
      return checkedIds.has(emp.id);
    }

    return true;
  });

  const handleToggle = (id: string) => {
    const newSet = new Set(checkedIds);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    setCheckedIds(newSet);
  };

  const handleToggleAll = () => {
    if (checkedIds.size === filteredEmployees.length) {
      setCheckedIds(new Set());
    } else {
      const newSet = new Set(filteredEmployees.map((e) => e.id));
      setCheckedIds(newSet);
    }
  };

  const handleSubmit = () => {
    const selectedList = employees
      .filter((e) => checkedIds.has(e.id) && e.email)
      .map((e) => e.email as string);

    onSelect(selectedList);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Chọn nhân viên</DialogTitle>
          <DialogDescription>
            Chọn các nhân viên bạn muốn gửi thông báo sự kiện.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 py-4">
          <div className="relative flex-1">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Tìm theo tên, email hoặc phòng ban..."
              className="pl-8"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          {selectedEmails.length > 0 && (
            <div className="flex items-center space-x-1 bg-slate-100 border border-slate-200/60 p-1 rounded-xl shrink-0 h-9">
              <Button
                type="button"
                variant={showOnlySelected ? "default" : "ghost"}
                size="sm"
                onClick={() => setShowOnlySelected(true)}
                className={`h-7 text-[11px] px-3 font-semibold rounded-lg transition-all ${
                  showOnlySelected ? "bg-white text-slate-800 shadow-sm border border-slate-200/50 hover:bg-white" : "text-slate-500 hover:text-slate-800 hover:bg-slate-200/50"
                }`}
              >
                Đã chọn ({selectedEmails.length})
              </Button>
              <Button
                type="button"
                variant={!showOnlySelected ? "default" : "ghost"}
                size="sm"
                onClick={() => setShowOnlySelected(false)}
                className={`h-7 text-[11px] px-3 font-semibold rounded-lg transition-all ${
                  !showOnlySelected ? "bg-white text-slate-800 shadow-sm border border-slate-200/50 hover:bg-white" : "text-slate-500 hover:text-slate-800 hover:bg-slate-200/50"
                }`}
              >
                Tất cả nhân viên
              </Button>
            </div>
          )}
        </div>

        <div className="flex-1 min-h-[300px] max-h-[50vh] border rounded-md overflow-hidden flex flex-col">
          <ScrollArea className="flex-1 w-full">
            <div className="min-w-[850px] flex flex-col">
              {/* Header Row */}
              <div className="bg-muted/50 p-3 grid grid-cols-[60px_50px_1.5fr_1.2fr_150px_100px] gap-2 items-center border-b text-sm font-bold sticky top-0 z-10">
                <div className="text-center">STT</div>
                <div className="flex justify-center">
                  <Checkbox
                    checked={
                      checkedIds.size > 0 &&
                      checkedIds.size === filteredEmployees.length
                    }
                    onCheckedChange={handleToggleAll}
                  />
                </div>
                <div className="">Nhân viên</div>
                <div className="">Email</div>
                <div className="">Phòng ban</div>
                <div className="">Trạng thái</div>
              </div>

              {loading ? (
                <div className="flex justify-center items-center h-[200px]">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                </div>
              ) : filteredEmployees.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  Không tìm thấy nhân viên nào
                </div>
              ) : (
                <div className="divide-y">
                  {filteredEmployees.map((emp, idx) => (
                    <div
                      key={emp.id}
                      className="grid grid-cols-[60px_50px_1.5fr_1.2fr_150px_100px] gap-2 items-center p-2 hover:bg-muted/30 cursor-pointer transition-colors border-b last:border-0"
                      onClick={() => handleToggle(emp.id)}
                    >
                      <div className="text-center text-sm text-muted-foreground">
                        {idx + 1}
                      </div>
                      <div
                        className="flex justify-center"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Checkbox
                          checked={checkedIds.has(emp.id)}
                          onCheckedChange={() => handleToggle(emp.id)}
                        />
                      </div>
                      <div
                        className="font-medium truncate"
                        title={emp.full_name}
                      >
                        {emp.full_name}
                      </div>
                      <div
                        className="text-sm text-muted-foreground truncate"
                        title={emp.email || ""}
                      >
                        {emp.email}
                      </div>
                      <div className="text-sm truncate">
                        {emp.department && (
                          <Badge variant="outline" className="font-normal">
                            {emp.department}
                          </Badge>
                        )}
                      </div>
                      <div className="text-xs">
                        <Badge variant="secondary" className="font-normal">
                          {emp.employment_status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </div>

        <div className="flex items-center justify-between mt-4">
          <div className="text-sm text-muted-foreground">
            Đã chọn: {checkedIds.size} người
          </div>
          <div className="flex space-x-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              {t("common.cancel")}
            </Button>
            <Button onClick={handleSubmit}>{t("common.confirm")}</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
