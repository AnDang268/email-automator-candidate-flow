/**
 * Events List Component - Vercel Standard Pattern
 *
 * Display events with filters, bulk operations, and CRUD actions
 * Following Vercel UI Design System Pattern 8
 */

import { useState, useMemo } from "react";
import { CalendarEvent } from "@/services/calendarEventService";
import { useTranslation } from "react-i18next";
import { getEventTypeStyle } from "@/utils/calendarHelpers";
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
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Calendar,
  Clock,
  MapPin,
  Video,
  Trash2,
  Edit,
  AlertTriangle,
  Search,
  Filter,
  X,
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

const stripHtml = (html: string) => {
  if (!html) return "";
  return html.replace(/<[^>]*>/g, "");
};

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
  onEventEdit,
}: EventsListProps) {
  const { t, i18n } = useTranslation();
  const { toast } = useToast();
  const [filterType, setFilterType] = useState<FilterType>("all");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkDeleteDialogOpen, setBulkDeleteDialogOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [eventTypeFilter, setEventTypeFilter] = useState<string>("all");
  const pageSize = 10;

  // Helper functions
  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString(
      i18n.language === "en" ? "en-US" : "vi-VN",
      {
        weekday: "short",
        year: "numeric",
        month: "short",
        day: "numeric",
      },
    );
  };

  const formatTime = (time?: string) => {
    if (!time) return "";
    return time;
  };

  // Style and color helpers are now loaded from calendarHelpers

  const isEventPast = (event: CalendarEvent) => {
    const now = new Date();
    const eventDate = new Date(event.start_date);
    return eventDate < now;
  };

  const isEventProtected = (event: CalendarEvent) => {
    // Events happening today or in the future cannot be bulk deleted
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const eventDate = new Date(event.start_date);
    return eventDate >= today;
  };

  // Get unique event types from all events
  const uniqueEventTypes = useMemo(() => {
    const types = new Set(events.map((e) => e.event_type));
    return Array.from(types).sort();
  }, [events]);

  // Filter and paginate events
  const filteredEvents = useMemo(() => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);

    return events.filter((event) => {
      const eventDate = new Date(event.start_date);
      eventDate.setHours(0, 0, 0, 0);

      // Time-based filter
      let passesTimeFilter = true;
      switch (filterType) {
        case "upcoming":
          passesTimeFilter = eventDate >= now;
          break;
        case "past":
          passesTimeFilter = eventDate < now;
          break;
        default:
          passesTimeFilter = true;
      }

      // Event type filter
      const passesEventTypeFilter =
        eventTypeFilter === "all" || event.event_type === eventTypeFilter;

      // Search filter
      const passesSearchFilter =
        searchQuery === "" ||
        event.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (event.description &&
          event.description
            .toLowerCase()
            .includes(searchQuery.toLowerCase())) ||
        (event.location &&
          event.location.toLowerCase().includes(searchQuery.toLowerCase()));

      return passesTimeFilter && passesEventTypeFilter && passesSearchFilter;
    });
  }, [events, filterType, eventTypeFilter, searchQuery]);

  const totalCount = events.length;
  const upcomingCount = events.filter((e) => !isEventPast(e)).length;
  const pastCount = totalCount - upcomingCount;

  // Pagination
  const totalPages = Math.ceil(filteredEvents.length / pageSize);
  const startIndex = (currentPage - 1) * pageSize;
  const paginatedEvents = filteredEvents.slice(
    startIndex,
    startIndex + pageSize,
  );

  // Selection handlers
  const handleSelectToggle = (eventId: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(eventId)) {
      newSelected.delete(eventId);
    } else {
      newSelected.add(eventId);
    }
    setSelectedIds(newSelected);
  };

  const handleSelectAll = () => {
    if (selectedIds.size === paginatedEvents.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(paginatedEvents.map((e) => e.id).filter(Boolean)));
    }
  };

  // CRUD operations
  const handleDelete = async (eventId: string) => {
    const result = await CalendarEventService.deleteEvent(eventId);
    if (result.success) {
      onEventDeleted(eventId);
      toast({
        title: t("common.success"),
        description: t("calendar.eventDeleted"),
      });
    } else {
      toast({
        title: t("common.error"),
        description: result.error || t("calendar.errorLoadingDesc"),
        variant: "destructive",
      });
    }
  };

  const handleBulkDelete = async () => {
    let successCount = 0;
    let errorCount = 0;

    for (const eventId of selectedIds) {
      try {
        const result = await CalendarEventService.deleteEvent(eventId);
        if (result.success) {
          onEventDeleted(eventId);
          successCount++;
        } else {
          errorCount++;
        }
      } catch (error) {
        errorCount++;
        console.error(`Failed to delete event ${eventId}:`, error);
      }
    }

    setSelectedIds(new Set());
    setBulkDeleteDialogOpen(false);

    if (successCount > 0) {
      toast({
        title: t("common.success"),
        description: t("calendar.eventDeleted"),
      });
    }
    if (errorCount > 0) {
      toast({
        title: t("common.error"),
        description: t("calendar.errorLoadingDesc"),
        variant: "destructive",
      });
    }
  };

  // Reset pagination when filter changes
  const handleFilterChange = (newFilter: FilterType) => {
    setFilterType(newFilter);
    setCurrentPage(1);
    setSelectedIds(new Set());
  };

  // Reset all filters
  const handleClearFilters = () => {
    setSearchQuery("");
    setEventTypeFilter("all");
    setFilterType("all");
    setCurrentPage(1);
    setSelectedIds(new Set());
  };

  // Check if any filter is active
  const hasActiveFilters =
    searchQuery !== "" || eventTypeFilter !== "all" || filterType !== "all";

  if (events.length === 0) {
    return (
      <Card className="p-8">
        <div className="text-center">
          <Calendar className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">
            {t("calendar.noEvents")}
          </h3>
          <p className="text-muted-foreground">{t("calendar.clickToCreate")}</p>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with Filter Buttons */}
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
              <div>
                <CardTitle>{t("calendar.viewList")}</CardTitle>
                <CardDescription>
                  {t("interviewer.pageText")} {currentPage} / {totalPages} -{" "}
                  {t("hr.showingResults", {
                    start: startIndex + 1,
                    end: Math.min(startIndex + pageSize, filteredEvents.length),
                    total: filteredEvents.length,
                  })}
                  {hasActiveFilters && ` (${t("common.settings")})`}
                </CardDescription>
              </div>

              {/* Time-based Filter Buttons */}
              <div className="flex gap-2 flex-wrap">
                <Button
                  variant={filterType === "all" ? "default" : "outline"}
                  size="sm"
                  onClick={() => handleFilterChange("all")}
                  className="min-h-[44px] md:min-h-[40px]"
                >
                  {t("calendar.all")} ({totalCount})
                </Button>
                <Button
                  variant={filterType === "upcoming" ? "default" : "outline"}
                  size="sm"
                  onClick={() => handleFilterChange("upcoming")}
                  className="min-h-[44px] md:min-h-[40px]"
                >
                  {t("calendar.upcomingEvents")} ({upcomingCount})
                </Button>
                <Button
                  variant={filterType === "past" ? "default" : "outline"}
                  size="sm"
                  onClick={() => handleFilterChange("past")}
                  className="min-h-[44px] md:min-h-[40px]"
                >
                  {i18n.language === "en" ? "Past" : "Đã qua"} ({pastCount})
                </Button>
              </div>
            </div>

            {/* Advanced Filters */}
            <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-end">
              {/* Search Input */}
              <div className="flex-1 w-full">
                <label className="text-sm font-medium text-muted-foreground mb-1.5 block">
                  {t("hr.searchPlaceholder").split(" ")[0]}
                </label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder={t("interviewer.searchPlaceholder")}
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="pl-9 min-h-[44px] md:min-h-[40px]"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery("")}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Event Type Filter */}
              <div className="w-full sm:w-[220px]">
                <label className="text-sm font-medium text-muted-foreground mb-1.5 block">
                  {t("calendar.eventType")}
                </label>
                <Select
                  value={eventTypeFilter}
                  onValueChange={(value) => {
                    setEventTypeFilter(value);
                    setCurrentPage(1);
                  }}
                >
                  <SelectTrigger className="min-h-[44px] md:min-h-[40px]">
                    <Filter className="w-4 h-4 mr-2" />
                    <SelectValue placeholder={t("calendar.eventType")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t("calendar.all")}</SelectItem>
                    {uniqueEventTypes.map((type) => (
                      <SelectItem key={type} value={type}>
                        {type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Clear Filters Button */}
              {hasActiveFilters && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleClearFilters}
                  className="min-h-[44px] md:min-h-[40px] whitespace-nowrap"
                >
                  <X className="w-4 h-4 mr-2" />
                  {t("mobileTicket.clearFilters")}
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* Bulk Selection Toolbar */}
          {paginatedEvents.length > 0 && (
            <div className="flex items-center gap-4 mb-4">
              <div className="flex items-center gap-2">
                <Checkbox
                  checked={
                    selectedIds.size === paginatedEvents.length &&
                    paginatedEvents.length > 0
                  }
                  onCheckedChange={handleSelectAll}
                  aria-label={t("hr.selectAll")}
                />
                <span className="text-sm">
                  {selectedIds.size > 0
                    ? `${t("hr.showingResults", { start: selectedIds.size, end: paginatedEvents.length, total: paginatedEvents.length }).split("-")[0].trim()}`
                    : t("hr.selectAll")}
                </span>
              </div>

              {/* Bulk Actions */}
              {selectedIds.size > 0 && (
                <div className="flex gap-2">
                  <Button
                    onClick={() => setBulkDeleteDialogOpen(true)}
                    variant="destructive"
                    size="sm"
                    className="min-h-[44px] md:min-h-[40px]"
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    {t("hr.bulkDeleteBtn")} ({selectedIds.size})
                  </Button>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Events Table */}
      {filteredEvents.length === 0 ? (
        <Card className="p-8">
          <div className="text-center">
            <AlertTriangle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">
              {t("calendar.noEvents")}
            </h3>
            <p className="text-muted-foreground mb-4">
              {filterType === "all"
                ? t("calendar.noEvents")
                : `${t("calendar.noEvents")} (${filterType})`}
            </p>
          </div>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[50px]"></TableHead>
                    <TableHead>
                      {t("calendar.details.description").split(" ")[0]}
                    </TableHead>
                    <TableHead>{t("calendar.details.type")}</TableHead>
                    <TableHead>
                      {t("mobileTicket.auditDate").split(" ")[0]}
                    </TableHead>
                    <TableHead>{t("calendar.details.time")}</TableHead>
                    <TableHead>{t("calendar.details.location")}</TableHead>
                    <TableHead className="text-right">
                      {t("profile.actions")}
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedEvents.map((event) => (
                    <TableRow
                      key={event.id}
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() => onEventClick(event)}
                    >
                      <TableCell>
                        <Checkbox
                          checked={selectedIds.has(event.id!)}
                          onCheckedChange={() => handleSelectToggle(event.id!)}
                          disabled={isEventProtected(event)}
                          onClick={(e) => e.stopPropagation()}
                          className={
                            isEventProtected(event)
                              ? "opacity-50 cursor-not-allowed"
                              : ""
                          }
                          aria-label={`Select ${event.title}`}
                        />
                      </TableCell>

                      <TableCell className="font-medium">
                        <div>
                          <div className="flex items-center gap-2">
                            {event.title}
                            {isEventProtected(event) && (
                              <Badge variant="outline" className="text-xs">
                                {
                                  t(
                                    "calendar.details.confirmDeleteTitle",
                                  ).split(" ")[0]
                                }
                              </Badge>
                            )}
                          </div>
                          {event.description && (
                            <div className="text-sm text-muted-foreground line-clamp-1">
                              {stripHtml(event.description)}
                            </div>
                          )}
                        </div>
                      </TableCell>

                      <TableCell>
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
                      </TableCell>

                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-muted-foreground" />
                          {formatDate(event.start_date)}
                        </div>
                      </TableCell>

                      <TableCell>
                        {event.all_day ? (
                          <Badge variant="outline">
                            {t("calendar.allDay")}
                          </Badge>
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
                              <span className="line-clamp-1">
                                {event.location}
                              </span>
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
                                {t("calendar.details.meetingLink")}
                              </a>
                            </div>
                          )}
                        </div>
                      </TableCell>

                      <TableCell className="text-right">
                        <div className="flex items-center gap-1 justify-end">
                          {/* Edit Button */}
                          {onEventEdit && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                onEventEdit(event);
                              }}
                              className="min-h-[44px] md:min-h-[40px]"
                            >
                              <Edit className="w-4 h-4 text-blue-600" />
                            </Button>
                          )}

                          {/* Delete Button */}
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={(e) => e.stopPropagation()}
                                className="min-h-[44px] md:min-h-[40px]"
                              >
                                <Trash2 className="w-4 h-4 text-red-600" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>
                                  {t("calendar.details.confirmDeleteTitle")}
                                </AlertDialogTitle>
                                <AlertDialogDescription>
                                  {t("calendar.details.confirmDeleteDesc", {
                                    title: event.title,
                                  })}
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>
                                  {t("mobileTicket.cancel")}
                                </AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() =>
                                    event.id && handleDelete(event.id)
                                  }
                                  className="bg-red-600 hover:bg-red-700"
                                >
                                  {t("mobileTicket.delete")}
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Pagination - Always show for better UX */}
      {filteredEvents.length > 0 && (
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="text-sm text-muted-foreground">
                {t("hr.showingResults", {
                  start: startIndex + 1,
                  end: Math.min(startIndex + pageSize, filteredEvents.length),
                  total: filteredEvents.length,
                })}
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                  className="min-h-[44px] md:min-h-[40px]"
                >
                  {t("calendar.previous")}
                </Button>
                <span className="text-sm px-3 py-2 bg-muted rounded">
                  {t("interviewer.pageText")} {currentPage} / {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setCurrentPage(Math.min(totalPages, currentPage + 1))
                  }
                  disabled={currentPage === totalPages}
                  className="min-h-[44px] md:min-h-[40px]"
                >
                  {t("calendar.next")}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Bulk Delete Confirmation Dialog */}
      <AlertDialog
        open={bulkDeleteDialogOpen}
        onOpenChange={setBulkDeleteDialogOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("calendar.details.confirmDeleteTitle")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t("mobileTicket.confirmBulkDeleteDesc", {
                count: selectedIds.size,
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("mobileTicket.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleBulkDelete}
              className="bg-red-600 hover:bg-red-700"
            >
              {t("mobileTicket.delete")} {selectedIds.size}{" "}
              {t("calendar.details.description").split(" ")[0].toLowerCase()}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
