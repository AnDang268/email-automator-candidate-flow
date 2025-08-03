import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { CandidateWithApplication } from "@/types/database";

interface DeleteCandidateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  candidate: CandidateWithApplication | null;
  onConfirm: () => void;
}

export function DeleteCandidateDialog({
  open,
  onOpenChange,
  candidate,
  onConfirm,
}: DeleteCandidateDialogProps) {
  if (!candidate) return null;

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Xác nhận xóa ứng viên</AlertDialogTitle>
          <AlertDialogDescription className="space-y-2">
            <p>
              Bạn có chắc chắn muốn xóa ứng viên{" "}
              <strong>{candidate.full_name}</strong> không?
            </p>
            <p className="text-sm text-muted-foreground">
              ⚠️ Hành động này sẽ xóa tất cả dữ liệu liên quan bao gồm:
            </p>
            <ul className="text-sm text-muted-foreground list-disc list-inside space-y-1">
              <li>Thông tin ứng viên</li>
              <li>Hồ sơ chi tiết</li>
              <li>Tất cả đơn ứng tuyển</li>
              <li>Lịch sử email và ghi chú</li>
            </ul>
            <p className="text-sm font-medium text-destructive">
              Hành động này không thể hoàn tác!
            </p>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Hủy</AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            Xóa ứng viên
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
