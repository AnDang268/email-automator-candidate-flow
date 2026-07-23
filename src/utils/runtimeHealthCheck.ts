/**
 * 🏥 Runtime Health Check Utility
 *
 * Comprehensive tool để kiểm tra runtime errors toàn bộ project
 */

interface HealthCheckResult {
  component: string;
  status: "healthy" | "warning" | "error";
  message: string;
  details?: any;
}

export class RuntimeHealthCheck {
  private static results: HealthCheckResult[] = [];

  /**
   * 🔍 Run comprehensive health check
   */
  static async runFullCheck(): Promise<HealthCheckResult[]> {
    console.log("🏥 Starting Runtime Health Check...");
    this.results = [];

    // 1. Environment Check
    await this.checkEnvironment();

    // 2. Supabase Connection
    await this.checkSupabase();

    // 3. React Components
    await this.checkReactComponents();

    // 4. Services Health
    await this.checkServices();

    // 5. Browser Compatibility
    await this.checkBrowserCompatibility();

    console.log("📊 Health Check Results:", this.results);
    return this.results;
  }

  /**
   * 🔧 Check environment variables
   */
  private static async checkEnvironment() {
    try {
      const requiredEnvs = ["VITE_SUPABASE_URL", "VITE_SUPABASE_ANON_KEY"];

      const missing = requiredEnvs.filter((env) => !import.meta.env[env]);

      if (missing.length === 0) {
        this.addResult(
          "Environment",
          "healthy",
          "All required environment variables present",
        );
      } else {
        this.addResult(
          "Environment",
          "error",
          `Missing env vars: ${missing.join(", ")}`,
        );
      }
    } catch (error) {
      this.addResult(
        "Environment",
        "error",
        "Failed to check environment",
        error,
      );
    }
  }

  /**
   * 🗄️ Check Supabase connection and config source
   */
  private static async checkSupabase() {
    try {
      // Dynamic import to avoid build issues
      const { supabase, DynamicSupabaseClient } = await import(
        "@/integrations/supabase/client"
      );

      // Check config source
      const configInfo = DynamicSupabaseClient.getConfigInfo();
      this.addResult(
        "Supabase Config",
        "healthy",
        `Config loaded from ${configInfo.source} (${configInfo.url?.split(".")[0]}...)`,
      );

      // Test connection
      const { data, error } = await supabase
        .from("profiles")
        .select("count")
        .limit(1);

      if (error) {
        this.addResult(
          "Supabase Connection",
          "error",
          "Database connection failed",
          error.message,
        );
      } else {
        this.addResult(
          "Supabase Connection",
          "healthy",
          "Database connection successful",
        );
      }

      // Try to reload config from database if not already done
      if (!configInfo.configLoaded) {
        const reloaded = await DynamicSupabaseClient.reloadWithDatabaseConfig();
        if (reloaded) {
          this.addResult(
            "Supabase Upgrade",
            "healthy",
            "Successfully upgraded to database config",
          );
        } else {
          this.addResult(
            "Supabase Upgrade",
            "warning",
            "Using environment config (database config not available)",
          );
        }
      }
    } catch (error) {
      this.addResult(
        "Supabase",
        "error",
        "Supabase import or connection failed",
        error,
      );
    }
  }

  /**
   * ⚛️ Check React components health
   */
  private static async checkReactComponents() {
    try {
      // Check if React is loaded
      if (!window.React && !globalThis.React) {
        this.addResult("React", "warning", "React not found in global scope");
        return;
      }

      // Check React root
      const root = document.getElementById("root");
      if (!root) {
        this.addResult("React", "error", "React root element not found");
        return;
      }

      if (root.children.length === 0) {
        this.addResult(
          "React",
          "error",
          "React root is empty - app not mounted",
        );
        return;
      }

      this.addResult("React", "healthy", "React app mounted successfully");
    } catch (error) {
      this.addResult("React", "error", "React health check failed", error);
    }
  }

  /**
   * 🛠️ Check critical services
   */
  private static async checkServices() {
    const servicesToCheck = [
      { name: "EmailConfigService", path: "@/services/emailConfigService" },
      { name: "AuthService", path: "@/hooks/useAuth" },
      { name: "ConfigService", path: "@/services/configService" },
    ];

    for (const service of servicesToCheck) {
      try {
        await import(service.path);
        this.addResult(
          `Service:${service.name}`,
          "healthy",
          `${service.name} loaded successfully`,
        );
      } catch (error) {
        this.addResult(
          `Service:${service.name}`,
          "error",
          `Failed to load ${service.name}`,
          error,
        );
      }
    }
  }

  /**
   * 🌐 Check browser compatibility
   */
  private static async checkBrowserCompatibility() {
    try {
      const features = {
        "ES6 Modules": () => "import" in window,
        "Async/Await": () =>
          (async () => {})().constructor.name === "AsyncFunction",
        "Fetch API": () => typeof fetch !== "undefined",
        LocalStorage: () => typeof localStorage !== "undefined",
        URLSearchParams: () => typeof URLSearchParams !== "undefined",
      };

      const unsupported = Object.entries(features)
        .filter(([name, check]) => !check())
        .map(([name]) => name);

      if (unsupported.length === 0) {
        this.addResult("Browser", "healthy", "All required features supported");
      } else {
        this.addResult(
          "Browser",
          "warning",
          `Unsupported features: ${unsupported.join(", ")}`,
        );
      }
    } catch (error) {
      this.addResult(
        "Browser",
        "error",
        "Browser compatibility check failed",
        error,
      );
    }
  }

  /**
   * ➕ Add result to collection
   */
  private static addResult(
    component: string,
    status: HealthCheckResult["status"],
    message: string,
    details?: any,
  ) {
    this.results.push({ component, status, message, details });

    const emoji =
      status === "healthy" ? "✅" : status === "warning" ? "⚠️" : "❌";
    console.log(`${emoji} ${component}: ${message}`, details ? details : "");
  }

  /**
   * 📈 Get health summary
   */
  static getHealthSummary(): {
    healthy: number;
    warnings: number;
    errors: number;
  } {
    return {
      healthy: this.results.filter((r) => r.status === "healthy").length,
      warnings: this.results.filter((r) => r.status === "warning").length,
      errors: this.results.filter((r) => r.status === "error").length,
    };
  }

  /**
   * 🚨 Get critical errors
   */
  static getCriticalErrors(): HealthCheckResult[] {
    return this.results.filter((r) => r.status === "error");
  }
}

// Auto-run health check in development
if (import.meta.env.DEV) {
  window.addEventListener("load", () => {
    setTimeout(() => {
      RuntimeHealthCheck.runFullCheck().then((results) => {
        const summary = RuntimeHealthCheck.getHealthSummary();
        console.log(
          `🏥 Health Check Complete: ${summary.healthy} healthy, ${summary.warnings} warnings, ${summary.errors} errors`,
        );

        if (summary.errors > 0) {
          console.error(
            "🚨 Critical errors found:",
            RuntimeHealthCheck.getCriticalErrors(),
          );
        }
      });
    }, 2000);
  });
}

// Make available globally for manual testing
if (typeof window !== "undefined") {
  (window as any).runHealthCheck = () => RuntimeHealthCheck.runFullCheck();
}
