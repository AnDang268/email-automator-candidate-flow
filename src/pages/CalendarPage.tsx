/**
 * Calendar Page
 *
 * Main calendar view for managing all company events
 * - View events in month/week/day views
 * - Create/edit/delete events
 * - Filter by event type
 * - Sync with Google Calendar
 */

import { useState, useEffect } from "react";
import {
  Plus,
  Filter,
  RefreshCw,
  Settings,
  Share2,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTranslation } from "react-i18next";
import { Card, CardDescription, CardHeader } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  CalendarEventService,
  CalendarEvent,
} from "@/services/calendarEventService";
import { GoogleCalendarService } from "@/services/googleCalendarService";
import { useToast } from "@/hooks/use-toast";
import CreateEventDialog from "@/components/calendar/CreateEventDialog";
import MonthView from "@/components/calendar/MonthView";
import WeekView from "@/components/calendar/WeekView";
import DayView from "@/components/calendar/DayView";
import EventsList from "@/components/calendar/EventsList";
import GoogleCalendarSettings from "@/components/calendar/GoogleCalendarSettings";
import EventDetailDialog from "@/components/calendar/EventDetailDialog";
import { CalendarSharingDialog } from "@/components/calendar/CalendarSharingDialog";
import { usePermissions } from "@/hooks/usePermissions";
import { PageHeader } from "@/components/ui/responsive-layout";
import { registerEventTypeStyle } from "@/utils/calendarHelpers";

export default function CalendarPage() {
  const { toast } = useToast();
  const { can } = usePermissions();
  const { t, i18n } = useTranslation();
  const locale = i18n.language === "en" ? "en-US" : "vi-VN";

  // State
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [eventTypes, setEventTypes] = useState<any[]>([]);
  const [selectedEventType, setSelectedEventType] = useState<string>("all");
  const [view, setView] = useState<"month" | "week" | "day" | "list">("month");
  const [currentDate, setCurrentDate] = useState(new Date());
  const [loading, setLoading] = useState(true);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [settingsDialogOpen, setSettingsDialogOpen] = useState(false);
  const [sharingDialogOpen, setSharingDialogOpen] = useState(false);
  const [isGoogleConnected, setIsGoogleConnected] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(
    null,
  );
  const [eventDetailDialogOpen, setEventDetailDialogOpen] = useState(false);
  const [isSyncingEvaluations, setIsSyncingEvaluations] = useState(false);

  // Load data on mount
  useEffect(() => {
    loadData();
    checkGoogleConnection();
  }, []);

  // Reload events when filters change
  useEffect(() => {
    loadEvents();
  }, [selectedEventType, currentDate, view]);

  /**
   * Load all initial data
   */
  const loadData = async () => {
    setLoading(true);
    try {
      // Load event types
      const types = await CalendarEventService.getEventTypes();
      types.forEach((type) => {
        registerEventTypeStyle(type.code, {
          name: type.name,
          color: type.color,
          icon: type.icon,
        });
      });
      setEventTypes(types);

      // Load events
      await loadEvents();
    } catch (error) {
      console.error("Error loading calendar data:", error);
      toast({
        title: t("calendar.errorLoading"),
        description: t("calendar.errorLoadingDesc"),
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  /**
   * Load events based on current filters
   */
  const loadEvents = async () => {
    try {
      const filter: any = {};

      // Filter by event type
      if (selectedEventType !== "all") {
        filter.event_type = selectedEventType;
      }

      // Filter by date range based on view
      const { start_date, end_date } = getDateRangeForView();
      filter.start_date = start_date;
      filter.end_date = end_date;

      const loadedEvents = await CalendarEventService.getEvents(filter);
      setEvents(loadedEvents);
    } catch (error) {
      console.error("Error loading events:", error);
    }
  };

  const formatDateLocal = (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  /**
   * Get date range based on current view
   */
  const getDateRangeForView = (): { start_date: string; end_date: string } => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const date = currentDate.getDate();

    if (view === "month") {
      // First and last day of month
      const firstDay = new Date(year, month, 1);
      const lastDay = new Date(year, month + 1, 0);
      return {
        start_date: formatDateLocal(firstDay),
        end_date: formatDateLocal(lastDay),
      };
    } else if (view === "week") {
      // Current week (Monday to Sunday)
      const firstDay = new Date(currentDate);
      firstDay.setDate(date - currentDate.getDay() + 1);
      const lastDay = new Date(firstDay);
      lastDay.setDate(firstDay.getDate() + 6);
      return {
        start_date: formatDateLocal(firstDay),
        end_date: formatDateLocal(lastDay),
      };
    } else if (view === "day") {
      // Current day only
      const dayStr = formatDateLocal(currentDate);
      return {
        start_date: dayStr,
        end_date: dayStr,
      };
    } else {
      // List view - next 30 days
      const today = new Date();
      const futureDate = new Date();
      futureDate.setDate(today.getDate() + 30);
      return {
        start_date: formatDateLocal(today),
        end_date: formatDateLocal(futureDate),
      };
    }
  };

  /**
   * Check if Google Calendar is connected
   */
  const checkGoogleConnection = async () => {
    const connected = await GoogleCalendarService.isConnected();
    setIsGoogleConnected(connected);
  };

  /**
   * Handle Google Calendar connection changed
   * Reload events after connection/disconnection
   */
  const handleGoogleConnectionChanged = async () => {
    await checkGoogleConnection();
    // Reload events to reflect sync status
    await loadEvents();
  };

  /**
   * Handle event click to show detail dialog
   */
  const handleEventClick = (event: CalendarEvent) => {
    setSelectedEvent(event);
    setEventDetailDialogOpen(true);
  };

  /**
   * Handle event edit from detail dialog
   */
  const handleEventEditFromDetail = (event: CalendarEvent) => {
    setEditingEvent(event);
    setSelectedDate(null);
    setSelectedTime(null);
    setCreateDialogOpen(true);
  };

  /**
   * Handle event created
   */
  const handleEventCreated = async () => {
    // Reload events from database to ensure we have the latest data
    await loadEvents();
    toast({
      title: t("common.success"),
      description: t("calendar.eventCreated"),
    });
  };

  /**
   * Handle event updated
   */
  const handleEventUpdated = async () => {
    // Reload events from database to ensure we have the latest data
    await loadEvents();
    toast({
      title: t("common.success"),
      description: t("calendar.eventUpdated"),
    });
  };

  /**
   * Handle event deleted
   */
  const handleEventDeleted = async () => {
    // Reload events from database to ensure we have the latest data
    await loadEvents();
    toast({
      title: t("common.success"),
      description: t("calendar.eventDeleted"),
    });
  };

  /**
   * Navigate to previous period
   */
  const goToPrevious = () => {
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

  /**
   * Navigate to next period
   */
  const goToNext = () => {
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

  /**
   * Go to today
   */
  const goToToday = () => {
    setCurrentDate(new Date());
  };

  /**
   * Handle date click - create event with selected date
   */
  const handleDateClick = (date: Date, time?: string) => {
    setSelectedDate(date);
    setSelectedTime(time || null);
    setCreateDialogOpen(true);
  };

  /**
   * Handle time slot click in day/week view
   */
  const handleTimeSlotClick = (date: Date, time: string) => {
    setSelectedDate(date);
    setSelectedTime(time);
    setCreateDialogOpen(true);
  };

  /**
   * Sync evaluations with next_interview_date to calendar
   */
  const handleSyncEvaluations = async () => {
    setIsSyncingEvaluations(true);
    try {
      const result = await CalendarEventService.syncEvaluationsToCalendar();

      if (result.synced > 0) {
        toast({
          title: `✅ ${t("calendar.syncSuccess")}`,
          description: t("calendar.syncSuccessDesc", { count: result.synced }),
        });
        // Reload events to show new ones
        await loadEvents();
      } else if (result.synced === 0 && result.failed === 0) {
        toast({
          title: `ℹ️ ${t("calendar.syncNoNew")}`,
          description: t("calendar.syncNoNewDesc"),
        });
      }

      if (result.failed > 0) {
        toast({
          title: `⚠️ ${t("calendar.syncSomeFailed")}`,
          description: t("calendar.syncSomeFailedDesc", {
            count: result.failed,
          }),
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Error syncing evaluations:", error);
      toast({
        title: `❌ ${t("calendar.syncFailed")}`,
        description: t("calendar.syncFailedDesc"),
        variant: "destructive",
      });
    } finally {
      setIsSyncingEvaluations(false);
    }
  };

  return (
    <div className="page-container bod-report-theme-root flex flex-col h-screen overflow-hidden">
      <div className="page-header-wrapper sticky top-0 z-[50] bg-background shadow-sm border-b flex-shrink-0">
        <PageHeader
          title={t("calendar.title")}
          description={t("calendar.titleDesc")}
          breadcrumbs={[
            { label: t("sidebar.menu.Dashboard", "Dashboard"), href: "/" },
            { label: t("calendar.title", "Lịch"), href: "/calendar" },
          ]}
          actions={
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleSyncEvaluations}
                disabled={isSyncingEvaluations}
              >
                {isSyncingEvaluations ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <RefreshCw className="w-4 h-4 mr-2" />
                )}
                {t("calendar.syncBtn")}
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setSharingDialogOpen(true)}
              >
                <Share2 className="w-4 h-4 mr-2" />
                {t("calendar.shareBtn")}
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setSettingsDialogOpen(true)}
              >
                <Settings className="w-4 h-4 mr-2" />
                {t("calendar.googleBtn")}
              </Button>

              {can.addCalendarEvent() && (
                <Button onClick={() => setCreateDialogOpen(true)}>
                  <Plus className="w-4 h-4 mr-2" />
                  {t("calendar.createBtn")}
                </Button>
              )}
            </div>
          }
        />
      </div>

      <div className="page-body p-6 overflow-y-auto">
        <div className="container mx-auto max-w-[1170px] space-y-6">
          {/* Google Calendar Status */}
          {isGoogleConnected && (
            <Card className="bg-green-50 border-green-200">
              <CardHeader className="py-3">
                <CardDescription className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                  {t("calendar.connectedGoogle")}
                </CardDescription>
              </CardHeader>
            </Card>
          )}

          {/* Filters and Navigation */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                {/* Date Navigation */}
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" onClick={goToPrevious}>
                    ←
                  </Button>
                  <Button variant="outline" size="sm" onClick={goToToday}>
                    {t("calendar.todayBtn")}
                  </Button>
                  <Button variant="outline" size="sm" onClick={goToNext}>
                    →
                  </Button>

                  <div className="ml-4 font-semibold">
                    {view === "month" &&
                      currentDate.toLocaleDateString(locale, {
                        month: "long",
                        year: "numeric",
                      })}
                    {view === "week" &&
                      (i18n.language === "en"
                        ? `Week ${Math.ceil(currentDate.getDate() / 7)}, ${currentDate.toLocaleDateString(locale, { month: "long", year: "numeric" })}`
                        : `Tuần ${Math.ceil(currentDate.getDate() / 7)}, ${currentDate.toLocaleDateString(locale, { month: "long", year: "numeric" })}`)}
                    {view === "day" &&
                      currentDate.toLocaleDateString(locale, {
                        weekday: "long",
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })}
                    {view === "list" && t("calendar.upcomingEvents")}
                  </div>
                </div>

                {/* Filters */}
                <div className="flex items-center gap-2">
                  <Select
                    value={selectedEventType}
                    onValueChange={setSelectedEventType}
                  >
                    <SelectTrigger className="w-[200px]">
                      <Filter className="w-4 h-4 mr-2" />
                      <SelectValue placeholder={t("calendar.eventType")} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{t("calendar.all")}</SelectItem>
                      {eventTypes.map((type) => (
                        <SelectItem key={type.id} value={type.code}>
                          {type.icon} {type.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={loadEvents}
                    disabled={loading}
                  >
                    <RefreshCw
                      className={`w-4 h-4 ${loading ? "animate-spin" : ""}`}
                    />
                  </Button>
                </div>
              </div>
            </CardHeader>
          </Card>

          {/* Chú giải màu sắc sự kiện */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs bg-white border border-slate-100 rounded-2xl p-4 shadow-sm">
            <span className="font-semibold text-slate-400 uppercase tracking-wider text-[10px]">
              Chú giải màu sắc:
            </span>
            <div className="flex items-center gap-1.5 font-medium text-slate-700">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span> 👥 Phỏng vấn
            </div>
            <div className="flex items-center gap-1.5 font-medium text-slate-700">
              <span className="w-2.5 h-2.5 rounded-full bg-violet-500"></span> 📹 Họp
            </div>
            <div className="flex items-center gap-1.5 font-medium text-slate-700">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500"></span> 📅 Nghỉ lễ
            </div>
            <div className="flex items-center gap-1.5 font-medium text-slate-700">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span> 📖 Đào tạo
            </div>
            <div className="flex items-center gap-1.5 font-medium text-slate-700">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span> 🕒 Nghỉ phép
            </div>
            <div className="flex items-center gap-1.5 font-medium text-slate-700">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-500"></span> 👤 Onboarding
            </div>
            <div className="flex items-center gap-1.5 font-medium text-slate-700">
              <span className="w-2.5 h-2.5 rounded-full bg-pink-500"></span> ⭐ Đánh giá
            </div>
            <div className="flex items-center gap-1.5 font-medium text-slate-700">
              <span className="w-2.5 h-2.5 rounded-full bg-teal-500"></span> 💼 Hội chợ việc làm
            </div>
            <div className="flex items-center gap-1.5 font-medium text-slate-700">
              <span className="w-2.5 h-2.5 rounded-full bg-purple-500"></span> 🎁 Sự kiện công ty
            </div>
          </div>

          {/* Calendar Views */}
          <Tabs value={view} onValueChange={(v) => setView(v as any)}>
            <TabsList className="grid w-full max-w-md grid-cols-4">
              <TabsTrigger value="month">{t("calendar.viewMonth")}</TabsTrigger>
              <TabsTrigger value="week">{t("calendar.viewWeek")}</TabsTrigger>
              <TabsTrigger value="day">{t("calendar.viewDay")}</TabsTrigger>
              <TabsTrigger value="list">{t("calendar.viewList")}</TabsTrigger>
            </TabsList>

            <TabsContent value="month" className="mt-6">
              <MonthView
                currentDate={currentDate}
                events={events}
                onEventClick={handleEventClick}
                onDateClick={(date) => handleDateClick(date)}
              />
            </TabsContent>

            <TabsContent value="week" className="mt-6">
              <WeekView
                currentDate={currentDate}
                events={events}
                onEventClick={handleEventClick}
                onDateClick={(date) => handleDateClick(date)}
              />
            </TabsContent>

            <TabsContent value="day" className="mt-6">
              <DayView
                currentDate={currentDate}
                events={events}
                onEventClick={handleEventClick}
                onTimeSlotClick={(date, time) =>
                  handleTimeSlotClick(date, time)
                }
              />
            </TabsContent>

            <TabsContent value="list" className="mt-6">
              <EventsList
                events={events}
                onEventClick={handleEventClick}
                onEventUpdated={handleEventUpdated}
                onEventDeleted={handleEventDeleted}
                onEventEdit={handleEventEditFromDetail}
              />
            </TabsContent>
          </Tabs>

          {/* Dialogs */}
          <CreateEventDialog
            open={createDialogOpen}
            onOpenChange={(open) => {
              setCreateDialogOpen(open);
              if (!open) {
                setSelectedDate(null);
                setSelectedTime(null);
                setEditingEvent(null);
              }
            }}
            onEventCreated={handleEventCreated}
            existingEvents={events}
            initialEvent={
              editingEvent ||
              (selectedDate
                ? {
                    start_date: selectedDate.toISOString().split("T")[0],
                    end_date: selectedDate.toISOString().split("T")[0],
                    start_time: selectedTime || "09:00",
                    end_time: selectedTime
                      ? (() => {
                          const [hours, minutes] = selectedTime
                            .split(":")
                            .map(Number);
                          const endTime = new Date();
                          endTime.setHours(hours + 1, minutes);
                          return endTime.toTimeString().slice(0, 5);
                        })()
                      : "10:00",
                  }
                : undefined)
            }
          />

          <GoogleCalendarSettings
            open={settingsDialogOpen}
            onOpenChange={setSettingsDialogOpen}
            onConnectionChanged={handleGoogleConnectionChanged}
          />

          <EventDetailDialog
            open={eventDetailDialogOpen}
            onOpenChange={setEventDetailDialogOpen}
            event={selectedEvent}
            onEventEdit={handleEventEditFromDetail}
            onEventDeleted={() => {
              handleEventDeleted();
              setEventDetailDialogOpen(false);
            }}
          />

          <CalendarSharingDialog
            open={sharingDialogOpen}
            onOpenChange={setSharingDialogOpen}
            onShared={loadEvents}
          />
        </div>
      </div>
    </div>
  );
}
