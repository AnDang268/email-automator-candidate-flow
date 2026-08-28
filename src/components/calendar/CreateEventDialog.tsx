/**
 * Create Event Dialog
 *
 * Dialog for creating and editing calendar events
 */

import { useState, useEffect, useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RichTextEditor } from "@/components/RichTextEditor";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";

import { EmployeeSelectionDialog } from "./EmployeeSelectionDialog";
import { registerEventTypeStyle } from "@/utils/calendarHelpers";
import {
  Users,
  Check,
  Bell,
  Video,
  Calendar,
  Clock,
  UserPlus,
  Star,
  Briefcase,
  Gift,
  Award,
  AlertCircle,
  HelpCircle,
  Folder,
  Loader2,
  Plus,
  Edit,
  Trash2,
} from "lucide-react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  CalendarEventService,
  CalendarEvent,
} from "@/services/calendarEventService";
import { useToast } from "@/hooks/use-toast";

// Helper to get local YYYY-MM-DD date string
const getLocalDateString = (d = new Date()) => {
  const offset = d.getTimezoneOffset();
  const localDate = new Date(d.getTime() - offset * 60 * 1000);
  return localDate.toISOString().split("T")[0];
};

// Helper to render event type icon dynamically
const getEventIcon = (iconName: string) => {
  const ICON_MAP: Record<string, any> = {
    users: Users,
    video: Video,
    calendar: Calendar,
    clock: Clock,
    "user-plus": UserPlus,
    star: Star,
    briefcase: Briefcase,
    gift: Gift,
    award: Award,
    bell: Bell,
    "alert-circle": AlertCircle,
    "help-circle": HelpCircle,
    folder: Folder,
  };
  const IconComponent = ICON_MAP[iconName] || Calendar;
  return <IconComponent className="w-4 h-4 text-slate-500 shrink-0" />;
};

interface CreateEventDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEventCreated: (event: CalendarEvent) => void;
  initialEvent?: Partial<CalendarEvent>;
  existingEvents?: CalendarEvent[];
}

export default function CreateEventDialog({
  open,
  onOpenChange,
  onEventCreated,
  initialEvent,
  existingEvents = [],
}: CreateEventDialogProps) {
  const { toast } = useToast();

  // Check for time conflicts
  const checkTimeConflict = (eventData: Partial<CalendarEvent>): boolean => {
    if (eventData.all_day) return false; // All-day events don't conflict

    const conflictingEvents = existingEvents.filter((existingEvent) => {
      // Skip checking against the same event when editing
      if (initialEvent?.id && existingEvent.id === initialEvent.id) {
        return false;
      }

      // Check if on same date
      const isSameDate = existingEvent.start_date === eventData.start_date;
      if (!isSameDate || existingEvent.all_day) return false;

      // Check time overlap
      const newStart = eventData.start_time || "00:00";
      const newEnd = eventData.end_time || "23:59";
      const existingStart = existingEvent.start_time || "00:00";
      const existingEnd = existingEvent.end_time || "23:59";

      // Convert to minutes for easier comparison
      const toMinutes = (time: string) => {
        const [hours, minutes] = time.split(":").map(Number);
        return hours * 60 + minutes;
      };

      const newStartMin = toMinutes(newStart);
      const newEndMin = toMinutes(newEnd);
      const existingStartMin = toMinutes(existingStart);
      const existingEndMin = toMinutes(existingEnd);

      // Check for overlap: (start1 < end2) && (start2 < end1)
      return newStartMin < existingEndMin && existingStartMin < newEndMin;
    });

    return conflictingEvents.length > 0;
  };

  // State
  const [loading, setLoading] = useState(false);
  const [eventTypes, setEventTypes] = useState<any[]>([]);
  const [meetingRooms, setMeetingRooms] = useState<any[]>([]);

  // Notification State
  const [notificationType, setNotificationType] = useState<
    "NONE" | "ALL" | "CUSTOM"
  >("NONE");
  const [selectedRecipients, setSelectedRecipients] = useState<string[]>([]);
  const [isEmployeeDialogOpen, setIsEmployeeDialogOpen] = useState(false);
  const [externalGuests, setExternalGuests] = useState("");
  const [employeeEmails, setEmployeeEmails] = useState<Set<string>>(new Set());
  // Self-declare meeting room states
  const [isAddRoomOpen, setIsAddRoomOpen] = useState(false);
  const [activeRoomTab, setActiveRoomTab] = useState<"list" | "form">("list");
  const [editingRoomId, setEditingRoomId] = useState<string | null>(null);
  const [newRoomData, setNewRoomData] = useState({
    name: "",
    capacity: 10,
    location: "",
  });
  const [newRoomLoading, setNewRoomLoading] = useState(false);
  const [emailsSentStatus, setEmailsSentStatus] = useState<"NONE" | "PENDING" | "SENT" | "FAILED">("NONE");
  const isInitializedRef = useRef(false);

  // Form state
  const [formData, setFormData] = useState<Partial<CalendarEvent>>({
    title: "",
    description: "",
    event_type: "meeting",
    start_date: getLocalDateString(),
    start_time: "09:00",
    end_date: getLocalDateString(),
    end_time: "10:00",
    all_day: false,
    location: "",
    meeting_link: "",
    meeting_room_id: undefined,
  });

  // Load event types and meeting rooms
  useEffect(() => {
    loadData();
  }, []);

  // Initialize form with initial event data
  useEffect(() => {
    if (open) {
      if (!isInitializedRef.current) {
        setFormData({
          title: initialEvent?.title || "",
          description: initialEvent?.description || "",
          event_type: initialEvent?.event_type || "meeting",
          start_date: initialEvent?.start_date || getLocalDateString(),
          start_time: initialEvent?.start_time || "09:00",
          end_date: initialEvent?.end_date || getLocalDateString(),
          end_time: initialEvent?.end_time || "10:00",
          all_day: initialEvent?.all_day || false,
          location: initialEvent?.location || "",
          meeting_link: initialEvent?.meeting_link || "",
          meeting_room_id: initialEvent?.meeting_room_id || undefined,
        });

        // Restore selectedRecipients and externalGuests from attendees
        if (initialEvent?.attendees && initialEvent.attendees.length > 0) {
          const emailsList: string[] = [];
          const guestsList: string[] = [];
          
          initialEvent.attendees.forEach((a: any) => {
            const email = typeof a === "string" ? a : a?.email;
            const name = typeof a === "string" ? "" : a?.name;
            
            if (email) {
              if (employeeEmails.has(email.toLowerCase())) {
                emailsList.push(email);
              } else {
                // External guest with email
                if (name && name !== email.split("@")[0]) {
                  guestsList.push(`${name} <${email}>`);
                } else {
                  guestsList.push(email);
                }
              }
            } else if (name) {
              // Text-only guest (no email)
              guestsList.push(name);
            }
          });
          
          setSelectedRecipients(emailsList);
          setExternalGuests(guestsList.join(", "));
        } else {
          setSelectedRecipients([]);
          setExternalGuests("");
        }
        setNotificationType("NONE");

        // Query notifications status for this event
        if (initialEvent?.id) {
          supabase
            .from("notification_queue")
            .select("status")
            .eq("entity_id", initialEvent.id)
            .order("created_at", { ascending: false })
            .limit(1)
            .then(({ data, error }) => {
              if (!error && data && data.length > 0) {
                setEmailsSentStatus(data[0].status as any);
              } else {
                setEmailsSentStatus("NONE");
              }
            });
        } else {
          setEmailsSentStatus("NONE");
        }
        isInitializedRef.current = true;
      }
    } else {
      isInitializedRef.current = false;
      // Reset form when dialog closes
      setFormData({
        title: "",
        description: "",
        event_type: "meeting",
        start_date: getLocalDateString(),
        start_time: "09:00",
        end_date: getLocalDateString(),
        end_time: "10:00",
        all_day: false,
        location: "",
        meeting_link: "",
        meeting_room_id: undefined,
      });
      setSelectedRecipients([]);
      setExternalGuests("");
      setNotificationType("NONE");
      setEmailsSentStatus("NONE");
    }
  }, [open, initialEvent, employeeEmails]);

  const loadData = async () => {
    try {
      const [types, rooms, empsResult] = await Promise.all([
        CalendarEventService.getEventTypes(),
        CalendarEventService.getMeetingRooms(),
        supabase
          .from("employees")
          .select("email")
          .eq("employment_status", "ACTIVE")
          .not("email", "is", null)
      ]);
      types.forEach((type) => {
        registerEventTypeStyle(type.code, {
          name: type.name,
          color: type.color,
          icon: type.icon,
        });
      });
      setEventTypes(types);
      setMeetingRooms(rooms);

      const emailSet = new Set((empsResult.data || []).map(e => e.email?.toLowerCase()).filter(Boolean) as string[]);
      setEmployeeEmails(emailSet);
    } catch (error) {
      console.error("Error loading calendar/employee data:", error);
    }
  };

  const handleAddRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoomData.name.trim()) {
      toast({
        title: "Thiếu thông tin",
        description: "Vui lòng nhập tên phòng họp",
        variant: "destructive",
      });
      return;
    }
    
    setNewRoomLoading(true);
    try {
      if (editingRoomId) {
        // Update existing room
        const { data, error } = await supabase
          .from("meeting_rooms")
          .update({
            name: newRoomData.name.trim(),
            capacity: newRoomData.capacity,
            location: newRoomData.location.trim(),
          })
          .eq("id", editingRoomId)
          .select()
          .single();
          
        if (error) throw error;
        
        toast({
          title: "Thành công",
          description: `Đã cập nhật phòng họp: ${data.name}`,
        });
        
        // Update local list
        const updatedRooms = meetingRooms.map(r => r.id === editingRoomId ? data : r)
          .sort((a, b) => a.name.localeCompare(b.name));
        setMeetingRooms(updatedRooms);
        
        // Reset form and switch to list tab
        setNewRoomData({ name: "", capacity: 10, location: "" });
        setEditingRoomId(null);
        setActiveRoomTab("list");
      } else {
        // Create new room
        const res = await CalendarEventService.createMeetingRoom({
          name: newRoomData.name.trim(),
          capacity: newRoomData.capacity,
          location: newRoomData.location.trim(),
        });
        
        if (res.success && res.data) {
          toast({
            title: "Thành công",
            description: `Đã thêm phòng họp: ${res.data.name}`,
          });
          
          // Update local list
          const updatedRooms = [...meetingRooms, res.data].sort((a, b) => a.name.localeCompare(b.name));
          setMeetingRooms(updatedRooms);
          
          // Auto select the newly created room
          setFormData((prev) => ({
            ...prev,
            meeting_room_id: res.data.id,
          }));
          
          // Reset form and switch to list tab
          setNewRoomData({ name: "", capacity: 10, location: "" });
          setActiveRoomTab("list");
          setIsAddRoomOpen(false);
        } else {
          throw new Error("API call failed");
        }
      }
    } catch (err) {
      toast({
        title: "Lỗi",
        description: editingRoomId ? "Không thể cập nhật phòng họp" : "Không thể thêm phòng họp mới",
        variant: "destructive",
      });
    } finally {
      setNewRoomLoading(false);
    }
  };

  const handleDeleteRoom = async (id: string) => {
    if (!window.confirm("Bạn có chắc chắn muốn xóa phòng họp này? Các sự kiện lịch sử dùng phòng này sẽ không bị ảnh hưởng nhưng sẽ hiển thị là phòng không tồn tại.")) {
      return;
    }
    
    try {
      const { error } = await supabase
        .from("meeting_rooms")
        .delete()
        .eq("id", id);
        
      if (error) throw error;
      
      toast({
        title: "Thành công",
        description: "Đã xóa phòng họp khỏi hệ thống",
      });
      
      // Update local states
      const updatedRooms = meetingRooms.filter(r => r.id !== id);
      setMeetingRooms(updatedRooms);
      
      // If the deleted room was currently selected, clear selection
      if (formData.meeting_room_id === id) {
        setFormData(prev => ({ ...prev, meeting_room_id: undefined }));
      }
    } catch (err) {
      toast({
        title: "Lỗi",
        description: "Không thể xóa phòng họp",
        variant: "destructive",
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Validate required fields
      // Validate required fields
      if (!formData.title) {
        toast({
          title: "Thiếu thông tin",
          description: "Vui lòng nhập tiêu đề sự kiện",
          variant: "destructive",
        });
        setLoading(false);
        return;
      }

      if (!formData.event_type) {
        toast({
          title: "Thiếu thông tin",
          description: "Vui lòng chọn loại sự kiện",
          variant: "destructive",
        });
        setLoading(false);
        return;
      }



      // Check for time conflicts
      if (checkTimeConflict(formData)) {
        toast({
          title: "Xung đột thời gian",
          description:
            "Đã có sự kiện khác trong khoảng thời gian này. Vui lòng chọn thời gian khác.",
          variant: "destructive",
        });
        setLoading(false);
        return;
      }

      // Create or update event
      const isEditing = initialEvent?.id;

      // Parse external guests (can be names, emails, or "Name <email>")
      const guestList = externalGuests
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);

      const parsedGuests: { name?: string; email: string; status: string }[] = [];
      const validEmailsForNotification: string[] = [];

      // Simple regex to detect email anywhere in a string
      const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;

      guestList.forEach((item) => {
        const emailMatch = item.match(emailRegex);
        if (emailMatch) {
          const email = emailMatch[0].toLowerCase();
          // Extract name if format is "Name <email>"
          let name = item.replace(emailMatch[0], "").replace(/[<>\s]+/g, " ").trim();
          if (!name) {
            name = email.split("@")[0];
          }
          parsedGuests.push({ name, email, status: "pending" });
          validEmailsForNotification.push(email);
        } else {
          // Just a name, no email
          parsedGuests.push({ name: item, email: "", status: "pending" });
        }
      });

      // Map employee selection
      const employeeGuests = selectedRecipients.map((email) => {
        return { email: email.toLowerCase(), status: "pending" };
      });

      // Combine both lists for event attendees (avoiding duplicate emails if any)
      const attendeesMap = new Map<string, { name?: string; email: string; status: string }>();
      
      employeeGuests.forEach((emp) => {
        attendeesMap.set(emp.email, emp);
      });
      
      parsedGuests.forEach((guest) => {
        if (guest.email) {
          attendeesMap.set(guest.email, guest);
        } else {
          // Unique key for text-only names so they aren't collapsed
          attendeesMap.set(`no_email_${guest.name}_${Date.now()}`, guest);
        }
      });

      const attendees = Array.from(attendeesMap.values());

      const uniqueNotificationEmails = Array.from(new Set([
        ...selectedRecipients.map(e => e.trim().toLowerCase()),
        ...validEmailsForNotification
      ]));

      const submissionData = {
        ...formData,
        attendees,
      };

      console.log("📝 Submitting event:", {
        isEditing,
        eventId: initialEvent?.id,
        submissionData,
      });

      const result = isEditing
        ? await CalendarEventService.updateEvent(
            initialEvent.id!,
            submissionData as CalendarEvent,
          )
        : await CalendarEventService.createEvent(submissionData as CalendarEvent);

      // Handle Broadcast Notification
      if (result.success && result.data && notificationType !== "NONE") {
        await CalendarEventService.broadcastEvent(
          result.data.id,
          {
            title: formData.title || "",
            description: formData.description,
            start_time: formData.start_time || "",
            start_date: formData.start_date,
            creator_id: String(result.data.created_by || ""),
          },
          {
            type: notificationType === "ALL" ? "ALL" : "CUSTOM",
            recipients:
              notificationType === "CUSTOM" ? uniqueNotificationEmails : undefined,
          },
        );

        toast({
          title: "Đã gửi thông báo",
          description:
            notificationType === "ALL"
              ? "Đang gửi thông báo cho toàn bộ nhân viên"
              : `Đang gửi thông báo cho ${uniqueNotificationEmails.length} người nhận`,
        });
      }

      if (result.success) {
        onEventCreated(result.data!);
        onOpenChange(false);
        toast({
          title: "Thành công",
          description: isEditing
            ? "Sự kiện đã được cập nhật"
            : "Sự kiện đã được tạo",
        });
      } else {
        toast({
          title: "Lỗi",
          description:
            result.error ||
            (isEditing
              ? "Không thể cập nhật sự kiện"
              : "Không thể tạo sự kiện"),
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Error creating event:", error);
      toast({
        title: "Lỗi",
        description: "Đã xảy ra lỗi khi tạo sự kiện",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          data-size="large"
          className="max-w-[850px] w-full h-[680px] max-h-[90vh] !overflow-hidden !flex !flex-col p-6"
        >
          <DialogHeader className="pb-2 border-b flex-shrink-0">
            <DialogTitle>
              {initialEvent?.id ? "Sửa sự kiện" : "Tạo sự kiện mới"}
            </DialogTitle>
            <DialogDescription>
              Tạo sự kiện trong lịch công ty.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="flex-1 flex flex-col overflow-hidden min-h-0">
            <div className="flex-1 overflow-y-auto py-4 pr-2 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6 items-start">
                {/* Cột 1: Thông tin cơ bản & Thời gian */}
                <div className="space-y-4">
                  {/* Title */}
                  <div className="space-y-2">
                    <Label htmlFor="title">
                      Tiêu đề <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="title"
                      value={formData.title}
                      onChange={(e) =>
                        setFormData({ ...formData, title: e.target.value })
                      }
                      placeholder="Ví dụ: Họp team, Phỏng vấn ứng viên..."
                      required
                    />
                  </div>

                  {/* Event Type */}
                  <div className="space-y-2">
                    <Label htmlFor="event_type">
                      Loại sự kiện <span className="text-red-500">*</span>
                    </Label>
                    <Select
                      value={formData.event_type}
                      onValueChange={(value) =>
                        setFormData({ ...formData, event_type: value })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Chọn loại sự kiện" />
                      </SelectTrigger>
                      <SelectContent>
                        {eventTypes.map((type) => (
                          <SelectItem key={type.id || type.code} value={type.code}>
                            <div className="flex items-center gap-2">
                              {getEventIcon(type.icon)}
                              <span>{type.name}</span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Date and Time */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label htmlFor="start_date" className="text-xs">Ngày bắt đầu</Label>
                      <Input
                        id="start_date"
                        type="date"
                        value={formData.start_date}
                        onChange={(e) =>
                          setFormData({ ...formData, start_date: e.target.value })
                        }
                        required
                        className="text-xs h-9"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="start_time" className="text-xs">Giờ bắt đầu</Label>
                      <Input
                        id="start_time"
                        type="time"
                        value={formData.start_time}
                        onChange={(e) =>
                          setFormData({ ...formData, start_time: e.target.value })
                        }
                        disabled={formData.all_day}
                        className="text-xs h-9"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="end_date" className="text-xs">Ngày kết thúc</Label>
                      <Input
                        id="end_date"
                        type="date"
                        value={formData.end_date}
                        onChange={(e) =>
                          setFormData({ ...formData, end_date: e.target.value })
                        }
                        min={formData.start_date}
                        required
                        className="text-xs h-9"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="end_time" className="text-xs">Giờ kết thúc</Label>
                      <Input
                        id="end_time"
                        type="time"
                        value={formData.end_time}
                        onChange={(e) =>
                          setFormData({ ...formData, end_time: e.target.value })
                        }
                        disabled={formData.all_day}
                        className="text-xs h-9"
                      />
                    </div>
                  </div>

                  {/* All Day */}
                  <div className="flex items-center space-x-2 pt-2">
                    <Switch
                      id="all_day"
                      checked={formData.all_day}
                      onCheckedChange={(checked) =>
                        setFormData({ ...formData, all_day: checked })
                      }
                    />
                    <Label htmlFor="all_day" className="cursor-pointer">Cả ngày</Label>
                  </div>
                </div>

                {/* Cột 2: Địa điểm, Phòng họp & Mô tả */}
                <div className="space-y-4">
                  {/* Location */}
                  <div className="space-y-2">
                    <Label htmlFor="location">Địa điểm</Label>
                    <Input
                      id="location"
                      value={formData.location}
                      onChange={(e) =>
                        setFormData({ ...formData, location: e.target.value })
                      }
                      placeholder="Ví dụ: Phòng họp A, Zoom, v.v..."
                    />
                  </div>

                  {/* Meeting Room */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="meeting_room">Phòng họp</Label>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveRoomTab("list");
                          setEditingRoomId(null);
                          setNewRoomData({ name: "", capacity: 10, location: "" });
                          setIsAddRoomOpen(true);
                        }}
                        className="text-[11px] text-primary hover:underline font-medium flex items-center gap-0.5"
                      >
                        <Plus className="w-3.5 h-3.5" /> Quản lý phòng họp
                      </button>
                    </div>
                    <Select
                      value={formData.meeting_room_id || "none"}
                      onValueChange={(value) =>
                        setFormData({
                          ...formData,
                          meeting_room_id: value === "none" ? undefined : value,
                        })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Không sử dụng phòng họp" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Không sử dụng phòng họp</SelectItem>
                        {meetingRooms.map((room) => (
                          <SelectItem key={room.id} value={room.id}>
                            {room.name} (Sức chứa: {room.capacity})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Meeting Link */}
                  <div className="space-y-2">
                    <Label htmlFor="meeting_link">
                      Link meeting (Zoom, Meet, etc.)
                    </Label>
                    <Input
                      id="meeting_link"
                      value={formData.meeting_link}
                      onChange={(e) =>
                        setFormData({ ...formData, meeting_link: e.target.value })
                      }
                      placeholder="https://zoom.us/j/..."
                      type="url"
                    />
                  </div>

                  {/* Description */}
                  <div className="space-y-2">
                    <Label htmlFor="description">Mô tả</Label>
                    <RichTextEditor
                      content={formData.description || ""}
                      onChange={(html) =>
                        setFormData({ ...formData, description: html })
                      }
                      minHeight="120px"
                    />
                  </div>
                </div>
              </div>

            {/* Attendees Selection */}
            <div className="space-y-3 border rounded-md p-4 bg-muted/10">
              <div className="flex items-center space-x-2">
                <Users className="h-4 w-4 text-muted-foreground" />
                <Label className="font-medium">Người tham gia</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsEmployeeDialogOpen(true)}
                  className="flex items-center space-x-2 h-8"
                >
                  <Users className="h-3.5 w-3.5 mr-1" />
                  <span>
                    {selectedRecipients.length > 0
                      ? `Đã chọn ${selectedRecipients.length} người`
                      : "Chọn nhân viên tham gia"}
                  </span>
                </Button>
                {selectedRecipients.length > 0 && (
                  <div className="flex items-center text-green-600 text-sm">
                    <Check className="h-4 w-4 mr-1" />
                    <span>Đã chọn</span>
                  </div>
                )}
              </div>
              {selectedRecipients.length > 0 && (
                <p className="mt-1 text-xs text-muted-foreground break-all line-clamp-2">
                  {selectedRecipients.join(", ")}
                </p>
              )}

              {/* External Guests */}
              <div className="space-y-1.5 pt-2 border-t border-slate-200/40">
                <Label htmlFor="external_guests" className="text-xs font-semibold text-muted-foreground">
                  Khách mời ngoài (Nhập các email bên ngoài, phân cách bằng dấu phẩy)
                </Label>
                <Input
                  id="external_guests"
                  value={externalGuests}
                  onChange={(e) => setExternalGuests(e.target.value)}
                  placeholder="vi-du@gmail.com, khach-hang@domain.com"
                  className="text-xs h-8 bg-background"
                />
              </div>
            </div>

            {/* Notification Options */}
            <div className="space-y-3 border rounded-md p-4 bg-muted/20">
              <div className="flex items-center space-x-2">
                <Bell className="h-4 w-4 text-muted-foreground" />
                <Label className="font-medium">Thông báo & Mời tham gia</Label>
              </div>

              <RadioGroup
                value={notificationType}
                onValueChange={(val) => setNotificationType(val as any)}
                className="flex flex-col space-y-2"
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="NONE" id="notif-none" />
                  <Label
                    htmlFor="notif-none"
                    className="font-normal cursor-pointer"
                  >
                    Chỉ lưu (Không gửi thông báo)
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="ALL" id="notif-all" />
                  <Label
                    htmlFor="notif-all"
                    className="font-normal cursor-pointer"
                  >
                    Gửi tất cả nhân viên
                    <span className="ml-2 text-xs text-muted-foreground">
                      (Email & Thông báo)
                    </span>
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="CUSTOM" id="notif-custom" />
                  <Label
                    htmlFor="notif-custom"
                    className="font-normal cursor-pointer"
                  >
                    Gửi email mời họp cho người tham gia
                  </Label>
                </div>
              </RadioGroup>
 
              {/* Email Sent Status Indicator for existing events */}
              {initialEvent?.id && (
                <div className="pt-2 border-t border-slate-200 mt-2">
                  {emailsSentStatus === "SENT" && (
                    <p className="text-[11px] text-green-600 font-semibold flex items-center gap-1">
                      ✓ Lịch hẹn này đã gửi email thông báo trước đó.
                    </p>
                  )}
                  {emailsSentStatus === "PENDING" && (
                    <p className="text-[11px] text-amber-600 font-semibold flex items-center gap-1">
                      ⏳ Có email thông báo đang trong hàng đợi gửi.
                    </p>
                  )}
                  {emailsSentStatus === "FAILED" && (
                    <p className="text-[11px] text-red-600 font-semibold flex items-center gap-1">
                      ⚠️ Gửi email trước đó bị lỗi. Bạn nên chọn "Gửi email mời họp" để gửi lại.
                    </p>
                  )}
                  {emailsSentStatus === "NONE" && (
                    <p className="text-[11px] text-slate-500 italic flex items-center gap-1">
                      ℹ️ Sự kiện này chưa từng tạo email thông báo.
                    </p>
                  )}
                </div>
              )}
            </div>

            </div>

            <DialogFooter className="pt-4 border-t flex-shrink-0 mt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={loading}
              >
                Hủy
              </Button>
              <Button type="submit" disabled={loading}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {initialEvent?.id ? "Cập nhật" : "Tạo sự kiện"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <EmployeeSelectionDialog
        open={isEmployeeDialogOpen}
        onOpenChange={setIsEmployeeDialogOpen}
        onSelect={(emails) => setSelectedRecipients(emails)}
        selectedEmails={selectedRecipients}
      />

      {/* Quản lý phòng họp Dialog */}
      <Dialog open={isAddRoomOpen} onOpenChange={setIsAddRoomOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Quản lý phòng họp</DialogTitle>
            <DialogDescription>
              Xem danh sách, thêm mới, sửa hoặc xóa các phòng họp trong hệ thống.
            </DialogDescription>
          </DialogHeader>
          
          <Tabs value={activeRoomTab} onValueChange={(val) => setActiveRoomTab(val as any)} className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="list">Danh sách phòng</TabsTrigger>
              <TabsTrigger value="form">
                {editingRoomId ? "Chỉnh sửa phòng" : "Khai báo phòng mới"}
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="list" className="space-y-4 pt-4">
              <div className="border rounded-md overflow-hidden">
                <div className="max-h-60 overflow-y-auto">
                  {meetingRooms.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground text-sm">
                      Chưa có phòng họp nào được khai báo.
                    </div>
                  ) : (
                    <table className="w-full text-sm text-left">
                      <thead className="bg-muted text-xs font-semibold uppercase text-muted-foreground">
                        <tr>
                          <th className="px-3 py-2 w-[60px] text-center">STT</th>
                          <th className="px-3 py-2">Tên phòng</th>
                          <th className="px-3 py-2 w-[80px] text-center">Sức chứa</th>
                          <th className="px-3 py-2">Vị trí</th>
                          <th className="px-3 py-2 w-[80px] text-center">Thao tác</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {meetingRooms.map((room, idx) => (
                          <tr key={room.id} className="hover:bg-muted/50">
                            <td className="px-3 py-2 text-center text-muted-foreground font-medium">
                              {idx + 1}
                            </td>
                            <td className="px-3 py-2 font-medium">
                              {room.name}
                            </td>
                            <td className="px-3 py-2 text-center">
                              {room.capacity}
                            </td>
                            <td className="px-3 py-2 text-xs text-muted-foreground">
                              {room.location || "-"}
                            </td>
                            <td className="px-3 py-2 text-center">
                              <div className="flex items-center justify-center gap-1">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                                  onClick={() => {
                                    setEditingRoomId(room.id);
                                    setNewRoomData({
                                      name: room.name,
                                      capacity: room.capacity || 10,
                                      location: room.location || "",
                                    });
                                    setActiveRoomTab("form");
                                  }}
                                  title="Chỉnh sửa"
                                >
                                  <Edit className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 text-red-600 hover:text-red-700 hover:bg-red-50"
                                  onClick={() => handleDeleteRoom(room.id)}
                                  title="Xóa"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
              <div className="flex justify-end pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsAddRoomOpen(false)}
                >
                  Đóng
                </Button>
              </div>
            </TabsContent>
            
            <TabsContent value="form" className="pt-4">
              <form onSubmit={handleAddRoom} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="room-name">Tên phòng họp *</Label>
                  <Input
                    id="room-name"
                    value={newRoomData.name}
                    onChange={(e) => setNewRoomData({ ...newRoomData, name: e.target.value })}
                    placeholder="Ví dụ: Phòng họp D, Phòng hội thảo"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="room-capacity">Sức chứa (Người)</Label>
                  <Input
                    id="room-capacity"
                    type="number"
                    min={1}
                    value={newRoomData.capacity}
                    onChange={(e) => setNewRoomData({ ...newRoomData, capacity: parseInt(e.target.value) || 10 })}
                    placeholder="Ví dụ: 10"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="room-location">Vị trí (Tầng / Khu vực)</Label>
                  <Input
                    id="room-location"
                    value={newRoomData.location}
                    onChange={(e) => setNewRoomData({ ...newRoomData, location: e.target.value })}
                    placeholder="Ví dụ: Tầng 2, Khu vực A"
                  />
                </div>
                <DialogFooter className="pt-2">
                  {editingRoomId && (
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => {
                        setEditingRoomId(null);
                        setNewRoomData({ name: "", capacity: 10, location: "" });
                        setActiveRoomTab("list");
                      }}
                    >
                      Hủy sửa
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setEditingRoomId(null);
                      setNewRoomData({ name: "", capacity: 10, location: "" });
                      setActiveRoomTab("list");
                    }}
                    disabled={newRoomLoading}
                  >
                    Quay lại
                  </Button>
                  <Button type="submit" disabled={newRoomLoading}>
                    {newRoomLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {editingRoomId ? "Cập nhật" : "Lưu phòng họp"}
                  </Button>
                </DialogFooter>
              </form>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>
    </>
  );
}
