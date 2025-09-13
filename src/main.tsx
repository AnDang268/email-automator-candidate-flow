import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

// Minimal error handling to avoid issues
if (typeof window !== 'undefined') {
  window.addEventListener('unhandledrejection', (event) => {
    // Only suppress Chrome extension errors
    if (event.reason?.message?.includes('message port closed') ||
        event.reason?.message?.includes('Extension context')) {
      event.preventDefault();
      return;
    }
  });
}

createRoot(document.getElementById("root")!).render(<App />);
