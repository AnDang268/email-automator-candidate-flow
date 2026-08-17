/**
 * Calendar Event Service
 *
 * Handles CRUD operations for calendar events and integration with Google Calendar
 *
 * Features:
 * - Create, update, delete calendar events
 * - Sync with Google Calendar
 * - Check room availability
 * - Handle recurring events
 * - Get upcoming/today's events
 */

import { supabase } from "@/integrations/supabase/client";
import {
  GoogleCalendarService,
  CalendarEvent as GoogleCalendarEvent,
} from "./googleCalendarService";

export interface CalendarEventAttendee {
  email: string;
  name?: string;
  status?: "pending" | "accepted" | "declined" | "tentative";
  isOrganizer?: boolean;
}

export interface CalendarEvent {
  id?: string;
  title: string;
  description?: string;
  event_type: string;
  start_date: string; // YYYY-MM-DD
  start_time?: string; // HH:MM
  end_date: string;
  end_time?: string;
  all_day?: boolean;
  location?: string;
  meeting_link?: string;
  meeting_room_id?: string;
  organizer_id?: string;
  organizer_name?: string;
  organizer_email?: string;
  attendees?: CalendarEventAttendee[];
  reminders?: Array<{
    minutes_before: number;
    method: "email" | "notification";
  }>;
  recurrence_rule?: string; // RRULE format
  related_entity_type?: string;
  related_entity_id?: string;
  created_by?: string;
  google_calendar_id?: string;
  google_calendar_synced?: boolean;
  status?: "scheduled" | "cancelled" | "completed" | "rescheduled";
  created_at?: string;
  updated_at?: string;
}

export interface CalendarEventFilter {
  event_type?: string;
  start_date?: string;
  end_date?: string;
  meeting_room_id?: string;
  created_by?: string;
  related_entity_type?: string;
  include_cancelled?: boolean;
}

export interface RoomAvailability {
  is_available: boolean;
  conflicting_events?: CalendarEvent[];
}

export class CalendarEventService {
  /**
   * Create a new calendar event
   */

  /**
   * Broadcast event notification to multiple recipients
   */
  static async broadcastEvent(
    eventId: string,
    eventData: {
      title: string;
      description?: string;
      start_time: string;
      start_date?: string;
      creator_id: string;
    },
    options: {
      type: "ALL" | "CUSTOM" | "DEPARTMENT";
      recipients?: string[];
      departments?: string[];
    },
  ): Promise<{ success: boolean; count?: number; error?: string }> {
    try {
      // 1. Defensively format start_time to a valid ISO timestamp if it's a time-only string (e.g. "09:00")
      let formattedStartTime = eventData.start_time;
      if (eventData.start_time && !eventData.start_time.includes("-") && !eventData.start_time.includes("T")) {
        const startDate = eventData.start_date || new Date().toISOString().split("T")[0];
        const [hours, minutes] = eventData.start_time.split(":");
        const date = new Date(startDate);
        date.setHours(parseInt(hours, 10) || 0);
        date.setMinutes(parseInt(minutes, 10) || 0);
        date.setSeconds(0);
        formattedStartTime = date.toISOString();
      }

      // 2. Defensively ensure creator_id is a valid UUID
      let creatorId = eventData.creator_id;
      if (!creatorId || creatorId.trim() === "") {
        const { data: { user } } = await supabase.auth.getUser();
        creatorId = user?.id || "";
      }

      const { data, error } = await supabase.rpc("broadcast_calendar_event", {
        p_event_id: eventId,
        p_title: eventData.title,
        p_description: eventData.description || "",
        p_start_time: formattedStartTime,
        p_start_date: eventData.start_date || null,
        p_creator_id: creatorId,
        p_notification_type: options.type,
        p_target_recipients: options.recipients || [],
        p_target_departments: options.departments || [],
      });

      if (error) throw error;

      return {
        success: true,
        count: data?.count || 0,
      };
    } catch (error: any) {
      console.error("Error broadcasting event:", error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  static async createEvent(event: CalendarEvent): Promise<{
    success: boolean;
    data?: CalendarEvent;
    error?: string;
  }> {
    try {
      console.log("📅 Creating calendar event:", event.title);

      // Get current user
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        return { success: false, error: "User not authenticated" };
      }

      // Check for duplicate event (same title, date, time, related_entity_id)
      let duplicateQuery = supabase
        .from("calendar_events")
        .select("id, title, start_date, start_time")
        .eq("title", event.title)
        .eq("start_date", event.start_date)
        .eq("status", "scheduled");

      if (event.start_time) {
        duplicateQuery = duplicateQuery.eq("start_time", event.start_time);
      }

      if (event.related_entity_id) {
        duplicateQuery = duplicateQuery.eq(
          "related_entity_id",
          event.related_entity_id,
        );
      }

      const { data: duplicates, error: dupError } = await duplicateQuery;

      if (!dupError && duplicates && duplicates.length > 0) {
        console.log("⚠️ Duplicate calendar event detected:", duplicates[0]);
        return {
          success: false,
          error: `Lịch đã tồn tại: ${event.title} vào ngày ${event.start_date} lúc ${event.start_time || "cả ngày"}`,
        };
      }

      // Get user profile for organizer info
      const { data: userProfile } = await supabase
        .from("users")
        .select("full_name, email")
        .eq("id", user.id)
        .single();

      // Check room availability if room is specified
      if (event.meeting_room_id) {
        const availability = await this.checkRoomAvailability(
          event.meeting_room_id,
          event.start_date,
          event.start_time || "00:00",
          event.end_date,
          event.end_time || "23:59",
        );

        if (!availability.is_available) {
          return {
            success: false,
            error: "Phòng họp đã được đặt trong thời gian này",
          };
        }
      }

      // Prepare event data
      const eventData: Record<string, unknown> = {
        title: event.title,
        description: event.description,
        event_type: event.event_type,
        start_date: event.start_date,
        start_time: event.start_time,
        end_date: event.end_date,
        end_time: event.end_time,
        all_day: event.all_day || false,
        location: event.location,
        meeting_link: event.meeting_link,
        meeting_room_id: event.meeting_room_id,
        organizer_id: user.id,
        organizer_name: userProfile?.full_name || user.email || "Unknown",
        organizer_email: userProfile?.email || user.email || "",
        attendees: event.attendees || [],
        reminders: event.reminders || [],
        recurrence_rule: event.recurrence_rule,
        related_entity_type: event.related_entity_type,
        related_entity_id: event.related_entity_id,
        created_by: user.id,
      };

      // Map related_entity_id to specific foreign key columns
      if (
        event.related_entity_type === "interview_schedule" &&
        event.related_entity_id
      ) {
        eventData.interview_schedule_id = event.related_entity_id;
      }

      // Insert into database
      const { data: createdEvent, error: dbError } = await supabase
        .from("calendar_events")
        .insert(eventData)
        .select()
        .single();

      if (dbError) throw dbError;

      console.log("✅ Calendar event created:", createdEvent.id);

      // Sync with Google Calendar if user has it connected
      const isGoogleConnected = await GoogleCalendarService.isConnected();
      if (isGoogleConnected) {
        await this.syncToGoogleCalendar(createdEvent);
      }

      return {
        success: true,
        data: createdEvent,
      };
    } catch (error) {
      console.error("❌ Error creating calendar event:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  /**
   * Update calendar event
   */
  static async updateEvent(
    eventId: string,
    updates: Partial<CalendarEvent>,
  ): Promise<{ success: boolean; data?: CalendarEvent; error?: string }> {
    try {
      console.log("📝 Updating calendar event:", eventId);

      // Get existing event
      const { data: existingEvent, error: fetchError } = await supabase
        .from("calendar_events")
        .select("*")
        .eq("id", eventId)
        .single();

      if (fetchError || !existingEvent) {
        return { success: false, error: "Event not found" };
      }

      // Check room availability if room is being changed or time is being changed
      if (updates.meeting_room_id || updates.start_date || updates.start_time) {
        const roomId = updates.meeting_room_id || existingEvent.meeting_room_id;
        const startDate = updates.start_date || existingEvent.start_date;
        const startTime =
          updates.start_time || existingEvent.start_time || "00:00";
        const endDate = updates.end_date || existingEvent.end_date;
        const endTime = updates.end_time || existingEvent.end_time || "23:59";

        if (roomId) {
          const availability = await this.checkRoomAvailability(
            roomId,
            startDate,
            startTime,
            endDate,
            endTime,
            eventId, // Exclude current event from conflict check
          );

          if (!availability.is_available) {
            return {
              success: false,
              error: "Phòng họp đã được đặt trong thời gian này",
            };
          }
        }
      }

      // Sanitize updates to ensure only valid columns are sent
      const safeUpdates: any = {};
      const allowedColumns = [
        "title",
        "description",
        "event_type",
        "start_date",
        "start_time",
        "end_date",
        "end_time",
        "all_day",
        "location",
        "meeting_link",
        "meeting_room_id",
        "organizer_name",
        "organizer_email",
        "attendees",
        "reminders",
        "recurrence_rule",
        "status",
        "google_calendar_id",
        "google_calendar_synced",
      ];

      for (const key of allowedColumns) {
        if (key in updates) {
          safeUpdates[key] = (updates as any)[key];
        }
      }

      // Update event
      const { data: updatedEvents, error: updateError } = await supabase
        .from("calendar_events")
        .update(safeUpdates)
        .eq("id", eventId)
        .select();

      if (updateError) throw updateError;

      const updatedEvent = updatedEvents?.[0];

      // Check if update actually happened (RLS policy might silently prevent it)
      if (!updatedEvent) {
        console.error(
          "❌ Update did not return data - possibly blocked by RLS policy or event not found",
        );
        return {
          success: false,
          error: "Không tìm thấy sự kiện hoặc bạn không có quyền chỉnh sửa.",
        };
      }

      console.log("✅ Calendar event updated:", eventId, updatedEvent);

      // Sync with Google Calendar if connected
      if (existingEvent.google_calendar_id) {
        await this.syncUpdateToGoogleCalendar(updatedEvent);
      }

      return {
        success: true,
        data: updatedEvent,
      };
    } catch (error) {
      console.error("❌ Error updating calendar event:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  /**
   * Delete calendar event (soft delete)
   */
  static async deleteEvent(eventId: string): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      console.log("🗑️ Deleting calendar event:", eventId);

      // Get event details for Google Calendar deletion
      const { data: event, error: fetchError } = await supabase
        .from("calendar_events")
        .select("*")
        .eq("id", eventId)
        .single();

      if (fetchError || !event) {
        return { success: false, error: "Event not found" };
      }

      // Soft delete by marking as cancelled
      const { data: updatedEvent, error: deleteError } = await supabase
        .from("calendar_events")
        .update({ status: "cancelled" })
        .eq("id", eventId)
        .select()
        .single();

      if (deleteError) throw deleteError;

      // Check if update actually happened (RLS policy might silently prevent it)
      if (!updatedEvent || updatedEvent.status !== "cancelled") {
        console.error(
          "❌ Update did not take effect - possibly blocked by RLS policy",
        );
        return {
          success: false,
          error:
            "Không có quyền xóa sự kiện này. Chỉ người tạo mới có thể xóa.",
        };
      }

      console.log("✅ Calendar event marked as cancelled:", eventId);

      // Delete from Google Calendar if synced
      if (event.google_calendar_id) {
        await GoogleCalendarService.deleteEvent(event.google_calendar_id);
      }

      return { success: true };
    } catch (error) {
      console.error("❌ Error deleting calendar event:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  /**
   * Get calendar events with filters
   * Uses database function to get all accessible events (owned + shared + attended + public)
   */
  static async getEvents(
    filter?: CalendarEventFilter,
  ): Promise<CalendarEvent[]> {
    try {
      // Get current user
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        console.warn("User not authenticated, returning empty events");
        return [];
      }

      // Determine date range
      const startDate =
        filter?.start_date ||
        new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
          .toISOString()
          .split("T")[0]; // Default: 30 days ago
      const endDate =
        filter?.end_date ||
        new Date(Date.now() + 90 * 24 * 60 * 60 * 1000)
          .toISOString()
          .split("T")[0]; // Default: 90 days ahead

      console.log("📅 Fetching accessible calendar events:", {
        userId: user.id,
        startDate,
        endDate,
        filters: filter,
      });

      let data: any[] = [];
      let useDirectQuery = false;

      // Try database function first
      try {
        const { data: rpcData, error: rpcError } = await supabase.rpc(
          "get_accessible_calendar_events",
          {
            user_uuid: user.id,
            start_date_param: startDate,
            end_date_param: endDate,
          },
        );

        if (rpcError) {
          console.warn(
            "⚠️ RPC function failed, falling back to direct query:",
            rpcError,
          );
          useDirectQuery = true;
        } else {
          // Filter out cancelled events from RPC results
          data = (rpcData || []).filter((e: any) => e.status !== "cancelled");
          console.log(
            `✅ RPC returned ${rpcData?.length || 0} events, after filtering cancelled: ${data.length}`,
          );
        }
      } catch (rpcError) {
        console.warn("⚠️ RPC function error, using direct query:", rpcError);
        useDirectQuery = true;
      }

      // Fallback to direct table query if RPC fails
      if (useDirectQuery || data.length === 0) {
        console.log("🔄 Using direct table query as fallback...");

        let query = supabase
          .from("calendar_events")
          .select("*")
          .gte("start_date", startDate)
          .lte("end_date", endDate)
          .neq("status", "cancelled")
          .order("start_date", { ascending: true })
          .order("start_time", { ascending: true });

        // Filter by user's events (created by user or public events)
        query = query.or(`created_by.eq.${user.id},visibility.eq.public`);

        const { data: directData, error: directError } = await query;

        if (directError) {
          console.error("❌ Direct query also failed:", directError);
          throw directError;
        }

        data = directData || [];
        console.log(`✅ Direct query returned ${data.length} events`);
      }

      if (data.length === 0) {
        console.log("ℹ️ No events found in date range");
        return [];
      }

      // Apply additional filters
      let events = data;

      if (filter?.event_type && filter.event_type !== "all") {
        events = events.filter((e: any) => e.event_type === filter.event_type);
      }

      if (filter?.meeting_room_id) {
        events = events.filter(
          (e: any) => e.meeting_room_id === filter.meeting_room_id,
        );
      }

      if (filter?.created_by) {
        events = events.filter((e: any) => e.created_by === filter.created_by);
      }

      if (filter?.related_entity_type) {
        events = events.filter(
          (e: any) => e.related_entity_type === filter.related_entity_type,
        );
      }

      console.log(`📋 After filtering: ${events.length} events`);

      return events;
    } catch (error) {
      console.error("❌ Error fetching calendar events:", error);
      return [];
    }
  }

  /**
   * Get upcoming events (next 7 days)
   */
  static async getUpcomingEvents(): Promise<CalendarEvent[]> {
    try {
      const today = new Date().toISOString().split("T")[0];
      const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
        .toISOString()
        .split("T")[0];

      return await this.getEvents({
        start_date: today,
        end_date: nextWeek,
        include_cancelled: false,
      });
    } catch (error) {
      console.error("❌ Error fetching upcoming events:", error);
      return [];
    }
  }

  /**
   * Get today's events
   */
  static async getTodaysEvents(): Promise<CalendarEvent[]> {
    try {
      const today = new Date().toISOString().split("T")[0];

      return await this.getEvents({
        start_date: today,
        end_date: today,
        include_cancelled: false,
      });
    } catch (error) {
      console.error("❌ Error fetching today's events:", error);
      return [];
    }
  }

  /**
   * Get events for a specific entity (e.g., interview schedule, candidate)
   */
  static async getEventsForEntity(
    entityType: string,
    entityId: string,
  ): Promise<CalendarEvent[]> {
    try {
      return await this.getEvents({
        related_entity_type: entityType,
        include_cancelled: false,
      });
    } catch (error) {
      console.error("❌ Error fetching events for entity:", error);
      return [];
    }
  }

  /**
   * Check meeting room availability
   */
  static async checkRoomAvailability(
    roomId: string,
    startDate: string,
    startTime: string,
    endDate: string,
    endTime: string,
    excludeEventId?: string,
  ): Promise<RoomAvailability> {
    try {
      // Call database function to check availability
      const { data, error } = await supabase.rpc("is_room_available", {
        p_room_id: roomId,
        p_start_date: startDate,
        p_start_time: startTime,
        p_end_date: endDate,
        p_end_time: endTime,
        p_exclude_event_id: excludeEventId || null,
      });

      if (error) throw error;

      if (data === true) {
        return { is_available: true };
      } else {
        // Get conflicting events for details
        const { data: conflicts } = await supabase
          .from("calendar_events")
          .select("*")
          .eq("meeting_room_id", roomId)
          .neq("status", "cancelled")
          .or(`start_date.lte.${endDate},end_date.gte.${startDate}`)
          .neq("id", excludeEventId || "");

        return {
          is_available: false,
          conflicting_events: conflicts || [],
        };
      }
    } catch (error) {
      console.error("❌ Error checking room availability:", error);
      return { is_available: false };
    }
  }

  /**
   * Get all meeting rooms
   */
  static async getMeetingRooms(): Promise<any[]> {
    try {
      const { data: rooms, error } = await supabase
        .from("meeting_rooms")
        .select("*")
        .eq("is_available", true)
        .order("name");

      if (error) throw error;

      return rooms || [];
    } catch (error) {
      console.error("❌ Error fetching meeting rooms:", error);
      return [];
    }
  }

  /**
   * Get calendar event types
   */
  static async getEventTypes(): Promise<any[]> {
    try {
      const { data: types, error } = await supabase
        .from("calendar_event_types")
        .select("*")
        .eq("is_active", true)
        .order("name");

      if (error) throw error;

      return types || [];
    } catch (error) {
      console.error("❌ Error fetching event types:", error);
      return [];
    }
  }

  /**
   * Get all calendar event types (including inactive ones)
   */
  static async getAllEventTypes(): Promise<any[]> {
    try {
      const { data: types, error } = await supabase
        .from("calendar_event_types")
        .select("*")
        .order("name");

      if (error) throw error;

      return types || [];
    } catch (error) {
      console.error("❌ Error fetching all event types:", error);
      return [];
    }
  }

  /**
   * Create a new calendar event type
   */
  static async createEventType(eventType: {
    code: string;
    name: string;
    description?: string;
    color?: string;
    icon?: string;
    is_active?: boolean;
  }): Promise<any> {
    try {
      const { data, error } = await supabase
        .from("calendar_event_types")
        .insert([eventType])
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error("❌ Error creating event type:", error);
      throw error;
    }
  }

  /**
   * Update a calendar event type
   */
  static async updateEventType(
    code: string,
    eventType: Partial<{
      name: string;
      description: string;
      color: string;
      icon: string;
      is_active: boolean;
    }>
  ): Promise<any> {
    try {
      const { data, error } = await supabase
        .from("calendar_event_types")
        .update(eventType)
        .eq("code", code)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error("❌ Error updating event type:", error);
      throw error;
    }
  }

  /**
   * Delete a calendar event type
   */
  static async deleteEventType(code: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from("calendar_event_types")
        .delete()
        .eq("code", code);

      if (error) throw error;
      return true;
    } catch (error) {
      console.error("❌ Error deleting event type:", error);
      throw error;
    }
  }

  /**
   * Sync event to Google Calendar
   */
  private static async syncToGoogleCalendar(
    event: CalendarEvent,
  ): Promise<void> {
    try {
      console.log("🔄 Syncing to Google Calendar:", event.title);

      const googleEvent: GoogleCalendarEvent = {
        title: event.title,
        description: event.description,
        startDate: event.start_date,
        startTime: event.start_time,
        endDate: event.end_date,
        endTime: event.end_time,
        allDay: event.all_day,
        location: event.location,
        meetingLink: event.meeting_link,
        attendees: event.attendees?.map((a) => ({
          email: a.email,
          name: a.name,
        })),
        reminders: event.reminders?.map((r) => ({
          minutesBefore: r.minutes_before,
          method: r.method,
        })),
      };

      const result = await GoogleCalendarService.createEvent(googleEvent);

      if (result.success && result.eventId && event.id) {
        // Update local event with Google Calendar ID
        await supabase
          .from("calendar_events")
          .update({
            google_calendar_id: result.eventId,
            google_calendar_synced: true,
          })
          .eq("id", event.id);

        console.log("✅ Synced to Google Calendar:", result.eventId);
      }
    } catch (error) {
      console.error("⚠️ Failed to sync to Google Calendar:", error);
      // Don't throw - sync failure shouldn't break event creation
    }
  }

  /**
   * Sync updates to Google Calendar
   */
  private static async syncUpdateToGoogleCalendar(
    event: CalendarEvent,
  ): Promise<void> {
    try {
      if (!event.google_calendar_id) {
        // Fallback: if not synced to Google Calendar yet, try syncing now
        await this.syncToGoogleCalendar(event);
        return;
      }

      console.log("🔄 Syncing update to Google Calendar:", event.title);

      const googleEvent: Partial<GoogleCalendarEvent> = {
        title: event.title,
        description: event.description,
        startDate: event.start_date,
        startTime: event.start_time,
        endDate: event.end_date,
        endTime: event.end_time,
        location: event.location,
      };

      await GoogleCalendarService.updateEvent(
        event.google_calendar_id,
        googleEvent,
      );

      console.log("✅ Synced update to Google Calendar");
    } catch (error) {
      console.error("⚠️ Failed to sync update to Google Calendar:", error);
      // Don't throw - sync failure shouldn't break event update
    }
  }

  /**
   * Create calendar event from interview schedule
   */
  static async createEventFromInterview(
    interviewScheduleId: string,
  ): Promise<{ success: boolean; data?: CalendarEvent; error?: string }> {
    try {
      console.log(
        "📅 Creating calendar event from interview:",
        interviewScheduleId,
      );

      // Check if calendar event already exists (may have been created by database trigger)
      const { data: existingEvent, error: existingError } = await supabase
        .from("calendar_events")
        .select("*")
        .eq("interview_schedule_id", interviewScheduleId)
        .single();

      if (existingError && existingError.code !== "PGRST116") {
        // PGRST116 = no rows found, which is expected
        console.warn(
          "⚠️ Error checking existing calendar event:",
          existingError,
        );
        // Don't fail, continue to create
      }

      if (existingEvent) {
        console.log(
          "✅ Calendar event already exists (created by database trigger):",
          existingEvent.id,
        );
        return { success: true, data: existingEvent as CalendarEvent };
      }

      // Get interview schedule details with candidate info
      const { data: interview, error: fetchError } = await supabase
        .from("interview_schedules")
        .select(
          `
          *,
          candidates (
            full_name,
            email,
            position
          )
        `,
        )
        .eq("id", interviewScheduleId)
        .single();

      if (fetchError) {
        console.error("❌ Error fetching interview schedule:", fetchError);
        return {
          success: false,
          error: `Không thể lấy thông tin lịch phỏng vấn: ${fetchError.message}`,
        };
      }

      if (!interview) {
        return { success: false, error: "Interview schedule not found" };
      }

      // Extract candidate data
      const candidate = interview.candidates as any;
      const candidateName = candidate?.full_name || "Ứng viên";
      const candidateEmail = candidate?.email;
      const position = candidate?.position || "Vị trí ứng tuyển";

      // Map interview round to Vietnamese label
      const roundLabels = {
        interview_r1: "Vòng 1",
        interview_r2: "Vòng 2",
      };
      const roundLabel =
        roundLabels[interview.interview_round as keyof typeof roundLabels] ||
        interview.interview_round;

      // Create calendar event
      const event: CalendarEvent = {
        title: `Phỏng vấn ${roundLabel}: ${candidateName} - ${position}`,
        description: `
**Ứng viên**: ${candidateName}
**Vị trí**: ${position}
**Vòng phỏng vấn**: ${roundLabel}
**Người phỏng vấn**: ${interview.interviewer_name}
**Thời gian**: ${interview.duration_minutes} phút
**Hình thức**: ${interview.location_type}

${interview.notes ? `**Ghi chú phỏng vấn**: ${interview.notes}` : ""}

---
📌 **Nguồn**: Tự động tạo từ lịch phỏng vấn
📅 **Mã lịch phỏng vấn**: ${interviewScheduleId}
🕐 **Tạo lúc**: ${new Date().toLocaleString("vi-VN")}
        `.trim(),
        event_type: "interview",
        start_date: interview.scheduled_date,
        start_time: interview.scheduled_time,
        end_date: interview.scheduled_date,
        end_time: this.calculateEndTime(
          interview.scheduled_time,
          interview.duration_minutes,
        ),
        location: interview.location,
        meeting_link: interview.meeting_link,
        attendees: [
          {
            email: interview.interviewer_email,
            name: interview.interviewer_name,
            status: "pending",
          },
          ...(candidateEmail
            ? [
                {
                  email: candidateEmail,
                  name: candidateName,
                  status: "pending" as const,
                },
              ]
            : []),
        ],
        reminders: [
          { minutes_before: 1440, method: "email" as const }, // 24 hours
          { minutes_before: 60, method: "notification" as const }, // 1 hour
        ],
        related_entity_type: "interview_schedule",
        related_entity_id: interviewScheduleId,
      };

      return await this.createEvent(event);
    } catch (error) {
      console.error("❌ Error creating calendar event from interview:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  /**
   * Helper: Calculate end time from start time and duration
   */
  private static calculateEndTime(
    startTime: string,
    durationMinutes: number,
  ): string {
    const [hours, minutes] = startTime.split(":").map(Number);
    const totalMinutes = hours * 60 + minutes + durationMinutes;
    const endHours = Math.floor(totalMinutes / 60) % 24;
    const endMinutes = totalMinutes % 60;

    return `${String(endHours).padStart(2, "0")}:${String(endMinutes).padStart(2, "0")}`;
  }

  /**
   * Sync evaluations with next_interview_date to calendar
   * Creates calendar events for evaluations that don't have corresponding events
   */
  static async syncEvaluationsToCalendar(): Promise<{
    success: boolean;
    synced: number;
    failed: number;
    errors: string[];
  }> {
    try {
      console.log("🔄 Syncing evaluations to calendar...");

      // Get evaluations with next_interview_date but no interview_schedule_id
      const { data: evaluations, error: evalError } = await supabase
        .from("candidate_evaluations")
        .select(
          `
          id,
          candidate_id,
          next_interview_date,
          next_interview_round,
          next_interviewer_name,
          evaluation_stage,
          candidates (
            full_name,
            email,
            position
          )
        `,
        )
        .not("next_interview_date", "is", null)
        .is("interview_schedule_id", null)
        .gte("next_interview_date", new Date().toISOString());

      if (evalError) throw evalError;

      if (!evaluations || evaluations.length === 0) {
        console.log("ℹ️ No evaluations to sync");
        return { success: true, synced: 0, failed: 0, errors: [] };
      }

      console.log(`📊 Found ${evaluations.length} evaluations to sync`);

      let synced = 0;
      let failed = 0;
      const errors: string[] = [];

      // Create calendar events for each evaluation
      for (const evaluation of evaluations) {
        try {
          const candidate = evaluation.candidates as any;
          const candidateName = candidate?.full_name || "Ứng viên";
          const position = candidate?.position || "Vị trí ứng tuyển";

          // Parse interview date
          const interviewDate = new Date(evaluation.next_interview_date);
          const dateStr = interviewDate.toISOString().split("T")[0];
          const timeStr = interviewDate
            .toTimeString()
            .split(" ")[0]
            .substring(0, 5);

          // Map round to Vietnamese label
          const roundLabels: Record<string, string> = {
            screening: "Sàng lọc",
            interview_r1: "Vòng 1",
            interview_r2: "Vòng 2",
            final_decision: "Quyết định",
          };
          const roundLabel =
            roundLabels[evaluation.next_interview_round] ||
            evaluation.next_interview_round ||
            "Phỏng vấn";

          // Create calendar event
          const event: CalendarEvent = {
            title: `Phỏng vấn ${roundLabel}: ${candidateName} - ${position}`,
            description: `
**Ứng viên**: ${candidateName}
**Vị trí**: ${position}
**Vòng phỏng vấn**: ${roundLabel}
**Người phỏng vấn**: ${evaluation.next_interviewer_name || "Chưa xác định"}

---
📌 **Nguồn**: Tự động tạo từ đánh giá ứng viên
📋 **Mã đánh giá**: ${evaluation.id}
📄 **Giai đoạn đánh giá**: ${roundLabels[evaluation.evaluation_stage] || evaluation.evaluation_stage}
🕐 **Sync lúc**: ${new Date().toLocaleString("vi-VN")}
            `.trim(),
            event_type: "interview",
            start_date: dateStr,
            start_time: timeStr,
            end_date: dateStr,
            end_time: this.calculateEndTime(timeStr, 60), // Default 60 minutes
            attendees: candidate?.email
              ? [
                  {
                    email: candidate.email,
                    name: candidateName,
                    status: "pending" as const,
                  },
                ]
              : [],
            reminders: [
              { minutes_before: 1440, method: "email" as const },
              { minutes_before: 60, method: "notification" as const },
            ],
            related_entity_type: "candidate_evaluation",
            related_entity_id: evaluation.id,
          };

          const result = await this.createEvent(event);

          if (result.success) {
            synced++;
            console.log(`✅ Synced evaluation ${evaluation.id} to calendar`);
          } else {
            failed++;
            errors.push(`Evaluation ${evaluation.id}: ${result.error}`);
          }
        } catch (evalSyncError) {
          failed++;
          errors.push(
            `Evaluation ${evaluation.id}: ${evalSyncError instanceof Error ? evalSyncError.message : "Unknown error"}`,
          );
        }
      }

      console.log(`📊 Sync completed: ${synced} synced, ${failed} failed`);

      return {
        success: failed === 0,
        synced,
        failed,
        errors,
      };
    } catch (error) {
      console.error("❌ Error syncing evaluations to calendar:", error);
      return {
        success: false,
        synced: 0,
        failed: 0,
        errors: [error instanceof Error ? error.message : "Unknown error"],
      };
    }
  }

  /**
   * Create a new meeting room
   */
  static async createMeetingRoom(room: {
    name: string;
    capacity?: number;
    location?: string;
    is_available?: boolean;
  }): Promise<{ success: boolean; data?: any; error?: any }> {
    try {
      const { data, error } = await supabase
        .from("meeting_rooms")
        .insert({
          name: room.name,
          capacity: room.capacity || 10,
          location: room.location || "",
          is_available: room.is_available ?? true,
        })
        .select()
        .single();

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      console.error("❌ Error creating meeting room:", error);
      return { success: false, error };
    }
  }
}
