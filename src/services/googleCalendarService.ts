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

import { supabase } from "@/integrations/supabase/client";
import { AppConfigService } from "./appConfigService";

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
      method: "email" | "popup";
      minutes: number;
    }>;
  };
  conferenceData?: {
    createRequest?: {
      requestId: string;
      conferenceSolutionKey: { type: "hangoutsMeet" };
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
    method: "email" | "notification";
  }>;
}

export class GoogleCalendarService {
  private static SCOPES = [
    "https://www.googleapis.com/auth/calendar",
    "https://www.googleapis.com/auth/calendar.events",
  ];
  private static configService = AppConfigService.getInstance();

  /**
   * Load Google Calendar config from database (app_config table)
   * No fallback to .env - must be configured in Admin > Cấu hình
   */
  private static async getConfig(): Promise<{
    enabled: boolean;
    clientId: string;
    clientSecret: string;
    redirectUri: string;
  }> {
    try {
      const [
        enabledResult,
        clientIdResult,
        clientSecretResult,
        redirectUriResult,
      ] = await Promise.all([
        this.configService.get<boolean>("google_calendar.enabled", false),
        this.configService.get<string>("google_calendar.client_id", ""),
        this.configService.get<string>("google_calendar.client_secret", ""),
        this.configService.get<string>(
          "google_calendar.redirect_uri",
          `${window.location.origin}/calendar/callback`,
        ),
      ]);

      // Only use database config - no fallback to .env
      const enabled = enabledResult.success ? enabledResult.data : false;
      const clientId = (clientIdResult.success && clientIdResult.data) || "";
      const clientSecret =
        (clientSecretResult.success && clientSecretResult.data) || "";
      const redirectUri =
        (redirectUriResult.success && redirectUriResult.data) ||
        `${window.location.origin}/calendar/callback`;

      return { enabled, clientId, clientSecret, redirectUri };
    } catch (error) {
      console.error("Error loading Google Calendar config:", error);
      // Return empty config - user must configure in admin panel
      return {
        enabled: false,
        clientId: "",
        clientSecret: "",
        redirectUri: `${window.location.origin}/calendar/callback`,
      };
    }
  }

  /**
   * Check if Google Calendar is properly configured in app_config
   */
  static async isConfigured(): Promise<{
    configured: boolean;
    enabled: boolean;
    missingFields: string[];
  }> {
    const config = await this.getConfig();
    const missingFields: string[] = [];

    if (!config.clientId) missingFields.push("Client ID");
    if (!config.clientSecret) missingFields.push("Client Secret");

    return {
      configured: missingFields.length === 0,
      enabled: config.enabled,
      missingFields,
    };
  }

  /**
   * Get Google OAuth authorization URL
   */
  static async getAuthUrl(): Promise<string> {
    const config = await this.getConfig();

    if (!config.clientId) {
      console.error("Google Calendar Client ID not configured");
      return "";
    }

    if (!config.enabled) {
      console.warn("Google Calendar is disabled in system settings");
    }

    const params = new URLSearchParams({
      client_id: config.clientId,
      redirect_uri: config.redirectUri,
      response_type: "code",
      scope: this.SCOPES.join(" "),
      access_type: "offline",
      prompt: "select_account consent",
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
      const config = await this.getConfig();

      if (!config.clientId || !config.clientSecret) {
        throw new Error("Google Calendar credentials not configured");
      }

      const baseUrl = import.meta.env.VITE_PRODUCTION_URL || window.location.origin;
      const response = await fetch(`${baseUrl}/api/google-calendar-token`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          redirect_uri: config.redirectUri,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error_description || data.error || "Failed to exchange code");
      }

      // Save OAuth tokens to app_config with user-specific keys
      let user = null;
      for (let i = 0; i < 3; i++) {
        const { data: { user: currentUser } } = await supabase.auth.getUser();
        if (currentUser) {
          user = currentUser;
          break;
        }
        await new Promise((resolve) => setTimeout(resolve, 500));
      }

      if (!user) {
        throw new Error("Không tìm thấy phiên đăng nhập. Vui lòng đăng nhập lại trước khi kết nối lịch.");
      }

      if (user) {
        const tokenExpiry = new Date(
          Date.now() + data.expires_in * 1000,
        ).toISOString();

        // Store user-specific OAuth tokens in app_config
        await Promise.all([
          this.configService.set(
            `google_calendar.user.${user.id}.access_token`,
            data.access_token,
          ),
          this.configService.set(
            `google_calendar.user.${user.id}.refresh_token`,
            data.refresh_token,
          ),
          this.configService.set(
            `google_calendar.user.${user.id}.token_expiry`,
            tokenExpiry,
          ),
          this.configService.set(
            `google_calendar.user.${user.id}.connected`,
            true,
          ),
        ]);

        console.log("✅ Google Calendar OAuth tokens saved to app_config");

        // Fetch calendar profile details to get user email and insert to google_calendar_accounts
        let email = "Google User";
        let calendarName = "Google Calendar";
        let timezone = "Asia/Ho_Chi_Minh";

        try {
          const profileResponse = await fetch("https://www.googleapis.com/calendar/v3/calendars/primary", {
            headers: { Authorization: `Bearer ${data.access_token}` }
          });
          if (profileResponse.ok) {
            const profileData = await profileResponse.json();
            email = profileData.id || "Google User";
            calendarName = profileData.summary || "Google Calendar";
            timezone = profileData.timeZone || "Asia/Ho_Chi_Minh";
            console.log(`📡 Fetched calendar owner: ${email} (${calendarName})`);
          } else {
            console.warn("⚠️ Failed to fetch calendar profile info:", profileResponse.statusText);
          }
        } catch (profileError) {
          console.error("❌ Error fetching Google Calendar profile details:", profileError);
        }

        // Upsert into google_calendar_accounts
        const { error: dbAccountError } = await supabase
          .from("google_calendar_accounts")
          .upsert({
            user_id: user.id,
            account_email: email,
            account_name: calendarName,
            access_token: data.access_token,
            refresh_token: data.refresh_token,
            token_expiry: tokenExpiry,
            is_default: true,
            is_active: true,
            calendar_id: "primary",
            calendar_name: calendarName,
            calendar_timezone: timezone
          }, {
            onConflict: "user_id,account_email"
          });

        if (dbAccountError) {
          console.error("❌ Failed to save account to google_calendar_accounts:", dbAccountError.message);
        } else {
          console.log("🎉 Successfully saved account to google_calendar_accounts");
        }
      }

      return {
        success: true,
        accessToken: data.access_token,
        refreshToken: data.refresh_token,
        expiresIn: data.expires_in,
      };
    } catch (error) {
      console.error("Error exchanging code for token:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  /**
   * Get valid access token (refresh if expired)
   */
  private static async getValidAccessToken(): Promise<string | null> {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return null;

      // Get OAuth tokens from app_config
      const [accessTokenResult, refreshTokenResult, tokenExpiryResult] =
        await Promise.all([
          this.configService.get<string>(
            `google_calendar.user.${user.id}.access_token`,
            "",
          ),
          this.configService.get<string>(
            `google_calendar.user.${user.id}.refresh_token`,
            "",
          ),
          this.configService.get<string>(
            `google_calendar.user.${user.id}.token_expiry`,
            "",
          ),
        ]);

      const accessToken = accessTokenResult.success
        ? accessTokenResult.data
        : "";
      const refreshToken = refreshTokenResult.success
        ? refreshTokenResult.data
        : "";
      const tokenExpiry = tokenExpiryResult.success
        ? tokenExpiryResult.data
        : "";

      if (!accessToken || !refreshToken) {
        console.log("ℹ️ No OAuth tokens found in app_config");
        return null;
      }

      // Check if token is expired
      const now = new Date();
      const expiry = new Date(tokenExpiry);

      if (now < expiry) {
        return accessToken;
      }

      // Refresh token
      const refreshed = await this.refreshAccessToken(refreshToken);
      if (refreshed.success && refreshed.accessToken) {
        return refreshed.accessToken;
      }

      return null;
    } catch (error) {
      console.error("Error getting valid access token:", error);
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
      const config = await this.getConfig();

      if (!config.clientId || !config.clientSecret) {
        throw new Error("Google Calendar credentials not configured");
      }

      const baseUrl = import.meta.env.VITE_PRODUCTION_URL || window.location.origin;
      const response = await fetch(`${baseUrl}/api/google-calendar-token`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          refresh_token: refreshToken,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error_description || "Failed to refresh token");
      }

      // Update tokens in app_config
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const tokenExpiry = new Date(
          Date.now() + data.expires_in * 1000,
        ).toISOString();

        await Promise.all([
          this.configService.set(
            `google_calendar.user.${user.id}.access_token`,
            data.access_token,
          ),
          this.configService.set(
            `google_calendar.user.${user.id}.token_expiry`,
            tokenExpiry,
          ),
        ]);

        console.log(
          "✅ Google Calendar OAuth token refreshed and saved to app_config",
        );
      }

      return {
        success: true,
        accessToken: data.access_token,
        expiresIn: data.expires_in,
      };
    } catch (error) {
      console.error("Error refreshing access token:", error);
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
          error: "Not authenticated with Google Calendar",
        };
      }

      // Convert to Google Calendar format
      const googleEvent: GoogleCalendarEvent = {
        summary: event.title,
        description: event.description,
        location: event.location,
        start: event.allDay
          ? { date: event.startDate, timeZone: "Asia/Ho_Chi_Minh" }
          : {
              dateTime: `${event.startDate}T${event.startTime}:00`,
              timeZone: "Asia/Ho_Chi_Minh",
            },
        end: event.allDay
          ? { date: event.endDate, timeZone: "Asia/Ho_Chi_Minh" }
          : {
              dateTime: `${event.endDate}T${event.endTime}:00`,
              timeZone: "Asia/Ho_Chi_Minh",
            },
        attendees: event.attendees?.map((a) => ({
          email: a.email,
          displayName: a.name,
        })),
        reminders: event.reminders
          ? {
              useDefault: false,
              overrides: event.reminders.map((r) => ({
                method: r.method === "email" ? "email" : "popup",
                minutes: r.minutesBefore,
              })),
            }
          : { useDefault: true },
      };

      // Add Google Meet link if requested
      if (event.meetingLink?.includes("meet.google.com")) {
        googleEvent.conferenceData = {
          createRequest: {
            requestId: `meet-${Date.now()}`,
            conferenceSolutionKey: { type: "hangoutsMeet" },
          },
        };
      }

      const response = await fetch(
        "https://www.googleapis.com/calendar/v3/calendars/primary/events?conferenceDataVersion=1&sendUpdates=all",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(googleEvent),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error?.message || "Failed to create event");
      }

      console.log("✅ Event created in Google Calendar:", data.id);

      return {
        success: true,
        eventId: data.id,
        htmlLink: data.htmlLink,
      };
    } catch (error) {
      console.error("Error creating Google Calendar event:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  /**
   * Update event in Google Calendar
   */
  static async updateEvent(
    eventId: string,
    event: Partial<CalendarEvent>,
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const accessToken = await this.getValidAccessToken();
      if (!accessToken) {
        return {
          success: false,
          error: "Not authenticated with Google Calendar",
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
          timeZone: "Asia/Ho_Chi_Minh",
        };
      }

      if (event.endDate && event.endTime) {
        googleEvent.end = {
          dateTime: `${event.endDate}T${event.endTime}:00`,
          timeZone: "Asia/Ho_Chi_Minh",
        };
      }

      const response = await fetch(
        `https://www.googleapis.com/calendar/v3/calendars/primary/events/${eventId}?sendUpdates=all`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(googleEvent),
        },
      );

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error?.message || "Failed to update event");
      }

      console.log("✅ Event updated in Google Calendar:", eventId);

      return { success: true };
    } catch (error) {
      console.error("Error updating Google Calendar event:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  /**
   * Delete event from Google Calendar
   */
  static async deleteEvent(
    eventId: string,
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const accessToken = await this.getValidAccessToken();
      if (!accessToken) {
        return {
          success: false,
          error: "Not authenticated with Google Calendar",
        };
      }

      const response = await fetch(
        `https://www.googleapis.com/calendar/v3/calendars/primary/events/${eventId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        },
      );

      if (!response.ok && response.status !== 410) {
        // 410 = Already deleted
        const data = await response.json();
        throw new Error(data.error?.message || "Failed to delete event");
      }

      console.log("✅ Event deleted from Google Calendar:", eventId);

      return { success: true };
    } catch (error) {
      console.error("Error deleting Google Calendar event:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  /**
   * Check if user has Google Calendar connected
   * Checks both system config and user-specific OAuth tokens in app_config
   */
  static async isConnected(): Promise<boolean> {
    try {
      // Check if Google Calendar is configured and enabled in system
      const configResult = await this.isConfigured();
      if (!configResult.configured || !configResult.enabled) {
        return false;
      }

      // Check if user has OAuth tokens in app_config
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return false;

      const connectedResult = await this.configService.get<boolean>(
        `google_calendar.user.${user.id}.connected`,
        false,
      );

      return connectedResult.success && connectedResult.data === true;
    } catch (error) {
      console.error("Error checking Google Calendar connection:", error);
      return false;
    }
  }

  /**
   * Disconnect Google Calendar
   * Clears user's OAuth tokens from app_config
   */
  static async disconnect(): Promise<{ success: boolean }> {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        return { success: false };
      }

      // Clear user's OAuth tokens from app_config
      await Promise.all([
        this.configService.set(
          `google_calendar.user.${user.id}.access_token`,
          "",
        ),
        this.configService.set(
          `google_calendar.user.${user.id}.refresh_token`,
          "",
        ),
        this.configService.set(
          `google_calendar.user.${user.id}.token_expiry`,
          "",
        ),
        this.configService.set(
          `google_calendar.user.${user.id}.connected`,
          false,
        ),
      ]);

      console.log(
        "✅ Google Calendar disconnected, OAuth tokens cleared from app_config",
      );
      return { success: true };
    } catch (error) {
      console.error("Error disconnecting Google Calendar:", error);
      return { success: false };
    }
  }
}
