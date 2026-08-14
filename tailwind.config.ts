import type { Config } from "tailwindcss";
import tailwindcssAnimate from "tailwindcss-animate";
import tailwindTypography from "@tailwindcss/typography";

export default {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./app/**/*.{ts,tsx}",
    "./src/**/*.{ts,tsx}",
  ],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: {
        DEFAULT: "1rem", // 16px mobile
        sm: "1rem", // 16px mobile landscape
        md: "1.5rem", // 24px tablet
        lg: "1.5rem", // 24px desktop
        xl: "1.5rem", // 24px large desktop
        "2xl": "1.5rem", // 24px ultra-wide
      },
      screens: {
        sm: "480px", // Mobile landscape
        md: "768px", // Tablet
        lg: "1024px", // Desktop
        xl: "1280px", // Large desktop
        "2xl": "1440px", // Ultra-wide
      },
    },
    screens: {
      xs: "320px", // Mobile portrait minimum
      sm: "480px", // Mobile landscape (Vercel standard)
      md: "768px", // Tablet (Vercel standard)
      lg: "1024px", // Desktop (Vercel standard)
      xl: "1280px", // Large desktop (Vercel standard)
      "2xl": "1440px", // Ultra-wide (Vercel standard)
    },
    extend: {
      fontFamily: {
        sans: ["var(--theme-font-family)", "var(--global-font-family)", "sans-serif"],
        display: ["var(--theme-font-family)", "sans-serif"],
      },
      maxWidth: {
        // Vercel standard content widths
        "content-narrow": "960px", // Reading content
        "content-main": "1170px", // Main content (Vercel standard)
        "content-wide": "1440px", // Wide dashboards/tables
      },
      spacing: {
        // Extend spacing scale for precise control
        "18": "4.5rem", // 72px
        "22": "5.5rem", // 88px
        "26": "6.5rem", // 104px
        "30": "7.5rem", // 120px
      },
      fontSize: {
        // Responsive typography scale
        display: [
          "2.25rem",
          { lineHeight: "1.1", fontWeight: "700", letterSpacing: "-0.025em" },
        ], // 36px mobile
        "display-lg": [
          "3rem",
          { lineHeight: "1.1", fontWeight: "700", letterSpacing: "-0.025em" },
        ], // 48px desktop
      },
      minHeight: {
        // Touch target sizes
        touch: "44px", // Mobile minimum (iOS/Android standard)
        "touch-sm": "32px", // Desktop minimum
      },
      minWidth: {
        // Touch target sizes
        touch: "44px", // Mobile minimum
        "touch-sm": "32px", // Desktop minimum
      },
      colors: {
        gold: {
          DEFAULT: "#C9A84C",
          soft: "rgba(201, 168, 76, 0.15)",
        },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        // Company Brand Colors - Official Red #9F0000
        brand: {
          red: {
            DEFAULT: "#9F0000", // Company primary red
            50: "#FEF2F2", // Lightest tint
            100: "#FFE5E5", // Very light
            200: "#FFCCCC", // Light
            300: "#FF9999", // Medium light
            400: "#E65C5C", // Medium
            500: "#9F0000", // Primary brand red
            600: "#8B0000", // Dark
            700: "#770000", // Darker
            800: "#630000", // Very dark
            900: "#4F0000", // Darkest
          },
        },
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        surface: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        "surface-2": {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        success: {
          DEFAULT: "hsl(var(--success))",
          foreground: "hsl(var(--success-foreground))",
        },
        warning: {
          DEFAULT: "hsl(var(--warning))",
          foreground: "hsl(var(--warning-foreground))",
        },
        info: {
          DEFAULT: "hsl(var(--info))",
          foreground: "hsl(var(--info-foreground))",
        },
        status: {
          accept: "hsl(var(--status-accept))",
          interview: "hsl(var(--status-interview))",
          reject: "hsl(var(--status-reject))",
          pending: "hsl(var(--status-pending))",
        },
        sidebar: {
          DEFAULT: "hsl(var(--sidebar-background))",
          foreground: "hsl(var(--sidebar-foreground))",
          primary: "hsl(var(--sidebar-primary))",
          "primary-foreground": "hsl(var(--sidebar-primary-foreground))",
          accent: "hsl(var(--sidebar-accent))",
          "accent-foreground": "hsl(var(--sidebar-accent-foreground))",
          border: "hsl(var(--sidebar-border))",
          ring: "hsl(var(--sidebar-ring))",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      keyframes: {
        "accordion-down": {
          from: {
            height: "0",
          },
          to: {
            height: "var(--radix-accordion-content-height)",
          },
        },
        "accordion-up": {
          from: {
            height: "var(--radix-accordion-content-height)",
          },
          to: {
            height: "0",
          },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
      },
    },
  },
  plugins: [tailwindcssAnimate, tailwindTypography],
} satisfies Config;
