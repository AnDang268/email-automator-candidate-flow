import { useState } from "react";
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
import {
    Table,
    TableBody,
    TableCell,
    TableRow,
} from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { Search, Loader2, Users } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";

interface Profile {
    id: string;
    email: string;
    role_code: string;
}

interface BulkAssignRoleDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    targetRole: { code: string; name: string } | null;
    allUsers: Profile[];
    onConfirm: (userIds: string[], roleCode: string) => Promise<void>;
}

export function BulkAssignRoleDialog({
    open,
    onOpenChange,
    targetRole,
    allUsers,
    onConfirm
}: BulkAssignRoleDialogProps) {
    const [search, setSearch] = useState("");
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
    const [loading, setLoading] = useState(false);

    // Filter users excluding those who already have this role
    const eligibleUsers = allUsers.filter(u => u.role_code !== targetRole?.code);

    // Apply search filter
    const filteredUsers = eligibleUsers.filter(u =>
        u.email.toLowerCase().includes(search.toLowerCase())
    );

    const handleToggle = (id: string, checked: boolean) => {
        const next = new Set(selectedIds);
        if (checked) next.add(id);
        else next.delete(id);
        setSelectedIds(next);
    };

    const handleSelectAll = () => {
        if (selectedIds.size === filteredUsers.length) {
            setSelectedIds(new Set());
        } else {
            setSelectedIds(new Set(filteredUsers.map(u => u.id)));
        }
    };

    const handleSave = async () => {
        if (!targetRole) return;
        setLoading(true);
        try {
            await onConfirm(Array.from(selectedIds), targetRole.code);
            setSelectedIds(new Set());
            onOpenChange(false);
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-md max-h-[85vh] flex flex-col">
                <DialogHeader>
                    <DialogTitle>Gán thành viên vào nhóm {targetRole?.name}</DialogTitle>
                    <DialogDescription>
                        Chọn người dùng để thêm vào nhóm <b>{targetRole?.name}</b>.
                        Những người hiện tại đang ở nhóm này sẽ không hiển thị.
                    </DialogDescription>
                </DialogHeader>

                <div className="relative my-2">
                    <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Tìm kiếm theo email..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="pl-8"
                    />
                </div>

                <div className="border rounded-md flex-1 min-h-[300px] overflow-hidden flex flex-col">
                    <div className="bg-gray-50 border-b p-2 flex items-center gap-2">
                        <Checkbox
                            checked={selectedIds.size > 0 && selectedIds.size === filteredUsers.length}
                            onCheckedChange={handleSelectAll}
                        />
                        <span className="text-sm font-medium">
                            {selectedIds.size} đã chọn
                        </span>
                    </div>
                    <ScrollArea className="flex-1">
                        <Table>
                            <TableBody>
                                {filteredUsers.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={2} className="text-center h-24 text-muted-foreground">
                                            Không có người dùng khả dụng.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    filteredUsers.map((user) => (
                                        <TableRow key={user.id} className="cursor-pointer" onClick={() => handleToggle(user.id, !selectedIds.has(user.id))}>
                                            <TableCell className="w-[40px]">
                                                <Checkbox
                                                    checked={selectedIds.has(user.id)}
                                                    onCheckedChange={(checked) => handleToggle(user.id, checked as boolean)}
                                                />
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex flex-col">
                                                    <span className="font-medium">{user.email}</span>
                                                    <span className="text-xs text-muted-foreground">Hiện tại: {user.role_code}</span>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </ScrollArea>
                </div>

                <DialogFooter className="mt-2">
                    <Button variant="outline" onClick={() => onOpenChange(false)}>Hủy</Button>
                    <Button onClick={handleSave} disabled={loading || selectedIds.size === 0}>
                        {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        <Users className="mr-2 h-4 w-4" />
                        Thêm {selectedIds.size} người dùng
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
