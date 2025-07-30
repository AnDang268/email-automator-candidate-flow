import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Edit, Mail } from "lucide-react";
import { Switch } from "@/components/ui/switch";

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
}

const EditUserDialog = ({ profile, onUserUpdated }: EditUserDialogProps) => {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    email: profile.email,
    full_name: profile.full_name || "",
    role: profile.role,
    is_active: profile.is_active
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // SECURITY FIX: Use secure Edge Function instead of client-side admin operations
      const { data: session } = await supabase.auth.getSession();
      if (!session.session) {
        toast.error("Phiên đăng nhập đã hết hạn");
        return;
      }

      // Prevent updating the system admin user
      if (profile.email === 'andang0376435133@gmail.com') {
        toast.error("Không thể chỉnh sửa tài khoản quản trị hệ thống");
        return;
      }

      // Use secure Edge Function for user updates
      const response = await fetch('/functions/v1/admin-update-user', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.session.access_token}`,
        },
        body: JSON.stringify({
          user_id: profile.id,
          email: formData.email,
          role: formData.role,
          full_name: formData.full_name
        })
      });

      const result = await response.json();

      if (!result.success) {
        toast.error("Lỗi cập nhật: " + result.error);
        if (result.warning) {
          toast.warning(result.warning);
        }
        return;
      }

      toast.success("Cập nhật người dùng thành công");
      setOpen(false);
      onUserUpdated();
    } catch (error: any) {
      console.error("Update error:", error);
      // Enhanced error handling for security errors
      if (error.message.includes('Access denied') || error.message.includes('permission')) {
        toast.error("Bạn không có quyền thực hiện thao tác này");
      } else {
        toast.error("Có lỗi xảy ra: " + error.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const sendActivationEmail = async () => {
    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(formData.email, {
        redirectTo: `${window.location.origin}/auth`
      });

      if (error) {
        toast.error("Lỗi gửi email: " + error.message);
      } else {
        toast.success("Đã gửi email kích hoạt");
      }
    } catch (error: any) {
      toast.error("Có lỗi xảy ra: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Edit className="w-4 h-4 mr-2" />
          Sửa
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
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
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="user@example.com"
              required
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="full_name">Họ tên</Label>
            <Input
              id="full_name"
              value={formData.full_name}
              onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
              placeholder="Nguyễn Văn A"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="role">Quyền</Label>
            <Select 
              value={formData.role} 
              onValueChange={(value) => setFormData({ ...formData, role: value })}
              disabled={profile.email === 'andang0376435133@gmail.com'}
            >
              <SelectTrigger>
                <SelectValue placeholder="Chọn quyền" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="user">User</SelectItem>
                <SelectItem value="admin">Admin</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center justify-between">
            <Label htmlFor="is_active">Trạng thái tài khoản</Label>
            <div className="flex items-center space-x-2">
              <span className="text-sm">{formData.is_active ? 'Hoạt động' : 'Vô hiệu'}</span>
              <Switch
                id="is_active"
                checked={formData.is_active}
                onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
              />
            </div>
          </div>
        </form>
        <DialogFooter className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={sendActivationEmail}
            disabled={loading}
          >
            <Mail className="w-4 h-4 mr-2" />
            Gửi email kích hoạt
          </Button>
          <Button onClick={handleSubmit} disabled={loading}>
            {loading ? "Đang cập nhật..." : "Cập nhật"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default EditUserDialog;