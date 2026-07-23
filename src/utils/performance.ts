/**
 * ⚡ PERFORMANCE UTILITIES
 *
 * Tools for measuring and optimizing application performance
 */

import { logger } from "./logger";

// Performance measurement decorator
export function measurePerformance(
  target: object,
  propertyKey: string,
  descriptor: PropertyDescriptor,
) {
  const originalMethod = descriptor.value;

  descriptor.value = async function (...args: unknown[]) {
    const startTime = performance.now();
    const methodName = `${target.constructor.name}.${propertyKey}`;

    try {
      const result = await originalMethod.apply(this, args);
      const endTime = performance.now();
      const duration = endTime - startTime;

      logger.debug(`Performance: ${methodName} completed`, "Performance", {
        duration,
        args: args.length,
      });

      return result;
    } catch (error) {
      const endTime = performance.now();
      const duration = endTime - startTime;

      logger.warn(`Performance: ${methodName} failed`, "Performance", {
        duration,
        error: error.message,
      });

      throw error;
    }
  };

  return descriptor;
}

// Debounce function for performance optimization
export function debounce<T extends (...args: unknown[]) => unknown>(
  func: T,
  delay: number,
): (...args: Parameters<T>) => void {
  let timeoutId: NodeJS.Timeout;

  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => func(...args), delay);
  };
}

// Throttle function for performance optimization
export function throttle<T extends (...args: unknown[]) => unknown>(
  func: T,
  delay: number,
): (...args: Parameters<T>) => void {
  let lastCall = 0;

  return (...args: Parameters<T>) => {
    const now = Date.now();
    if (now - lastCall >= delay) {
      lastCall = now;
      func(...args);
    }
  };
}

// Memory usage tracker
export class MemoryTracker {
  private static measurements: Array<{
    timestamp: number;
    used: number;
    total: number;
    operation: string;
  }> = [];

  static measure(operation: string): void {
    if (typeof window !== "undefined" && "memory" in performance) {
      const memory = (
        performance as {
          memory: { usedJSHeapSize: number; totalJSHeapSize: number };
        }
      ).memory;

      this.measurements.push({
        timestamp: Date.now(),
        used: memory.usedJSHeapSize,
        total: memory.totalJSHeapSize,
        operation,
      });

      // Keep only last 100 measurements
      if (this.measurements.length > 100) {
        this.measurements.shift();
      }

      logger.debug(`Memory usage: ${operation}`, "MemoryTracker", {
        usedMB: Math.round(memory.usedJSHeapSize / 1024 / 1024),
        totalMB: Math.round(memory.totalJSHeapSize / 1024 / 1024),
      });
    }
  }

  static getReport(): {
    averageUsed: number;
    peakUsed: number;
    measurements: number;
  } {
    if (this.measurements.length === 0) {
      return { averageUsed: 0, peakUsed: 0, measurements: 0 };
    }

    const totalUsed = this.measurements.reduce((sum, m) => sum + m.used, 0);
    const peakUsed = Math.max(...this.measurements.map((m) => m.used));

    return {
      averageUsed: totalUsed / this.measurements.length,
      peakUsed,
      measurements: this.measurements.length,
    };
  }
}

// Performance observer for web vitals
export class WebVitalsTracker {
  private static metrics: Record<string, number> = {};

  static init(): void {
    if (typeof window === "undefined") return;

    // First Contentful Paint
    this.observePerformanceEntry("first-contentful-paint", (entry) => {
      this.metrics.FCP = entry.startTime;
      logger.info("FCP measured", "WebVitals", { value: entry.startTime });
    });

    // Largest Contentful Paint
    this.observePerformanceEntry("largest-contentful-paint", (entry) => {
      this.metrics.LCP = entry.startTime;
      logger.info("LCP measured", "WebVitals", { value: entry.startTime });
    });

    // First Input Delay (approximation)
    document.addEventListener(
      "click",
      () => {
        if (!this.metrics.FID) {
          this.metrics.FID = performance.now();
          logger.info("FID approximated", "WebVitals", {
            value: this.metrics.FID,
          });
        }
      },
      { once: true },
    );

    // Cumulative Layout Shift
    let cumulativeLayoutShift = 0;
    this.observePerformanceEntry(
      "layout-shift",
      (
        entry: PerformanceEntry & { hadRecentInput?: boolean; value?: number },
      ) => {
        if (!entry.hadRecentInput) {
          cumulativeLayoutShift += entry.value;
          this.metrics.CLS = cumulativeLayoutShift;
        }
      },
    );
  }

  private static observePerformanceEntry(
    entryType: string,
    callback: (entry: PerformanceEntry) => void,
  ): void {
    if (!("PerformanceObserver" in window)) return;

    const observer = new PerformanceObserver((list) => {
      const entries = list.getEntries();
      entries.forEach(callback);
    });

    try {
      observer.observe({ entryTypes: [entryType] });
    } catch (error) {
      logger.warn(`Failed to observe ${entryType}`, "WebVitals", {
        error: error.message,
      });
    }
  }

  static getMetrics(): Record<string, number> {
    return { ...this.metrics };
  }

  static reportMetrics(): void {
    const metrics = this.getMetrics();
    logger.info("Web Vitals Report", "WebVitals", metrics);
  }
}

// Bundle analyzer helper
export class BundleAnalyzer {
  static analyzeChunks(): void {
    if (typeof window === "undefined" || import.meta.env.PROD) return;

    const scripts = document.querySelectorAll("script[src]");
    const chunks: Array<{ src: string; size?: number }> = [];

    scripts.forEach((script) => {
      const src = (script as HTMLScriptElement).src;
      if (src.includes("assets/")) {
        chunks.push({ src });
      }
    });

    logger.info("Bundle Analysis", "BundleAnalyzer", {
      totalChunks: chunks.length,
      chunks: chunks.map((c) => c.src.split("/").pop()),
    });
  }
}

// Resource loading optimizer
export class ResourceOptimizer {
  private static preloadedResources = new Set<string>();

  static preloadResource(
    url: string,
    type: "script" | "style" | "image" | "font",
  ): void {
    if (this.preloadedResources.has(url)) return;

    const link = document.createElement("link");
    link.rel = "preload";
    link.href = url;

    switch (type) {
      case "script":
        link.as = "script";
        break;
      case "style":
        link.as = "style";
        break;
      case "image":
        link.as = "image";
        break;
      case "font":
        link.as = "font";
        link.crossOrigin = "anonymous";
        break;
    }

    document.head.appendChild(link);
    this.preloadedResources.add(url);

    logger.debug(`Resource preloaded: ${type}`, "ResourceOptimizer", { url });
  }

  static prefetchResource(url: string): void {
    if (this.preloadedResources.has(url)) return;

    const link = document.createElement("link");
    link.rel = "prefetch";
    link.href = url;

    document.head.appendChild(link);
    this.preloadedResources.add(url);

    logger.debug("Resource prefetched", "ResourceOptimizer", { url });
  }
}

// Initialize performance tracking
if (typeof window !== "undefined") {
  WebVitalsTracker.init();

  // Report metrics after page load
  window.addEventListener("load", () => {
    setTimeout(() => {
      WebVitalsTracker.reportMetrics();
      BundleAnalyzer.analyzeChunks();
      MemoryTracker.measure("page-load");
    }, 2000);
  });
}
