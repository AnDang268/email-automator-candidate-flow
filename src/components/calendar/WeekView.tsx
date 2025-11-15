/**
 * Week View Component
 *
 * Display calendar events in a week timeline view
 */

import { CalendarEvent } from '@/services/calendarEventService';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface WeekViewProps {
  currentDate: Date;
  events: CalendarEvent[];
  onEventClick: (event: CalendarEvent) => void;
}

export default function WeekView({
  currentDate,
  events,
  onEventClick,
}: WeekViewProps) {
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

  // Get events for a specific date
  const getEventsForDate = (date: Date): CalendarEvent[] => {
    const dateStr = date.toISOString().split('T')[0];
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
                p-3 border rounded-lg
                ${isTodayDate ? 'border-blue-500 border-2 bg-blue-50' : ''}
              `}
            >
              {/* Date header */}
              <div className="text-center mb-3">
                <div className="text-xs text-muted-foreground">
                  {date.toLocaleDateString('vi-VN', { weekday: 'short' })}
                </div>
                <div
                  className={`
                    text-lg font-semibold
                    ${isTodayDate ? 'text-blue-600' : ''}
                  `}
                >
                  {date.getDate()}
                </div>
              </div>

              {/* Events */}
              <div className="space-y-2">
                {dayEvents.map((event) => (
                  <div
                    key={event.id}
                    className="text-xs p-2 rounded bg-blue-100 text-blue-800 cursor-pointer hover:bg-blue-200"
                    onClick={() => onEventClick(event)}
                  >
                    <div className="font-semibold">{event.start_time}</div>
                    <div className="truncate">{event.title}</div>
                  </div>
                ))}
                {dayEvents.length === 0 && (
                  <div className="text-xs text-muted-foreground text-center py-4">
                    Không có sự kiện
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
