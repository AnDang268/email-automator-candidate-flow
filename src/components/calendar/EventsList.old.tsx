/**
 * Events List Component - Vercel Standard Pattern
 *
 * Display events with filters, bulk operations, and CRUD actions
 * Following Vercel UI Design System Pattern 8
 */

import { useState, useMemo } from "react";
import { CalendarEvent } from "@/services/calendarEventService";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Calendar,
  Clock,
  MapPin,
  Video,
  Trash2,
  Edit,
  CheckCircle,
  XCircle,
  AlertTriangle,
} from "lucide-react";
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
import { CalendarEventService } from "@/services/calendarEventService";
import { useToast } from "@/hooks/use-toast";

type FilterType = "all" | "upcoming" | "past";

interface EventsListProps {
  events: CalendarEvent[];
  onEventClick: (event: CalendarEvent) => void;
  onEventUpdated: (event: CalendarEvent) => void;
  onEventDeleted: (eventId: string) => void;
  onEventEdit?: (event: CalendarEvent) => void;
}

export default function EventsList({
  events,
  onEventClick,
  onEventUpdated,
  onEventDeleted,
}: EventsListProps) {
  const { toast } = useToast();

  const handleDelete = async (eventId: string) => {
    const result = await CalendarEventService.deleteEvent(eventId);
    if (result.success) {
      onEventDeleted(eventId);
    } else {
      toast({
        title: "Lỗi",
        description: result.error || "Không thể xóa sự kiện",
        variant: "destructive",
      });
    }
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("vi-VN", {
      weekday: "short",
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const formatTime = (time?: string) => {
    if (!time) return "";
    return time;
  };

  const getEventTypeColor = (type: string) => {
    const colors: Record<string, string> = {
      interview: "bg-blue-100 text-blue-800",
      meeting: "bg-purple-100 text-purple-800",
      holiday: "bg-red-100 text-red-800",
      training: "bg-green-100 text-green-800",
      company_event: "bg-yellow-100 text-yellow-800",
      deadline: "bg-orange-100 text-orange-800",
      other: "bg-gray-100 text-gray-800",
    };
    return colors[type] || colors.other;
  };

  if (events.length === 0) {
    return (
      <div className="text-center py-12">
        <Calendar className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
        <p className="text-muted-foreground">Không có sự kiện nào</p>
      </div>
    );
  }

  return (
    <div className="border rounded-lg">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Tiêu đề</TableHead>
            <TableHead>Loại</TableHead>
            <TableHead>Ngày</TableHead>
            <TableHead>Thời gian</TableHead>
            <TableHead>Địa điểm</TableHead>
            <TableHead className="text-right">Thao tác</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {events.map((event) => (
            <TableRow
              key={event.id}
              className="cursor-pointer hover:bg-muted/50"
              onClick={() => onEventClick(event)}
            >
              <TableCell className="font-medium">
                <div>
                  <div>{event.title}</div>
                  {event.description && (
                    <div className="text-sm text-muted-foreground line-clamp-1">
                      {event.description}
                    </div>
                  )}
                </div>
              </TableCell>

              <TableCell>
                <Badge className={getEventTypeColor(event.event_type)}>
                  {event.event_type}
                </Badge>
              </TableCell>

              <TableCell>
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-muted-foreground" />
                  {formatDate(event.start_date)}
                </div>
              </TableCell>

              <TableCell>
                {event.all_day ? (
                  <Badge variant="outline">Cả ngày</Badge>
                ) : (
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-muted-foreground" />
                    {formatTime(event.start_time)} -{" "}
                    {formatTime(event.end_time)}
                  </div>
                )}
              </TableCell>

              <TableCell>
                <div className="space-y-1">
                  {event.location && (
                    <div className="flex items-center gap-2 text-sm">
                      <MapPin className="w-3 h-3 text-muted-foreground" />
                      {event.location}
                    </div>
                  )}
                  {event.meeting_link && (
                    <div className="flex items-center gap-2 text-sm">
                      <Video className="w-3 h-3 text-muted-foreground" />
                      <a
                        href={event.meeting_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline"
                        onClick={(e) => e.stopPropagation()}
                      >
                        Link meeting
                      </a>
                    </div>
                  )}
                </div>
              </TableCell>

              <TableCell className="text-right">
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Trash2 className="w-4 h-4 text-red-600" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Xóa sự kiện</AlertDialogTitle>
                      <AlertDialogDescription>
                        Bạn có chắc muốn xóa sự kiện "{event.title}"? Hành động
                        này không thể hoàn tác.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Hủy</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() => event.id && handleDelete(event.id)}
                        className="bg-red-600 hover:bg-red-700"
                      >
                        Xóa
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
