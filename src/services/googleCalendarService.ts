/**
 * Google Calendar Integration Service
 *
 * Handles syncing events with Google Calendar API
 *
 * Setup required:
 * 1. Enable Google Calendar API in Google Cloud Console
 * 2. Create OAuth 2.0 credentials
 * 3. Add environment variables:
 *    - VITE_GOOGLE_CALENDAR_CLIENT_ID
 *    - VITE_GOOGLE_CALENDAR_CLIENT_SECRET
 *    - VITE_GOOGLE_CALENDAR_REDIRECT_URI
 */

import { supabase } from '@/integrations/supabase/client';

interface GoogleCalendarEvent {
  summary: string;
  description?: string;
  location?: string;
  start: {
    dateTime?: string;
    date?: string;
    timeZone: string;
  };
  end: {
    dateTime?: string;
    date?: string;
    timeZone: string;
  };
  attendees?: Array<{
    email: string;
    displayName?: string;
  }>;
  reminders?: {
    useDefault: boolean;
    overrides?: Array<{
      method: 'email' | 'popup';
      minutes: number;
    }>;
  };
  conferenceData?: {
    createRequest?: {
      requestId: string;
      conferenceSolutionKey: { type: 'hangoutsMeet' };
    };
  };
}

export interface CalendarEvent {
  id?: string;
  title: string;
  description?: string;
  startDate: string; // YYYY-MM-DD
  startTime?: string; // HH:MM
  endDate: string;
  endTime?: string;
  allDay?: boolean;
  location?: string;
  meetingLink?: string;
  attendees?: Array<{
    email: string;
    name?: string;
  }>;
  reminders?: Array<{
    minutesBefore: number;
    method: 'email' | 'notification';
  }>;
}

export class GoogleCalendarService {
  private static SCOPES = [
    'https://www.googleapis.com/auth/calendar',
    'https://www.googleapis.com/auth/calendar.events'
  ];

  /**
   * Get Google OAuth authorization URL
   */
  static getAuthUrl(): string {
    const clientId = import.meta.env.VITE_GOOGLE_CALENDAR_CLIENT_ID;
    const redirectUri = import.meta.env.VITE_GOOGLE_CALENDAR_REDIRECT_URI || `${window.location.origin}/calendar/callback`;

    if (!clientId) {
      console.error('Google Calendar Client ID not configured');
      return '';
    }

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: this.SCOPES.join(' '),
      access_type: 'offline',
      prompt: 'consent'
    });

    return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  }

  /**
   * Exchange authorization code for access token
   */
  static async exchangeCodeForToken(code: string): Promise<{
    success: boolean;
    accessToken?: string;
    refreshToken?: string;
    expiresIn?: number;
    error?: string;
  }> {
    try {
      const clientId = import.meta.env.VITE_GOOGLE_CALENDAR_CLIENT_ID;
      const clientSecret = import.meta.env.VITE_GOOGLE_CALENDAR_CLIENT_SECRET;
      const redirectUri = import.meta.env.VITE_GOOGLE_CALENDAR_REDIRECT_URI || `${window.location.origin}/calendar/callback`;

      const response = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUri,
          grant_type: 'authorization_code'
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error_description || 'Failed to exchange code');
      }

      // Save to database
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase
          .from('google_calendar_config')
          .upsert({
            user_id: user.id,
            access_token: data.access_token,
            refresh_token: data.refresh_token,
            token_expiry: new Date(Date.now() + data.expires_in * 1000).toISOString(),
            sync_enabled: true,
            updated_at: new Date().toISOString()
          });
      }

      return {
        success: true,
        accessToken: data.access_token,
        refreshToken: data.refresh_token,
        expiresIn: data.expires_in
      };
    } catch (error) {
      console.error('Error exchanging code for token:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Get valid access token (refresh if expired)
   */
  private static async getValidAccessToken(): Promise<string | null> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;

      const { data: config } = await supabase
        .from('google_calendar_config')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (!config) return null;

      // Check if token is expired
      const now = new Date();
      const expiry = new Date(config.token_expiry);

      if (now < expiry) {
        return config.access_token;
      }

      // Refresh token
      const refreshed = await this.refreshAccessToken(config.refresh_token);
      if (refreshed.success && refreshed.accessToken) {
        return refreshed.accessToken;
      }

      return null;
    } catch (error) {
      console.error('Error getting valid access token:', error);
      return null;
    }
  }

  /**
   * Refresh access token using refresh token
   */
  private static async refreshAccessToken(refreshToken: string): Promise<{
    success: boolean;
    accessToken?: string;
    expiresIn?: number;
  }> {
    try {
      const clientId = import.meta.env.VITE_GOOGLE_CALENDAR_CLIENT_ID;
      const clientSecret = import.meta.env.VITE_GOOGLE_CALENDAR_CLIENT_SECRET;

      const response = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          refresh_token: refreshToken,
          client_id: clientId,
          client_secret: clientSecret,
          grant_type: 'refresh_token'
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error_description || 'Failed to refresh token');
      }

      // Update database
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase
          .from('google_calendar_config')
          .update({
            access_token: data.access_token,
            token_expiry: new Date(Date.now() + data.expires_in * 1000).toISOString(),
            updated_at: new Date().toISOString()
          })
          .eq('user_id', user.id);
      }

      return {
        success: true,
        accessToken: data.access_token,
        expiresIn: data.expires_in
      };
    } catch (error) {
      console.error('Error refreshing access token:', error);
      return { success: false };
    }
  }

  /**
   * Create event in Google Calendar
   */
  static async createEvent(event: CalendarEvent): Promise<{
    success: boolean;
    eventId?: string;
    htmlLink?: string;
    error?: string;
  }> {
    try {
      const accessToken = await this.getValidAccessToken();
      if (!accessToken) {
        return {
          success: false,
          error: 'Not authenticated with Google Calendar'
        };
      }

      // Convert to Google Calendar format
      const googleEvent: GoogleCalendarEvent = {
        summary: event.title,
        description: event.description,
        location: event.location,
        start: event.allDay
          ? { date: event.startDate, timeZone: 'Asia/Ho_Chi_Minh' }
          : {
              dateTime: `${event.startDate}T${event.startTime}:00`,
              timeZone: 'Asia/Ho_Chi_Minh'
            },
        end: event.allDay
          ? { date: event.endDate, timeZone: 'Asia/Ho_Chi_Minh' }
          : {
              dateTime: `${event.endDate}T${event.endTime}:00`,
              timeZone: 'Asia/Ho_Chi_Minh'
            },
        attendees: event.attendees?.map(a => ({
          email: a.email,
          displayName: a.name
        })),
        reminders: event.reminders
          ? {
              useDefault: false,
              overrides: event.reminders.map(r => ({
                method: r.method === 'email' ? 'email' : 'popup',
                minutes: r.minutesBefore
              }))
            }
          : { useDefault: true }
      };

      // Add Google Meet link if requested
      if (event.meetingLink?.includes('meet.google.com')) {
        googleEvent.conferenceData = {
          createRequest: {
            requestId: `meet-${Date.now()}`,
            conferenceSolutionKey: { type: 'hangoutsMeet' }
          }
        };
      }

      const response = await fetch(
        'https://www.googleapis.com/calendar/v3/calendars/primary/events?conferenceDataVersion=1',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(googleEvent)
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error?.message || 'Failed to create event');
      }

      console.log('✅ Event created in Google Calendar:', data.id);

      return {
        success: true,
        eventId: data.id,
        htmlLink: data.htmlLink
      };
    } catch (error) {
      console.error('Error creating Google Calendar event:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Update event in Google Calendar
   */
  static async updateEvent(
    eventId: string,
    event: Partial<CalendarEvent>
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const accessToken = await this.getValidAccessToken();
      if (!accessToken) {
        return {
          success: false,
          error: 'Not authenticated with Google Calendar'
        };
      }

      // Build partial update
      const googleEvent: Partial<GoogleCalendarEvent> = {};
      if (event.title) googleEvent.summary = event.title;
      if (event.description) googleEvent.description = event.description;
      if (event.location) googleEvent.location = event.location;

      if (event.startDate && event.startTime) {
        googleEvent.start = {
          dateTime: `${event.startDate}T${event.startTime}:00`,
          timeZone: 'Asia/Ho_Chi_Minh'
        };
      }

      if (event.endDate && event.endTime) {
        googleEvent.end = {
          dateTime: `${event.endDate}T${event.endTime}:00`,
          timeZone: 'Asia/Ho_Chi_Minh'
        };
      }

      const response = await fetch(
        `https://www.googleapis.com/calendar/v3/calendars/primary/events/${eventId}`,
        {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(googleEvent)
        }
      );

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error?.message || 'Failed to update event');
      }

      console.log('✅ Event updated in Google Calendar:', eventId);

      return { success: true };
    } catch (error) {
      console.error('Error updating Google Calendar event:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Delete event from Google Calendar
   */
  static async deleteEvent(eventId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const accessToken = await this.getValidAccessToken();
      if (!accessToken) {
        return {
          success: false,
          error: 'Not authenticated with Google Calendar'
        };
      }

      const response = await fetch(
        `https://www.googleapis.com/calendar/v3/calendars/primary/events/${eventId}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${accessToken}`
          }
        }
      );

      if (!response.ok && response.status !== 410) {
        // 410 = Already deleted
        const data = await response.json();
        throw new Error(data.error?.message || 'Failed to delete event');
      }

      console.log('✅ Event deleted from Google Calendar:', eventId);

      return { success: true };
    } catch (error) {
      console.error('Error deleting Google Calendar event:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Check if user has Google Calendar connected
   */
  static async isConnected(): Promise<boolean> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return false;

      const { data: config } = await supabase
        .from('google_calendar_config')
        .select('sync_enabled')
        .eq('user_id', user.id)
        .single();

      return config?.sync_enabled || false;
    } catch (error) {
      return false;
    }
  }

  /**
   * Disconnect Google Calendar
   */
  static async disconnect(): Promise<{ success: boolean }> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return { success: false };

      await supabase
        .from('google_calendar_config')
        .update({ sync_enabled: false })
        .eq('user_id', user.id);

      console.log('✅ Disconnected from Google Calendar');
      return { success: true };
    } catch (error) {
      console.error('Error disconnecting Google Calendar:', error);
      return { success: false };
    }
  }
}
