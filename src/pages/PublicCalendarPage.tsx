import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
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
  ExternalLink
} from "lucide-react";
import MonthView from "@/components/calendar/MonthView";
import WeekView from "@/components/calendar/WeekView";
import DayView from "@/components/calendar/DayView";
import { CalendarEvent } from "@/services/calendarEventService";

interface PublicCalendarInfo {
  owner_name: string;
  owner_email: string;
  visibility: "free_busy" | "full_details";
  is_active: boolean;
}

export default function PublicCalendarPage() {
  const { token } = useParams<{ token: string }>();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [info, setInfo] = useState<PublicCalendarInfo | null>(null);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  
  const [view, setView] = useState<"month" | "week" | "day">("month");
  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);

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

  // Load events when date or view changes
  useEffect(() => {
    if (!token || !info) return;

    const fetchEvents = async () => {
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
          event_type: ev.event_type || "meeting",
        }));

        setEvents(mappedEvents);
      } catch (err) {
        console.error("Error loading public events:", err);
      }
    };

    fetchEvents();
  }, [token, info, view, currentDate]);

  const getDateRangeForView = (): { start_date: string; end_date: string } => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const date = currentDate.getDate();

    if (view === "month") {
      const firstDay = new Date(year, month, 1);
      const lastDay = new Date(year, month + 1, 0);
      return {
        start_date: firstDay.toISOString().split("T")[0],
        end_date: lastDay.toISOString().split("T")[0],
      };
    } else if (view === "week") {
      const firstDay = new Date(currentDate);
      firstDay.setDate(date - currentDate.getDay() + 1);
      const lastDay = new Date(firstDay);
      lastDay.setDate(firstDay.getDate() + 6);
      return {
        start_date: firstDay.toISOString().split("T")[0],
        end_date: lastDay.toISOString().split("T")[0],
      };
    } else {
      const dayStr = currentDate.toISOString().split("T")[0];
      return {
        start_date: dayStr,
        end_date: dayStr,
      };
    }
  };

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

  const handleEventClick = (event: CalendarEvent) => {
    setSelectedEvent(event);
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

        <div className="flex items-center gap-2">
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

      {/* Read-only Event Details Modal */}
      {selectedEvent && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-xl max-w-md w-full border border-slate-200 shadow-xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-slate-100">
              <div className="flex justify-between items-start">
                <div>
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200 mb-2">
                    {info.visibility === "free_busy" ? "Khung giờ bận" : "Chi tiết cuộc họp"}
                  </span>
                  <h3 className="text-lg font-bold text-slate-900 leading-tight">
                    {selectedEvent.title}
                  </h3>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 -mt-1 -mr-1"
                  onClick={() => setSelectedEvent(null)}
                >
                  &times;
                </Button>
              </div>
            </div>

            <div className="p-6 space-y-4">
              <div className="flex items-start gap-3 text-slate-600 text-sm">
                <Clock className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <span className="font-medium text-slate-800">Thời gian:</span>
                  <p className="mt-0.5">
                    {selectedEvent.start_date}{" "}
                    {selectedEvent.start_time && `từ ${selectedEvent.start_time}`}
                    {selectedEvent.end_time && ` - ${selectedEvent.end_time}`}
                  </p>
                </div>
              </div>

              {info.visibility === "full_details" && (
                <>
                  {selectedEvent.location && (
                    <div className="flex items-start gap-3 text-slate-600 text-sm">
                      <MapPin className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                      <div>
                        <span className="font-medium text-slate-800">Địa điểm / Phòng họp:</span>
                        <p className="mt-0.5">{selectedEvent.location}</p>
                      </div>
                    </div>
                  )}

                  {selectedEvent.meeting_link && (
                    <div className="flex items-start gap-3 text-slate-600 text-sm">
                      <Video className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                      <div>
                        <span className="font-medium text-slate-800">Liên kết cuộc họp:</span>
                        <p className="mt-0.5">
                          <a
                            href={selectedEvent.meeting_link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-primary hover:underline font-semibold"
                          >
                            Tham gia cuộc họp
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        </p>
                      </div>
                    </div>
                  )}

                  {selectedEvent.description && (
                    <div className="flex items-start gap-3 text-slate-600 text-sm">
                      <FileText className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                      <div>
                        <span className="font-medium text-slate-800">Mô tả chi tiết:</span>
                        <p className="mt-0.5 whitespace-pre-line bg-slate-50 p-2.5 rounded border border-slate-100 text-xs">
                          {selectedEvent.description}
                        </p>
                      </div>
                    </div>
                  )}
                </>
              )}

              {info.visibility === "free_busy" && (
                <div className="bg-slate-50 border border-slate-200/50 p-3 rounded-lg flex items-start gap-2.5 text-xs text-slate-500">
                  <Info className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                  <p>
                    Thông tin chi tiết của cuộc họp này (mô tả, người tham gia, địa điểm) được ẩn đi vì người sở hữu lịch đang chia sẻ ở chế độ <strong>Chỉ hiển thị Bận/Rảnh</strong> để bảo mật.
                  </p>
                </div>
              )}
            </div>

            <div className="bg-slate-50 px-6 py-4 flex justify-end border-t border-slate-100">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedEvent(null)}
                className="h-8 text-xs font-semibold px-4"
              >
                Đóng
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
