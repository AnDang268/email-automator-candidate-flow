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
  contract_id?: string;
  notification_type: "EXPIRY_WARNING" | "RENEWAL_DUE" | "PAYMENT_DUE";
  alert_date: string;
  days_before_expiry: number;
  status: "PENDING" | "SENT" | "FAILED";
  notification_title: string;
  notification_message: string;
  created_at: string;
  // Contract details
  contract_number?: string;
  contract_title?: string;
  counterparty_name?: string;
  end_date?: string;
  department?: string;
  // Resource details
  is_resource?: boolean;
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

      // Get warning days configuration
      let alertDays = 30; // default
      try {
        const { data: configData } = await supabase
          .from("app_config")
          .select("value")
          .eq("key", "it_budget.alert_days")
          .maybeSingle();
        
        if (configData && configData.value) {
          alertDays = parseInt(configData.value) || 30;
        } else {
          // If the config doesn't exist, let's try to seed it!
          await supabase
            .from("app_config")
            .insert({
              key: "it_budget.alert_days",
              value: "30",
              description: "Số ngày trước khi tài nguyên hết hạn để cảnh báo trong phần Ngân sách IT",
              category: "it_budget",
              data_type: "number",
              is_active: true,
              is_public: true
            })
            .select();
        }
      } catch (configError) {
        console.warn("Failed to load/seed alert_days config:", configError);
      }

      // 1. Get contract notifications
      let transformedContracts: ContractNotification[] = [];
      try {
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

        if (!error && data) {
          transformedContracts = data.map((notification) => ({
            ...notification,
            contract_number: notification.contracts.contract_number,
            contract_title: notification.contracts.contract_title,
            counterparty_name: notification.contracts.counterparty_name,
            end_date: notification.contracts.end_date,
            department: typeof notification.contracts.department === "object" && notification.contracts.department !== null
              ? (notification.contracts.department as any).name || (notification.contracts.department as any).code || ""
              : notification.contracts.department,
          }));
        }
      } catch (err) {
        console.warn("Contract notifications fetch failed:", err);
      }

      // 2. Get expiring user resources
      let resourceNotifications: ContractNotification[] = [];
      try {
        const { data: resources, error: resError } = await supabase
          .from("user_resources")
          .select("id, resource_name, expiry_date, status")
          .eq("status", "ACTIVE")
          .not("expiry_date", "is", null);

        if (!resError && resources) {
          const today = new Date();
          const readResources = JSON.parse(localStorage.getItem("read_resource_notifications") || "[]");

          const expiringResources = resources
            .map((r) => {
              const expDate = new Date(r.expiry_date);
              const days = Math.ceil((expDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
              return {
                ...r,
                days,
                isExpired: days < 0,
                isExpiringSoon: days >= 0 && days <= alertDays,
              };
            })
            .filter((r) => (r.isExpired || r.isExpiringSoon) && !readResources.includes(`resource-${r.id}`));

          resourceNotifications = expiringResources.map((r) => ({
            id: `resource-${r.id}`,
            notification_type: r.isExpired ? "EXPIRY_WARNING" : "RENEWAL_DUE",
            alert_date: r.expiry_date,
            days_before_expiry: r.days,
            status: "PENDING",
            notification_title: r.isExpired
              ? `Tài nguyên quá hạn: ${r.resource_name}`
              : `Tài nguyên sắp hết hạn: ${r.resource_name}`,
            notification_message: r.isExpired
              ? `Tài nguyên "${r.resource_name}" đã hết hạn vào ngày ${new Date(r.expiry_date).toLocaleDateString("vi-VN")}. Cần gia hạn ngay.`
              : `Tài nguyên "${r.resource_name}" sẽ hết hạn sau ${r.days} ngày (vào ngày ${new Date(r.expiry_date).toLocaleDateString("vi-VN")}). Cần liên hệ quản trị viên để gia hạn.`,
            created_at: new Date().toISOString(), // Warning is currently active
            is_resource: true,
            contract_number: "Tài nguyên",
            department: "IT",
          }));
        }
      } catch (resError) {
        console.warn("Failed to load user resource warnings:", resError);
      }

      // Combined and sorted
      const combinedNotifications = [...transformedContracts, ...resourceNotifications];
      combinedNotifications.sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );

      setNotifications(combinedNotifications);
    } catch (error) {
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
      if (notificationId.startsWith("resource-")) {
        const readResources = JSON.parse(
          localStorage.getItem("read_resource_notifications") || "[]"
        );
        readResources.push(notificationId);
        localStorage.setItem(
          "read_resource_notifications",
          JSON.stringify(readResources)
        );
        setNotifications((prev) => prev.filter((n) => n.id !== notificationId));
        toast({
          title: "Đã đánh dấu",
          description: "Thông báo tài nguyên đã được tắt",
        });
      } else {
        await supabase
          .from("contract_notifications")
          .update({ status: "SENT" })
          .eq("id", notificationId);

        setNotifications((prev) => prev.filter((n) => n.id !== notificationId));
        toast({
          title: "Đã đánh dấu",
          description: "Thông báo đã được đánh dấu đã đọc",
        });
      }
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
                        onClick={() => {
                          setIsOpen(false);
                          if (notification.is_resource) {
                            window.location.href = "/user-resources";
                          } else {
                            window.location.href = `/contracts?search=${notification.contract_number}`;
                          }
                        }}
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
