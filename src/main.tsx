import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

// Enhanced error handling to suppress Chrome extension and runtime errors
if (typeof window !== 'undefined') {
  // Handle unhandled promise rejections
  window.addEventListener('unhandledrejection', (event) => {
    const message = event.reason?.message || '';

    // Suppress Chrome extension and runtime errors that don't affect functionality
    if (message.includes('message port closed') ||
        message.includes('Extension context') ||
        message.includes('chrome-extension') ||
        message.includes('runtime.lastError')) {
      event.preventDefault();
      return;
    }
  });

  // Handle general JavaScript errors
  window.addEventListener('error', (event) => {
    const message = event.message || '';

    // Auto-recover from failed dynamic import (chunk fetch) by reloading once
    if (message.includes('Failed to fetch dynamically imported module') ||
        message.includes('Importing a module script failed')) {
      const hasReloaded = sessionStorage.getItem('reloaded_after_chunk_error');
      if (!hasReloaded) {
        sessionStorage.setItem('reloaded_after_chunk_error', '1');
        // Hard reload to refresh asset cache/CDN
        window.location.reload();
        return;
      }
    }

    // Suppress Chrome extension errors
    if (message.includes('chrome-extension') ||
        message.includes('runtime.lastError') ||
        event.filename?.includes('chrome-extension')) {
      event.preventDefault();
      return;
    }
  });

  // Override console.error to filter out runtime errors
  const originalError = console.error;
  console.error = (...args) => {
    const message = args.join(' ');

    // Don't log Chrome extension or runtime errors
    if (message.includes('runtime.lastError') ||
        message.includes('message port closed') ||
        message.includes('chrome-extension')) {
      return; // Silently ignore
    }

    // Log all other errors normally
    originalError.apply(console, args);
  };
}

createRoot(document.getElementById("root")!).render(<App />);
