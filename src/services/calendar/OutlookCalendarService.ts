/**
 * Outlook Calendar Integration Service
 *
 * Handles syncing events with Microsoft Graph API (Outlook Calendar)
 *
 * Setup required:
 * 1. Register app in Azure AD: https://portal.azure.com
 * 2. Create OAuth 2.0 credentials
 * 3. Add permissions: Calendars.ReadWrite, User.Read, OnlineMeetings.ReadWrite
 * 4. Configure in Admin > Cấu hình > Outlook Calendar
 */

import { supabase } from "@/integrations/supabase/client";
import { AppConfigService } from "../appConfigService";
import type {
  ICalendarProvider,
  CalendarEvent,
  TokenResult,
  EventResult,
  Result,
  CalendarAccountInfo,
  CalendarProviderType,
} from "./types";

interface OutlookCalendarEvent {
  subject: string;
  body?: {
    contentType: "HTML" | "Text";
    content: string;
  };
  location?: {
    displayName: string;
  };
  start: {
    dateTime: string;
    timeZone: string;
  };
  end: {
    dateTime: string;
    timeZone: string;
  };
  attendees?: Array<{
    emailAddress: {
      address: string;
      name?: string;
    };
    type: "required" | "optional";
  }>;
  isOnlineMeeting?: boolean;
  onlineMeetingProvider?: "teamsForBusiness";
  reminderMinutesBeforeStart?: number;
}

export class OutlookCalendarService implements ICalendarProvider {
  readonly providerType: CalendarProviderType = "outlook";
  readonly providerName = "Outlook Calendar";

  private static SCOPES = [
    "Calendars.ReadWrite",
    "Calendars.ReadWrite.Shared",
    "User.Read",
    "OnlineMeetings.ReadWrite",
  ];

  private static configService = AppConfigService.getInstance();

  /**
   * Load Outlook Calendar config from database (app_config table)
   */
  private static async getConfig(): Promise<{
    enabled: boolean;
    clientId: string;
    clientSecret: string;
    redirectUri: string;
    tenantId: string;
  }> {
    try {
      const [
        enabledResult,
        clientIdResult,
        clientSecretResult,
        redirectUriResult,
        tenantIdResult,
      ] = await Promise.all([
        this.configService.get<boolean>("outlook_calendar.enabled", false),
        this.configService.get<string>("outlook_calendar.client_id", ""),
        this.configService.get<string>("outlook_calendar.client_secret", ""),
        this.configService.get<string>(
          "outlook_calendar.redirect_uri",
          `${window.location.origin}/calendar/outlook/callback`,
        ),
        this.configService.get<string>("outlook_calendar.tenant_id", "common"),
      ]);

      const enabled = enabledResult.success ? enabledResult.data : false;
      const clientId = (clientIdResult.success && clientIdResult.data) || "";
      const clientSecret =
        (clientSecretResult.success && clientSecretResult.data) || "";
      const redirectUri =
        (redirectUriResult.success && redirectUriResult.data) ||
        `${window.location.origin}/calendar/outlook/callback`;
      const tenantId =
        (tenantIdResult.success && tenantIdResult.data) || "common";

      return { enabled, clientId, clientSecret, redirectUri, tenantId };
    } catch (error) {
      console.error("Error loading Outlook Calendar config:", error);
      return {
        enabled: false,
        clientId: "",
        clientSecret: "",
        redirectUri: `${window.location.origin}/calendar/outlook/callback`,
        tenantId: "common",
      };
    }
  }

  /**
   * Check if Outlook Calendar is properly configured
   */
  async isConfigured(): Promise<{
    configured: boolean;
    enabled: boolean;
    missingFields: string[];
  }> {
    const config = await OutlookCalendarService.getConfig();
    const missingFields: string[] = [];

    if (!config.clientId) missingFields.push("Client ID (Application ID)");
    if (!config.clientSecret) missingFields.push("Client Secret");

    return {
      configured: missingFields.length === 0,
      enabled: config.enabled,
      missingFields,
    };
  }

  /**
   * Get Microsoft OAuth authorization URL
   */
  async getAuthUrl(): Promise<string> {
    const config = await OutlookCalendarService.getConfig();

    if (!config.clientId) {
      console.error("Outlook Calendar Client ID not configured");
      return "";
    }

    if (!config.enabled) {
      console.warn("Outlook Calendar is disabled in system settings");
    }

    // Microsoft OAuth 2.0 endpoint
    const authEndpoint = `https://login.microsoftonline.com/${config.tenantId}/oauth2/v2.0/authorize`;

    const params = new URLSearchParams({
      client_id: config.clientId,
      redirect_uri: config.redirectUri,
      response_type: "code",
      scope: OutlookCalendarService.SCOPES.join(" "),
      response_mode: "query",
      prompt: "select_account consent",
    });

    return `${authEndpoint}?${params.toString()}`;
  }

  /**
   * Exchange authorization code for access token
   */
  async exchangeCodeForToken(code: string): Promise<TokenResult> {
    try {
      const config = await OutlookCalendarService.getConfig();

      if (!config.clientId || !config.clientSecret) {
        throw new Error("Outlook Calendar credentials not configured");
      }

      const tokenEndpoint = `https://login.microsoftonline.com/${config.tenantId}/oauth2/v2.0/token`;

      const body = new URLSearchParams({
        client_id: config.clientId,
        client_secret: config.clientSecret,
        code,
        redirect_uri: config.redirectUri,
        grant_type: "authorization_code",
        scope: OutlookCalendarService.SCOPES.join(" "),
      });

      const response = await fetch(tokenEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: body.toString(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error_description || "Failed to exchange code");
      }

      // Get user info to save email
      const userInfo = await this.getUserInfo(data.access_token);

      // Save OAuth tokens to app_config with user-specific keys
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const tokenExpiry = new Date(
          Date.now() + data.expires_in * 1000,
        ).toISOString();

        await Promise.all([
          OutlookCalendarService.configService.set(
            `outlook_calendar.user.${user.id}.access_token`,
            data.access_token,
          ),
          OutlookCalendarService.configService.set(
            `outlook_calendar.user.${user.id}.refresh_token`,
            data.refresh_token,
          ),
          OutlookCalendarService.configService.set(
            `outlook_calendar.user.${user.id}.token_expiry`,
            tokenExpiry,
          ),
          OutlookCalendarService.configService.set(
            `outlook_calendar.user.${user.id}.email`,
            userInfo.email,
          ),
          OutlookCalendarService.configService.set(
            `outlook_calendar.user.${user.id}.name`,
            userInfo.name,
          ),
          OutlookCalendarService.configService.set(
            `outlook_calendar.user.${user.id}.connected`,
            true,
          ),
        ]);

        console.log("✅ Outlook Calendar OAuth tokens saved to app_config");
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
   * Get user info from Microsoft Graph API
   */
  private async getUserInfo(
    accessToken: string,
  ): Promise<{ email: string; name: string }> {
    try {
      const response = await fetch("https://graph.microsoft.com/v1.0/me", {
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      const data = await response.json();

      return {
        email: data.userPrincipalName || data.mail || "",
        name: data.displayName || "",
      };
    } catch (error) {
      console.error("Error getting user info:", error);
      return { email: "", name: "" };
    }
  }

  /**
   * Get valid access token (refresh if expired)
   */
  async getValidAccessToken(accountId?: string): Promise<string | null> {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return null;

      const [accessTokenResult, refreshTokenResult, tokenExpiryResult] =
        await Promise.all([
          OutlookCalendarService.configService.get<string>(
            `outlook_calendar.user.${user.id}.access_token`,
            "",
          ),
          OutlookCalendarService.configService.get<string>(
            `outlook_calendar.user.${user.id}.refresh_token`,
            "",
          ),
          OutlookCalendarService.configService.get<string>(
            `outlook_calendar.user.${user.id}.token_expiry`,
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
        console.log("ℹ️ No Outlook OAuth tokens found");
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
  private async refreshAccessToken(refreshToken: string): Promise<{
    success: boolean;
    accessToken?: string;
    expiresIn?: number;
  }> {
    try {
      const config = await OutlookCalendarService.getConfig();

      if (!config.clientId || !config.clientSecret) {
        throw new Error("Outlook Calendar credentials not configured");
      }

      const tokenEndpoint = `https://login.microsoftonline.com/${config.tenantId}/oauth2/v2.0/token`;

      const body = new URLSearchParams({
        client_id: config.clientId,
        client_secret: config.clientSecret,
        refresh_token: refreshToken,
        grant_type: "refresh_token",
        scope: OutlookCalendarService.SCOPES.join(" "),
      });

      const response = await fetch(tokenEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: body.toString(),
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
          OutlookCalendarService.configService.set(
            `outlook_calendar.user.${user.id}.access_token`,
            data.access_token,
          ),
          OutlookCalendarService.configService.set(
            `outlook_calendar.user.${user.id}.token_expiry`,
            tokenExpiry,
          ),
        ]);

        console.log("✅ Outlook Calendar OAuth token refreshed");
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
   * Create event in Outlook Calendar
   */
  async createEvent(
    event: CalendarEvent,
    accountId?: string,
  ): Promise<EventResult> {
    try {
      const accessToken = await this.getValidAccessToken(accountId);
      if (!accessToken) {
        return {
          success: false,
          error: "Not authenticated with Outlook Calendar",
        };
      }

      // Convert to Outlook Calendar format
      const outlookEvent: OutlookCalendarEvent = {
        subject: event.title,
        body: event.description
          ? {
              contentType: "HTML",
              content: event.description,
            }
          : undefined,
        location: event.location
          ? {
              displayName: event.location,
            }
          : undefined,
        start: event.allDay
          ? {
              dateTime: event.startDate,
              timeZone: "SE Asia Standard Time", // Vietnam timezone
            }
          : {
              dateTime: `${event.startDate}T${event.startTime}:00`,
              timeZone: "SE Asia Standard Time",
            },
        end: event.allDay
          ? {
              dateTime: event.endDate,
              timeZone: "SE Asia Standard Time",
            }
          : {
              dateTime: `${event.endDate}T${event.endTime}:00`,
              timeZone: "SE Asia Standard Time",
            },
        attendees: event.attendees?.map((a) => ({
          emailAddress: {
            address: a.email,
            name: a.name,
          },
          type: "required" as const,
        })),
        reminderMinutesBeforeStart: event.reminders?.[0]?.minutesBefore || 15,
      };

      // Add Microsoft Teams meeting if requested
      if (event.meetingLink?.includes("teams.microsoft.com")) {
        outlookEvent.isOnlineMeeting = true;
        outlookEvent.onlineMeetingProvider = "teamsForBusiness";
      }

      const response = await fetch(
        "https://graph.microsoft.com/v1.0/me/calendar/events",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(outlookEvent),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error?.message || "Failed to create event");
      }

      console.log("✅ Event created in Outlook Calendar:", data.id);

      return {
        success: true,
        eventId: data.id,
        htmlLink: data.webLink,
      };
    } catch (error) {
      console.error("Error creating Outlook Calendar event:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  /**
   * Update event in Outlook Calendar
   */
  async updateEvent(
    eventId: string,
    event: Partial<CalendarEvent>,
    accountId?: string,
  ): Promise<Result> {
    try {
      const accessToken = await this.getValidAccessToken(accountId);
      if (!accessToken) {
        return {
          success: false,
          error: "Not authenticated with Outlook Calendar",
        };
      }

      // Build partial update
      const outlookEvent: Partial<OutlookCalendarEvent> = {};
      if (event.title) outlookEvent.subject = event.title;
      if (event.description) {
        outlookEvent.body = {
          contentType: "HTML",
          content: event.description,
        };
      }
      if (event.location) {
        outlookEvent.location = {
          displayName: event.location,
        };
      }

      if (event.startDate && event.startTime) {
        outlookEvent.start = {
          dateTime: `${event.startDate}T${event.startTime}:00`,
          timeZone: "SE Asia Standard Time",
        };
      }

      if (event.endDate && event.endTime) {
        outlookEvent.end = {
          dateTime: `${event.endDate}T${event.endTime}:00`,
          timeZone: "SE Asia Standard Time",
        };
      }

      const response = await fetch(
        `https://graph.microsoft.com/v1.0/me/calendar/events/${eventId}`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(outlookEvent),
        },
      );

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error?.message || "Failed to update event");
      }

      console.log("✅ Event updated in Outlook Calendar:", eventId);

      return { success: true };
    } catch (error) {
      console.error("Error updating Outlook Calendar event:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  /**
   * Delete event from Outlook Calendar
   */
  async deleteEvent(eventId: string, accountId?: string): Promise<Result> {
    try {
      const accessToken = await this.getValidAccessToken(accountId);
      if (!accessToken) {
        return {
          success: false,
          error: "Not authenticated with Outlook Calendar",
        };
      }

      const response = await fetch(
        `https://graph.microsoft.com/v1.0/me/calendar/events/${eventId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        },
      );

      if (!response.ok && response.status !== 404) {
        const data = await response.json();
        throw new Error(data.error?.message || "Failed to delete event");
      }

      console.log("✅ Event deleted from Outlook Calendar:", eventId);

      return { success: true };
    } catch (error) {
      console.error("Error deleting Outlook Calendar event:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  /**
   * Check if user has Outlook Calendar connected
   */
  async isConnected(): Promise<boolean> {
    try {
      const configResult = await this.isConfigured();
      if (!configResult.configured || !configResult.enabled) {
        return false;
      }

      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return false;

      const connectedResult =
        await OutlookCalendarService.configService.get<boolean>(
          `outlook_calendar.user.${user.id}.connected`,
          false,
        );

      return connectedResult.success && connectedResult.data === true;
    } catch (error) {
      console.error("Error checking Outlook Calendar connection:", error);
      return false;
    }
  }

  /**
   * Disconnect Outlook Calendar
   */
  async disconnect(): Promise<Result> {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        return { success: false };
      }

      await Promise.all([
        OutlookCalendarService.configService.set(
          `outlook_calendar.user.${user.id}.access_token`,
          "",
        ),
        OutlookCalendarService.configService.set(
          `outlook_calendar.user.${user.id}.refresh_token`,
          "",
        ),
        OutlookCalendarService.configService.set(
          `outlook_calendar.user.${user.id}.token_expiry`,
          "",
        ),
        OutlookCalendarService.configService.set(
          `outlook_calendar.user.${user.id}.email`,
          "",
        ),
        OutlookCalendarService.configService.set(
          `outlook_calendar.user.${user.id}.name`,
          "",
        ),
        OutlookCalendarService.configService.set(
          `outlook_calendar.user.${user.id}.connected`,
          false,
        ),
      ]);

      console.log("✅ Outlook Calendar disconnected");
      return { success: true };
    } catch (error) {
      console.error("Error disconnecting Outlook Calendar:", error);
      return { success: false };
    }
  }

  /**
   * List all connected Outlook accounts
   */
  async listAccounts(): Promise<CalendarAccountInfo[]> {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return [];

      const [emailResult, nameResult, connectedResult] = await Promise.all([
        OutlookCalendarService.configService.get<string>(
          `outlook_calendar.user.${user.id}.email`,
          "",
        ),
        OutlookCalendarService.configService.get<string>(
          `outlook_calendar.user.${user.id}.name`,
          "",
        ),
        OutlookCalendarService.configService.get<boolean>(
          `outlook_calendar.user.${user.id}.connected`,
          false,
        ),
      ]);

      const email = emailResult.success ? emailResult.data : "";
      const name = nameResult.success ? nameResult.data : "";
      const connected = connectedResult.success ? connectedResult.data : false;

      if (!connected || !email) return [];

      return [
        {
          id: `outlook-${user.id}`,
          provider: "outlook",
          email,
          name,
          isDefault: true, // Single account for now
          isActive: true,
        },
      ];
    } catch (error) {
      console.error("Error listing Outlook accounts:", error);
      return [];
    }
  }
}
