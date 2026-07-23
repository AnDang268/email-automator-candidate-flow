/**
 * Google Calendar Provider (Wrapper)
 *
 * Implements ICalendarProvider interface for GoogleCalendarService
 * Provides unified interface for multi-provider calendar system
 */

import type {
  ICalendarProvider,
  CalendarEvent,
  TokenResult,
  EventResult,
  Result,
  CalendarAccountInfo,
  CalendarProviderType,
} from "./types";
import { GoogleCalendarService } from "../googleCalendarService";

export class GoogleCalendarProvider implements ICalendarProvider {
  readonly providerType: CalendarProviderType = "google";
  readonly providerName = "Google Calendar";

  /**
   * Check if Google Calendar is properly configured
   */
  async isConfigured(): Promise<{
    configured: boolean;
    enabled: boolean;
    missingFields: string[];
  }> {
    return GoogleCalendarService.isConfigured();
  }

  /**
   * Get OAuth authorization URL
   */
  async getAuthUrl(): Promise<string> {
    return GoogleCalendarService.getAuthUrl();
  }

  /**
   * Exchange authorization code for access token
   */
  async exchangeCodeForToken(code: string): Promise<TokenResult> {
    return GoogleCalendarService.exchangeCodeForToken(code);
  }

  /**
   * Create event in Google Calendar
   */
  async createEvent(
    event: CalendarEvent,
    accountId?: string,
  ): Promise<EventResult> {
    return GoogleCalendarService.createEvent(event);
  }

  /**
   * Update event in Google Calendar
   */
  async updateEvent(
    eventId: string,
    event: Partial<CalendarEvent>,
    accountId?: string,
  ): Promise<Result> {
    return GoogleCalendarService.updateEvent(eventId, event);
  }

  /**
   * Delete event from Google Calendar
   */
  async deleteEvent(eventId: string, accountId?: string): Promise<Result> {
    return GoogleCalendarService.deleteEvent(eventId);
  }

  /**
   * Check if user has Google Calendar connected
   */
  async isConnected(): Promise<boolean> {
    return GoogleCalendarService.isConnected();
  }

  /**
   * Disconnect Google Calendar
   */
  async disconnect(): Promise<Result> {
    return GoogleCalendarService.disconnect();
  }

  /**
   * Get valid access token (refresh if needed)
   */
  async getValidAccessToken(accountId?: string): Promise<string | null> {
    // GoogleCalendarService doesn't expose this method, so we'll return null
    // In the future, we can refactor GoogleCalendarService to expose it
    return null;
  }

  /**
   * List all connected Google Calendar accounts
   * Currently supports single account, will be extended for multi-account support
   */
  async listAccounts(): Promise<CalendarAccountInfo[]> {
    const isConnected = await this.isConnected();
    if (!isConnected) return [];

    // For now, return a single account
    // In the future, this will be extended to support multiple Google accounts
    return [
      {
        id: "google-primary",
        provider: "google",
        email: "", // Will be populated from user info in the future
        name: "Google Calendar",
        isDefault: true,
        isActive: true,
      },
    ];
  }
}
