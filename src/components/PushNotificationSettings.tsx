/**
 * 🔔 Push Notification Settings Component
 *
 * Allows users to enable/disable push notifications for Wiki updates
 * - Request permission
 * - Subscribe/unsubscribe
 * - Show current status
 */

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Bell,
  BellOff,
  Smartphone,
  Monitor,
  Check,
  X,
  AlertCircle,
} from "lucide-react";
import { webPushService } from "@/services/webPushService";
import { useToast } from "@/hooks/use-toast";

export default function PushNotificationSettings() {
  const { toast } = useToast();
  const [isSupported, setIsSupported] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [permission, setPermission] =
    useState<NotificationPermission>("default");
  const [loading, setLoading] = useState(false);
  const [deviceType, setDeviceType] = useState<"mobile" | "desktop">("desktop");

  useEffect(() => {
    checkSupport();
    checkStatus();
    detectDevice();
  }, []);

  const checkSupport = () => {
    const supported = webPushService.isPushSupported();
    setIsSupported(supported);
  };

  const checkStatus = async () => {
    const result = await webPushService.getSubscriptionStatus();
    if (result.success && result.data) {
      setIsSubscribed(result.data.isSubscribed);
      setPermission(result.data.permission);
    }
  };

  const detectDevice = () => {
    const isMobile = /Mobile|Android|iPhone|iPad/i.test(navigator.userAgent);
    setDeviceType(isMobile ? "mobile" : "desktop");
  };

  const handleSubscribe = async () => {
    setLoading(true);
    try {
      // Request permission first
      const permResult = await webPushService.requestPermission();
      if (!permResult.success) {
        throw new Error(permResult.error);
      }

      if (permResult.data === "denied") {
        toast({
          title: "Quyền bị từ chối",
          description: "Vui lòng bật thông báo trong cài đặt trình duyệt",
          variant: "destructive",
        });
        return;
      }

      // Subscribe to push
      const subResult = await webPushService.subscribe();
      if (subResult.success) {
        setIsSubscribed(true);
        setPermission("granted");
        toast({
          title: "Đã bật thông báo",
          description: "Bạn sẽ nhận thông báo khi có tài liệu mới",
          duration: 5000,
        });
      } else {
        throw new Error(subResult.error);
      }
    } catch (error: any) {
      console.error("Push subscription error:", error);
      toast({
        title: "Lỗi",
        description: error.message || "Không thể bật thông báo",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleUnsubscribe = async () => {
    setLoading(true);
    try {
      const result = await webPushService.unsubscribe();
      if (result.success) {
        setIsSubscribed(false);
        toast({
          title: "Đã tắt thông báo",
          description: "Bạn sẽ không nhận thông báo nữa",
        });
      } else {
        throw new Error(result.error);
      }
    } catch (error: any) {
      toast({
        title: "Lỗi",
        description: error.message || "Không thể tắt thông báo",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  if (!isSupported) {
    return (
      <Card className="p-6">
        <div className="flex items-center gap-3 mb-4">
          <AlertCircle className="h-5 w-5 text-yellow-600" />
          <h3 className="font-semibold">Thông báo đẩy không được hỗ trợ</h3>
        </div>
        <p className="text-sm text-gray-600">
          Trình duyệt của bạn không hỗ trợ Web Push Notifications. Vui lòng sử
          dụng Chrome, Firefox, Safari hoặc Edge phiên bản mới nhất.
        </p>
      </Card>
    );
  }

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          {deviceType === "mobile" ? (
            <Smartphone className="h-5 w-5 text-blue-600" />
          ) : (
            <Monitor className="h-5 w-5 text-blue-600" />
          )}
          <div>
            <h3 className="font-semibold">
              Thông báo đẩy (Push Notifications)
            </h3>
            <p className="text-sm text-gray-600">
              Nhận thông báo ngay cả khi không mở trình duyệt
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isSubscribed ? (
            <Badge variant="default" className="bg-green-100 text-green-700">
              <Check className="h-3 w-3 mr-1" />
              Đang bật
            </Badge>
          ) : (
            <Badge variant="outline" className="text-gray-600">
              <X className="h-3 w-3 mr-1" />
              Đang tắt
            </Badge>
          )}
        </div>
      </div>

      {/* Current Status */}
      <div className="bg-gray-50 rounded-lg p-4 mb-4">
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-gray-600">Trạng thái</p>
            <p className="font-medium">
              {isSubscribed ? "Đã đăng ký" : "Chưa đăng ký"}
            </p>
          </div>
          <div>
            <p className="text-gray-600">Quyền truy cập</p>
            <p className="font-medium capitalize">
              {permission === "granted" && "✅ Đã cấp"}
              {permission === "denied" && "❌ Bị từ chối"}
              {permission === "default" && "⏳ Chưa hỏi"}
            </p>
          </div>
          <div>
            <p className="text-gray-600">Thiết bị</p>
            <p className="font-medium capitalize">
              {deviceType === "mobile" ? "Di động" : "Máy tính"}
            </p>
          </div>
          <div>
            <p className="text-gray-600">Loại thông báo</p>
            <p className="font-medium">Wiki quan trọng</p>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-3">
        {!isSubscribed ? (
          <Button
            onClick={handleSubscribe}
            disabled={loading}
            className="flex-1"
          >
            <Bell className="h-4 w-4 mr-2" />
            {loading ? "Đang bật..." : "Bật thông báo đẩy"}
          </Button>
        ) : (
          <Button
            onClick={handleUnsubscribe}
            disabled={loading}
            variant="outline"
            className="flex-1"
          >
            <BellOff className="h-4 w-4 mr-2" />
            {loading ? "Đang tắt..." : "Tắt thông báo đẩy"}
          </Button>
        )}
      </div>

      {/* Instructions */}
      <div className="mt-6 pt-6 border-t">
        <h4 className="font-medium text-sm mb-2">📱 Cách hoạt động:</h4>
        <ul className="text-sm text-gray-600 space-y-1.5">
          <li className="flex items-start gap-2">
            <span className="text-blue-600 font-bold">1.</span>
            <span>Nhấn "Bật thông báo đẩy" → Cho phép khi trình duyệt hỏi</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-blue-600 font-bold">2.</span>
            <span>Khi có Wiki mới quan trọng → Bạn nhận thông báo ngay</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-blue-600 font-bold">3.</span>
            <span>Hoạt động cả khi đóng trình duyệt (trên mobile)</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-blue-600 font-bold">4.</span>
            <span>Click thông báo → Tự động mở Wiki chi tiết</span>
          </li>
        </ul>
      </div>

      {permission === "denied" && (
        <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
          <p className="text-sm text-yellow-800">
            ⚠️ <strong>Quyền bị từ chối.</strong> Để bật lại:
          </p>
          <ul className="text-sm text-yellow-700 mt-2 space-y-1 ml-4 list-disc">
            <li>
              Trên Chrome: Click biểu tượng khóa → Cài đặt trang web → Thông báo
              → Cho phép
            </li>
            <li>
              Trên Safari: Cài đặt → Trang web → Thông báo → email-automator...
            </li>
          </ul>
        </div>
      )}
    </Card>
  );
}
