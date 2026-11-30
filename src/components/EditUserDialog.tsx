import { useState } from "react";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Edit, Mail } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { AuthEmailService } from "@/services/authEmailService";

interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: string;
  is_active: boolean;
  created_at: string;
}

interface EditUserDialogProps {
  profile: Profile;
  onUserUpdated: () => void;
  trigger?: React.ReactNode;
}

const EditUserDialog = ({
  profile,
  onUserUpdated,
  trigger,
}: EditUserDialogProps) => {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    email: profile.email,
    full_name: profile.full_name || "",
    role: profile.role,
    is_active: profile.is_active,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Update profile with enhanced security
      const { error: profileError } = await supabase
        .from("profiles")
        .update({
          full_name: formData.full_name,
          role: formData.role,
          is_active: formData.is_active,
          email: formData.email, // Update email in profiles table too
        })
        .eq("id", profile.id);

      if (profileError) {
        console.error("Profile update error:", profileError);
        // Show user-friendly error message
        if (profileError.message.includes("Access denied")) {
          toast.error("Bạn không có quyền thực hiện thao tác này");
        } else if (
          profileError.message.includes("Cannot change your own role")
        ) {
          toast.error("Không thể thay đổi quyền của chính mình");
        } else {
          toast.error("Lỗi cập nhật: " + profileError.message);
        }
        return;
      }

      // Update auth user email if changed
      if (formData.email !== profile.email) {
        const { error: emailError } = await supabase.auth.admin.updateUserById(
          profile.id,
          { email: formData.email },
        );

        if (emailError) {
          console.error("Email update error:", emailError);
          toast.error("Cập nhật profile thành công nhưng lỗi cập nhật email");
        }
      }

      toast.success("Cập nhật người dùng thành công");
      setOpen(false);
      onUserUpdated();
    } catch (error: unknown) {
      console.error("Update error:", error);
      // Enhanced error handling for security errors
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      if (
        errorMessage.includes("Access denied") ||
        errorMessage.includes("permission")
      ) {
        toast.error("Bạn không có quyền thực hiện thao tác này");
      } else {
        toast.error("Có lỗi xảy ra: " + errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  const sendActivationEmail = async () => {
    setLoading(true);
    try {
      // Generate activation token
      const activationToken =
        Math.random().toString(36).substring(2) + Date.now().toString(36);

      // Use new AuthEmailService for production email sending
      const success = await AuthEmailService.sendActivationEmail(
        formData.email,
        formData.full_name,
        activationToken,
      );

      if (success) {
        toast.success("✅ Email kích hoạt đã được gửi thành công!");
      } else {
        toast.error("❌ Không thể gửi email kích hoạt. Vui lòng thử lại.");
      }
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      toast.error("Có lỗi xảy ra: " + errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline" size="sm">
            <Edit className="w-4 h-4 mr-2" />
            Sửa
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="w-full max-w-[95vw] sm:max-w-md max-h-[90vh] overflow-y-auto rounded-xl">
        <DialogHeader>
          <DialogTitle>Chỉnh sửa người dùng</DialogTitle>
          <DialogDescription>
            Cập nhật thông tin và quyền của người dùng
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={formData.email}
              onChange={(e) =>
                setFormData({ ...formData, email: e.target.value })
              }
              placeholder="user@example.com"
              className="min-h-[44px] md:min-h-[40px]"
              required
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="full_name">Họ tên</Label>
            <Input
              id="full_name"
              value={formData.full_name}
              onChange={(e) =>
                setFormData({ ...formData, full_name: e.target.value })
              }
              placeholder="Nguyễn Văn A"
              className="min-h-[44px] md:min-h-[40px]"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="role">Quyền</Label>
            <Select
              value={formData.role}
              onValueChange={(value) =>
                setFormData({ ...formData, role: value })
              }
              disabled={profile.email === "andang0376435133@gmail.com"}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Chọn quyền" />
              </SelectTrigger>
              <SelectContent
                align="start"
                className="w-full min-w-[--radix-select-trigger-width]"
              >
                <SelectItem value="user">👀 User</SelectItem>
                <SelectItem value="hr_staff">👥 HR Staff</SelectItem>
                <SelectItem value="hr_admin">🛡️ HR Admin</SelectItem>
                <SelectItem value="admin">👑 Super Admin</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center justify-between">
            <Label htmlFor="is_active">Trạng thái tài khoản</Label>
            <div className="flex items-center space-x-2">
              <span className="text-sm">
                {formData.is_active ? "Hoạt động" : "Vô hiệu"}
              </span>
              <Switch
                id="is_active"
                checked={formData.is_active}
                onCheckedChange={(checked) =>
                  setFormData({ ...formData, is_active: checked })
                }
              />
            </div>
          </div>
        </form>
        <DialogFooter className="flex-col-reverse sm:flex-row gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={sendActivationEmail}
            disabled={loading}
            className="min-h-[44px] md:min-h-[40px] w-full sm:w-auto"
          >
            <Mail className="w-4 h-4 mr-2" />
            Gửi email kích hoạt
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={loading}
            className="min-h-[44px] md:min-h-[40px] w-full sm:w-auto"
          >
            {loading ? "Đang cập nhật..." : "Cập nhật"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default EditUserDialog;
