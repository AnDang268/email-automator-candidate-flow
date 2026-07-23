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
import { AlertTriangle, Users } from "lucide-react";
import { CandidateWithApplication } from "@/types/database";

interface BulkDeleteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  candidates: CandidateWithApplication[];
  onConfirm: () => void;
}

export function BulkDeleteDialog({
  open,
  onOpenChange,
  candidates,
  onConfirm,
}: BulkDeleteDialogProps) {
  if (!candidates || candidates.length === 0) return null;

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="sm:max-w-lg">
        <AlertDialogHeader className="pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10">
              <AlertTriangle className="h-6 w-6 text-destructive" />
            </div>
            <div className="flex-1">
              <AlertDialogTitle className="text-lg font-semibold">
                Xóa hàng loạt ứng viên
              </AlertDialogTitle>
              <AlertDialogDescription className="text-sm text-muted-foreground mt-1">
                Hành động này không thể hoàn tác
              </AlertDialogDescription>
            </div>
          </div>
        </AlertDialogHeader>

        <div className="py-4 space-y-4">
          <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg border">
            <Users className="h-5 w-5 text-muted-foreground" />
            <span className="font-medium">
              Sẽ xóa {candidates.length} ứng viên được chọn
            </span>
          </div>

          <div className="max-h-32 overflow-y-auto">
            <div className="text-sm space-y-1">
              {candidates.slice(0, 5).map((candidate, index) => (
                <div
                  key={candidate.id}
                  className="flex items-center justify-between py-1"
                >
                  <span className="text-foreground">{candidate.full_name}</span>
                  <span className="text-xs text-muted-foreground">
                    {candidate.email}
                  </span>
                </div>
              ))}
              {candidates.length > 5 && (
                <div className="text-xs text-muted-foreground text-center py-1 border-t">
                  ... và {candidates.length - 5} ứng viên khác
                </div>
              )}
            </div>
          </div>

          <div className="p-3 bg-destructive/5 rounded-lg border border-destructive/20">
            <p className="text-xs font-medium text-destructive mb-2">
              ⚠️ Dữ liệu sẽ bị xóa vĩnh viễn:
            </p>
            <ul className="text-xs text-muted-foreground space-y-1">
              <li>• Toàn bộ thông tin cá nhân và hồ sơ</li>
              <li>• Tất cả đơn ứng tuyển liên quan</li>
              <li>• Lịch sử email và ghi chú</li>
              <li>• Dữ liệu đánh giá và phản hồi</li>
            </ul>
          </div>
        </div>

        <AlertDialogFooter className="gap-2 sm:gap-2">
          <AlertDialogCancel className="mt-0 sm:mt-0">Hủy bỏ</AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90 mt-0 sm:mt-0"
          >
            Xóa {candidates.length} ứng viên
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
