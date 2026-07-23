/**
 * 🔒 Security Configuration
 *
 * Centralized security settings and validation utilities
 */

// Security validation patterns
export const SECURITY_PATTERNS = {
  // Basic email validation
  EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,

  // URL validation - only allow https in production
  SECURE_URL: /^https:\/\//,

  // API key format validation
  API_KEY: /^[a-zA-Z0-9_-]{16,}$/,

  // SQL injection detection (basic)
  SQL_INJECTION:
    /(union|select|insert|update|delete|drop|create|alter|exec|execute)/i,

  // XSS detection patterns
  XSS_SCRIPT: /<script[\s\S]*?>[\s\S]*?<\/script>/gi,
  XSS_ON_EVENTS: /\son\w+\s*=/gi,
} as const;

// Environment validation
export const validateEnvironment = () => {
  const requiredEnvVars = ["VITE_SUPABASE_URL", "VITE_SUPABASE_ANON_KEY"];

  const missing = requiredEnvVars.filter(
    (varName) => !import.meta.env[varName],
  );

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(", ")}`,
    );
  }

  // Validate URL format in production
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
  if (import.meta.env.PROD && !SECURITY_PATTERNS.SECURE_URL.test(supabaseUrl)) {
    throw new Error("Supabase URL must use HTTPS in production");
  }
};

// Input sanitization helpers
export const sanitizeInput = (input: string): string => {
  return input
    .replace(SECURITY_PATTERNS.XSS_SCRIPT, "")
    .replace(SECURITY_PATTERNS.XSS_ON_EVENTS, "")
    .trim();
};

// SQL injection protection
export const detectSQLInjection = (input: string): boolean => {
  return SECURITY_PATTERNS.SQL_INJECTION.test(input);
};

// Rate limiting configuration
export const RATE_LIMITS = {
  API_REQUESTS: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // limit each IP to 100 requests per windowMs
  },
  LOGIN_ATTEMPTS: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5, // limit login attempts
  },
} as const;

// Security headers for production
export const SECURITY_HEADERS = {
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "X-XSS-Protection": "1; mode=block",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
  "Content-Security-Policy": [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.jsdelivr.net https://vercel.live https://*.vercel.app https://*.vercel-insights.com", // Allow PDF.js CDN + Vercel
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "img-src 'self' data: https: blob:", // Allow Supabase Storage + blob URLs
    "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://cdn.jsdelivr.net https://api.ipify.org https://vercel.live https://*.vercel.app https://*.vercel-insights.com https://vitals.vercel-insights.com",
    "font-src 'self' https://fonts.gstatic.com https://vercel.live data:",
    "object-src 'self' https://*.supabase.co blob:", // Allow PDF object/embed tags
    "media-src 'self' https://*.supabase.co blob:",
    "frame-src 'self' blob: https://*.supabase.co https://vercel.live https://docs.google.com https://drive.google.com https://*.googleusercontent.com https://content.googleapis.com https://*.google.com", // Allow Supabase Storage iframes
    "worker-src 'self' blob: https://cdn.jsdelivr.net", // Allow PDF.js web worker
  ].join("; "),
} as const;

// Initialize security on app start
export const initializeSecurity = () => {
  try {
    validateEnvironment();
    console.info("✅ Security validation passed");
  } catch (error) {
    console.error("❌ Security validation failed:", error);
    throw error;
  }
};
