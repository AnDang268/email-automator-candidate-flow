/**
 * Day View Component
 *
 * Display calendar events for a single day in timeline format
 */

import { CalendarEvent } from "@/services/calendarEventService";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Clock, MapPin, Video } from "lucide-react";
import { useTranslation } from "react-i18next";
import { getEventTypeStyle } from "@/utils/calendarHelpers";

interface DayViewProps {
  currentDate: Date;
  events: CalendarEvent[];
  onEventClick: (event: CalendarEvent) => void;
  onTimeSlotClick?: (date: Date, time: string) => void;
}

export default function DayView({
  currentDate,
  events,
  onEventClick,
  onTimeSlotClick,
}: DayViewProps) {
  const { t, i18n } = useTranslation();
  // Helper function to format date as YYYY-MM-DD without timezone issues
  const formatDateLocal = (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  // Get events for current date
  const dateStr = formatDateLocal(currentDate);
  const dayEvents = events
    .filter((event) => event.start_date === dateStr)
    .sort((a, b) => {
      const timeA = a.start_time || "00:00";
      const timeB = b.start_time || "00:00";
      return timeA.localeCompare(timeB);
    });

  // Generate time slots (7 AM to 8 PM)
  const timeSlots: string[] = [];
  for (let hour = 7; hour <= 20; hour++) {
    timeSlots.push(`${String(hour).padStart(2, "0")}:00`);
  }

  // Get events for a specific time slot
  const getEventsForTimeSlot = (time: string): CalendarEvent[] => {
    return dayEvents.filter((event) => {
      const eventTime = event.start_time || "00:00";
      const eventHour = parseInt(eventTime.split(":")[0]);
      const slotHour = parseInt(time.split(":")[0]);
      return eventHour === slotHour;
    });
  };

  return (
    <Card className="p-6">
      {/* Date Header */}
      <div className="mb-6 pb-4 border-b">
        <h2 className="text-2xl font-bold">
          {currentDate.toLocaleDateString(
            i18n.language === "en" ? "en-US" : "vi-VN",
            {
              weekday: "long",
              year: "numeric",
              month: "long",
              day: "numeric",
            },
          )}
        </h2>
        <p className="text-muted-foreground">
          {t("calendar.eventsCount", { count: dayEvents.length })}
        </p>
      </div>

      {/* All-day events */}
      {dayEvents.filter((e) => e.all_day).length > 0 && (
        <div className="mb-6">
          <div className="text-sm font-semibold text-muted-foreground mb-2">
            {t("calendar.allDay")}
          </div>
          <div className="space-y-2">
            {dayEvents
              .filter((e) => e.all_day)
              .map((event) => (
                <div
                  key={event.id}
                  className="p-3 border rounded-lg bg-purple-50 border-purple-200 cursor-pointer hover:bg-purple-100"
                  onClick={() => onEventClick(event)}
                >
                  <div className="font-semibold">{event.title}</div>
                  {event.description && (
                    <div className="text-sm text-muted-foreground line-clamp-1">
                      {event.description}
                    </div>
                  )}
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Timeline */}
      <div className="space-y-4">
        {timeSlots.map((time) => {
          const slotEvents = getEventsForTimeSlot(time);

          return (
            <div key={time} className="flex gap-4">
              {/* Time label */}
              <div className="w-20 text-sm text-muted-foreground font-medium pt-1">
                {time}
              </div>

              {/* Events */}
              <div
                className="flex-1 min-h-[50px] cursor-pointer hover:bg-muted/30 rounded-lg p-2 transition-colors"
                onClick={() => onTimeSlotClick?.(currentDate, time)}
                title={t("calendar.clickToCreate")}
              >
                {slotEvents.length > 0 ? (
                  <div
                    className="grid gap-2"
                    style={{
                      gridTemplateColumns:
                        slotEvents.length > 1
                          ? `repeat(${Math.min(slotEvents.length, 3)}, 1fr)`
                          : "1fr",
                    }}
                  >
                    {slotEvents.map((event, idx) => {
                      const typeStyle = getEventTypeStyle(event.event_type);
                      return (
                        <div
                          key={event.id}
                          className="p-3 border rounded-lg cursor-pointer hover:shadow-md hover:brightness-95 transition-all flex flex-col gap-1"
                          style={{
                            backgroundColor: `${typeStyle.color}15`,
                            borderColor: `${typeStyle.color}35`,
                            color: typeStyle.color,
                            gridColumn:
                              slotEvents.length > 3 && idx >= 3
                                ? "span 1"
                                : undefined,
                          }}
                          onClick={(e) => {
                            e.stopPropagation();
                            onEventClick(event);
                          }}
                        >
                          <div className="flex items-start justify-between w-full">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5 font-semibold text-sm">
                                <span className="text-base flex-shrink-0">{typeStyle.emoji}</span>
                                <span className="truncate">{event.title}</span>
                              </div>
                            {event.description && (
                              <div className="text-sm text-muted-foreground line-clamp-2 mt-1">
                                {event.description}
                              </div>
                            )}

                            {/* Event details */}
                            <div className="flex flex-wrap gap-3 mt-2 text-sm">
                              <div className="flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {event.start_time} - {event.end_time}
                              </div>
                              {event.location && (
                                <div className="flex items-center gap-1">
                                  <MapPin className="w-3 h-3" />
                                  {event.location}
                                </div>
                              )}
                              {event.meeting_link && (
                                <div className="flex items-center gap-1">
                                  <Video className="w-3 h-3" />
                                  <a
                                    href={event.meeting_link}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-blue-600 hover:underline"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    {t("calendar.details.meetingLink")}
                                  </a>
                                </div>
                              )}
                              </div>
                            </div>

                            <Badge
                              variant="outline"
                              className="ml-2 shrink-0 font-medium px-2 py-0.5 border"
                              style={{
                                backgroundColor: `${typeStyle.color}15`,
                                color: typeStyle.color,
                                borderColor: `${typeStyle.color}35`,
                              }}
                            >
                              {typeStyle.name}
                            </Badge>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="h-12 border-t border-dashed border-muted-foreground/20" />
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* No events message */}
      {dayEvents.filter((e) => !e.all_day).length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          {t("calendar.noEvents")}
        </div>
      )}
    </Card>
  );
}
