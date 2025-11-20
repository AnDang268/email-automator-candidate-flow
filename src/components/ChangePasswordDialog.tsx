import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Lock } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface ChangePasswordDialogProps {
  userId: string;
  userEmail: string;
  userName: string;
  onPasswordChanged?: () => void;
}

const ChangePasswordDialog = ({
  userId,
  userEmail,
  userName,
  onPasswordChanged,
}: ChangePasswordDialogProps) => {
  const [open, setOpen] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const validatePassword = (password: string): string | null => {
    if (password.length < 8) {
      return "Mật khẩu phải có ít nhất 8 ký tự";
    }
    if (!/(?=.*[A-Za-z])/.test(password)) {
      return "Mật khẩu phải chứa ít nhất 1 chữ cái";
    }
    if (!/(?=.*\d)/.test(password)) {
      return "Mật khẩu phải chứa ít nhất 1 số";
    }
    return null;
  };

  const handleChangePassword = async () => {
    // Validate inputs
    if (!newPassword || !confirmPassword) {
      toast.error("Vui lòng nhập đầy đủ thông tin");
      return;
    }

    // Validate password strength
    const passwordError = validatePassword(newPassword);
    if (passwordError) {
      toast.error(passwordError);
      return;
    }

    // Check passwords match
    if (newPassword !== confirmPassword) {
      toast.error("Mật khẩu xác nhận không khớp");
      return;
    }

    // Confirm action
    const confirmChange = window.confirm(
      `⚠️ Bạn có chắc chắn muốn đổi mật khẩu cho:\n\n${userName} (${userEmail})\n\nMật khẩu mới sẽ được áp dụng ngay lập tức.`
    );

    if (!confirmChange) {
      return;
    }

    setLoading(true);

    try {
      // Get current session for authorization
      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData.session) {
        toast.error("Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.");
        return;
      }

      // Call Edge Function to update password using Supabase Admin API
      const { data, error } = await supabase.functions.invoke('admin-update-password', {
        body: {
          targetUserId: userId,
          newPassword: newPassword
        }
      });

      if (error) {
        console.error("Error calling Edge Function:", error);
        toast.error(`Lỗi: ${error.message}`);
        return;
      }

      // Check Edge Function result
      if (data && data.success === false) {
        console.error("Edge Function returned error:", data.error || data.message);
        toast.error(data.message || data.error || "Không thể đổi mật khẩu");
        return;
      }

      if (data && data.success === true) {
        toast.success(`✅ Đã đổi mật khẩu thành công cho ${userName}!`);

        // Reset form
        setNewPassword("");
        setConfirmPassword("");
        setOpen(false);

        // Callback
        if (onPasswordChanged) {
          onPasswordChanged();
        }
      } else {
        toast.error("Không thể đổi mật khẩu: Phản hồi không hợp lệ");
      }
    } catch (error) {
      console.error("Exception changing password:", error);
      toast.error("Có lỗi xảy ra khi đổi mật khẩu: " + (error instanceof Error ? error.message : 'Unknown error'));
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setNewPassword("");
    setConfirmPassword("");
    setShowPassword(false);
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          title="Đặt mật khẩu mới (không qua email)"
          className="px-2"
        >
          <Lock className="w-4 h-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Đặt mật khẩu mới</DialogTitle>
          <DialogDescription>
            Đặt mật khẩu mới cho người dùng: <strong>{userName}</strong> ({userEmail})
          </DialogDescription>
        </DialogHeader>

        <Alert>
          <AlertDescription>
            ⚠️ Mật khẩu mới sẽ được áp dụng ngay lập tức mà không cần gửi email xác nhận.
          </AlertDescription>
        </Alert>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="new-password">Mật khẩu mới</Label>
            <Input
              id="new-password"
              type={showPassword ? "text" : "password"}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Nhập mật khẩu mới"
              autoComplete="new-password"
            />
            <div className="text-xs text-muted-foreground">
              <p>Yêu cầu mật khẩu:</p>
              <ul className="list-disc list-inside ml-2 space-y-1">
                <li className={newPassword.length >= 8 ? "text-green-600" : ""}>
                  Ít nhất 8 ký tự
                </li>
                <li className={/(?=.*[A-Za-z])/.test(newPassword) ? "text-green-600" : ""}>
                  Chứa chữ cái
                </li>
                <li className={/(?=.*\d)/.test(newPassword) ? "text-green-600" : ""}>
                  Chứa số
                </li>
              </ul>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirm-password">Xác nhận mật khẩu</Label>
            <Input
              id="confirm-password"
              type={showPassword ? "text" : "password"}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Nhập lại mật khẩu mới"
              autoComplete="new-password"
            />
            {confirmPassword && newPassword !== confirmPassword && (
              <p className="text-xs text-red-600">Mật khẩu không khớp</p>
            )}
            {confirmPassword && newPassword === confirmPassword && (
              <p className="text-xs text-green-600">✓ Mật khẩu khớp</p>
            )}
          </div>

          <div className="flex items-center space-x-2">
            <input
              type="checkbox"
              id="show-password"
              checked={showPassword}
              onChange={(e) => setShowPassword(e.target.checked)}
              className="rounded"
            />
            <Label htmlFor="show-password" className="text-sm cursor-pointer">
              Hiển thị mật khẩu
            </Label>
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <Button
            variant="outline"
            onClick={handleClose}
            disabled={loading}
          >
            Hủy
          </Button>
          <Button
            onClick={handleChangePassword}
            disabled={loading || !newPassword || !confirmPassword || newPassword !== confirmPassword}
          >
            {loading ? "Đang cập nhật..." : "Đổi mật khẩu"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ChangePasswordDialog;
