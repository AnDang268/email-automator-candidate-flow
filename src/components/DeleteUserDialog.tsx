import { useState } from "react";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Trash2, AlertTriangle } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

interface DeleteUserDialogProps {
  userId: string;
  userEmail: string;
  userName: string;
  onUserDeleted: () => void;
  trigger?: React.ReactNode;
}

const DeleteUserDialog = ({
  userId,
  userEmail,
  userName,
  onUserDeleted,
  trigger,
}: DeleteUserDialogProps) => {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(1); // Multi-step confirmation
  const [confirmName, setConfirmName] = useState("");
  const [confirmText, setConfirmText] = useState("");
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();

  const resetDialog = () => {
    setStep(1);
    setConfirmName("");
    setConfirmText("");
    setLoading(false);
  };

  const handleOpenChange = (newOpen: boolean) => {
    setOpen(newOpen);
    if (!newOpen) {
      resetDialog();
    }
  };

  const handleDeleteUser = async () => {
    if (loading) return;

    // Final validation
    if (confirmName.toLowerCase() !== userName.toLowerCase()) {
      toast.error("Tên người dùng không khớp!");
      return;
    }

    if (confirmText !== "DELETE") {
      toast.error("Vui lòng nhập chính xác 'DELETE' để xác nhận!");
      return;
    }

    setLoading(true);

    try {
      // Prevent self-deletion
      if (userId === user?.id) {
        toast.error("Không thể xóa tài khoản của chính mình!");
        setLoading(false);
        return;
      }

      console.log(
        `🗑️ Attempting to permanently delete user: ${userEmail} (${userId})`,
      );

      // Call RPC function to delete user permanently
      const { data, error } = await supabase.rpc("delete_user_permanently", {
        user_id_to_delete: userId,
      });

      if (error) {
        console.error("Delete user RPC error:", error);
        toast.error("Không thể xóa người dùng: " + error.message);
        setLoading(false);
        return;
      }

      if (data && !data.success) {
        console.error("RPC function failed:", data.error);
        toast.error("Lỗi: " + data.error);
        setLoading(false);
        return;
      }

      // Explicitly try to clean up the profile in case the RPC left an orphaned
      // record (RPC delete on auth.users succeeds even if 0 rows are affected)
      try {
        await supabase.from("profiles").delete().eq("id", userId);
      } catch (e) {
        console.warn("Explicit profile deletion fallback failed:", e);
      }

      toast.success(`✅ Đã xóa vĩnh viễn người dùng: ${userName}`);
      console.log(`✅ User deleted permanently: ${userEmail}`);

      // Close dialog and refresh list
      setOpen(false);
      resetDialog();
      onUserDeleted();
    } catch (error) {
      console.error("Exception in handleDeleteUser:", error);
      toast.error(
        "Có lỗi xảy ra khi xóa người dùng: " +
          (error instanceof Error ? error.message : "Unknown error"),
      );
      setLoading(false);
    }
  };

  const handleNextStep = () => {
    if (step === 1) {
      setStep(2);
    } else if (step === 2) {
      if (confirmName.toLowerCase() !== userName.toLowerCase()) {
        toast.error("Tên người dùng không khớp!");
        return;
      }
      setStep(3);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        {trigger || (
          <Button
            variant="destructive"
            size="sm"
            className="px-2"
            title="Xóa vĩnh viễn người dùng (không thể khôi phục)"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-red-600">
            <AlertTriangle className="w-5 h-5" />
            Xóa vĩnh viễn người dùng
          </DialogTitle>
          <DialogDescription>
            Hành động này không thể hoàn tác. Vui lòng đọc kỹ trước khi xác
            nhận.
          </DialogDescription>
        </DialogHeader>

        {/* Step 1: Warning */}
        {step === 1 && (
          <div className="space-y-4">
            <Alert variant="destructive" className="border-red-500">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription className="space-y-2">
                <p className="font-bold">⚠️ CẢNH BÁO NGHIÊM TRỌNG</p>
                <p>
                  Bạn đang chuẩn bị <strong>XÓA VĨNH VIỄN</strong> tài khoản:
                </p>
                <div className="bg-white/10 p-3 rounded mt-2">
                  <p className="font-mono text-sm">
                    <strong>Tên:</strong> {userName}
                  </p>
                  <p className="font-mono text-sm">
                    <strong>Email:</strong> {userEmail}
                  </p>
                </div>
              </AlertDescription>
            </Alert>

            <div className="space-y-2 text-sm bg-red-50 p-4 rounded-lg border border-red-200">
              <p className="font-semibold text-red-800">
                Hậu quả khi xóa người dùng:
              </p>
              <ul className="list-disc list-inside space-y-1 text-red-700">
                <li>Tài khoản sẽ bị xóa khỏi hệ thống authentication</li>
                <li>Profile và tất cả dữ liệu liên quan sẽ bị xóa (CASCADE)</li>
                <li>Người dùng không thể đăng nhập lại</li>
                <li>
                  <strong className="underline">
                    KHÔNG THỂ KHÔI PHỤC dữ liệu sau khi xóa
                  </strong>
                </li>
              </ul>
            </div>

            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
              <p className="font-semibold text-blue-800 mb-2">
                💡 Khuyến nghị:
              </p>
              <p className="text-sm text-blue-700">
                Nên sử dụng chức năng <strong>"Vô hiệu hóa"</strong> (toggle
                switch) thay vì xóa vĩnh viễn. Vô hiệu hóa cho phép bạn khôi
                phục tài khoản sau này nếu cần.
              </p>
            </div>
          </div>
        )}

        {/* Step 2: Confirm user name */}
        {step === 2 && (
          <div className="space-y-4">
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                <p className="font-bold">Bước 1/2: Xác nhận thông tin</p>
                <p className="mt-2">
                  Để tiếp tục, vui lòng nhập chính xác tên của người dùng bạn
                  muốn xóa.
                </p>
              </AlertDescription>
            </Alert>

            <div className="space-y-2">
              <Label htmlFor="confirm-name">
                Nhập tên người dùng:{" "}
                <span className="font-bold text-red-600">{userName}</span>
              </Label>
              <Input
                id="confirm-name"
                value={confirmName}
                onChange={(e) => setConfirmName(e.target.value)}
                placeholder={userName}
                className="font-mono"
                autoFocus
              />
              <p className="text-xs text-muted-foreground">
                Không phân biệt chữ hoa/thường
              </p>
            </div>
          </div>
        )}

        {/* Step 3: Final confirmation */}
        {step === 3 && (
          <div className="space-y-4">
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                <p className="font-bold">Bước 2/2: Xác nhận cuối cùng</p>
                <p className="mt-2">
                  Đây là cơ hội cuối cùng để hủy bỏ. Sau khi xác nhận, dữ liệu
                  sẽ bị xóa vĩnh viễn.
                </p>
              </AlertDescription>
            </Alert>

            <div className="space-y-2">
              <Label htmlFor="confirm-delete" className="text-red-600">
                Nhập chữ <span className="font-bold">DELETE</span> (viết hoa) để
                xác nhận:
              </Label>
              <Input
                id="confirm-delete"
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                placeholder="DELETE"
                className="font-mono text-center text-lg font-bold"
                autoFocus
              />
            </div>

            <div className="bg-yellow-50 p-3 rounded-lg border border-yellow-200">
              <p className="text-sm text-yellow-800">
                ⏰ <strong>Lưu ý:</strong> Thao tác này sẽ được ghi lại trong
                security audit logs với thông tin IP, thời gian và tài khoản
                thực hiện.
              </p>
            </div>
          </div>
        )}

        <DialogFooter className="flex-col sm:flex-row gap-2">
          {step === 1 && (
            <>
              <Button
                variant="outline"
                onClick={() => setOpen(false)}
                className="w-full sm:w-auto"
              >
                Hủy bỏ
              </Button>
              <Button
                variant="destructive"
                onClick={handleNextStep}
                className="w-full sm:w-auto"
              >
                Tôi hiểu rủi ro, tiếp tục
              </Button>
            </>
          )}

          {step === 2 && (
            <>
              <Button
                variant="outline"
                onClick={() => setStep(1)}
                className="w-full sm:w-auto"
              >
                Quay lại
              </Button>
              <Button
                variant="destructive"
                onClick={handleNextStep}
                disabled={confirmName.toLowerCase() !== userName.toLowerCase()}
                className="w-full sm:w-auto"
              >
                Tiếp tục
              </Button>
            </>
          )}

          {step === 3 && (
            <>
              <Button
                variant="outline"
                onClick={() => setStep(2)}
                disabled={loading}
                className="w-full sm:w-auto"
              >
                Quay lại
              </Button>
              <Button
                variant="destructive"
                onClick={handleDeleteUser}
                disabled={loading || confirmText !== "DELETE"}
                className="w-full sm:w-auto bg-red-600 hover:bg-red-700"
              >
                {loading ? "Đang xóa..." : "🗑️ XÓA VĨNH VIỄN"}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default DeleteUserDialog;
