import { useState, useEffect } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Clock,
  MapPin,
  FileText,
  User,
  Info,
  AlertTriangle,
  Video,
  ExternalLink,
  CalendarPlus,
  Download,
  Users,
  Edit,
  Trash,
  Mail
} from "lucide-react";
import MonthView from "@/components/calendar/MonthView";
import WeekView from "@/components/calendar/WeekView";
import DayView from "@/components/calendar/DayView";
import { CalendarEvent, CalendarEventService } from "@/services/calendarEventService";
import CreateEventDialog from "@/components/calendar/CreateEventDialog";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { getEventTypeStyle } from "@/utils/calendarHelpers";
import { generateGoogleCalendarUrl, generateIcsContent } from "@/utils/calendarUtils";

interface PublicCalendarInfo {
  owner_name: string;
  owner_email: string;
  visibility: "free_busy" | "full_details";
  is_active: boolean;
}

export default function PublicCalendarPage() {
  const { token } = useParams<{ token: string }>();
  const [searchParams] = useSearchParams();
  const eventIdParam = searchParams.get("event_id");
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [info, setInfo] = useState<PublicCalendarInfo | null>(null);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  
  const [view, setView] = useState<"month" | "week" | "day">("month");
  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);

  const [bookingOpen, setBookingOpen] = useState(false);
  const [sendEmail, setSendEmail] = useState(true);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [eventTypes, setEventTypes] = useState<any[]>([]);
  const [meetingRooms, setMeetingRooms] = useState<any[]>([]);
  const [selectedRoomId, setSelectedRoomId] = useState<string>("none");
  const [bookingForm, setBookingForm] = useState({
    guestName: "",
    guestEmail: "",
    title: "",
    date: new Date().toISOString().split("T")[0],
    startTime: "09:00",
    endTime: "10:00",
    location: "Trực tuyến",
    description: "",
    eventType: "meeting",
    additionalEmails: "",
  });

  const [currentUser, setCurrentUser] = useState<any>(null);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);

  // OTP Verification & Public Editing State
  const [otpDialogOpen, setOtpDialogOpen] = useState(false);
  const [otpEmail, setOtpEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpLoading, setOtpLoading] = useState(false);
  const [otpActionType, setOtpActionType] = useState<"edit" | "delete" | null>(null);
  const [isEditingPublic, setIsEditingPublic] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      setCurrentUser(user);
      if (user) {
        try {
          const { data } = await supabase
            .from("profiles")
            .select("role_code, role")
            .eq("id", user.id)
            .maybeSingle();
          setUserProfile(data);
        } catch (err) {
          console.error("Error fetching user profile:", err);
        }
      }
    });
  }, []);

  const isOwner = currentUser && info && currentUser.email === info.owner_email;

  // Permissions helper to check if logged-in user can modify selected event
  const getCanModifyEvent = (event: CalendarEvent | null) => {
    if (!currentUser || !event) return false;
    
    // 1. Calendar Owner
    if (isOwner) return true;
    
    // 2. Creator or Organizer of the event
    if (
      currentUser.id === event.created_by ||
      currentUser.id === event.organizer_id ||
      currentUser.email === event.organizer_email
    ) {
      return true;
    }
    
    // 3. Admin / Super Admin
    if (userProfile && (
      userProfile.role_code === "admin" ||
      userProfile.role_code === "super_admin" ||
      userProfile.role?.toUpperCase() === "ADMIN"
    )) {
      return true;
    }
    
    return false;
  };

  // Load calendar info and events
  useEffect(() => {
    if (!token) return;

    const fetchCalendarInfo = async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase.rpc("get_public_calendar_info", {
          p_token: token,
        });

        if (error) throw error;

        if (data && data.length > 0) {
          setInfo(data[0] as PublicCalendarInfo);
        } else {
          setInfo(null);
        }

        // Load dynamic event types
        supabase
          .from("calendar_event_types")
          .select("*")
          .order("name", { ascending: true })
          .then(({ data: typesData }) => {
            if (typesData) {
              setEventTypes(typesData);
              // Auto-set first event type code if bookingForm type is not set
              if (typesData.length > 0) {
                setBookingForm((prev) => ({ ...prev, eventType: typesData[0].code }));
              }
            }
          });

        // Load dynamic meeting rooms
        supabase
          .from("meeting_rooms")
          .select("*")
          .eq("is_available", true)
          .order("name", { ascending: true })
          .then(({ data: roomsData }) => {
            if (roomsData) setMeetingRooms(roomsData);
          });
      } catch (err) {
        console.error("Error loading public calendar info:", err);
        toast({
          title: "Lỗi",
          description: "Không thể tải thông tin lịch chia sẻ công khai.",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    fetchCalendarInfo();
  }, [token, toast]);

  // Auto-open specific event if event_id parameter is present
  useEffect(() => {
    if (!token || !info || !eventIdParam) return;

    const fetchSingleEvent = async () => {
      try {
        const { data, error } = await supabase.rpc("get_public_event_by_id", {
          p_token: token,
          p_event_id: eventIdParam,
        });

        if (error) throw error;

        if (data && data.length > 0) {
          const ev = data[0];
          const mappedEvent: CalendarEvent = {
            id: ev.id,
            title: ev.title,
            description: ev.description,
            start_date: ev.start_date,
            start_time: ev.start_time,
            end_date: ev.end_date,
            end_time: ev.end_time,
            all_day: ev.all_day,
            location: ev.location,
            meeting_link: ev.meeting_link,
            organizer_name: ev.organizer_name,
            organizer_email: ev.organizer_email,
            attendees: ev.attendees,
            status: ev.status,
            event_type: ev.event_type || "meeting",
          };

          setSelectedEvent(mappedEvent);
          if (mappedEvent.start_date) {
            const [year, month, day] = mappedEvent.start_date.split("-").map(Number);
            setCurrentDate(new Date(year, month - 1, day));
          }
        } else {
          toast({
            title: "Không tìm thấy sự kiện",
            description: "Sự kiện này không tồn tại hoặc đã bị hủy.",
            variant: "destructive",
          });
        }
      } catch (err) {
        console.error("Error loading single shared event:", err);
      }
    };

    fetchSingleEvent();
  }, [token, info, eventIdParam, toast]);

  const formatDateLocal = (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const getDateRangeForView = (): { start_date: string; end_date: string } => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const date = currentDate.getDate();

    if (view === "month") {
      const firstDay = new Date(year, month, 1);
      const lastDay = new Date(year, month + 1, 0);
      return {
        start_date: formatDateLocal(firstDay),
        end_date: formatDateLocal(lastDay),
      };
    } else if (view === "week") {
      const firstDay = new Date(currentDate);
      firstDay.setDate(date - currentDate.getDay() + 1);
      const lastDay = new Date(firstDay);
      lastDay.setDate(firstDay.getDate() + 6);
      return {
        start_date: formatDateLocal(firstDay),
        end_date: formatDateLocal(lastDay),
      };
    } else {
      const dayStr = formatDateLocal(currentDate);
      return {
        start_date: dayStr,
        end_date: dayStr,
      };
    }
  };

  const fetchEvents = async () => {
    if (!token || !info) return;
    const { start_date, end_date } = getDateRangeForView();
    try {
      const { data, error } = await supabase.rpc("get_public_calendar_events", {
        p_token: token,
        p_start_date: start_date,
        p_end_date: end_date,
      });

      if (error) throw error;

      const mappedEvents: CalendarEvent[] = (data || []).map((ev: any) => ({
        id: ev.id,
        title: ev.title,
        description: ev.description,
        start_date: ev.start_date,
        start_time: ev.start_time,
        end_date: ev.end_date,
        end_time: ev.end_time,
        all_day: ev.all_day,
        location: ev.location,
        meeting_link: ev.meeting_link,
        organizer_name: ev.organizer_name,
        organizer_email: ev.organizer_email,
        attendees: ev.attendees,
        status: ev.status,
        event_type: ev.event_type || "meeting",
      }));

      setEvents(mappedEvents);
    } catch (err) {
      console.error("Error loading public events:", err);
    }
  };

  // Load events when date or view changes
  useEffect(() => {
    fetchEvents();
  }, [token, info, view, currentDate]);

  const handlePrev = () => {
    const newDate = new Date(currentDate);
    if (view === "month") {
      newDate.setMonth(newDate.getMonth() - 1);
    } else if (view === "week") {
      newDate.setDate(newDate.getDate() - 7);
    } else if (view === "day") {
      newDate.setDate(newDate.getDate() - 1);
    }
    setCurrentDate(newDate);
  };

  const handleNext = () => {
    const newDate = new Date(currentDate);
    if (view === "month") {
      newDate.setMonth(newDate.getMonth() + 1);
    } else if (view === "week") {
      newDate.setDate(newDate.getDate() + 7);
    } else if (view === "day") {
      newDate.setDate(newDate.getDate() + 1);
    }
    setCurrentDate(newDate);
  };

  const handleToday = () => {
    setCurrentDate(new Date());
  };

  const handleBookingClick = () => {
    if (isOwner) {
      setEditingEvent(null);
      setCreateDialogOpen(true);
    } else {
      setBookingOpen(true);
    }
  };

  const handleEventClick = (event: CalendarEvent) => {
    setSelectedEvent(event);
  };

  const handleEditClick = (event: CalendarEvent) => {
    if (getCanModifyEvent(event)) {
      setEditingEvent(event);
      setCreateDialogOpen(true);
      setSelectedEvent(null);
    } else {
      setOtpActionType("edit");
      setOtpEmail("");
      setOtpCode("");
      setOtpSent(false);
      setOtpDialogOpen(true);
    }
  };

  const handleDeleteClick = async (event: CalendarEvent) => {
    if (getCanModifyEvent(event)) {
      if (confirm("Bạn có chắc chắn muốn xóa sự kiện này?")) {
        const res = await CalendarEventService.deleteEvent(event.id!);
        if (res.success) {
          toast({
            title: "Thành công",
            description: "Sự kiện đã được xóa",
          });
          setSelectedEvent(null);
          fetchEvents();
        } else {
          toast({
            title: "Lỗi",
            description: res.error || "Không thể xóa sự kiện",
            variant: "destructive",
          });
        }
      }
    } else {
      setOtpActionType("delete");
      setOtpEmail("");
      setOtpCode("");
      setOtpSent(false);
      setOtpDialogOpen(true);
    }
  };

  const handleSendOtp = async () => {
    if (!otpEmail) {
      toast({
        title: "Lỗi",
        description: "Vui lòng nhập email",
        variant: "destructive",
      });
      return;
    }
    setOtpLoading(true);
    try {
      const { data, error } = await supabase.rpc("request_event_otp", {
        p_event_id: selectedEvent?.id,
        p_email: otpEmail.trim(),
      });
      if (error) throw error;
      const res = data as any;
      if (res.success) {
        setOtpSent(true);
        toast({
          title: "Thành công",
          description: res.message,
        });
      } else {
        toast({
          title: "Lỗi",
          description: res.message,
          variant: "destructive",
        });
      }
    } catch (err: any) {
      console.error("Error sending OTP:", err);
      toast({
        title: "Lỗi",
        description: err.message || "Không thể gửi OTP",
        variant: "destructive",
      });
    } finally {
      setOtpLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!otpCode || otpCode.length !== 6) {
      toast({
        title: "Lỗi",
        description: "Vui lòng nhập mã OTP 6 chữ số",
        variant: "destructive",
      });
      return;
    }
    setOtpLoading(true);
    try {
      if (otpActionType === "delete") {
        const { data, error } = await supabase.rpc("delete_public_booking_event", {
          p_event_id: selectedEvent?.id,
          p_email: otpEmail.trim(),
          p_otp: otpCode.trim(),
        });
        if (error) throw error;
        const res = data as any;
        if (res.success) {
          toast({
            title: "Thành công",
            description: res.message,
          });
          setOtpDialogOpen(false);
          setSelectedEvent(null);
          fetchEvents();
        } else {
          toast({
            title: "Lỗi",
            description: res.message,
            variant: "destructive",
          });
        }
      } else if (otpActionType === "edit") {
        const { data, error } = await supabase.rpc("verify_event_otp", {
          p_event_id: selectedEvent?.id,
          p_email: otpEmail.trim(),
          p_otp: otpCode.trim(),
        });
        if (error) throw error;
        const res = data as any;
        if (res.success) {
          let guestName = "";
          if (selectedEvent?.attendees) {
            try {
              let parsed: any[] = [];
              if (typeof selectedEvent.attendees === "string") {
                parsed = JSON.parse(selectedEvent.attendees);
              } else if (Array.isArray(selectedEvent.attendees)) {
                parsed = selectedEvent.attendees;
              }
              const found = parsed.find(p => p.email === otpEmail.trim());
              guestName = found?.name || found?.full_name || "";
            } catch (e) {
              console.error(e);
            }
          }
          
          setBookingForm({
            guestName: guestName || "Khách lịch hẹn",
            guestEmail: otpEmail.trim(),
            title: selectedEvent?.title || "",
            description: selectedEvent?.description || "",
            date: selectedEvent?.start_date || "",
            startTime: selectedEvent?.start_time ? selectedEvent.start_time.substring(0, 5) : "09:00",
            endTime: selectedEvent?.end_time ? selectedEvent.end_time.substring(0, 5) : "10:00",
            location: selectedEvent?.location || "",
            eventType: selectedEvent?.event_type || "meeting",
            additionalEmails: "",
          });
          setIsEditingPublic(true);
          setOtpDialogOpen(false);
          setBookingOpen(true);
        } else {
          toast({
            title: "Lỗi",
            description: res.message,
            variant: "destructive",
          });
        }
      }
    } catch (err: any) {
      console.error("Error verifying OTP:", err);
      toast({
        title: "Lỗi",
        description: err.message || "Xác thực thất bại",
        variant: "destructive",
      });
    } finally {
      setOtpLoading(false);
    }
  };

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingForm.guestName || !bookingForm.guestEmail || !bookingForm.title || !bookingForm.date) {
      toast({
        title: "Lỗi",
        description: "Vui lòng điền đầy đủ các thông tin bắt buộc (*)",
        variant: "destructive",
      });
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(bookingForm.guestEmail)) {
      toast({
        title: "Lỗi",
        description: "Email không đúng định dạng",
        variant: "destructive",
      });
      return;
    }

    setBookingLoading(true);
    if (isEditingPublic) {
      try {
        const formattedStartTime = bookingForm.startTime.includes(":") && bookingForm.startTime.split(":").length === 2 
          ? `${bookingForm.startTime}:00` 
          : bookingForm.startTime;
        const formattedEndTime = bookingForm.endTime.includes(":") && bookingForm.endTime.split(":").length === 2 
          ? `${bookingForm.endTime}:00` 
          : bookingForm.endTime;

        const { data, error } = await supabase.rpc("update_public_booking_event", {
          p_event_id: selectedEvent?.id,
          p_email: bookingForm.guestEmail,
          p_otp: otpCode,
          p_title: bookingForm.title,
          p_description: bookingForm.description,
          p_start_date: bookingForm.date,
          p_start_time: formattedStartTime,
          p_end_date: bookingForm.date,
          p_end_time: formattedEndTime,
          p_location: bookingForm.location,
        });

        if (error) throw error;
        const res = data as any;
        if (res.success) {
          toast({ title: "Thành công", description: res.message });
          setBookingOpen(false);
          setSelectedEvent(null);
          setIsEditingPublic(false);
          fetchEvents();
        } else {
          toast({ title: "Lỗi", description: res.message, variant: "destructive" });
        }
      } catch (err: any) {
        console.error("Error updating public event:", err);
        toast({ title: "Lỗi", description: err.message || "Cập nhật thất bại", variant: "destructive" });
      } finally {
        setBookingLoading(false);
      }
      return;
    }

    try {
      const formattedStartTime = bookingForm.startTime.includes(":") && bookingForm.startTime.split(":").length === 2 
        ? `${bookingForm.startTime}:00` 
        : bookingForm.startTime;
      const formattedEndTime = bookingForm.endTime.includes(":") && bookingForm.endTime.split(":").length === 2 
        ? `${bookingForm.endTime}:00` 
        : bookingForm.endTime;

      const additionalEmailsArray = bookingForm.additionalEmails
        ? bookingForm.additionalEmails
            .split(",")
            .map((email) => email.trim())
            .filter((email) => emailRegex.test(email))
            .map((email) => ({
              email,
              name: email.split("@")[0],
              role: "guest",
              status: "pending",
            }))
        : [];

      const { data, error } = await supabase.rpc("create_public_booking_event", {
        p_token: token,
        p_title: bookingForm.title,
        p_description: bookingForm.description,
        p_start_date: bookingForm.date,
        p_start_time: formattedStartTime,
        p_end_date: bookingForm.date,
        p_end_time: formattedEndTime,
        p_attendee_name: bookingForm.guestName,
        p_attendee_email: bookingForm.guestEmail,
        p_location: bookingForm.location,
        p_event_type: bookingForm.eventType,
        p_additional_attendees: additionalEmailsArray,
        p_send_email: sendEmail,
        p_meeting_room_id: selectedRoomId === "none" ? null : selectedRoomId,
      });

      if (error) throw error;

      const res = data as any;
      if (res && res.success) {
        // Trigger immediate email dispatch in the background
        if (res.event_id && sendEmail) {
          fetch("/api/send-event-emails", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ eventId: res.event_id }),
          })
            .then((r) => r.json())
            .then((d) => console.log("Immediate email dispatch result:", d))
            .catch((e) => console.error("Immediate email dispatch failed:", e));
        }

        toast({
          title: "Thành công 🎉",
          description: sendEmail 
            ? "Đặt lịch hẹn thành công! Email xác nhận đã được gửi đi."
            : "Đặt lịch hẹn thành công!",
        });
        setBookingOpen(false);
        setSelectedRoomId("none");
        setBookingForm({
          guestName: "",
          guestEmail: "",
          title: "",
          date: new Date().toISOString().split("T")[0],
          startTime: "09:00",
          endTime: "10:00",
          location: "Trực tuyến",
          description: "",
          eventType: "meeting",
          additionalEmails: "",
        });
        // Reload events
        fetchEvents();
      } else {
        toast({
          title: "Lỗi",
          description: res?.error || "Không thể đặt lịch hẹn",
          variant: "destructive",
        });
      }
    } catch (err: any) {
      console.error("Booking error:", err);
      toast({
        title: "Lỗi",
        description: err.message || "Đã xảy ra lỗi kết nối cơ sở dữ liệu.",
        variant: "destructive",
      });
    } finally {
      setBookingLoading(false);
    }
  };

  const sanitizeTime = (timeStr?: string): string => {
    if (!timeStr) return "09:00";
    const parts = timeStr.split(":");
    if (parts.length >= 2) {
      return `${parts[0]}:${parts[1]}`;
    }
    return timeStr;
  };

  const getEventDurationMinutes = (event: CalendarEvent): number => {
    if (!event.start_date || !event.end_date) return 60;
    const startIso = `${event.start_date}T${event.start_time || "00:00:00"}`;
    const endIso = `${event.end_date}T${event.end_time || "00:00:00"}`;
    const start = new Date(startIso);
    const end = new Date(endIso);
    const diffMs = end.getTime() - start.getTime();
    if (isNaN(diffMs) || diffMs <= 0) return 60;
    return Math.round(diffMs / (60 * 1000));
  };

  const handleDownloadIcs = (event: CalendarEvent) => {
    const duration = getEventDurationMinutes(event);
    let parsedAttendees: Array<{ name?: string; email: string }> = [];
    if (event.attendees) {
      try {
        if (typeof event.attendees === "string") {
          parsedAttendees = JSON.parse(event.attendees);
        } else if (Array.isArray(event.attendees)) {
          parsedAttendees = event.attendees.map((att: any) => ({
            name: att.name || att.full_name,
            email: att.email
          }));
        }
      } catch (err) {
        console.error("Failed to parse attendees for ICS:", err);
      }
    }

    const icsContent = generateIcsContent({
      title: event.title,
      description: event.description || "",
      startDate: event.start_date,
      startTime: sanitizeTime(event.start_time),
      durationMinutes: duration,
      location: event.location || "",
      attendees: parsedAttendees
    });

    if (!icsContent) return;

    const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
    const link = document.createElement("a");
    link.href = window.URL.createObjectURL(blob);
    link.setAttribute("download", `${event.title.replace(/\s+/g, "_")}.ics`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getGoogleCalendarLink = (event: CalendarEvent) => {
    const duration = getEventDurationMinutes(event);
    let attendeeEmails: string[] = [];
    if (event.attendees) {
      try {
        if (typeof event.attendees === "string") {
          attendeeEmails = JSON.parse(event.attendees).map((a: any) => a.email);
        } else if (Array.isArray(event.attendees)) {
          attendeeEmails = event.attendees.map((a: any) => a.email);
        }
      } catch (err) {
        console.error("Failed to parse attendees for Google Calendar:", err);
      }
    }

    return generateGoogleCalendarUrl({
      title: event.title,
      description: event.description || "",
      startDate: event.start_date,
      startTime: sanitizeTime(event.start_time),
      durationMinutes: duration,
      location: event.location || "",
      attendeeEmails
    });
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    const weekdays = ["Chủ nhật", "Thứ hai", "Thứ ba", "Thứ tư", "Thứ năm", "Thứ sáu", "Thứ bảy"];
    const weekday = weekdays[d.getDay()];
    return `${weekday}, ${day}/${month}/${year}`;
  };

  const formatTime = (timeStr?: string) => {
    if (!timeStr) return "";
    const parts = timeStr.split(":");
    if (parts.length >= 2) {
      return `${parts[0]}:${parts[1]}`;
    }
    return timeStr;
  };

  const formatHeaderDate = () => {
    const year = currentDate.getFullYear();
    const months = [
      "Tháng 1", "Tháng 2", "Tháng 3", "Tháng 4", "Tháng 5", "Tháng 6",
      "Tháng 7", "Tháng 8", "Tháng 9", "Tháng 10", "Tháng 11", "Tháng 12"
    ];
    
    if (view === "month") {
      return `${months[currentDate.getMonth()]}, ${year}`;
    } else if (view === "week") {
      const firstDay = new Date(currentDate);
      firstDay.setDate(currentDate.getDate() - currentDate.getDay() + 1);
      const lastDay = new Date(firstDay);
      lastDay.setDate(firstDay.getDate() + 6);
      return `${firstDay.getDate()}/${firstDay.getMonth() + 1} - ${lastDay.getDate()}/${lastDay.getMonth() + 1}, ${year}`;
    } else {
      return `Ngày ${currentDate.getDate()} ${months[currentDate.getMonth()]} năm ${year}`;
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary"></div>
        <p className="mt-4 text-sm text-slate-500 font-medium">Đang tải lịch chia sẻ...</p>
      </div>
    );
  }

  if (!info) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50 p-4">
        <Card className="max-w-md w-full border border-slate-200 shadow-sm">
          <CardHeader className="text-center">
            <div className="w-12 h-12 bg-destructive/10 rounded-full flex items-center justify-center mx-auto text-destructive mb-3">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <CardTitle className="text-xl font-bold text-slate-900">Liên kết không hợp lệ</CardTitle>
            <CardDescription className="mt-2 text-slate-500">
              Đường dẫn chia sẻ lịch công khai này không tồn tại, đã bị vô hiệu hóa hoặc đã hết hạn. Vui lòng liên hệ với người sở hữu để nhận đường liên kết mới.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Header Navigation */}
      <header className="bg-white border-b border-slate-200/80 px-6 py-4 flex items-center justify-between sticky top-0 z-10 shadow-xs">
        <div className="flex items-center gap-3">
          <img src="/logo-ktt-wide.png" alt="Logo KTT" className="h-9 object-contain" />
          <div className="h-6 w-px bg-slate-200 hidden sm:block"></div>
          <div className="hidden sm:block">
            <h1 className="text-sm font-semibold text-slate-800">
              Lịch làm việc của {info.owner_name}
            </h1>
            <p className="text-xs text-slate-500">{info.owner_email}</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {info.visibility === "free_busy" ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-600 border border-slate-200">
              <Info className="w-3.5 h-3.5" />
              Chỉ hiển thị Bận/Rảnh
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
              <Info className="w-3.5 h-3.5" />
              Hiển thị chi tiết
            </span>
          )}
          
          <Button
            onClick={handleBookingClick}
            size="sm"
            className="h-8 text-xs font-semibold px-3 flex items-center gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90 shadow-xs"
          >
            <CalendarPlus className="w-4 h-4" />
            {isOwner ? "Tạo sự kiện" : "Đặt lịch hẹn"}
          </Button>
        </div>
      </header>

      {/* Main Calendar View Area */}
      <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto flex flex-col gap-4">
        {/* Calendar toolbar */}
        <div className="bg-white p-4 border border-slate-200 rounded-xl shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex items-center border border-slate-200 rounded-lg p-0.5 bg-slate-50/50">
              <Button
                variant="ghost"
                size="icon"
                onClick={handlePrev}
                className="h-8 w-8 text-slate-600"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleToday}
                className="h-8 px-3 text-slate-700 font-medium text-xs"
              >
                Hôm nay
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={handleNext}
                className="h-8 w-8 text-slate-600"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
            <h2 className="text-base font-bold text-slate-800">
              {formatHeaderDate()}
            </h2>
          </div>

          <Tabs
            value={view}
            onValueChange={(val: any) => setView(val)}
            className="w-full sm:w-auto"
          >
            <TabsList className="grid grid-cols-3 h-9 p-0.5 bg-slate-100/80 border border-slate-200/50">
              <TabsTrigger value="month" className="text-xs h-8">Tháng</TabsTrigger>
              <TabsTrigger value="week" className="text-xs h-8">Tuần</TabsTrigger>
              <TabsTrigger value="day" className="text-xs h-8">Ngày</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {/* Dynamic View Component */}
        <Card className="border border-slate-200/85 overflow-hidden shadow-xs flex-1 bg-white">
          <CardContent className="p-4 sm:p-6">
            {view === "month" && (
              <MonthView
                currentDate={currentDate}
                events={events}
                onEventClick={handleEventClick}
                onDateClick={(date) => {
                  setCurrentDate(date);
                  setView("day");
                }}
              />
            )}
            {view === "week" && (
              <WeekView
                currentDate={currentDate}
                events={events}
                onEventClick={handleEventClick}
                onDateClick={(date) => {
                  setCurrentDate(date);
                  setView("day");
                }}
              />
            )}
            {view === "day" && (
              <DayView
                currentDate={currentDate}
                events={events}
                onEventClick={handleEventClick}
              />
            )}
          </CardContent>
        </Card>
      </main>

      {/* Read-only Event Details Dialog */}
      <Dialog open={!!selectedEvent} onOpenChange={(open) => !open && setSelectedEvent(null)}>
        {selectedEvent && (
          <DialogContent data-size="large" data-padding="none" className="max-w-3xl p-0 overflow-hidden">
            <DialogHeader className="border-b border-slate-100 pb-4 bg-slate-50/50 px-6 py-5">
              <div className="flex items-start justify-between">
                <div className="flex-1 space-y-1.5">
                  <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider eyebrow">
                    Chi tiết sự kiện
                  </div>
                  <DialogTitle className="text-xl font-bold font-display text-slate-900 tracking-tight">
                    {selectedEvent.title}
                  </DialogTitle>
                  <div className="flex items-center gap-2 pt-1">
                    {(() => {
                      const typeStyle = getEventTypeStyle(selectedEvent.event_type);
                      return (
                        <Badge
                          variant="outline"
                          className="text-[10px] shrink-0 font-medium px-2 py-0.5 border flex items-center gap-1 w-fit rounded-full bg-slate-50/50"
                          style={{
                            backgroundColor: `${typeStyle.color}12`,
                            color: typeStyle.color,
                            borderColor: `${typeStyle.color}25`,
                          }}
                        >
                          <span>{typeStyle.emoji}</span>
                          <span>{typeStyle.name}</span>
                        </Badge>
                      );
                    })()}
                    {selectedEvent.all_day && (
                      <Badge variant="outline" className="text-[10px] rounded-full px-2 py-0.5 border-slate-200 bg-slate-50 text-slate-600">
                        Cả ngày
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            </DialogHeader>

            <div className="space-y-5 px-6 py-4">
              {/* Description */}
              {info.visibility === "full_details" && selectedEvent.description && (
                <div className="space-y-1.5">
                  <h4 className="font-bold text-[11px] text-slate-700 uppercase tracking-wider">
                    Mô tả cuộc gặp
                  </h4>
                  <p className="text-slate-600 text-xs leading-relaxed bg-slate-50/60 p-4 rounded-xl border border-slate-200/60 font-normal whitespace-pre-wrap">
                    {selectedEvent.description}
                  </p>
                </div>
              )}

              {/* Date & Location Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Date */}
                <div className="space-y-2">
                  <h4 className="font-bold flex items-center gap-1.5 text-[11px] text-slate-700 uppercase tracking-wider">
                    <CalendarIcon className="w-3.5 h-3.5 text-slate-500" />
                    Thời gian
                  </h4>
                  <div className="bg-slate-50/60 border border-slate-200/60 p-4 rounded-xl space-y-3 min-h-[110px] flex flex-col justify-center">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider">Bắt đầu</span>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-700 font-medium">
                          {formatDate(selectedEvent.start_date)}
                        </span>
                        {!selectedEvent.all_day && selectedEvent.start_time && (
                          <span className="font-mono text-[10px] font-semibold bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded num">
                            {formatTime(selectedEvent.start_time)}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider">Kết thúc</span>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-700 font-medium">
                          {selectedEvent.end_date === selectedEvent.start_date
                            ? "Cùng ngày"
                            : formatDate(selectedEvent.end_date)}
                        </span>
                        {!selectedEvent.all_day && selectedEvent.end_time && (
                          <span className="font-mono text-[10px] font-semibold bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded num">
                            {formatTime(selectedEvent.end_time)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Location & Links */}
                <div className="space-y-2">
                  <h4 className="font-bold flex items-center gap-1.5 text-[11px] text-slate-700 uppercase tracking-wider">
                    <MapPin className="w-3.5 h-3.5 text-slate-500" />
                    Địa điểm & Liên kết
                  </h4>
                  <div className="bg-slate-50/60 border border-slate-200/60 p-4 rounded-xl space-y-3 min-h-[110px] flex flex-col justify-center">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider">Địa điểm</span>
                      <span className="text-xs text-slate-700 font-medium truncate">
                        {selectedEvent.location || "—"}
                      </span>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider">Trực tuyến</span>
                      {selectedEvent.meeting_link ? (
                        <a
                          href={selectedEvent.meeting_link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-primary hover:underline font-semibold inline-flex items-center gap-1"
                        >
                          Link meeting
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span className="text-xs text-slate-400 italic">Không có link meeting</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Organizer & Attendees */}
              {info.visibility === "full_details" && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                  {/* Organizer */}
                  {(selectedEvent.organizer_name || selectedEvent.organizer_email) && (
                    <div className="space-y-2">
                      <h4 className="font-bold flex items-center gap-1.5 text-[11px] text-slate-700 uppercase tracking-wider">
                        <User className="w-3.5 h-3.5 text-slate-500" />
                        Người tổ chức
                      </h4>
                      <div className="bg-slate-50/60 border border-slate-200/60 p-4 rounded-xl min-h-[84px] flex flex-col justify-center">
                        <div className="font-semibold text-slate-700 text-xs">{selectedEvent.organizer_name || "Chưa có tên"}</div>
                        <div className="text-[10px] text-slate-400 font-mono mt-1">{selectedEvent.organizer_email}</div>
                      </div>
                    </div>
                  )}

                  {/* Attendees */}
                  {(() => {
                    let parsedAttendees: Array<{ name?: string; email: string }> = [];
                    if (selectedEvent.attendees) {
                      try {
                        if (typeof selectedEvent.attendees === "string") {
                          parsedAttendees = JSON.parse(selectedEvent.attendees);
                        } else if (Array.isArray(selectedEvent.attendees)) {
                          parsedAttendees = selectedEvent.attendees.map((att: any) => ({
                            name: att.name || att.full_name,
                            email: att.email
                          }));
                        }
                      } catch (err) {
                        console.error("Failed to parse attendees:", err);
                      }
                    }

                    if (parsedAttendees.length === 0) return null;

                    return (
                      <div className="space-y-2">
                        <h4 className="font-bold flex items-center gap-1.5 text-[11px] text-slate-700 uppercase tracking-wider">
                          <Users className="w-3.5 h-3.5 text-slate-500" />
                          Người tham gia ({parsedAttendees.length})
                        </h4>
                        <div className="bg-slate-50/60 border border-slate-200/60 p-3 rounded-xl min-h-[84px] max-h-32 overflow-y-auto space-y-1.5">
                          {parsedAttendees.map((att, idx) => (
                            <div key={idx} className="flex items-center gap-2 bg-slate-50/50 border border-slate-100 rounded-lg px-2.5 py-1">
                              <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span className="font-medium text-slate-700 truncate text-[11px]">{att.name || att.email}</span>
                              {att.name && <span className="text-[10px] text-slate-400 font-mono truncate">({att.email})</span>}
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* Free Busy Warning */}
              {info.visibility === "free_busy" && (
                <div className="bg-slate-50 border border-slate-200/50 p-3 rounded-lg flex items-start gap-2.5 text-xs text-slate-500">
                  <Info className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                  <p>
                    Thông tin chi tiết của cuộc họp này (mô tả, người tham gia, địa điểm) được ẩn đi vì người sở hữu lịch đang chia sẻ ở chế độ <strong>Chỉ hiển thị Bận/Rảnh</strong> để bảo mật.
                  </p>
                </div>
              )}
            </div>

            <div className="flex justify-between items-center sm:justify-between w-full border-t border-slate-100 bg-slate-50/50 px-6 py-4 flex-row gap-2">
              <div className="flex gap-2">
                {info.visibility === "full_details" && (
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" size="sm" className="h-8 text-[11px] font-semibold px-3 gap-1 border-slate-200 hover:bg-slate-50 text-slate-700">
                        <CalendarPlus className="w-3.5 h-3.5 text-slate-500" />
                        Thêm vào lịch của tôi
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-48 p-1.5 z-[1100]" align="start">
                      <div className="flex flex-col gap-0.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 justify-start text-[11px] font-medium px-2 py-1.5 text-slate-700 hover:bg-slate-50"
                          asChild
                        >
                          <a
                            href={getGoogleCalendarLink(selectedEvent)}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <ExternalLink className="w-3.5 h-3.5 mr-2 text-slate-400" />
                            Google Calendar
                          </a>
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 justify-start text-[11px] font-medium px-2 py-1.5 text-slate-700 hover:bg-slate-50"
                          onClick={() => handleDownloadIcs(selectedEvent)}
                        >
                          <Download className="w-3.5 h-3.5 mr-2 text-slate-400" />
                          Tải tệp iCal (.ics)
                        </Button>
                      </div>
                    </PopoverContent>
                  </Popover>
                )}
                {(info.visibility === "full_details" || isOwner) && (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEditClick(selectedEvent)}
                      className="h-8 text-[11px] font-semibold px-3 gap-1 border-slate-200 text-slate-700 hover:bg-slate-50"
                    >
                      <Edit className="w-3.5 h-3.5 text-slate-500" />
                      Sửa
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDeleteClick(selectedEvent)}
                      className="h-8 text-[11px] font-semibold px-3 gap-1 border-red-200 text-red-600 hover:bg-red-50/50 hover:text-red-700"
                    >
                      <Trash className="w-3.5 h-3.5" />
                      Xóa
                    </Button>
                  </>
                )}
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedEvent(null)}
                className="h-8 text-[11px] font-semibold px-4 border-slate-200 hover:bg-slate-50 ml-auto"
              >
                Đóng
              </Button>
            </div>
          </DialogContent>
        )}
      </Dialog>

      {/* Public Booking Dialog */}
      <Dialog open={bookingOpen} onOpenChange={(open) => {
        setBookingOpen(open);
        if (!open) {
          setIsEditingPublic(false);
        }
      }}>
        <DialogContent data-size="large" className="max-w-3xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-slate-900">
              {isEditingPublic ? "Cập nhật lịch hẹn của bạn" : `Đặt lịch hẹn với ${info.owner_name}`}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              {isEditingPublic 
                ? "Điền thông tin thay đổi vào các trường dưới đây và bấm cập nhật lịch hẹn."
                : "Vui lòng điền thông tin của bạn và thời gian mong muốn để đăng ký cuộc gặp trực tiếp lên lịch làm việc."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleBookingSubmit} className="space-y-4 py-2">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {isEditingPublic && (
                <div className="col-span-1 md:col-span-2 text-[11px] bg-slate-50 border border-slate-200/60 p-3 rounded-xl text-slate-600 font-semibold mb-2">
                  Đang cập nhật lịch hẹn của bạn: <strong>{bookingForm.guestName}</strong> ({bookingForm.guestEmail})
                </div>
              )}
              {/* Guest Name */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Họ và tên của bạn *</label>
                <input
                  type="text"
                  required
                  disabled={isEditingPublic}
                  placeholder="Ví dụ: Nguyễn Văn A"
                  value={bookingForm.guestName}
                  onChange={(e) => setBookingForm({ ...bookingForm, guestName: e.target.value })}
                  className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-1 text-sm shadow-xs transition-colors placeholder:text-slate-400 focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-primary focus-visible:border-primary disabled:bg-slate-50 disabled:text-slate-500"
                />
              </div>

              {/* Guest Email */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Email của bạn *</label>
                <input
                  type="email"
                  required
                  disabled={isEditingPublic}
                  placeholder="name@company.com"
                  value={bookingForm.guestEmail}
                  onChange={(e) => setBookingForm({ ...bookingForm, guestEmail: e.target.value })}
                  className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-1 text-sm shadow-xs transition-colors placeholder:text-slate-400 focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-primary focus-visible:border-primary disabled:bg-slate-50 disabled:text-slate-500"
                />
              </div>

              {/* Title */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Tiêu đề cuộc gặp *</label>
                <input
                  type="text"
                  required
                  placeholder="Ví dụ: Trao đổi công việc, Phỏng vấn..."
                  value={bookingForm.title}
                  onChange={(e) => setBookingForm({ ...bookingForm, title: e.target.value })}
                  className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-1 text-sm shadow-xs transition-colors placeholder:text-slate-400 focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-primary focus-visible:border-primary"
                />
              </div>

              {/* Event Type */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Loại cuộc họp *</label>
                <select
                  required
                  value={bookingForm.eventType}
                  onChange={(e) => setBookingForm({ ...bookingForm, eventType: e.target.value })}
                  className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-1 text-sm shadow-xs transition-colors focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-primary focus-visible:border-primary"
                >
                  {eventTypes && eventTypes.length > 0 ? (
                    eventTypes.map((t) => (
                      <option key={t.code} value={t.code}>
                        {t.name}
                      </option>
                    ))
                  ) : (
                    <>
                      <option value="meeting">Cuộc họp (Meeting)</option>
                      <option value="interview">Phỏng vấn (Interview)</option>
                      <option value="training">Đào tạo (Training)</option>
                      <option value="event">Sự kiện (Event)</option>
                    </>
                  )}
                </select>
              </div>

              {/* Date */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Ngày hẹn *</label>
                <input
                  type="date"
                  required
                  value={bookingForm.date}
                  onChange={(e) => setBookingForm({ ...bookingForm, date: e.target.value })}
                  className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-1 text-sm shadow-xs transition-colors focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-primary focus-visible:border-primary"
                />
              </div>

              {/* Meeting Room Selection */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Phòng họp</label>
                <select
                  value={selectedRoomId}
                  onChange={(e) => setSelectedRoomId(e.target.value)}
                  className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-1 text-sm shadow-xs transition-colors focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-primary focus-visible:border-primary"
                >
                  <option value="none">Trực tuyến / Địa điểm khác</option>
                  {meetingRooms.map((room) => (
                    <option key={room.id} value={room.id}>
                      🏢 {room.name} (Sức chứa: {room.capacity})
                    </option>
                  ))}
                </select>
              </div>

              {/* Location */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Địa điểm / Nền tảng</label>
                <input
                  type="text"
                  placeholder={selectedRoomId !== "none" ? "Đã chọn phòng họp ở trên" : "Trực tuyến / Văn phòng..."}
                  disabled={selectedRoomId !== "none"}
                  value={
                    selectedRoomId !== "none"
                      ? meetingRooms.find((r) => r.id === selectedRoomId)?.name || ""
                      : bookingForm.location
                  }
                  onChange={(e) => setBookingForm({ ...bookingForm, location: e.target.value })}
                  className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-1 text-sm shadow-xs transition-colors focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-primary focus-visible:border-primary disabled:bg-slate-50 disabled:text-slate-500"
                />
              </div>

              {/* Start Time */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Giờ bắt đầu *</label>
                <select
                  required
                  value={bookingForm.startTime}
                  onChange={(e) => setBookingForm({ ...bookingForm, startTime: e.target.value })}
                  className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-1 text-sm shadow-xs transition-colors focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-primary focus-visible:border-primary"
                >
                  {Array.from({ length: 24 }).flatMap((_, h) => {
                    const hour = h.toString().padStart(2, "0");
                    return [`${hour}:00`, `${hour}:30`].map((time) => (
                      <option key={time} value={time}>{time}</option>
                    ));
                  })}
                </select>
              </div>

              {/* End Time */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Giờ kết thúc *</label>
                <select
                  required
                  value={bookingForm.endTime}
                  onChange={(e) => setBookingForm({ ...bookingForm, endTime: e.target.value })}
                  className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-1 text-sm shadow-xs transition-colors focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-primary focus-visible:border-primary"
                >
                  {Array.from({ length: 24 }).flatMap((_, h) => {
                    const hour = h.toString().padStart(2, "0");
                    return [`${hour}:00`, `${hour}:30`].map((time) => (
                      <option key={time} value={time}>{time}</option>
                    ));
                  })}
                </select>
              </div>
            </div>

            {/* Additional Invitees */}
            {!isEditingPublic && (
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Thêm email khách mời tham gia (phân cách bằng dấu phẩy)</label>
                <input
                  type="text"
                  placeholder="partner@company.com, colleague@company.com"
                  value={bookingForm.additionalEmails}
                  onChange={(e) => setBookingForm({ ...bookingForm, additionalEmails: e.target.value })}
                  className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-1 text-sm shadow-xs transition-colors placeholder:text-slate-400 focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-primary focus-visible:border-primary"
                />
                <p className="text-[10px] text-slate-400">
                  Các email này sẽ được mời tham gia sự kiện và nhận được email thông báo chi tiết cuộc họp.
                </p>
              </div>
            )}

            {/* Description */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Nội dung / Ghi chú</label>
              <textarea
                placeholder="Nhập nội dung trao đổi hoặc chuẩn bị trước cuộc họp..."
                rows={3}
                value={bookingForm.description}
                onChange={(e) => setBookingForm({ ...bookingForm, description: e.target.value })}
                className="flex w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm shadow-xs transition-colors placeholder:text-slate-400 focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-primary focus-visible:border-primary resize-none"
              />
            </div>

            {/* Checkbox Gửi email */}
            {!isEditingPublic && (
              <div className="flex items-center space-x-2 pt-1 pb-2">
                <input
                  type="checkbox"
                  id="send-email"
                  checked={sendEmail}
                  onChange={(e) => setSendEmail(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary cursor-pointer"
                />
                <label
                  htmlFor="send-email"
                  className="text-xs font-semibold cursor-pointer text-slate-700 select-none"
                >
                  Gửi email thông báo xác nhận và thư mời họp cho người tham gia
                </label>
              </div>
            )}

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setBookingOpen(false)}
                disabled={bookingLoading}
                className="h-9 text-xs font-semibold"
              >
                Hủy
              </Button>
              <Button
                type="submit"
                disabled={bookingLoading}
                className="h-9 text-xs font-semibold bg-primary text-primary-foreground"
              >
                {isEditingPublic 
                  ? (bookingLoading ? "Đang cập nhật..." : "Cập nhật lịch hẹn")
                  : (bookingLoading ? "Đang xử lý..." : "Xác nhận đặt lịch")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Create Event Dialog (Owner / Authorized Creator) */}
      {(isOwner || !!editingEvent) && (
        <CreateEventDialog
          open={createDialogOpen}
          onOpenChange={(open) => {
            setCreateDialogOpen(open);
            if (!open) {
              setEditingEvent(null);
            }
          }}
          onEventCreated={() => {
            fetchEvents();
          }}
          initialEvent={editingEvent || undefined}
          existingEvents={events}
        />
      )}

      {/* OTP Verification Dialog */}
      <Dialog open={otpDialogOpen} onOpenChange={setOtpDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900">
              Xác thực chủ sở hữu lịch hẹn
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              {otpSent 
                ? "Mã OTP đã được gửi về email của bạn. Vui lòng nhập mã để tiếp tục." 
                : "Vui lòng nhập email bạn đã dùng để đăng ký lịch hẹn này. Chúng tôi sẽ gửi mã OTP để xác nhận quyền truy cập."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {!otpSent ? (
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-700">Email đăng ký lịch hẹn</label>
                <input
                  type="email"
                  placeholder="your-email@company.com"
                  value={otpEmail}
                  onChange={(e) => setOtpEmail(e.target.value)}
                  className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-1 text-sm shadow-xs placeholder:text-slate-400 focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-primary focus-visible:border-primary"
                />
                <Button 
                  onClick={handleSendOtp}
                  disabled={otpLoading || !otpEmail}
                  className="w-full h-9 text-xs font-semibold bg-primary text-primary-foreground mt-2"
                >
                  {otpLoading ? "Đang gửi..." : "Gửi mã OTP"}
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="text-xs text-slate-500 bg-slate-50 border border-slate-200/60 p-2.5 rounded-lg">
                  Mã OTP đang được gửi tới: <strong>{otpEmail}</strong>.
                  <button 
                    onClick={() => setOtpSent(false)} 
                    className="text-primary font-semibold hover:underline ml-1"
                  >
                    Thay đổi email
                  </button>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">Nhập mã OTP 6 số</label>
                  <input
                    type="text"
                    maxLength={6}
                    placeholder="xxxxxx"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                    className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-1 text-sm shadow-xs text-center tracking-[0.5em] font-bold text-slate-800 placeholder:tracking-normal placeholder:font-normal focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-primary focus-visible:border-primary"
                  />
                </div>
                <div className="flex gap-2 pt-2">
                  <Button 
                    variant="outline" 
                    onClick={() => setOtpSent(false)}
                    disabled={otpLoading}
                    className="flex-1 h-9 text-xs font-semibold"
                  >
                    Quay lại
                  </Button>
                  <Button 
                    onClick={handleVerifyOtp}
                    disabled={otpLoading || otpCode.length !== 6}
                    className="flex-1 h-9 text-xs font-semibold bg-primary text-primary-foreground"
                  >
                    {otpLoading ? "Đang xác thực..." : (otpActionType === "delete" ? "Xác minh & Xóa" : "Xác minh & Sửa")}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
