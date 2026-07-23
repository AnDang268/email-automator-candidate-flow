/**
 * Notification Bell Component
 * Shows contract expiry alerts and system notifications
 */

import { useState, useEffect } from "react";
import {
  Bell,
  X,
  Clock,
  AlertTriangle,
  CheckCircle,
  Calendar,
  FileText,
  ExternalLink,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

interface ContractNotification {
  id: string;
  contract_id: string;
  notification_type: "EXPIRY_WARNING" | "RENEWAL_DUE" | "PAYMENT_DUE";
  alert_date: string;
  days_before_expiry: number;
  status: "PENDING" | "SENT" | "FAILED";
  notification_title: string;
  notification_message: string;
  created_at: string;
  // Contract details
  contract_number: string;
  contract_title: string;
  counterparty_name: string;
  end_date: string;
  department: string;
}

export const NotificationBell = () => {
  const { toast } = useToast();
  const [notifications, setNotifications] = useState<ContractNotification[]>(
    [],
  );
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  // Load notifications
  const loadNotifications = async () => {
    try {
      setLoading(true);

      // Get current pending notifications with contract details
      const { data, error } = await supabase
        .from("contract_notifications")
        .select(
          `
          *,
          contracts!inner (
            contract_number,
            contract_title,
            counterparty_name,
            end_date,
            department
          )
        `,
        )
        .eq("status", "PENDING")
        .lte("alert_date", new Date().toISOString().split("T")[0])
        .order("created_at", { ascending: false })
        .limit(20);

      if (error) {
        // Silently fail if table doesn't exist or no access
        if (
          error.code === "42P01" ||
          error.code === "PGRST301" ||
          error.message?.includes("does not exist") ||
          error.message?.includes("permission denied") ||
          error.message?.includes("row-level security")
        ) {
          // Feature in development - silently skip
          setNotifications([]);
          return;
        }
        // Only log unexpected errors
        console.warn("Notifications unavailable:", error.message);
        setNotifications([]);
        return;
      }

      // Transform data to flat structure
      const transformedData =
        data?.map((notification) => ({
          ...notification,
          contract_number: notification.contracts.contract_number,
          contract_title: notification.contracts.contract_title,
          counterparty_name: notification.contracts.counterparty_name,
          end_date: notification.contracts.end_date,
          department: notification.contracts.department,
        })) || [];

      setNotifications(transformedData);
    } catch (error) {
      // Silently handle errors - feature in development
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  };

  // Auto-check for new notifications
  useEffect(() => {
    loadNotifications();

    // Check every 5 minutes for new notifications
    const interval = setInterval(loadNotifications, 5 * 60 * 1000);

    return () => clearInterval(interval);
  }, []);

  // Generate automatic notifications for active contracts
  const generateExpiryNotifications = async () => {
    try {
      // Get active contracts that are expiring soon
      const { data: contracts, error } = await supabase
        .from("contracts")
        .select("*")
        .eq("status", "ACTIVE");

      if (error) {
        // Silently fail if table doesn't exist or no access
        if (
          error.code === "42P01" ||
          error.code === "PGRST301" ||
          error.message?.includes("does not exist") ||
          error.message?.includes("permission denied")
        ) {
          // Feature in development - silently skip
          return;
        }
        // Only log unexpected errors
        return;
      }

      if (!contracts) return;

      const today = new Date();
      const notificationsToCreate = [];

      for (const contract of contracts) {
        const endDate = new Date(contract.end_date);
        const daysUntilExpiry = Math.ceil(
          (endDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
        );

        // Create notifications for 90, 30, 7, and 1 days before expiry
        const alertDays = [90, 30, 7, 1];

        for (const alertDay of alertDays) {
          if (daysUntilExpiry === alertDay) {
            // Check if notification already exists
            const { data: existing } = await supabase
              .from("contract_notifications")
              .select("id")
              .eq("contract_id", contract.id)
              .eq("days_before_expiry", alertDay)
              .eq("notification_type", "EXPIRY_WARNING");

            if (!existing || existing.length === 0) {
              const alertDate = new Date();
              alertDate.setDate(
                alertDate.getDate() + (daysUntilExpiry - alertDay),
              );

              notificationsToCreate.push({
                contract_id: contract.id,
                notification_type: "EXPIRY_WARNING",
                alert_date: alertDate.toISOString().split("T")[0],
                days_before_expiry: alertDay,
                notification_title: `Hợp đồng sắp hết hạn: ${contract.contract_title}`,
                notification_message: `Hợp đồng ${contract.contract_number} sẽ hết hạn trong ${daysUntilExpiry} ngày. Cần liên hệ ${contract.counterparty_name} để gia hạn.`,
                email_recipients: [
                  `${contract.department.toLowerCase()}.manager@company.com`,
                ],
                status: "PENDING",
              });
            }
          }
        }
      }

      // Insert new notifications
      if (notificationsToCreate.length > 0) {
        const { error } = await supabase
          .from("contract_notifications")
          .insert(notificationsToCreate);

        if (!error) {
          console.log(
            `Generated ${notificationsToCreate.length} new contract notifications`,
          );
          loadNotifications(); // Reload to show new notifications
        }
      }
    } catch (error) {
      // Silently handle errors - feature in development
    }
  };

  // Run notification generation on component mount
  useEffect(() => {
    generateExpiryNotifications();
  }, []);

  // Mark notification as read
  const markAsRead = async (notificationId: string) => {
    try {
      await supabase
        .from("contract_notifications")
        .update({ status: "SENT" })
        .eq("id", notificationId);

      setNotifications((prev) => prev.filter((n) => n.id !== notificationId));

      toast({
        title: "Đã đánh dấu",
        description: "Thông báo đã được đánh dấu đã đọc",
      });
    } catch (error) {
      // Silently handle errors - feature in development
    }
  };

  // Get notification icon and color
  const getNotificationStyle = (type: string, daysRemaining: number) => {
    switch (type) {
      case "EXPIRY_WARNING":
        if (daysRemaining <= 7) {
          return {
            icon: AlertTriangle,
            color: "text-red-600",
            bgColor: "bg-red-50",
          };
        } else if (daysRemaining <= 30) {
          return {
            icon: Clock,
            color: "text-orange-600",
            bgColor: "bg-orange-50",
          };
        } else {
          return {
            icon: Calendar,
            color: "text-blue-600",
            bgColor: "bg-blue-50",
          };
        }
      case "RENEWAL_DUE":
        return {
          icon: Calendar,
          color: "text-purple-600",
          bgColor: "bg-purple-50",
        };
      case "PAYMENT_DUE":
        return {
          icon: FileText,
          color: "text-green-600",
          bgColor: "bg-green-50",
        };
      default:
        return { icon: Bell, color: "text-gray-600", bgColor: "bg-gray-50" };
    }
  };

  // Format relative time
  const formatRelativeTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor(
      (now.getTime() - date.getTime()) / (1000 * 60 * 60),
    );

    if (diffInHours < 1) return "Vừa xong";
    if (diffInHours < 24) return `${diffInHours} giờ trước`;
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays < 7) return `${diffInDays} ngày trước`;
    return date.toLocaleDateString("vi-VN");
  };

  const unreadCount = notifications.length;

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="relative">
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <Badge
              variant="destructive"
              className="absolute -top-1 -right-1 h-5 w-5 p-0 text-xs flex items-center justify-center"
            >
              {unreadCount > 99 ? "99+" : unreadCount}
            </Badge>
          )}
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        className="w-96 p-0"
        side="bottom"
        sideOffset={4}
      >
        <Card className="border-0 shadow-lg">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">Thông báo</h3>
              <div className="flex items-center gap-2">
                {unreadCount > 0 && (
                  <Badge variant="secondary">{unreadCount} mới</Badge>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsOpen(false)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardHeader>

          <Separator />

          <CardContent className="p-0">
            <ScrollArea className="max-h-96">
              {loading ? (
                <div className="p-6 text-center text-muted-foreground">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto"></div>
                  <p className="mt-2">Đang tải...</p>
                </div>
              ) : notifications.length === 0 ? (
                <div className="p-6 text-center text-muted-foreground">
                  <CheckCircle className="h-12 w-12 mx-auto mb-3 text-green-500" />
                  <p className="font-medium">Không có thông báo mới</p>
                  <p className="text-sm">Tất cả hợp đồng đang được theo dõi</p>
                </div>
              ) : (
                <div className="divide-y">
                  {notifications.map((notification) => {
                    const style = getNotificationStyle(
                      notification.notification_type,
                      notification.days_before_expiry,
                    );
                    const IconComponent = style.icon;

                    return (
                      <div
                        key={notification.id}
                        className={cn(
                          "p-4 hover:bg-muted/50 transition-colors cursor-pointer group",
                          style.bgColor,
                        )}
                      >
                        <div className="flex gap-3">
                          <div
                            className={cn("flex-shrink-0 mt-1", style.color)}
                          >
                            <IconComponent className="h-5 w-5" />
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <h4 className="font-medium text-sm line-clamp-2">
                                {notification.notification_title}
                              </h4>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="opacity-0 group-hover:opacity-100 h-6 w-6 p-0"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  markAsRead(notification.id);
                                }}
                              >
                                <X className="h-3 w-3" />
                              </Button>
                            </div>

                            <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                              {notification.notification_message}
                            </p>

                            <div className="flex items-center justify-between mt-3">
                              <div className="flex items-center gap-2">
                                <Badge variant="outline" className="text-xs">
                                  {notification.contract_number}
                                </Badge>
                                <span className="text-xs text-muted-foreground">
                                  {notification.department}
                                </span>
                              </div>

                              <div className="flex items-center gap-2">
                                <span className="text-xs text-muted-foreground">
                                  {formatRelativeTime(notification.created_at)}
                                </span>
                                {notification.days_before_expiry <= 7 && (
                                  <Badge
                                    variant="destructive"
                                    className="text-xs"
                                  >
                                    Khẩn cấp
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </ScrollArea>
          </CardContent>

          {notifications.length > 0 && (
            <>
              <Separator />
              <div className="p-3">
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full text-xs"
                  onClick={() => {
                    setIsOpen(false);
                    // Navigate to contracts page
                    window.location.href = "/contracts";
                  }}
                >
                  <ExternalLink className="h-3 w-3 mr-2" />
                  Xem tất cả hợp đồng
                </Button>
              </div>
            </>
          )}
        </Card>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
