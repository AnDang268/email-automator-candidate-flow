import { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.kienthanhtin.wiki",
  appName: "KTT Wiki",
  webDir: "dist",
  server: {
    androidScheme: "https",
    // url: '...' removed to use bundled files
  },
  plugins: {
    CapacitorHttp: {
      enabled: true,
    },
  },
};

export default config;
