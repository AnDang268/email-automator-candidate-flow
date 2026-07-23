/**
 * Device Detection Utility
 *
 * Extract device type, browser, OS from User Agent string
 */

export interface DeviceInfo {
  deviceType: "mobile" | "tablet" | "desktop" | "unknown";
  browser: string;
  os: string;
  userAgent: string;
}

/**
 * Parse User Agent string to extract device information
 */
export function detectDevice(userAgent?: string): DeviceInfo {
  const ua = userAgent || navigator.userAgent;

  // Detect device type
  let deviceType: DeviceInfo["deviceType"] = "unknown";
  if (/(tablet|ipad|playbook|silk)|(android(?!.*mobi))/i.test(ua)) {
    deviceType = "tablet";
  } else if (
    /Mobile|Android|iP(hone|od)|IEMobile|BlackBerry|Kindle|Silk-Accelerated|(hpw|web)OS|Opera M(obi|ini)/.test(
      ua,
    )
  ) {
    deviceType = "mobile";
  } else if (/Windows|Macintosh|Linux|X11/.test(ua)) {
    deviceType = "desktop";
  }

  // Detect browser
  let browser = "Unknown";
  if (ua.includes("Firefox")) {
    browser = "Firefox";
  } else if (ua.includes("Edg/")) {
    browser = "Edge";
  } else if (ua.includes("Chrome")) {
    browser = "Chrome";
  } else if (ua.includes("Safari") && !ua.includes("Chrome")) {
    browser = "Safari";
  } else if (ua.includes("Opera") || ua.includes("OPR")) {
    browser = "Opera";
  } else if (ua.includes("Trident") || ua.includes("MSIE")) {
    browser = "Internet Explorer";
  }

  // Detect OS
  let os = "Unknown";
  if (ua.includes("Windows NT 10.0")) {
    os = "Windows 10/11";
  } else if (ua.includes("Windows NT 6.3")) {
    os = "Windows 8.1";
  } else if (ua.includes("Windows NT 6.2")) {
    os = "Windows 8";
  } else if (ua.includes("Windows NT 6.1")) {
    os = "Windows 7";
  } else if (ua.includes("Windows")) {
    os = "Windows";
  } else if (ua.includes("Mac OS X")) {
    const match = ua.match(/Mac OS X (\d+)[._](\d+)/);
    os = match ? `macOS ${match[1]}.${match[2]}` : "macOS";
  } else if (ua.includes("Android")) {
    const match = ua.match(/Android (\d+\.?\d*)/);
    os = match ? `Android ${match[1]}` : "Android";
  } else if (ua.includes("iOS") || ua.includes("iPhone OS")) {
    const match = ua.match(/OS (\d+)[._](\d+)/);
    os = match ? `iOS ${match[1]}.${match[2]}` : "iOS";
  } else if (ua.includes("Linux")) {
    os = "Linux";
  } else if (ua.includes("Ubuntu")) {
    os = "Ubuntu";
  }

  return {
    deviceType,
    browser,
    os,
    userAgent: ua,
  };
}

/**
 * Get client IP address (note: requires backend API)
 * This is a placeholder - actual IP detection happens server-side
 */
export async function getClientIP(): Promise<string | null> {
  try {
    // Try to get IP from ipify API
    const response = await fetch("https://api.ipify.org?format=json");
    const data = await response.json();
    return data.ip || null;
  } catch (error) {
    console.warn("Failed to get client IP:", error);
    return null;
  }
}

/**
 * Get geolocation from IP (requires backend API or external service)
 * This is a placeholder - actual geolocation should be done server-side
 */
export async function getGeolocation(
  ip: string,
): Promise<{ country?: string; city?: string } | null> {
  try {
    // Example using ip-api.com (free, no auth required)
    const response = await fetch(`http://ip-api.com/json/${ip}`);
    const data = await response.json();

    if (data.status === "success") {
      return {
        country: data.country,
        city: data.city,
      };
    }
    return null;
  } catch (error) {
    console.warn("Failed to get geolocation:", error);
    return null;
  }
}

/**
 * Generate anonymous session ID for tracking non-authenticated users
 */
export function getOrCreateSessionId(): string {
  const SESSION_KEY = "wiki_session_id";

  // Check if session ID exists in localStorage
  let sessionId = localStorage.getItem(SESSION_KEY);

  if (!sessionId) {
    // Generate new session ID
    sessionId = `anon_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    localStorage.setItem(SESSION_KEY, sessionId);
  }

  return sessionId;
}

/**
 * Generate device fingerprint for anonymous user tracking
 * Combines multiple browser properties to create unique identifier
 * Persists to localStorage for consistency across tabs/sessions
 */
export function generateDeviceFingerprint(): string {
  const FINGERPRINT_KEY = "device_fingerprint";

  // Check if fingerprint already exists in localStorage
  const storedFingerprint = localStorage.getItem(FINGERPRINT_KEY);
  if (storedFingerprint) {
    return storedFingerprint;
  }

  // Generate new fingerprint
  const components = [
    navigator.userAgent,
    navigator.language,
    navigator.platform,
    navigator.hardwareConcurrency || "",
    screen.colorDepth,
    screen.width,
    screen.height,
    new Date().getTimezoneOffset(),
    !!window.sessionStorage,
    !!window.localStorage,
  ];

  // Create hash from components
  const str = components.join("|");
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash; // Convert to 32bit integer
  }

  const fingerprint = `fp_${Math.abs(hash).toString(36)}`;

  // Store in localStorage for future use
  localStorage.setItem(FINGERPRINT_KEY, fingerprint);

  return fingerprint;
}
