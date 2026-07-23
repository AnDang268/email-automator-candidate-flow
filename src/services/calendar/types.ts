/**
 * Common types for Calendar Providers
 * Supports multiple calendar providers (Google, Outlook, etc.)
 */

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

export interface TokenResult {
  success: boolean;
  accessToken?: string;
  refreshToken?: string;
  expiresIn?: number;
  error?: string;
}

export interface EventResult {
  success: boolean;
  eventId?: string;
  htmlLink?: string;
  error?: string;
}

export interface Result {
  success: boolean;
  error?: string;
}

export interface CalendarConfig {
  enabled: boolean;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}

export type CalendarProviderType = "google" | "outlook";

export interface CalendarAccountInfo {
  id: string;
  provider: CalendarProviderType;
  email: string;
  name?: string;
  isDefault: boolean;
  isActive: boolean;
  lastSync?: Date;
}

/**
 * Interface for Calendar Provider implementations
 */
export interface ICalendarProvider {
  readonly providerType: CalendarProviderType;
  readonly providerName: string;

  /**
   * Check if provider is configured in system
   */
  isConfigured(): Promise<{
    configured: boolean;
    enabled: boolean;
    missingFields: string[];
  }>;

  /**
   * Get OAuth authorization URL
   */
  getAuthUrl(): Promise<string>;

  /**
   * Exchange authorization code for access token
   */
  exchangeCodeForToken(code: string): Promise<TokenResult>;

  /**
   * Create event in calendar
   */
  createEvent(event: CalendarEvent, accountId?: string): Promise<EventResult>;

  /**
   * Update event in calendar
   */
  updateEvent(
    eventId: string,
    event: Partial<CalendarEvent>,
    accountId?: string,
  ): Promise<Result>;

  /**
   * Delete event from calendar
   */
  deleteEvent(eventId: string, accountId?: string): Promise<Result>;

  /**
   * Check if user has this provider connected
   */
  isConnected(): Promise<boolean>;

  /**
   * Disconnect provider
   */
  disconnect(): Promise<Result>;

  /**
   * Get valid access token (refresh if needed)
   */
  getValidAccessToken(accountId?: string): Promise<string | null>;

  /**
   * List all connected accounts for this provider
   */
  listAccounts(): Promise<CalendarAccountInfo[]>;
}
