/**
 * 🏗️ SERVICE CONTAINER - DEPENDENCY INJECTION
 * 
 * Enterprise-grade service container for managing dependencies
 * and implementing inversion of control pattern
 */

import { logger } from '@/utils/logger';

export type ServiceFactory<T> = () => T;
export type ServiceInstance<T> = T;

interface ServiceRegistration<T> {
  factory?: ServiceFactory<T>;
  instance?: ServiceInstance<T>;
  singleton?: boolean;
}

export class ServiceContainer {
  private static instance: ServiceContainer;
  private services = new Map<string, ServiceRegistration<unknown>>();

  private constructor() {}

  static getInstance(): ServiceContainer {
    if (!ServiceContainer.instance) {
      ServiceContainer.instance = new ServiceContainer();
    }
    return ServiceContainer.instance;
  }

  /**
   * Register a service with factory function
   */
  register<T>(
    token: string, 
    factory: ServiceFactory<T>, 
    options: { singleton?: boolean } = { singleton: true }
  ): void {
    this.services.set(token, {
      factory,
      singleton: options.singleton
    });
    
    logger.debug(`Service registered: ${token}`, 'ServiceContainer', {
      singleton: options.singleton
    });
  }

  /**
   * Register a service instance directly
   */
  registerInstance<T>(token: string, instance: T): void {
    this.services.set(token, {
      instance,
      singleton: true
    });
    
    logger.debug(`Service instance registered: ${token}`, 'ServiceContainer');
  }

  /**
   * Get service instance
   */
  get<T>(token: string): T {
    const registration = this.services.get(token) as ServiceRegistration<T>;
    
    if (!registration) {
      const error = `Service not found: ${token}`;
      logger.error(error, 'ServiceContainer');
      throw new Error(error);
    }

    // Return existing instance for singletons
    if (registration.singleton && registration.instance) {
      return registration.instance;
    }

    // Create new instance
    if (registration.factory) {
      const instance = registration.factory();
      
      // Store instance for singletons
      if (registration.singleton) {
        registration.instance = instance;
      }
      
      logger.debug(`Service instance created: ${token}`, 'ServiceContainer');
      return instance;
    }

    // Return direct instance
    if (registration.instance) {
      return registration.instance;
    }

    const error = `Service configuration invalid: ${token}`;
    logger.error(error, 'ServiceContainer');
    throw new Error(error);
  }

  /**
   * Check if service is registered
   */
  has(token: string): boolean {
    return this.services.has(token);
  }

  /**
   * Remove service registration
   */
  unregister(token: string): void {
    this.services.delete(token);
    logger.debug(`Service unregistered: ${token}`, 'ServiceContainer');
  }

  /**
   * Clear all services (mainly for testing)
   */
  clear(): void {
    this.services.clear();
    logger.debug('All services cleared', 'ServiceContainer');
  }

  /**
   * Get all registered service tokens
   */
  getRegisteredTokens(): string[] {
    return Array.from(this.services.keys());
  }
}

// Export singleton instance
export const serviceContainer = ServiceContainer.getInstance();

// Service tokens (constants to avoid typos)
export const SERVICE_TOKENS = {
  // Core services
  CANDIDATE_SERVICE: 'CandidateService',
  AUTH_SERVICE: 'AuthService',
  EMAIL_SERVICE: 'EmailService',
  
  // Data services
  IMPORT_SERVICE: 'ImportService',
  EXPORT_SERVICE: 'ExportService',
  PDF_SERVICE: 'PDFService',
  
  // External services
  SUPABASE_CLIENT: 'SupabaseClient',
  AI_SERVICE: 'AIService',
  
  // Voting services
  VOTE_SERVICE: 'VoteService',
  VOTE_SCORING_SERVICE: 'VoteScoringService',
} as const;