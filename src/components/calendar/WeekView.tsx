/**
 * Week View Component
 *
 * Display calendar events in a week timeline view
 */

import { CalendarEvent } from "@/services/calendarEventService";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useTranslation } from "react-i18next";
import { getEventTypeStyle } from "@/utils/calendarHelpers";

interface WeekViewProps {
  currentDate: Date;
  events: CalendarEvent[];
  onEventClick: (event: CalendarEvent) => void;
  onDateClick?: (date: Date) => void;
}

export default function WeekView({
  currentDate,
  events,
  onEventClick,
  onDateClick,
}: WeekViewProps) {
  const { t, i18n } = useTranslation();
  // Get week days (Monday to Sunday)
  const getWeekDays = (): Date[] => {
    const days: Date[] = [];
    const current = new Date(currentDate);
    const dayOfWeek = current.getDay();
    const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;

    for (let i = 0; i < 7; i++) {
      const date = new Date(current);
      date.setDate(current.getDate() + mondayOffset + i);
      days.push(date);
    }

    return days;
  };

  const weekDays = getWeekDays();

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
      return event.start_date === dateStr;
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

  return (
    <Card className="p-4">
      <div className="grid grid-cols-7 gap-2">
        {weekDays.map((date) => {
          const dayEvents = getEventsForDate(date);
          const isTodayDate = isToday(date);

          return (
            <div
              key={date.toISOString()}
              className={`
                p-3 border rounded-lg cursor-pointer hover:bg-muted/50 transition-colors
                ${isTodayDate ? "border-blue-500 border-2 bg-blue-50" : ""}
              `}
              onClick={() => onDateClick?.(date)}
              title={t("calendar.clickToCreate")}
            >
              {/* Date header */}
              <div className="text-center mb-3">
                <div className="text-xs text-muted-foreground">
                  {date.toLocaleDateString(
                    i18n.language === "en" ? "en-US" : "vi-VN",
                    { weekday: "short" },
                  )}
                </div>
                <div
                  className={`
                    text-lg font-semibold
                    ${isTodayDate ? "text-blue-600" : ""}
                  `}
                >
                  {date.getDate()}
                </div>
              </div>

              {/* Events */}
              <div className="space-y-2">
                {dayEvents.map((event) => {
                  const typeStyle = getEventTypeStyle(event.event_type);
                  return (
                    <div
                      key={event.id}
                      className="text-xs p-2 rounded-lg border cursor-pointer hover:brightness-95 transition-all flex flex-col gap-0.5"
                      style={{
                        backgroundColor: `${typeStyle.color}15`,
                        color: typeStyle.color,
                        borderColor: `${typeStyle.color}30`,
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        onEventClick(event);
                      }}
                    >
                      <div className="flex items-center gap-1 font-bold text-[10px]">
                        <span className="text-[11px]">{typeStyle.emoji}</span>
                        {!event.all_day && event.start_time && (
                          <span className="opacity-80">{event.start_time}</span>
                        )}
                      </div>
                      <div className="font-medium truncate">{event.title}</div>
                    </div>
                  );
                })}
                {dayEvents.length === 0 && (
                  <div className="text-xs text-muted-foreground text-center py-4">
                    {t("calendar.noEvents")}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
