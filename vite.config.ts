import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  base: mode === "production" ? "/" : "/",
  server: {
    host: "::",
    port: 8080,
    headers: {
      // Security headers for development
      "X-Frame-Options": "DENY",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
    },
    proxy: {
      // Proxy AI routes to the AI proxy server
      "/api/ai": {
        target: "http://localhost:3002",
        changeOrigin: true,
        secure: false,
        configure: (proxy, options) => {
          proxy.on("proxyReq", (proxyReq, req, res) => {
            console.log("🤖 Proxying AI request:", req.method, req.url);
          });
          proxy.on("error", (err, req, res) => {
            console.error("❌ AI Proxy error:", err);
          });
        },
      },
      // Proxy other API routes to the email server
      "/api": {
        target: "http://localhost:3002",
        changeOrigin: true,
        secure: false,
        configure: (proxy, options) => {
          proxy.on("proxyReq", (proxyReq, req, res) => {
            console.log("🔄 Proxying API request:", req.method, req.url);
          });
          proxy.on("error", (err, req, res) => {
            console.error("❌ Proxy error:", err);
          });
        },
      },
    },
  },
  plugins: [react()].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      buffer: "buffer/",
      process: "process/browser",
      stream: "stream-browserify",
      util: "util/",
    },
  },
  optimizeDeps: {
    include: [
      "react",
      "react-dom",
      "@supabase/supabase-js",
      "pdfjs-dist/build/pdf",
      "pdfjs-dist/build/pdf.worker",
      "pdf-parse", // Include pdf-parse for browser compatibility
      "unpdf", // Include unpdf for dynamic import in build
      "buffer",
      "process",
      "stream-browserify",
      "util",
    ],
    esbuildOptions: {
      target: "es2022", // Support top-level await in dependencies
      supported: {
        "top-level-await": true,
      },
    },
  },
  worker: {
    format: "es",
  },
  esbuild: {
    target: "es2022", // Support top-level await
    supported: {
      "top-level-await": true,
    },
  },
  build: {
    target: "es2022", // Changed from es2020 to support top-level await
    sourcemap: false, // Disable source maps in all modes to prevent 404 errors
    minify: mode === "production" ? "terser" : false,
    chunkSizeWarningLimit: 1000,
    commonjsOptions: {
      include: [/node_modules/],
      transformMixedEsModules: true,
    },
    rollupOptions: {
      // Suppress warnings from dependencies
      onwarn(warning, warn) {
        // Suppress DEPRECATED warnings
        if (
          warning.code === "DEPRECATED" ||
          warning.message?.includes("DEPRECATED")
        ) {
          return;
        }
        // Suppress circular dependency warnings
        if (warning.code === "CIRCULAR_DEPENDENCY") {
          return;
        }
        // Show other warnings
        warn(warning);
      },
      output: {
        manualChunks: {
          // Vendor chunks
          "react-vendor": ["react", "react-dom", "react-router-dom"],
          "ui-vendor": [
            "@radix-ui/react-dialog",
            "@radix-ui/react-dropdown-menu",
            "@radix-ui/react-tabs",
            "@radix-ui/react-toast",
            "lucide-react",
          ],
          "supabase-vendor": ["@supabase/supabase-js"],
          "query-vendor": ["@tanstack/react-query"],
          "form-vendor": ["react-hook-form", "@hookform/resolvers", "zod"],
          "pdf-vendor": ["pdfjs-dist"],
          "excel-vendor": ["exceljs", "papaparse"],

          // Feature chunks
          services: [
            "./src/services/candidateService.ts",
            "./src/services/authService.ts",
            "./src/services/importExportService.ts",
          ],
          voting: [
            "./src/services/voting/voteActService.ts",
            "./src/services/voting/voteJudgeService.ts",
            "./src/services/voting/voteScoringService.ts",
          ],
        },
        chunkFileNames: (chunkInfo) => {
          if (chunkInfo.name.includes("vendor")) {
            return "assets/vendor/[name]-[hash].js";
          }
          return "assets/chunks/[name]-[hash].js";
        },
        assetFileNames: (assetInfo) => {
          if (assetInfo.name?.endsWith(".css")) {
            return "assets/styles/[name]-[hash].css";
          }
          return "assets/[name]-[hash][extname]";
        },
        entryFileNames: "assets/[name]-[hash].js",
      },
    },
    terserOptions:
      mode === "production"
        ? {
            compress: {
              drop_console: true,
              drop_debugger: true,
              pure_funcs: [
                "console.log",
                "console.debug",
                "console.info",
                "console.warn",
                "console.error",
              ],
            },
            mangle: {
              safari10: true,
            },
            format: {
              comments: false,
            },
          }
        : undefined,
  },
  define: {
    // Remove development logs in production
    __DEV__: mode === "development",
    global: "globalThis",
    "process.env": {},
  },
}));
