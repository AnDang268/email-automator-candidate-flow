// sidebar-config.ts
import React from "react";

export const DEFAULT_SIDEBAR_COOKIE_NAME = "sidebar:state" as const;
export const DEFAULT_SIDEBAR_COOKIE_MAX_AGE = 60 * 60 * 24 * 7; // 7 days in seconds
export const DEFAULT_SIDEBAR_WIDTH = "16rem" as const;
export const DEFAULT_SIDEBAR_WIDTH_MOBILE = "18rem" as const;
export const DEFAULT_SIDEBAR_WIDTH_ICON = "3rem" as const;
export const DEFAULT_SIDEBAR_KEYBOARD_SHORTCUT = "b" as const;

export interface SidebarConfig {
  cookieName: string;
  cookieMaxAge: number;
  width: string;
  widthMobile: string;
  widthIcon: string;
  keyboardShortcut: string;
}

export function useSidebarConfig(): SidebarConfig {
  const [config, setConfig] = React.useState<SidebarConfig>({
    cookieName: DEFAULT_SIDEBAR_COOKIE_NAME,
    cookieMaxAge: DEFAULT_SIDEBAR_COOKIE_MAX_AGE,
    width: DEFAULT_SIDEBAR_WIDTH,
    widthMobile: DEFAULT_SIDEBAR_WIDTH_MOBILE,
    widthIcon: DEFAULT_SIDEBAR_WIDTH_ICON,
    keyboardShortcut: DEFAULT_SIDEBAR_KEYBOARD_SHORTCUT,
  });

  React.useEffect(() => {
    const loadConfig = async () => {
      try {
        const result = await AppConfigService.getSidebarConfig();
        if (result.success && result.data) {
          setConfig({
            cookieName: String(
              result.data["sidebar.cookie_name"] ?? DEFAULT_SIDEBAR_COOKIE_NAME,
            ),
            cookieMaxAge: Number(
              result.data["sidebar.cookie_max_age"] ??
                DEFAULT_SIDEBAR_COOKIE_MAX_AGE,
            ),
            width: String(
              result.data["sidebar.width"] ?? DEFAULT_SIDEBAR_WIDTH,
            ),
            widthMobile: String(
              result.data["sidebar.width_mobile"] ??
                DEFAULT_SIDEBAR_WIDTH_MOBILE,
            ),
            widthIcon: String(
              result.data["sidebar.width_icon"] ?? DEFAULT_SIDEBAR_WIDTH_ICON,
            ),
            keyboardShortcut: String(
              result.data["sidebar.keyboard_shortcut"] ??
                DEFAULT_SIDEBAR_KEYBOARD_SHORTCUT,
            ),
          });
        }
      } catch (error) {
        console.warn(
          "Failed to load sidebar config from database, using defaults:",
          error,
        );
      }
    };
    loadConfig();
  }, []);

  return config;
}
