/**
 * STUB: Auth Debug Service
 * This is a placeholder to prevent build errors
 * The debug functionality has been removed but some pages still reference it
 */

export class AuthDebugService {
  static async runDiagnostics() {
    console.warn('AuthDebugService has been removed');
    return {
      supabaseConnection: true,
      errors: [],
      warnings: []
    };
  }

  static async enhancedSignIn(email: string, password: string) {
    // This should never be called - just here to prevent build errors
    console.warn('AuthDebugService.enhancedSignIn has been removed - use standard auth flow');
    return {
      success: false,
      error: 'Debug service has been removed',
      diagnostics: { errors: [], warnings: [] }
    };
  }

  static async autoFix() {
    console.warn('AuthDebugService.autoFix has been removed');
    return {
      fixed: false,
      message: 'Debug service has been removed'
    };
  }
}
