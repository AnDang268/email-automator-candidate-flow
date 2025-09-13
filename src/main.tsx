import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

// Setup global error handling for production
if (typeof window !== 'undefined') {
  // Handle uncaught runtime errors
  window.addEventListener('unhandledrejection', (event) => {
    const error = event.reason;
    
    // Suppress known harmless Chrome extension errors and network issues
    if (error?.message?.includes('Extension context invalidated') ||
        error?.message?.includes('message port closed') ||
        error?.message?.includes('runtime.lastError') ||
        error?.message?.includes('Failed to fetch') ||
        error?.message?.includes('NetworkError') ||
        error?.toString()?.includes('AbortError') ||
        error?.toString()?.includes('Chrome extension')) {
      event.preventDefault();
      // Only log in development mode
      if (import.meta.env.DEV) {
        console.warn('Suppressed harmless error:', error?.message);
      }
      return;
    }
    
    // Log other unhandled rejections
    console.error('Unhandled promise rejection:', error);
  });

  // Handle general JavaScript errors
  window.addEventListener('error', (event) => {
    if (event.error?.message?.includes('Extension context') ||
        event.error?.message?.includes('message port') ||
        event.error?.message?.includes('runtime.lastError') ||
        event.error?.message?.includes('Failed to fetch') ||
        event.error?.message?.includes('NetworkError') ||
        event.error?.toString()?.includes('Chrome extension')) {
      // Only log in development mode
      if (import.meta.env.DEV) {
        console.warn('Suppressed harmless error:', event.error?.message);
      }
      return;
    }

    console.error('Global JavaScript error:', event.error);
  });
}

createRoot(document.getElementById("root")!).render(<App />);
