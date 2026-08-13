/**
 * Environment Configuration for Email Logo URLs
 * Supports dynamic loading based on environment
 */

export interface EnvironmentConfig {
  baseUrl: string;
  logoUrl: string;
  apiUrl?: string;
  name: string;
}

export const ENVIRONMENT_CONFIGS: Record<string, EnvironmentConfig> = {
  development: {
    name: "Development",
    baseUrl: "http://localhost:8080",
    logoUrl: "http://localhost:8080/logo-ktt-do.png",
    apiUrl: "http://localhost:8080/api",
  },
  production: {
    name: "Production",
    baseUrl: "https://portal.kienthanhtin.com",
    logoUrl: "https://portal.kienthanhtin.com/logo-ktt-do.png",
    apiUrl: "https://portal.kienthanhtin.com/api",
  },
  staging: {
    name: "Staging",
    baseUrl: "https://staging-portal.kienthanhtin.com",
    logoUrl: "https://staging-portal.kienthanhtin.com/logo-ktt-do.png",
    apiUrl: "https://staging-portal.kienthanhtin.com/api",
  },
};

/**
 * Get current environment configuration
 */
export function getCurrentEnvironmentConfig(): EnvironmentConfig {
  // Browser environment - auto-detect from current URL
  if (typeof window !== "undefined") {
    const currentOrigin = window.location.origin;

    // Check if current URL matches any configured environment
    for (const [env, config] of Object.entries(ENVIRONMENT_CONFIGS)) {
      if (config.baseUrl === currentOrigin) {
        console.log(
          `🌍 Detected environment: ${config.name} (${currentOrigin})`,
        );
        return config;
      }
    }

    // If not found, create dynamic config based on current origin
    console.log(`🌍 Dynamic environment detected: ${currentOrigin}`);
    return {
      name: "Dynamic",
      baseUrl: currentOrigin,
      logoUrl: `${currentOrigin}/logo-ktt-do.png`,
      apiUrl: `${currentOrigin}/api`,
    };
  }

  // Server-side environment - use NODE_ENV
  const environment = process.env.NODE_ENV || "development";
  const config =
    ENVIRONMENT_CONFIGS[environment] || ENVIRONMENT_CONFIGS.development;

  console.log(
    `🌍 Server environment: ${config.name} (NODE_ENV: ${environment})`,
  );
  return config;
}

/**
 * Get logo URL for current environment
 */
export function getLogoUrl(): string {
  return getCurrentEnvironmentConfig().logoUrl;
}

/**
 * Get base URL for current environment
 */
export function getBaseUrl(): string {
  return getCurrentEnvironmentConfig().baseUrl;
}
