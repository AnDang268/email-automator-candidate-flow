/**
 * 🎯 Application Constants Configuration
 *
 * Centralized constants to eliminate hardcoding throughout the application.
 * All hardcoded values should be moved here and eventually loaded from app_config.
 */

// ========================= AI MODELS =========================
export const APP_INFO = {
  SYSTEM_TITLE: "Cổng Thông Tin Tích Hợp Nội Bộ",
  SYSTEM_TITLE_EN: "Internal Integrated Portal",
  SHORT_NAME: "KTT Portal",
  SHORT_NAME_UPPER: "KTT PORTAL",
  DEFAULT_FROM_NAME: "Kiên Thành Tín Portal",
  DOMAIN: "portal.kienthanhtin.com",
} as const;

export const AI_MODELS = {
  GEMINI: {
    DEFAULT: "gemini-2.5-flash",
    FLASH: "gemini-2.5-flash",
    FLASH_8B: "gemini-1.5-flash-8b-latest",
    PRO: "gemini-1.5-pro-latest",
    PRO_VISION: "gemini-1.5-pro-vision-latest",
  },
  OPENAI: {
    DEFAULT: "gpt-4o-mini",
    GPT4O: "gpt-4o",
    GPT4O_MINI: "gpt-4o-mini",
    GPT35_TURBO: "gpt-3.5-turbo",
  },
  CLAUDE: {
    DEFAULT: "claude-3-5-sonnet-20241022",
    SONNET: "claude-3-5-sonnet-20241022",
    HAIKU: "claude-3-haiku-20240307",
    OPUS: "claude-3-opus-20240229",
  },
} as const;

// ========================= NETWORK & URLS =========================
export const NETWORK = {
  DEVELOPMENT: {
    FRONTEND_PORT: 8080,
    BACKEND_PORT: 3001,
    BASE_URL: "http://localhost:8080",
    API_URL: "http://localhost:3001",
    EMAIL_API_URL: "http://localhost:3001",
  },
  PRODUCTION: {
    // These should be loaded from environment/config
    BASE_URL: process.env.VITE_BASE_URL || "https://your-domain.com",
    API_URL: process.env.VITE_API_URL || "/api",
  },
} as const;

// ========================= EMAIL CONFIGURATION =========================
export const EMAIL = {
  COMPANY: {
    // These should be loaded from app_config table
    DEFAULT_SENDER: "nhansu@kienthanhtin.com",
    IT_EMAIL: "it@kienthanhtin.com",
    SUPPORT_EMAIL: "nhansu@kienthanhtin.com",
    HR_EMAIL: "nhansu@kienthanhtin.com",
  },
  SMTP: {
    // These should be loaded from environment
    DEFAULT_HOST: "smtp.gmail.com",
    DEFAULT_PORT: 587,
    DEFAULT_SECURE: false,
  },
  SIGNATURE: {
    CONTACT_NAME: "Trần Thúy Ngọc",
    CONTACT_TITLE: "Nhân viên Nhân sự hành chính",
    CONTACT_PHONE: "0919 534 349",
    COMPANY_NAME: "CÔNG TY TNHH KIÊN THÀNH TÍN",
    COMPANY_ADDRESS: "66 An Dương Vương, P. An Lạc, Quận 6, TP. HCM",
    COMPANY_WEBSITE: "www.kienthanhtin.com",
  },
} as const;

// ========================= AI CONFIGURATION =========================
export const AI_CONFIG = {
  TEMPERATURE: {
    DEFAULT: 0.7,
    EXTRACTION: 0.1, // Low for consistent extraction
    CREATIVE: 0.9, // High for creative content
    ANALYSIS: 0.3, // Medium-low for analysis
  },
  MAX_TOKENS: {
    DEFAULT: 2048,
    SHORT_RESPONSE: 512,
    LONG_RESPONSE: 4096,
    EXTRACTION: 1024,
  },
  RETRY: {
    MAX_ATTEMPTS: 3,
    BASE_DELAY: 1000,
    MAX_DELAY: 5000,
  },
} as const;

// ========================= VALIDATION PATTERNS =========================
export const VALIDATION = {
  EMAIL: {
    PLACEHOLDER_DOMAINS: [
      "@candidate.local",
      "@example.com",
      "@test.com",
      "@placeholder.com",
    ],
    PATTERN: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  },
  PHONE: {
    VIETNAM_PATTERN: /^(\+84|84|0)([3|5|7|8|9])+([0-9]{8})$/,
  },
} as const;

// ========================= PERFORMANCE & LIMITS =========================
export const PERFORMANCE = {
  TOAST_REMOVE_DELAY: 5000, // Reduced from 1000000
  BATCH_SIZE: 100,
  RETRY_DELAY: 1000,
  MEMORY_WARNING_THRESHOLD: 100, // MB
  SESSION_TIMEOUT: 3600, // seconds
} as const;

// ========================= FILE PROCESSING =========================
export const FILE_PROCESSING = {
  MAX_FILE_SIZE: 10 * 1024 * 1024, // 10MB
  SUPPORTED_FORMATS: {
    PDF: [".pdf"],
    EXCEL: [".xls", ".xlsx"],
    CSV: [".csv"],
    WORD: [".doc", ".docx"],
    IMAGES: [".jpg", ".jpeg", ".png", ".tiff", ".bmp"],
    JSON: [".json"],
  },
  OCR: {
    MIN_CONFIDENCE: 0.2,
    MIN_CHARACTERS: 20,
    SUPPORTED_LANGUAGES: ["eng", "vie"],
  },
} as const;

// ========================= UI CONSTANTS =========================
export const UI = {
  COLORS: {
    PRIMARY: "#2196f3",
    SUCCESS: "#4caf50",
    WARNING: "#ff9800",
    ERROR: "#f44336",
    INFO: "#2196f3",
  },
  BREAKPOINTS: {
    MOBILE: 768,
    TABLET: 1024,
    DESKTOP: 1200,
  },
} as const;

// ========================= DEPRECATION NOTICE =========================
/**
 * @deprecated These constants are temporary and should be replaced with:
 * 1. Environment variables (for deployment-specific values)
 * 2. app_config table values (for user-configurable settings)
 * 3. User preferences (for UI/UX settings)
 *
 * Migration priority:
 * 1. HIGH: AI models, API endpoints, credentials
 * 2. MEDIUM: Email templates, company info, validation rules
 * 3. LOW: UI constants, performance thresholds
 */

export default {
  AI_MODELS,
  NETWORK,
  EMAIL,
  AI_CONFIG,
  VALIDATION,
  PERFORMANCE,
  FILE_PROCESSING,
  UI,
} as const;
