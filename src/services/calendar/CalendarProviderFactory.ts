/**
 * Calendar Provider Factory
 *
 * Centralized factory for managing multiple calendar providers (Google, Outlook, etc.)
 */

import type { ICalendarProvider, CalendarProviderType } from "./types";
import { GoogleCalendarService } from "./GoogleCalendarProvider";
import { OutlookCalendarService } from "./OutlookCalendarService";

export class CalendarProviderFactory {
  private static providers: Map<CalendarProviderType, ICalendarProvider> =
    new Map();

  /**
   * Initialize all calendar providers
   */
  private static initializeProviders(): void {
    if (this.providers.size === 0) {
      this.providers.set("google", new GoogleCalendarService());
      this.providers.set("outlook", new OutlookCalendarService());
    }
  }

  /**
   * Get a specific calendar provider
   */
  static getProvider(type: CalendarProviderType): ICalendarProvider {
    this.initializeProviders();
    const provider = this.providers.get(type);
    if (!provider) {
      throw new Error(`Calendar provider '${type}' not found`);
    }
    return provider;
  }

  /**
   * Get all available calendar providers
   */
  static getAllProviders(): ICalendarProvider[] {
    this.initializeProviders();
    return Array.from(this.providers.values());
  }

  /**
   * Get all configured and enabled providers
   */
  static async getConfiguredProviders(): Promise<ICalendarProvider[]> {
    this.initializeProviders();
    const providers = Array.from(this.providers.values());

    const configuredProviders: ICalendarProvider[] = [];
    for (const provider of providers) {
      const config = await provider.isConfigured();
      if (config.configured && config.enabled) {
        configuredProviders.push(provider);
      }
    }

    return configuredProviders;
  }

  /**
   * Get all connected providers for current user
   */
  static async getConnectedProviders(): Promise<ICalendarProvider[]> {
    this.initializeProviders();
    const providers = Array.from(this.providers.values());

    const connectedProviders: ICalendarProvider[] = [];
    for (const provider of providers) {
      const isConnected = await provider.isConnected();
      if (isConnected) {
        connectedProviders.push(provider);
      }
    }

    return connectedProviders;
  }

  /**
   * Get default provider (first connected, or first configured)
   */
  static async getDefaultProvider(): Promise<ICalendarProvider | null> {
    // Try to get first connected provider
    const connectedProviders = await this.getConnectedProviders();
    if (connectedProviders.length > 0) {
      return connectedProviders[0];
    }

    // Fallback to first configured provider
    const configuredProviders = await this.getConfiguredProviders();
    if (configuredProviders.length > 0) {
      return configuredProviders[0];
    }

    return null;
  }
}
