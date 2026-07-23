enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
}

interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  context?: string;
  metadata?: Record<string, unknown>;
}

class Logger {
  private static instance: Logger;
  private logLevel: LogLevel;
  private isDevelopment: boolean;

  private constructor() {
    this.isDevelopment = import.meta.env.MODE === "development";
    this.logLevel = this.isDevelopment ? LogLevel.DEBUG : LogLevel.WARN;
  }

  static getInstance(): Logger {
    if (!Logger.instance) {
      Logger.instance = new Logger();
    }
    return Logger.instance;
  }

  private log(
    level: LogLevel,
    message: string,
    context?: string,
    metadata?: Record<string, unknown>,
  ): void {
    if (level < this.logLevel) return;

    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      context,
      metadata,
    };

    // In development, use console for immediate feedback
    if (this.isDevelopment) {
      const contextStr = context ? `[${context}]` : "";
      const metaStr = metadata ? JSON.stringify(metadata) : "";

      switch (level) {
        case LogLevel.DEBUG:
          console.debug(
            `🔍 ${entry.timestamp} ${contextStr} ${message}`,
            metaStr,
          );
          break;
        case LogLevel.INFO:
          console.info(
            `ℹ️ ${entry.timestamp} ${contextStr} ${message}`,
            metaStr,
          );
          break;
        case LogLevel.WARN:
          console.warn(
            `⚠️ ${entry.timestamp} ${contextStr} ${message}`,
            metaStr,
          );
          break;
        case LogLevel.ERROR:
          console.error(
            `❌ ${entry.timestamp} ${contextStr} ${message}`,
            metaStr,
          );
          break;
      }
    }

    // In production, send to logging service (implement later)
    if (!this.isDevelopment && level >= LogLevel.WARN) {
      this.sendToLoggingService(entry);
    }
  }

  private sendToLoggingService(entry: LogEntry): void {
    // TODO: Implement actual logging service integration
    // For now, store in localStorage for debugging
    try {
      const logs = JSON.parse(localStorage.getItem("app_logs") || "[]");
      logs.push(entry);
      if (logs.length > 100) logs.shift(); // Keep only last 100 logs
      localStorage.setItem("app_logs", JSON.stringify(logs));
    } catch {
      // Ignore localStorage errors
    }
  }

  debug(
    message: string,
    context?: string,
    metadata?: Record<string, unknown>,
  ): void {
    this.log(LogLevel.DEBUG, message, context, metadata);
  }

  info(
    message: string,
    context?: string,
    metadata?: Record<string, unknown>,
  ): void {
    this.log(LogLevel.INFO, message, context, metadata);
  }

  warn(
    message: string,
    context?: string,
    metadata?: Record<string, unknown>,
  ): void {
    this.log(LogLevel.WARN, message, context, metadata);
  }

  error(
    message: string,
    context?: string,
    metadata?: Record<string, unknown>,
  ): void {
    this.log(LogLevel.ERROR, message, context, metadata);
  }
}

export const logger = Logger.getInstance();
