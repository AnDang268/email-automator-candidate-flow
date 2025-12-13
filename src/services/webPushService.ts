/**
 * 🔔 Web Push Notification Service
 * 
 * Handles push notification subscriptions for Wiki updates
 * - Register service worker
 * - Subscribe to push notifications
 * - Save subscription to database
 * - Send push when wiki posts created
 */

import { BaseService, ServiceResult } from './core/BaseService';
import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/utils/logger';

// VAPID public key - Generate bằng: npx web-push generate-vapid-keys
// Add vào .env: VITE_VAPID_PUBLIC_KEY=<your-public-key>
// ⚠️ CRITICAL: Không có VAPID key = Push notifications KHÔNG hoạt động!
const VAPID_PUBLIC_KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY || '';

export interface PushSubscription {
  id: string;
  user_id: string | null;
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
  device_type: 'mobile' | 'desktop';
  created_at: string;
}

export class WebPushService extends BaseService {
  private static instance: WebPushService;

  constructor() {
    super('WebPushService');
  }

  static getInstance(): WebPushService {
    if (!WebPushService.instance) {
      WebPushService.instance = new WebPushService();
    }
    return WebPushService.instance;
  }

  /**
   * Check if push notifications are supported
   */
  isPushSupported(): boolean {
    return 'serviceWorker' in navigator && 'PushManager' in window;
  }

  /**
   * Register service worker
   */
  async registerServiceWorker(): Promise<ServiceResult<ServiceWorkerRegistration>> {
    return this.execute(
      async () => {
        if (!this.isPushSupported()) {
          throw new Error('Push notifications không được hỗ trợ trên trình duyệt này');
        }

        const registration = await navigator.serviceWorker.register('/service-worker.js', {
          scope: '/'
        });

        logger.info('Service Worker registered', 'WebPushService', {
          scope: registration.scope
        });

        return registration;
      },
      'registerServiceWorker'
    );
  }

  /**
   * Request notification permission
   */
  async requestPermission(): Promise<ServiceResult<NotificationPermission>> {
    return this.execute(
      async () => {
        if (!('Notification' in window)) {
          throw new Error('Notification API không được hỗ trợ');
        }

        // ⚠️ Kiểm tra VAPID key TRƯỚC khi request permission
        if (!VAPID_PUBLIC_KEY) {
          logger.error('VAPID public key chưa được cấu hình!', 'WebPushService', {
            guide: 'Chạy: npx web-push generate-vapid-keys',
            envVar: 'VITE_VAPID_PUBLIC_KEY'
          });
          throw new Error('Chưa cấu hình VAPID key. Vui lòng liên hệ admin để thiết lập push notifications.');
        }

        const permission = await Notification.requestPermission();
        
        logger.info('Notification permission', 'WebPushService', {
          permission
        });

        return permission;
      },
      'requestPermission'
    );
  }

  /**
   * Subscribe to push notifications
   */
  async subscribe(): Promise<ServiceResult<PushSubscriptionJSON>> {
    return this.execute(
      async () => {
        // ⚠️ Validate VAPID key trước khi subscribe
        if (!VAPID_PUBLIC_KEY) {
          logger.error('Cannot subscribe: VAPID key missing', 'WebPushService');
          throw new Error('VAPID key chưa được cấu hình. Push notifications không thể hoạt động.');
        }

        // Register service worker first
        const swResult = await this.registerServiceWorker();
        if (!swResult.success || !swResult.data) {
          throw new Error(swResult.error || 'Failed to register service worker');
        }

        const registration = swResult.data;

        // Check existing subscription
        let subscription = await registration.pushManager.getSubscription();

        if (!subscription) {
          // Create new subscription
          const convertedVapidKey = this.urlBase64ToUint8Array(VAPID_PUBLIC_KEY);
          
          subscription = await registration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: convertedVapidKey
          });
        }

        const subscriptionJSON = subscription.toJSON();

        // Save subscription to database
        await this.saveSubscription(subscriptionJSON);

        logger.info('Push subscription created', 'WebPushService', {
          endpoint: subscription.endpoint
        });

        return subscriptionJSON;
      },
      'subscribe'
    );
  }

  /**
   * Save subscription to database
   */
  async saveSubscription(subscription: PushSubscriptionJSON): Promise<ServiceResult<boolean>> {
    return this.execute(
      async () => {
        const { data: user } = await supabase.auth.getUser();

        const { error } = await supabase
          .from('push_subscriptions')
          .upsert({
            user_id: user?.user?.id || null,
            endpoint: subscription.endpoint,
            keys: subscription.keys,
            device_type: this.getDeviceType(),
            updated_at: new Date().toISOString()
          }, {
            onConflict: 'endpoint'
          });

        if (error) throw error;

        logger.info('Push subscription saved to database', 'WebPushService');

        return true;
      },
      'saveSubscription'
    );
  }

  /**
   * Unsubscribe from push notifications
   */
  async unsubscribe(): Promise<ServiceResult<boolean>> {
    return this.execute(
      async () => {
        const registration = await navigator.serviceWorker.ready;
        const subscription = await registration.pushManager.getSubscription();

        if (subscription) {
          await subscription.unsubscribe();
          
          // Remove from database
          await supabase
            .from('push_subscriptions')
            .delete()
            .eq('endpoint', subscription.endpoint);

          logger.info('Unsubscribed from push notifications', 'WebPushService');
        }

        return true;
      },
      'unsubscribe'
    );
  }

  /**
   * Check current subscription status
   */
  async getSubscriptionStatus(): Promise<ServiceResult<{
    isSubscribed: boolean;
    permission: NotificationPermission;
    subscription: PushSubscriptionJSON | null;
  }>> {
    return this.execute(
      async () => {
        const permission = Notification.permission;
        
        if (permission !== 'granted') {
          return {
            isSubscribed: false,
            permission,
            subscription: null
          };
        }

        const registration = await navigator.serviceWorker.ready;
        const subscription = await registration.pushManager.getSubscription();

        return {
          isSubscribed: !!subscription,
          permission,
          subscription: subscription?.toJSON() || null
        };
      },
      'getSubscriptionStatus'
    );
  }

  /**
   * Helper: Convert VAPID key
   */
  private urlBase64ToUint8Array(base64String: string): Uint8Array {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding)
      .replace(/\-/g, '+')
      .replace(/_/g, '/');

    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);

    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }

  /**
   * Helper: Detect device type
   */
  private getDeviceType(): 'mobile' | 'desktop' {
    return /Mobile|Android|iPhone|iPad/i.test(navigator.userAgent) ? 'mobile' : 'desktop';
  }
}

export const webPushService = WebPushService.getInstance();
