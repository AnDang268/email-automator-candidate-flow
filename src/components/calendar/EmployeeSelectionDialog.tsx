
import { useState, useEffect } from "react";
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
import { ScrollArea } from "@/components/ui/scroll-area";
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
    selectedEmails = []
}: EmployeeSelectionDialogProps) {
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [loading, setLoading] = useState(false);
    const [checkedIds, setCheckedIds] = useState<Set<string>>(new Set());
    const [searchTerm, setSearchTerm] = useState("");

    // Load employees when dialog opens
    useEffect(() => {
        if (open) {
            loadEmployees();
            // Reset or sync selection if needed (for now, we start fresh or sync from props)
            // If we want to sync checking from passed emails, we need mapping from email -> id
            // Since we don't have that map immediately, we'll just handle selection logic locally
            // or we can pre-fetch if selectedEmails are provided. 
            // For simplicity, this dialog acts as a "Add Recipients" picker,
            // but if the user wants to preserve selection, we would need more logic.
            // Given the requirement "checkbox to get list", let's start fresh or simple.
        }
    }, [open]);

    const loadEmployees = async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('employees')
                .select('id, full_name, email, department, position, employment_status')
                .eq('employment_status', 'ACTIVE')
                .not('email', 'is', null)
                .order('full_name');

            if (error) throw error;
            setEmployees(data || []);

            // If we wanted to sync existing selection:
            /*
            if (selectedEmails.length > 0 && data) {
              const found = data.filter(e => e.email && selectedEmails.includes(e.email));
              setCheckedIds(new Set(found.map(e => e.id)));
            }
            */
        } catch (error) {
            console.error('Error loading employees:', error);
        } finally {
            setLoading(false);
        }
    };

    const filteredEmployees = employees.filter(emp =>
        emp.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (emp.email && emp.email.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (emp.department && emp.department.toLowerCase().includes(searchTerm.toLowerCase()))
    );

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
            const newSet = new Set(filteredEmployees.map(e => e.id));
            setCheckedIds(newSet);
        }
    };

    const handleSubmit = () => {
        const selectedList = employees
            .filter(e => checkedIds.has(e.id) && e.email)
            .map(e => e.email as string);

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

                <div className="flex items-center space-x-2 py-4">
                    <div className="relative flex-1">
                        <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Tìm theo tên, email hoặc phòng ban..."
                            className="pl-8"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </div>

                <div className="flex-1 min-h-[300px] border rounded-md overflow-hidden flex flex-col overflow-x-auto">
                    <div className="min-w-[800px] flex flex-col h-full">
                        {/* Header Row */}
                        <div className="bg-muted/50 p-3 flex items-center border-b text-sm font-bold sticky top-0 z-10">
                            <div className="w-[50px] flex justify-center">
                                <Checkbox
                                    checked={checkedIds.size > 0 && checkedIds.size === filteredEmployees.length}
                                    onCheckedChange={handleToggleAll}
                                />
                            </div>
                            <div className="flex-[1.5] px-2">Nhân viên</div>
                            <div className="flex-1 px-2">Email</div>
                            <div className="w-[180px] px-2">Phòng ban</div>
                            <div className="w-[120px] px-2">Trạng thái</div>
                        </div>

                        <ScrollArea className="flex-1">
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
                                    {filteredEmployees.map((emp) => (
                                        <div
                                            key={emp.id}
                                            className="flex items-center p-2 hover:bg-muted/30 cursor-pointer transition-colors"
                                            onClick={() => handleToggle(emp.id)}
                                        >
                                            <div className="w-[50px] flex justify-center" onClick={(e) => e.stopPropagation()}>
                                                <Checkbox
                                                    checked={checkedIds.has(emp.id)}
                                                    onCheckedChange={() => handleToggle(emp.id)}
                                                />
                                            </div>
                                            <div className="flex-[1.5] px-2 font-medium truncate" title={emp.full_name}>
                                                {emp.full_name}
                                            </div>
                                            <div className="flex-1 px-2 text-sm text-muted-foreground truncate" title={emp.email || ''}>
                                                {emp.email}
                                            </div>
                                            <div className="w-[180px] px-2 text-sm truncate">
                                                {emp.department && <Badge variant="outline" className="font-normal">{emp.department}</Badge>}
                                            </div>
                                            <div className="w-[120px] px-2 text-xs">
                                                <Badge variant="secondary" className="font-normal">{emp.employment_status}</Badge>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </ScrollArea>
                    </div>
                </div>

                <div className="flex items-center justify-between mt-4">
                    <div className="text-sm text-muted-foreground">
                        Đã chọn: {checkedIds.size} người
                    </div>
                    <div className="flex space-x-2">
                        <Button variant="outline" onClick={() => onOpenChange(false)}>
                            Hủy
                        </Button>
                        <Button onClick={handleSubmit}>
                            Xác nhận
                        </Button>
                    </div>
                </div>

            </DialogContent>
        </Dialog>
    );
}
