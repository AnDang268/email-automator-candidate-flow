/**
 * Month View Component
 *
 * Display calendar events in a month grid view
 */

import { useState } from "react";
import { CalendarEvent } from "@/services/calendarEventService";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Clock } from "lucide-react";
import { useTranslation } from "react-i18next";
import { getEventTypeStyle } from "@/utils/calendarHelpers";

interface MonthViewProps {
  currentDate: Date;
  events: CalendarEvent[];
  onEventClick: (event: CalendarEvent) => void;
  onDateClick: (date: Date) => void;
}

export default function MonthView({
  currentDate,
  events,
  onEventClick,
  onDateClick,
}: MonthViewProps) {
  const { t, i18n } = useTranslation();
  const [openPopoverId, setOpenPopoverId] = useState<string | null>(null);
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  // Get first and last day of month
  const firstDayOfMonth = new Date(year, month, 1);
  const lastDayOfMonth = new Date(year, month + 1, 0);

  // Get day of week for first day (0 = Sunday, 1 = Monday, etc.)
  const firstDayOfWeek = firstDayOfMonth.getDay();

  // Get number of days in month
  const daysInMonth = lastDayOfMonth.getDate();

  // Get number of days from previous month to show
  const daysFromPrevMonth = firstDayOfWeek === 0 ? 6 : firstDayOfWeek - 1;

  // Build calendar grid
  const calendarDays: Date[] = [];

  // Add days from previous month
  for (let i = daysFromPrevMonth; i > 0; i--) {
    const date = new Date(year, month, 1 - i);
    calendarDays.push(date);
  }

  // Add days from current month
  for (let i = 1; i <= daysInMonth; i++) {
    const date = new Date(year, month, i);
    calendarDays.push(date);
  }

  // Add days from next month to complete the grid
  const remainingDays = 42 - calendarDays.length; // 6 weeks * 7 days
  for (let i = 1; i <= remainingDays; i++) {
    const date = new Date(year, month + 1, i);
    calendarDays.push(date);
  }

  // Helper function to format date as YYYY-MM-DD without timezone issues
  const formatDateLocal = (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  // Get events for a specific date
  const getEventsForDate = (date: Date): CalendarEvent[] => {
    const dateStr = formatDateLocal(date);
    return events.filter((event) => {
      const eventStart = event.start_date;
      const eventEnd = event.end_date;
      return dateStr >= eventStart && dateStr <= eventEnd;
    });
  };

  // Check if date is today
  const isToday = (date: Date): boolean => {
    const today = new Date();
    return (
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear()
    );
  };

  // Check if date is in current month
  const isCurrentMonth = (date: Date): boolean => {
    return date.getMonth() === month;
  };

  const weekDays =
    i18n.language === "en"
      ? ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
      : ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

  return (
    <Card className="p-4">
      <div className="grid grid-cols-7 gap-2">
        {/* Week day headers */}
        {weekDays.map((day) => (
          <div
            key={day}
            className="text-center font-semibold text-sm text-muted-foreground py-2"
          >
            {day}
          </div>
        ))}

        {/* Calendar days */}
        {calendarDays.map((date, index) => {
          const dayEvents = getEventsForDate(date);
          const isTodayDate = isToday(date);
          const isCurrentMonthDate = isCurrentMonth(date);

          return (
            <div
              key={index}
              className={`
                min-h-[100px] p-2 border rounded-lg cursor-pointer transition-colors
                hover:bg-muted/50
                ${!isCurrentMonthDate ? "bg-muted/20 text-muted-foreground" : ""}
                ${isTodayDate ? "border-blue-500 border-2 bg-blue-50" : ""}
              `}
              onClick={() => onDateClick(date)}
            >
              {/* Date number */}
              <div
                className={`
                  text-sm font-semibold mb-1
                  ${isTodayDate ? "text-blue-600" : ""}
                  ${!isCurrentMonthDate ? "text-muted-foreground" : ""}
                `}
              >
                {date.getDate()}
              </div>

              {/* Events */}
              <div className="space-y-1">
                {dayEvents.slice(0, 2).map((event) => {
                  const typeStyle = getEventTypeStyle(event.event_type);
                  return (
                    <div
                      key={event.id}
                      className="text-[11px] px-1.5 py-0.5 rounded-md border truncate hover:brightness-95 transition-all cursor-pointer flex items-center gap-1 font-medium"
                      style={{
                        backgroundColor: `${typeStyle.color}15`,
                        color: typeStyle.color,
                        borderColor: `${typeStyle.color}30`,
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        onEventClick(event);
                      }}
                      title={`${event.title}${event.all_day ? `\n(${t("calendar.allDay")})` : `\n${event.start_time} - ${event.end_time}`}${event.location ? `\n📍 ${event.location}` : ""}${event.description ? `\n📝 ${event.description}` : ""}`}
                    >
                      <span className="text-[10px] flex-shrink-0">{typeStyle.emoji}</span>
                      {!event.all_day && event.start_time && (
                        <span className="font-semibold text-[10px] opacity-80 flex-shrink-0">{event.start_time}</span>
                      )}
                      <span className="truncate">{event.title}</span>
                    </div>
                  );
                })}
                {dayEvents.length > 2 && (
                  <Popover
                    open={openPopoverId === `${index}-${formatDateLocal(date)}`}
                    onOpenChange={(open) =>
                      setOpenPopoverId(
                        open ? `${index}-${formatDateLocal(date)}` : null,
                      )
                    }
                  >
                    <PopoverTrigger asChild>
                      <div
                        className="text-xs text-blue-600 hover:text-blue-800 font-medium cursor-pointer hover:underline"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {t("calendar.moreEvents", {
                          count: dayEvents.length - 2,
                        })}
                      </div>
                    </PopoverTrigger>
                    <PopoverContent className="w-80 p-0" align="start">
                      <div className="p-3 border-b bg-muted/50">
                        <h4 className="font-semibold text-sm">
                          {date.toLocaleDateString(
                            i18n.language === "en" ? "en-US" : "vi-VN",
                            {
                              weekday: "long",
                              day: "numeric",
                              month: "long",
                            },
                          )}
                        </h4>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {t("calendar.eventsCount", {
                            count: dayEvents.length,
                          })}
                        </p>
                      </div>
                      <div className="max-h-[400px] overflow-y-auto">
                        {dayEvents.map((event) => {
                          const typeStyle = getEventTypeStyle(event.event_type);
                          return (
                            <div
                              key={event.id}
                              className="p-3 hover:bg-muted/50 cursor-pointer border-b last:border-b-0 transition-colors"
                              onClick={(e) => {
                                e.stopPropagation();
                                onEventClick(event);
                                setOpenPopoverId(null);
                              }}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex-1 min-w-0">
                                  <div className="font-semibold text-sm truncate">
                                    {event.title}
                                  </div>
                                  {event.description && (
                                    <div className="text-xs text-muted-foreground line-clamp-2 mt-1">
                                      {event.description}
                                    </div>
                                  )}
                                  <div className="flex items-center gap-1 mt-1.5 text-xs text-muted-foreground">
                                    <Clock className="w-3 h-3" />
                                    {event.all_day
                                      ? t("calendar.allDay")
                                      : `${event.start_time} - ${event.end_time}`}
                                  </div>
                                </div>
                                <Badge
                                  variant="outline"
                                  className="text-[10px] shrink-0 font-medium px-2 py-0.5 border"
                                  style={{
                                    backgroundColor: `${typeStyle.color}15`,
                                    color: typeStyle.color,
                                    borderColor: `${typeStyle.color}35`,
                                  }}
                                >
                                  {typeStyle.emoji} {typeStyle.name}
                                </Badge>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </PopoverContent>
                  </Popover>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
