/**
 * Event Detail Dialog
 *
 * Dialog for viewing and quick editing calendar events
 */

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
import { Badge } from "@/components/ui/badge";
import {
  Calendar,
  Clock,
  MapPin,
  Video,
  Edit,
  Trash2,
  User,
  Mail,
  Loader2,
  Share2,
} from "lucide-react";
import { getEventTypeStyle } from "@/utils/calendarHelpers";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  CalendarEvent,
  CalendarEventService,
} from "@/services/calendarEventService";
import { InterviewSchedulingService } from "@/services/interviewSchedulingService";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { sanitizeWikiContent } from "@/utils/htmlSanitizer";

interface EventDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  event: CalendarEvent | null;
  onEventEdit: (event: CalendarEvent) => void;
  onEventDeleted: (eventId: string) => void;
}

export default function EventDetailDialog({
  open,
  onOpenChange,
  event,
  onEventEdit,
  onEventDeleted,
}: EventDetailDialogProps) {
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [resendDialogOpen, setResendDialogOpen] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [sendToInterviewer, setSendToInterviewer] = useState(true);
  const [sendToCandidate, setSendToCandidate] = useState(false);
  const [resendGeneralLoading, setResendGeneralLoading] = useState(false);
  const [shareLoading, setShareLoading] = useState(false);

  const handleShareEvent = async () => {
    if (!event) return;
    setShareLoading(true);
    try {
      let token = "";
      const creatorId = event.created_by || user?.id;

      if (!creatorId) {
        toast({
          title: "Lỗi",
          description: "Không xác định được người tạo sự kiện",
          variant: "destructive",
        });
        return;
      }

      // Check if there is an active sharing link for the event creator
      const { data, error } = await supabase
        .from("public_calendar_links")
        .select("token")
        .eq("user_id", creatorId)
        .eq("is_active", true)
        .maybeSingle();

      if (data && data.token) {
        token = data.token;
      } else if (user && creatorId === user.id) {
        // If it's the current user, automatically create a new token
        const generatedToken = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
        const { error: upsertError } = await supabase
          .from("public_calendar_links")
          .upsert({
            user_id: user.id,
            token: generatedToken,
            visibility: "full_details",
            is_active: true,
            updated_at: new Date().toISOString()
          });

        if (upsertError) throw upsertError;
        token = generatedToken;
      } else {
        // Creator is someone else and hasn't shared their calendar
        toast({
          title: "Không thể chia sẻ",
          description: "Người tạo sự kiện chưa kích hoạt tính năng chia sẻ lịch công khai.",
          variant: "destructive",
        });
        setShareLoading(false);
        return;
      }

      // Generate the event share URL
      const shareUrl = `${window.location.origin}/public/calendar/${token}?event_id=${event.id}`;
      await navigator.clipboard.writeText(shareUrl);
      
      toast({
        title: "✅ Đã sao chép liên kết",
        description: "Đã sao chép liên kết chia sẻ sự kiện này vào bộ nhớ tạm.",
      });
    } catch (err) {
      console.error("Error sharing event:", err);
      toast({
        title: "Lỗi",
        description: "Không thể tạo liên kết chia sẻ sự kiện",
        variant: "destructive",
      });
    } finally {
      setShareLoading(false);
    }
  };

  if (!event) return null;

  // Determine modify permission
  const isOrganizer = user && event && (
    user.id === event.organizer_id || 
    user.id === event.created_by || 
    user.email === event.organizer_email
  );
  const isAdmin = profile && (
    profile.role_code === "admin" || 
    profile.role_code === "super_admin" || 
    profile.role?.toUpperCase() === "ADMIN"
  );
  const hasModifyPermission = !!(isOrganizer || isAdmin);

  const handleResendGeneralEmail = async () => {
    if (!event.attendees || event.attendees.length === 0) {
      toast({
        title: "Lỗi",
        description: "Sự kiện này không có người nhận thông báo nào",
        variant: "destructive",
      });
      return;
    }

    setResendGeneralLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const creatorId = user?.id || event.created_by;

      const emails = event.attendees.map((a: any) => a.email).filter(Boolean);

      if (emails.length === 0) {
        toast({
          title: "Lỗi",
          description: "Danh sách người nhận không có email hợp lệ",
          variant: "destructive",
        });
        return;
      }

      await CalendarEventService.broadcastEvent(
        event.id!,
        {
          title: event.title || "",
          description: event.description,
          start_time: event.start_time || "",
          start_date: event.start_date,
          creator_id: creatorId,
        },
        {
          type: "CUSTOM",
          recipients: emails,
        }
      );

      toast({
        title: "✅ Đã gửi lại email thông báo",
        description: `Hệ thống đang gửi lại email mời họp / nhắc lịch cho ${emails.length} người nhận.`,
      });
    } catch (err) {
      console.error("Error resending general email:", err);
      toast({
        title: "Lỗi",
        description: "Không thể gửi lại email thông báo",
        variant: "destructive",
      });
    } finally {
      setResendGeneralLoading(false);
    }
  };

  // Check if this is an interview event with interview_schedule_id
  const isInterviewEvent =
    event.event_type === "interview" &&
    (event.interview_schedule_id ||
      event.related_entity_type === "interview_schedule");

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("vi-VN", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const formatTime = (time?: string) => {
    if (!time) return "";
    return time;
  };

  // Style and color helpers are now loaded from calendarHelpers

  const handleDelete = async () => {
    setLoading(true);
    try {
      const result = await CalendarEventService.deleteEvent(event.id!);
      if (result.success) {
        onEventDeleted(event.id!);
        onOpenChange(false);
        toast({
          title: "Thành công",
          description: "Đã xóa sự kiện",
        });
      } else {
        toast({
          title: "Lỗi",
          description: result.error || "Không thể xóa sự kiện",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Error deleting event:", error);
      toast({
        title: "Lỗi",
        description: "Đã xảy ra lỗi khi xóa sự kiện",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = () => {
    onOpenChange(false);
    onEventEdit(event);
  };

  const handleResendEmail = async () => {
    if (!sendToInterviewer && !sendToCandidate) {
      toast({
        title: "Lỗi",
        description: "Vui lòng chọn ít nhất một người nhận email",
        variant: "destructive",
      });
      return;
    }

    const scheduleId = event.interview_schedule_id || event.related_entity_id;
    if (!scheduleId) {
      toast({
        title: "Lỗi",
        description: "Không tìm thấy mã lịch phỏng vấn",
        variant: "destructive",
      });
      return;
    }

    setResendLoading(true);
    try {
      const result =
        await InterviewSchedulingService.resendInterviewNotifications(
          scheduleId,
          {
            sendToInterviewer,
            sendToCandidate,
          },
        );

      if (result.success) {
        toast({
          title: "✅ Gửi email thành công",
          description: `Đã gửi email đến: ${result.data?.sentTo.join(", ")}`,
        });
        setResendDialogOpen(false);
      } else {
        toast({
          title: "Lỗi gửi email",
          description: result.error || "Không thể gửi email",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Error resending email:", error);
      toast({
        title: "Lỗi",
        description: "Đã xảy ra lỗi khi gửi email",
        variant: "destructive",
      });
    } finally {
      setResendLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent data-size="large" className="max-w-3xl">
        <DialogHeader>
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <DialogTitle className="text-xl font-semibold mb-2">
                {event.title}
              </DialogTitle>
              <div className="flex items-center gap-2">
                {(() => {
                  const typeStyle = getEventTypeStyle(event.event_type);
                  return (
                    <Badge
                      variant="outline"
                      className="text-[10px] shrink-0 font-medium px-2 py-0.5 border flex items-center gap-1 w-fit"
                      style={{
                        backgroundColor: `${typeStyle.color}15`,
                        color: typeStyle.color,
                        borderColor: `${typeStyle.color}35`,
                      }}
                    >
                      <span>{typeStyle.emoji}</span>
                      <span>{typeStyle.name}</span>
                    </Badge>
                  );
                })()}
                {event.all_day && <Badge variant="outline">Cả ngày</Badge>}
              </div>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4">
          {/* Description */}
          {event.description && (
            <div>
              <h4 className="font-medium mb-2">Mô tả</h4>
              <div
                className="text-muted-foreground whitespace-pre-wrap prose prose-sm max-w-none"
                dangerouslySetInnerHTML={{
                  __html: sanitizeWikiContent(event.description),
                }}
              />
            </div>
          )}

          {/* Date & Time Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Date */}
            <div className="space-y-2">
              <h4 className="font-medium flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                Thời gian
              </h4>
              <div className="text-sm space-y-1">
                <div>
                  <span className="text-muted-foreground">Bắt đầu: </span>
                  {formatDate(event.start_date)}
                  {!event.all_day && event.start_time && (
                    <span className="ml-2 font-mono">
                      {formatTime(event.start_time)}
                    </span>
                  )}
                </div>
                <div>
                  <span className="text-muted-foreground">Kết thúc: </span>
                  {event.end_date === event.start_date
                    ? "Cùng ngày"
                    : formatDate(event.end_date)}
                  {!event.all_day && event.end_time && (
                    <span className="ml-2 font-mono">
                      {formatTime(event.end_time)}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Location & Links */}
            <div className="space-y-2">
              <h4 className="font-medium">Địa điểm & Liên kết</h4>
              <div className="text-sm space-y-1">
                {event.location && (
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-muted-foreground" />
                    <span>{event.location}</span>
                  </div>
                )}
                {event.meeting_link && (
                  <div className="flex items-center gap-2">
                    <Video className="w-4 h-4 text-muted-foreground" />
                    <a
                      href={event.meeting_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline"
                    >
                      Link meeting
                    </a>
                  </div>
                )}
                {!event.location && !event.meeting_link && (
                  <span className="text-muted-foreground italic">
                    Chưa có thông tin địa điểm
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Additional Info */}
          {(event.created_at || event.updated_at) && (
            <div className="pt-4 border-t">
              <div className="text-xs text-muted-foreground space-y-1">
                {event.created_at && (
                  <div>
                    Tạo lúc:{" "}
                    {new Date(event.created_at).toLocaleString("vi-VN")}
                  </div>
                )}
                {event.updated_at && event.updated_at !== event.created_at && (
                  <div>
                    Cập nhật:{" "}
                    {new Date(event.updated_at).toLocaleString("vi-VN")}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="flex justify-between">
          <div className="flex gap-2">
            {hasModifyPermission && (
              <>
                <Button variant="outline" onClick={handleEdit}>
                  <Edit className="w-4 h-4 mr-2" />
                  Sửa
                </Button>

                {/* Resend Email Button - Only for interview events */}
                {isInterviewEvent && (
                  <AlertDialog
                    open={resendDialogOpen}
                    onOpenChange={setResendDialogOpen}
                  >
                    <AlertDialogTrigger asChild>
                      <Button
                        variant="outline"
                        className="text-blue-600 border-blue-300 hover:bg-blue-50"
                      >
                        <Mail className="w-4 h-4 mr-2" />
                        Gửi lại email
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>
                          Gửi lại email thông báo phỏng vấn
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                          Chọn người nhận email thông báo về buổi phỏng vấn này.
                        </AlertDialogDescription>
                      </AlertDialogHeader>

                      <div className="space-y-4 py-4">
                        <div className="flex items-center space-x-2">
                          <Checkbox
                            id="resend-interviewer"
                            checked={sendToInterviewer}
                            onCheckedChange={(checked) =>
                              setSendToInterviewer(checked === true)
                            }
                          />
                          <Label
                            htmlFor="resend-interviewer"
                            className="cursor-pointer"
                          >
                            <strong>Người phỏng vấn</strong>
                            <span className="text-xs text-muted-foreground ml-1">
                              (email phân công)
                            </span>
                          </Label>
                        </div>

                        <div className="flex items-center space-x-2">
                          <Checkbox
                            id="resend-candidate"
                            checked={sendToCandidate}
                            onCheckedChange={(checked) =>
                              setSendToCandidate(checked === true)
                            }
                          />
                          <Label
                            htmlFor="resend-candidate"
                            className="cursor-pointer"
                          >
                            <strong>Ứng viên</strong>
                            <span className="text-xs text-muted-foreground ml-1">
                              (email mời phỏng vấn)
                            </span>
                          </Label>
                        </div>

                        {!sendToInterviewer && !sendToCandidate && (
                          <p className="text-xs text-orange-600">
                            ⚠️ Vui lòng chọn ít nhất một người nhận
                          </p>
                        )}
                      </div>

                      <AlertDialogFooter>
                        <AlertDialogCancel disabled={resendLoading}>
                          Hủy
                        </AlertDialogCancel>
                        <Button
                          onClick={handleResendEmail}
                          disabled={
                            resendLoading ||
                            (!sendToInterviewer && !sendToCandidate)
                          }
                          className="bg-blue-600 hover:bg-blue-700"
                        >
                          {resendLoading && (
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          )}
                          Gửi email
                        </Button>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                )}

                {/* Resend Email Button - For general events with attendees */}
                {!isInterviewEvent && event.attendees && event.attendees.length > 0 && (
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        variant="outline"
                        className="text-blue-600 border-blue-300 hover:bg-blue-50"
                        disabled={resendGeneralLoading}
                      >
                        {resendGeneralLoading ? (
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        ) : (
                          <Mail className="w-4 h-4 mr-2" />
                        )}
                        Nhắc lịch (Gửi lại email)
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>
                          Gửi lại thông báo nhắc lịch họp
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                          Bạn có chắc chắn muốn gửi lại email thông báo mời tham gia và nhắc lịch họp cho tất cả {event.attendees.length} người nhận đã được thêm?
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Hủy</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={handleResendGeneralEmail}
                          className="bg-blue-600 hover:bg-blue-700"
                        >
                          Gửi lại
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                )}

                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="destructive" disabled={loading}>
                      <Trash2 className="w-4 h-4 mr-2" />
                      Xóa
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Xóa sự kiện</AlertDialogTitle>
                      <AlertDialogDescription>
                        Bạn có chắc muốn xóa sự kiện "{event.title}"? Hành động này
                        không thể hoàn tác.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Hủy</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={handleDelete}
                        className="bg-red-600 hover:bg-red-700"
                      >
                        Xóa
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </>
            )}

            <Button
              variant="outline"
              onClick={handleShareEvent}
              disabled={shareLoading}
              className="text-slate-700 hover:bg-slate-50 border-slate-200"
            >
              {shareLoading ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Share2 className="w-4 h-4 mr-2" />
              )}
              Chia sẻ
            </Button>
          </div>

          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Đóng
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
