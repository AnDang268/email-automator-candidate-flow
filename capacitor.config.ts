import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.kienthanhtin.wiki',
  appName: 'KTT Wiki',
  webDir: 'dist',
  server: {
    url: 'https://hrflow.kienthanhtin.com/wiki', // Load the live Wiki URL directly
    androidScheme: 'https',
    cleartext: true
  }
};

export default config;
