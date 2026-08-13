/**
 * Calendar Sharing Dialog
 *
 * Allow users to share their calendar with others and manage shared calendars
 */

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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import {
  Share2,
  Users,
  UserPlus,
  Trash2,
  Calendar,
  Loader2,
  Mail,
  Check,
  ChevronsUpDown,
  Copy,
  ExternalLink,
  Globe,
} from "lucide-react";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { cn } from "@/lib/utils";
import { UnifiedEmailService } from "@/services/unifiedEmailService";

interface CalendarShare {
  id: string;
  calendar_owner_id: string;
  shared_with_user_id: string;
  shared_with_name?: string;
  shared_with_email?: string;
  owner_name?: string;
  owner_email?: string;
  can_view: boolean;
  can_edit: boolean;
  can_delete: boolean;
  status: string;
  shared_at: string;
}

interface UserOption {
  id: string;
  full_name: string;
  email: string;
}

interface CalendarSharingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onShared?: () => void;
}

export function CalendarSharingDialog({
  open,
  onOpenChange,
  onShared,
}: CalendarSharingDialogProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [loadingShares, setLoadingShares] = useState(false);

  // Share form state
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [userSearchOpen, setUserSearchOpen] = useState(false);
  const [canView, setCanView] = useState(true);
  const [canEdit, setCanEdit] = useState(false);
  const [canDelete, setCanDelete] = useState(false);
  const [shareNotes, setShareNotes] = useState("");
  const [sendEmailNotification, setSendEmailNotification] = useState(true);

  // Lists
  const [availableUsers, setAvailableUsers] = useState<UserOption[]>([]);
  const [myShares, setMyShares] = useState<CalendarShare[]>([]);
  const [sharedWithMe, setSharedWithMe] = useState<CalendarShare[]>([]);

  // Public Share States
  const [isPublicShared, setIsPublicShared] = useState(false);
  const [publicVisibility, setPublicVisibility] = useState<"free_busy" | "full_details">("free_busy");
  const [publicToken, setPublicToken] = useState("");
  const [loadingPublicLink, setLoadingPublicLink] = useState(false);

  // Load data when dialog opens
  useEffect(() => {
    if (open) {
      loadAvailableUsers();
      loadShares();
      loadPublicLink();
    }
  }, [open]);

  const loadAvailableUsers = async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      // Get all profiles except current user
      const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name, email")
        .neq("id", user.id)
        .order("full_name");

      if (error) throw error;

      setAvailableUsers(data || []);
    } catch (error) {
      console.error("Error loading users:", error);
    }
  };

  const loadShares = async () => {
    setLoadingShares(true);
    try {
      // Load shares I created (my_shared_calendars view)
      const { data: mySharesData, error: mySharesError } = await supabase
        .from("my_shared_calendars")
        .select("*")
        .order("shared_at", { ascending: false });

      if (mySharesError) throw mySharesError;

      // Load shares given to me (calendars_shared_with_me view)
      const { data: sharedWithMeData, error: sharedWithMeError } =
        await supabase
          .from("calendars_shared_with_me")
          .select("*")
          .order("shared_at", { ascending: false });

      if (sharedWithMeError) throw sharedWithMeError;

      setMyShares(mySharesData || []);
      setSharedWithMe(sharedWithMeData || []);
    } catch (error) {
      console.error("Error loading shares:", error);
      toast({
        title: "Lỗi",
        description: "Không thể tải danh sách chia sẻ",
        variant: "destructive",
      });
    } finally {
      setLoadingShares(false);
    }
  };

  const handleShareCalendar = async () => {
    if (selectedUsers.length === 0) {
      toast({
        title: "Lỗi",
        description: "Vui lòng chọn ít nhất một người dùng",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("User not authenticated");

      // Filter out users already shared with to prevent unique key violation (23505)
      const existingSharedUserIds = myShares.map((s) => s.shared_with_user_id);
      const newUsersToShare = selectedUsers.filter((id) => !existingSharedUserIds.includes(id));

      if (newUsersToShare.length === 0) {
        toast({
          title: "Thông báo",
          description: "Tất cả người dùng được chọn đã được chia sẻ lịch từ trước",
          variant: "destructive",
        });
        setLoading(false);
        return;
      }

      const sharesToInsert = newUsersToShare.map((userId) => ({
        calendar_owner_id: user.id,
        shared_with_user_id: userId,
        can_view: canView,
        can_edit: canEdit,
        can_delete: canDelete,
        notes: shareNotes || null,
        shared_by: user.id,
        status: "active",
      }));

      const { error } = await supabase
        .from("calendar_shares")
        .upsert(sharesToInsert, { onConflict: "calendar_owner_id,shared_with_user_id" });

      if (error) throw error;

      // Send email notifications if enabled
      if (sendEmailNotification) {
        try {
          // Get current user info
          const { data: currentUserProfile } = await supabase
            .from("profiles")
            .select("full_name, email")
            .eq("id", user.id)
            .single();

          const ownerName = currentUserProfile?.full_name || "Người dùng";

          // Build permission text
          const permissions = [];
          if (canView) permissions.push("Xem lịch");
          if (canEdit) permissions.push("Sửa sự kiện");
          if (canDelete) permissions.push("Xóa sự kiện");
          const permissionText = permissions.join(", ");

          // Send emails in parallel
          await Promise.allSettled(
            newUsersToShare.map(async (userId) => {
              const selectedUserInfo = availableUsers.find((u) => u.id === userId);
              if (!selectedUserInfo) return;

              try {
                await UnifiedEmailService.sendEmail({
                  to: selectedUserInfo.email,
                  subject: `${ownerName} đã chia sẻ lịch với bạn`,
                  htmlContent: `
                    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                      <h2>🗓️ Lịch được chia sẻ</h2>
                      <p>Xin chào <strong>${selectedUserInfo.full_name}</strong>,</p>
                      <p><strong>${ownerName}</strong> đã chia sẻ lịch với bạn trong hệ thống HR.</p>

                      <div style="background-color: #f5f5f5; padding: 15px; border-radius: 8px; margin: 20px 0;">
                        <h3 style="margin-top: 0;">📋 Chi tiết quyền truy cập</h3>
                        <ul style="list-style: none; padding: 0;">
                          <li>• Quyền: <strong>${permissionText}</strong></li>
                          ${shareNotes ? `<li>• Ghi chú: ${shareNotes}</li>` : ""}
                        </ul>
                      </div>

                      <p>Bạn có thể xem lịch được chia sẻ trong mục <strong>Calendar > Nhận chia sẻ</strong>.</p>

                      <hr style="margin: 30px 0; border: none; border-top: 1px solid #e5e7eb;"/>
                      <p style="font-size: 12px; color: #6b7280;">
                        Email này được gửi tự động từ hệ thống HR.<br/>
                        Nếu bạn không mong đợi email này, vui lòng liên hệ quản trị viên.
                      </p>
                    </div>
                  `,
                  textContent: `
${ownerName} đã chia sẻ lịch với bạn

Xin chào ${selectedUserInfo.full_name},

${ownerName} đã chia sẻ lịch với bạn trong hệ thống HR.

Chi tiết quyền truy cập:
- Quyền: ${permissionText}
${shareNotes ? `- Ghi chú: ${shareNotes}` : ""}

Bạn có thể xem lịch được chia sẻ trong mục Calendar > Nhận chia sẻ.
                  `.trim(),
                });
              } catch (emailError) {
                console.error(`Error sending email to ${selectedUserInfo.email}:`, emailError);
              }
            })
          );
        } catch (emailErr) {
          console.error("Error setting up share notification emails:", emailErr);
        }
      }

      toast({
        title: "Thành công",
        description: sendEmailNotification
          ? `Đã chia sẻ lịch cho ${newUsersToShare.length} người và gửi email thông báo`
          : `Đã chia sẻ lịch cho ${newUsersToShare.length} người thành công`,
      });

      // Reset form
      setSelectedUsers([]);
      setCanView(true);
      setCanEdit(false);
      setCanDelete(false);
      setShareNotes("");
      setSendEmailNotification(true);

      // Reload shares
      await loadShares();

      onShared?.();
    } catch (error: any) {
      console.error("Error sharing calendar:", error);

      if (error.code === "23505") {
        toast({
          title: "Lỗi",
          description: "Bạn đã chia sẻ lịch với người này rồi",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Lỗi",
          description: error.message || "Không thể chia sẻ lịch",
          variant: "destructive",
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRevokeShare = async (shareId: string) => {
    try {
      const { error } = await supabase
        .from("calendar_shares")
        .update({ status: "revoked" })
        .eq("id", shareId);

      if (error) throw error;

      toast({
        title: "Thành công",
        description: "Đã thu hồi quyền truy cập",
      });

      await loadShares();
      onShared?.();
    } catch (error) {
      console.error("Error revoking share:", error);
      toast({
        title: "Lỗi",
        description: "Không thể thu hồi quyền truy cập",
        variant: "destructive",
      });
    }
  };

  const handleRemoveShare = async (shareId: string) => {
    try {
      const { error } = await supabase
        .from("calendar_shares")
        .delete()
        .eq("id", shareId);

      if (error) throw error;

      toast({
        title: "Thành công",
        description: "Đã xóa lịch chia sẻ",
      });

      await loadShares();
      onShared?.();
    } catch (error) {
      console.error("Error removing share:", error);
      toast({
        title: "Lỗi",
        description: "Không thể xóa lịch chia sẻ",
        variant: "destructive",
      });
    }
  };

  const loadPublicLink = async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from("public_calendar_links")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        setIsPublicShared(data.is_active);
        setPublicVisibility(data.visibility as any);
        setPublicToken(data.token);
      }
    } catch (err) {
      console.error("Error loading public calendar link:", err);
    }
  };

  const handleTogglePublicShare = async (checked: boolean) => {
    setLoadingPublicLink(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("User not authenticated");

      if (checked) {
        const token = publicToken || Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
        
        const { error } = await supabase
          .from("public_calendar_links")
          .upsert({
            user_id: user.id,
            token: token,
            visibility: publicVisibility,
            is_active: true,
            updated_at: new Date().toISOString(),
          }, { onConflict: "user_id" });

        if (error) throw error;
        setIsPublicShared(true);
        setPublicToken(token);
        toast({
          title: "Thành công",
          description: "Đã kích hoạt liên kết chia sẻ lịch công khai",
        });
      } else {
        const { error } = await supabase
          .from("public_calendar_links")
          .update({ is_active: false, updated_at: new Date().toISOString() })
          .eq("user_id", user.id);

        if (error) throw error;
        setIsPublicShared(false);
        toast({
          title: "Thành công",
          description: "Đã hủy kích hoạt liên kết chia sẻ lịch công khai",
        });
      }
    } catch (err) {
      console.error("Error toggling public share:", err);
      toast({
        title: "Lỗi",
        description: "Không thể thay đổi trạng thái liên kết công khai.",
        variant: "destructive",
      });
    } finally {
      setLoadingPublicLink(false);
    }
  };

  const handleVisibilityChange = async (val: "free_busy" | "full_details") => {
    setPublicVisibility(val);
    if (!isPublicShared) return;
    
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("User not authenticated");

      const { error } = await supabase
        .from("public_calendar_links")
        .update({ visibility: val, updated_at: new Date().toISOString() })
        .eq("user_id", user.id);

      if (error) throw error;
      toast({
        title: "Thành công",
        description: "Đã cập nhật chế độ hiển thị liên kết công khai",
      });
    } catch (err) {
      console.error("Error updating visibility:", err);
    }
  };

  const getPermissionBadges = (share: CalendarShare) => {
    const badges = [];
    if (share.can_view)
      badges.push(
        <Badge key="view" variant="outline">
          Xem
        </Badge>,
      );
    if (share.can_edit)
      badges.push(
        <Badge key="edit" variant="outline">
          Sửa
        </Badge>,
      );
    if (share.can_delete)
      badges.push(
        <Badge key="delete" variant="outline">
          Xóa
        </Badge>,
      );
    return badges;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl h-[700px] max-h-[90vh] !overflow-hidden !flex !flex-col p-6">
        <DialogHeader className="pb-2 border-b flex-shrink-0">
          <DialogTitle className="flex items-center gap-2">
            <Share2 className="h-5 w-5" />
            Chia sẻ lịch
          </DialogTitle>
          <DialogDescription>
            Chia sẻ lịch của bạn với đồng nghiệp hoặc xem lịch được chia sẻ
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto py-4 pr-2 min-h-0">
          <Tabs defaultValue="share" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="share">
              <UserPlus className="h-4 w-4 mr-2" />
              Chia sẻ mới
            </TabsTrigger>
            <TabsTrigger value="my-shares">
              <Users className="h-4 w-4 mr-2" />
              Đã chia sẻ ({myShares.length})
            </TabsTrigger>
            <TabsTrigger value="shared-with-me">
              <Calendar className="h-4 w-4 mr-2" />
              Nhận chia sẻ ({sharedWithMe.length})
            </TabsTrigger>
          </TabsList>

          {/* Tab: Share New */}
          <TabsContent value="share" className="space-y-4">
            <div className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label>Chọn người dùng</Label>
                <Popover open={userSearchOpen} onOpenChange={setUserSearchOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      aria-expanded={userSearchOpen}
                      className="w-full justify-between font-normal h-10 border-slate-200"
                    >
                      {selectedUsers.length > 0
                        ? `Đã chọn ${selectedUsers.length} người dùng`
                        : "Chọn người dùng..."}
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
                    <Command className="w-full">
                      <CommandInput placeholder="Tìm theo tên hoặc email..." className="h-9" />
                      <CommandList className="max-h-[300px]">
                        <CommandEmpty>Không tìm thấy người dùng nào</CommandEmpty>
                        <CommandGroup>
                          {availableUsers.map((user) => {
                            const isSelected = selectedUsers.includes(user.id);
                            return (
                              <CommandItem
                                key={user.id}
                                value={`${user.full_name} ${user.email} ${user.id}`.toLowerCase()}
                                onSelect={() => {
                                  if (isSelected) {
                                    setSelectedUsers(selectedUsers.filter((id) => id !== user.id));
                                  } else {
                                    setSelectedUsers([...selectedUsers, user.id]);
                                  }
                                }}
                                onPointerDown={(e) => {
                                  e.preventDefault();
                                  if (isSelected) {
                                    setSelectedUsers(selectedUsers.filter((id) => id !== user.id));
                                  } else {
                                    setSelectedUsers([...selectedUsers, user.id]);
                                  }
                                }}
                                className="aria-selected:bg-primary aria-selected:text-primary-foreground focus:bg-primary focus:text-primary-foreground cursor-pointer flex items-center px-2 py-2"
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4 shrink-0",
                                    isSelected ? "opacity-100" : "opacity-0"
                                  )}
                                />
                                <div className="flex flex-col">
                                  <span className="font-medium text-slate-800 dark:text-slate-100 group-aria-selected:text-primary-foreground">{user.full_name}</span>
                                  <span className="text-xs text-slate-400 dark:text-slate-500 group-aria-selected:text-primary-foreground/80">{user.email}</span>
                                </div>
                              </CommandItem>
                            );
                          })}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>

                {/* Display selected users as badges */}
                {selectedUsers.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2 max-h-32 overflow-y-auto p-1.5 bg-slate-50 border border-dashed border-slate-200 rounded-lg">
                    {selectedUsers.map((userId) => {
                      const u = availableUsers.find((user) => user.id === userId);
                      if (!u) return null;
                      return (
                        <Badge
                          key={userId}
                          variant="secondary"
                          className="flex items-center gap-1 px-2 py-0.5 text-[11px] bg-white shadow-sm border border-slate-200/60 rounded-md font-normal"
                        >
                          <span>{u.full_name}</span>
                          <span
                            className="text-slate-400 hover:text-red-500 cursor-pointer font-bold ml-1 text-xs"
                            onClick={() => setSelectedUsers(selectedUsers.filter((id) => id !== userId))}
                          >
                            ×
                          </span>
                        </Badge>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <Label>Quyền truy cập</Label>
                <div className="space-y-2">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="can_view"
                      checked={canView}
                      onCheckedChange={(checked) =>
                        setCanView(checked as boolean)
                      }
                    />
                    <label
                      htmlFor="can_view"
                      className="text-sm cursor-pointer"
                    >
                      Xem lịch
                    </label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="can_edit"
                      checked={canEdit}
                      onCheckedChange={(checked) =>
                        setCanEdit(checked as boolean)
                      }
                    />
                    <label
                      htmlFor="can_edit"
                      className="text-sm cursor-pointer"
                    >
                      Sửa sự kiện
                    </label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="can_delete"
                      checked={canDelete}
                      onCheckedChange={(checked) =>
                        setCanDelete(checked as boolean)
                      }
                    />
                    <label
                      htmlFor="can_delete"
                      className="text-sm cursor-pointer"
                    >
                      Xóa sự kiện
                    </label>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Ghi chú (tùy chọn)</Label>
                <Input
                  id="notes"
                  placeholder="Ví dụ: Xem lịch phỏng vấn..."
                  value={shareNotes}
                  onChange={(e) => setShareNotes(e.target.value)}
                />
              </div>

              {/* Email notification option */}
              <div className="flex items-center space-x-2 pt-2 border-t">
                <Checkbox
                  id="send_email"
                  checked={sendEmailNotification}
                  onCheckedChange={(checked) =>
                    setSendEmailNotification(checked as boolean)
                  }
                />
                <label
                  htmlFor="send_email"
                  className="text-sm cursor-pointer flex items-center gap-2"
                >
                  <Mail className="h-4 w-4 text-blue-500" />
                  Gửi email thông báo cho người được chia sẻ
                </label>
              </div>

              <Button
                onClick={handleShareCalendar}
                disabled={loading || selectedUsers.length === 0}
                className="w-full"
              >
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {sendEmailNotification
                  ? `Chia sẻ lịch và gửi email (${selectedUsers.length})`
                  : `Chia sẻ lịch (${selectedUsers.length})`}
              </Button>

              {/* Separator */}
              <div className="border-t border-slate-200/60 my-6"></div>

              {/* Public Sharing Section */}
              <div className="space-y-4 bg-slate-50/50 p-4 border border-slate-200/60 rounded-xl">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Globe className="h-4 w-4 text-slate-500" />
                    <div>
                      <h4 className="text-sm font-semibold text-slate-800">Liên kết chia sẻ công khai</h4>
                      <p className="text-[11px] text-slate-500">Cho phép người ngoài xem lịch biểu của bạn mà không cần tài khoản</p>
                    </div>
                  </div>
                  <Switch
                    checked={isPublicShared}
                    onCheckedChange={handleTogglePublicShare}
                    disabled={loadingPublicLink}
                  />
                </div>

                {isPublicShared && (
                  <div className="space-y-3.5 pt-2 border-t border-slate-200/50 animate-fade-in">
                    {/* Visibility Mode Selector */}
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-slate-600">Chế độ hiển thị</Label>
                      <Select
                        value={publicVisibility}
                        onValueChange={(val: any) => handleVisibilityChange(val)}
                      >
                        <SelectTrigger className="h-9 text-xs bg-white">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="z-[1050]">
                          <SelectItem value="free_busy" className="text-xs">
                            Chỉ hiển thị Bận/Rảnh (Ẩn chi tiết cuộc họp)
                          </SelectItem>
                          <SelectItem value="full_details" className="text-xs">
                            Hiển thị đầy đủ thông tin chi tiết cuộc họp
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Public URL Input & Action Buttons */}
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-slate-600">Đường dẫn liên kết</Label>
                      <div className="flex gap-2">
                        <Input
                          readOnly
                          value={`${window.location.origin}/public/calendar/${publicToken}`}
                          className="h-9 text-xs bg-white border-slate-200 select-all"
                        />
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-9 w-9 shrink-0"
                          onClick={() => {
                            navigator.clipboard.writeText(
                              `${window.location.origin}/public/calendar/${publicToken}`
                            );
                            toast({
                              title: "Thành công",
                              description: "Đã sao chép liên kết vào bộ nhớ tạm",
                            });
                          }}
                        >
                          <Copy className="h-4 w-4 text-slate-600" />
                        </Button>
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-9 w-9 shrink-0"
                          asChild
                        >
                          <a
                            href={`/public/calendar/${publicToken}`}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <ExternalLink className="h-4 w-4 text-slate-600" />
                          </a>
                        </Button>
                      </div>
                    </div>

                    {/* Public iCal Feed URL */}
                    <div className="space-y-1.5 pt-2 border-t border-slate-200/40">
                      <Label className="text-xs font-semibold text-slate-600">Liên kết đăng ký Google/Outlook (iCal Feed)</Label>
                      <div className="flex gap-2">
                        <Input
                          readOnly
                          value={`${window.location.origin}/api/public-calendar-feed?token=${publicToken}`}
                          className="h-9 text-xs bg-white border-slate-200 select-all"
                        />
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-9 w-9 shrink-0"
                          onClick={() => {
                            navigator.clipboard.writeText(
                              `${window.location.origin}/api/public-calendar-feed?token=${publicToken}`
                            );
                            toast({
                              title: "Thành công",
                              description: "Đã sao chép liên kết iCal Feed vào bộ nhớ tạm",
                            });
                          }}
                        >
                          <Copy className="h-4 w-4 text-slate-600" />
                        </Button>
                      </div>
                      <p className="text-[10px] text-slate-400">
                        * Copy link này, mở Google Calendar, bấm nút <strong>+</strong> cạnh &quot;Lịch khác&quot;, chọn <strong>Từ URL</strong> và dán vào.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </TabsContent>

          {/* Tab: My Shares */}
          <TabsContent value="my-shares">
            {loadingShares ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin" />
              </div>
            ) : myShares.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                Bạn chưa chia sẻ lịch với ai
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Người dùng</TableHead>
                    <TableHead>Quyền</TableHead>
                    <TableHead>Ngày chia sẻ</TableHead>
                    <TableHead className="text-right">Thao tác</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {myShares.map((share) => (
                    <TableRow key={share.id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">
                            {share.shared_with_name}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {share.shared_with_email}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          {getPermissionBadges(share)}
                        </div>
                      </TableCell>
                      <TableCell>
                        {new Date(share.shared_at).toLocaleDateString("vi-VN")}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRevokeShare(share.id)}
                        >
                          <Trash2 className="h-4 w-4 text-red-600" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </TabsContent>

          {/* Tab: Shared With Me */}
          <TabsContent value="shared-with-me">
            {loadingShares ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin" />
              </div>
            ) : sharedWithMe.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                Chưa có ai chia sẻ lịch với bạn
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Chủ sở hữu</TableHead>
                    <TableHead>Quyền của bạn</TableHead>
                    <TableHead>Ngày nhận</TableHead>
                    <TableHead className="text-right">Thao tác</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sharedWithMe.map((share) => (
                    <TableRow key={share.id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{share.owner_name}</div>
                          <div className="text-sm text-muted-foreground">
                            {share.owner_email}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          {getPermissionBadges(share)}
                        </div>
                      </TableCell>
                      <TableCell>
                        {new Date(share.shared_at).toLocaleDateString("vi-VN")}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRemoveShare(share.id)}
                        >
                          <Trash2 className="h-4 w-4 text-red-600" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </TabsContent>
          </Tabs>
        </div>

        <DialogFooter className="pt-4 border-t flex-shrink-0 mt-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Đóng
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
