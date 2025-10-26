/**
 * Auth Debug Service
 * Minimal stub for backward compatibility
 */

export class AuthDebugService {
  static log(message: string, data?: any) {
    if (import.meta.env.DEV) {
      console.log(`[AuthDebug] ${message}`, data);
    }
  }

  static error(message: string, error?: any) {
    if (import.meta.env.DEV) {
      console.error(`[AuthDebug] ${message}`, error);
    }
  }

  static warn(message: string, data?: any) {
    if (import.meta.env.DEV) {
      console.warn(`[AuthDebug] ${message}`, data);
    }
  }
}
