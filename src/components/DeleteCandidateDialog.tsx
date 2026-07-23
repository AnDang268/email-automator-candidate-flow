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
import { AlertTriangle } from "lucide-react";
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
      <AlertDialogContent className="sm:max-w-md">
        <AlertDialogHeader className="pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-destructive/10">
              <AlertTriangle className="h-5 w-5 text-destructive" />
            </div>
            <div>
              <AlertDialogTitle className="text-lg font-semibold">
                Xóa ứng viên
              </AlertDialogTitle>
              <AlertDialogDescription className="text-sm text-muted-foreground mt-1">
                Hành động này không thể hoàn tác
              </AlertDialogDescription>
            </div>
          </div>
        </AlertDialogHeader>

        <div className="py-4">
          <p className="text-sm">
            Bạn có chắc chắn muốn xóa ứng viên{" "}
            <span className="font-semibold text-foreground">
              {candidate.full_name}
            </span>{" "}
            không?
          </p>

          <div className="mt-4 p-3 bg-muted/50 rounded-lg border">
            <p className="text-xs font-medium text-muted-foreground mb-2">
              Dữ liệu sẽ bị xóa bao gồm:
            </p>
            <ul className="text-xs text-muted-foreground space-y-1">
              <li>• Thông tin cá nhân và hồ sơ</li>
              <li>• Tất cả đơn ứng tuyển</li>
              <li>
                •{" "}
                <span className="font-medium text-orange-600">
                  CV files và tài liệu đã tải lên
                </span>
              </li>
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
            Xóa ứng viên
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
