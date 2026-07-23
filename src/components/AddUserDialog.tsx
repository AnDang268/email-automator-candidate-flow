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
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Plus, Mail } from "lucide-react";
import { AuthEmailService } from "@/services/authEmailService";

interface AddUserDialogProps {
  onUserAdded: () => void;
}

const AddUserDialog = ({ onUserAdded }: AddUserDialogProps) => {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    email: "",
    full_name: "",
    role: "user",
    password: "",
  });
  const [noEmail, setNoEmail] = useState(false);

  // Auto-generate dummy email when noEmail is checked or fullName changes
  useEffect(() => {
    if (noEmail) {
      if (formData.full_name) {
        // Generate a username-like string from full name + random suffix
        const cleanName = formData.full_name
          .toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "") // Remove accents
          .replace(/[^a-z0-9]/g, ""); // Keep only alphanumeric
        const randomSuffix = Math.floor(Math.random() * 10000);
        const dummyEmail = `${cleanName}${randomSuffix}@no-email.local`;
        setFormData((prev) => ({ ...prev, email: dummyEmail }));
      } else {
        // Fallback if no name yet
        const randomId = Math.random().toString(36).substring(7);
        setFormData((prev) => ({
          ...prev,
          email: `user${randomId}@no-email.local`,
        }));
      }
    } else {
      // Clear email when unchecked, but only if it looks like a dummy email
      if (formData.email.endsWith("@no-email.local")) {
        setFormData((prev) => ({ ...prev, email: "" }));
      }
    }
  }, [noEmail, formData.full_name]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!formData.email && !noEmail) || !formData.password) {
      toast.error("Vui lòng nhập đủ thông tin");
      return;
    }

    setLoading(true);
    try {
      // First check if user already exists
      const { data: existingProfile } = await supabase
        .from("profiles")
        .select("email")
        .eq("email", formData.email)
        .single();

      if (existingProfile) {
        toast.error("Email này đã tồn tại trong hệ thống");
        setLoading(false);
        return;
      }

      // Use secure Edge Function to create user
      try {
        const { data, error } = await supabase.functions.invoke(
          "admin-create-user",
          {
            body: {
              email: formData.email,
              password: formData.password,
              fullName: formData.full_name,
              role: formData.role,
              // No employeeId or employeeCode for manual creation
            },
          },
        );

        if (error) throw error;
        if (data && !data.success)
          throw new Error(data.message || "Unknown error");

        toast.success("Tạo người dùng thành công");
        setFormData({ email: "", full_name: "", role: "user", password: "" });
        setOpen(false);

        // Small delay to ensure database sync before refreshing
        setTimeout(() => {
          onUserAdded();
        }, 500);
      } catch (adminError) {
        console.warn(
          "Admin API not available, creating invite instead:",
          adminError,
        );

        // Fallback: Send invitation email instead
        const { error } = await supabase.auth.signInWithOtp({
          email: formData.email,
          options: {
            shouldCreateUser: true,
            data: {
              full_name: formData.full_name,
              role: formData.role,
              role_code: "user",
            },
          },
        });

        if (error) {
          throw error;
        }

        toast.success(
          `Đã gửi email mời tham gia đến ${formData.email}. Họ sẽ cần kiểm tra email để thiết lập tài khoản.`,
        );
        setFormData({ email: "", full_name: "", role: "user", password: "" });
        setOpen(false);

        // Don't call onUserAdded since user isn't created yet
      }
    } catch (error: unknown) {
      console.error("User creation error:", error);
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";

      // Handle specific errors
      if (errorMessage.includes("404") || errorMessage.includes("NOT_FOUND")) {
        toast.error("Lỗi kết nối. Vui lòng thử lại sau.");
      } else if (
        errorMessage.includes("already exists") ||
        errorMessage.includes("duplicate")
      ) {
        toast.error("Email này đã tồn tại trong hệ thống.");
      } else {
        toast.error("Có lỗi xảy ra: " + errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  const sendActivationEmail = async () => {
    if (!formData.email || !formData.full_name) {
      toast.error("Vui lòng nhập email và tên đầy đủ");
      return;
    }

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
      console.error("Activation email error:", error);
      toast.error("Có lỗi xảy ra: " + (error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="w-4 h-4 mr-2" />
          Thêm người dùng
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-[95vw] sm:max-w-[800px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Thêm người dùng mới</DialogTitle>
          <DialogDescription>
            Tạo tài khoản mới cho người dùng trong hệ thống
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="email">Email</Label>
            <div className="flex gap-2">
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) =>
                  setFormData({ ...formData, email: e.target.value })
                }
                placeholder="user@example.com"
                className="min-h-[44px] md:min-h-[40px] flex-1"
                required={!noEmail}
                disabled={noEmail}
              />
            </div>
            <div className="flex items-center space-x-2 mt-1">
              <Checkbox
                id="noEmail"
                checked={noEmail}
                onCheckedChange={(checked) => setNoEmail(checked as boolean)}
              />
              <label
                htmlFor="noEmail"
                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
              >
                Người dùng không có email (Tự động tạo email ảo)
              </label>
            </div>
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
            <Label htmlFor="password">Mật khẩu</Label>
            <Input
              id="password"
              type="password"
              value={formData.password}
              onChange={(e) =>
                setFormData({ ...formData, password: e.target.value })
              }
              placeholder="Mật khẩu tạm thời"
              className="min-h-[44px] md:min-h-[40px]"
              required
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="role">Quyền</Label>
            <Select
              value={formData.role}
              onValueChange={(value) =>
                setFormData({ ...formData, role: value })
              }
            >
              <SelectTrigger className="w-full" id="email">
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
        </form>
        <DialogFooter className="flex-col-reverse sm:flex-row gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={sendActivationEmail}
            disabled={loading || !formData.email || noEmail}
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
            {loading ? "Đang tạo..." : "Tạo người dùng"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default AddUserDialog;
