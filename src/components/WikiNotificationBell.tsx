/**
 * 🔔 Wiki Notification Bell Component
 *
 * In-app notification dropdown for wiki posts
 * - Shows unread wiki notifications
 * - Mark as read on click
 * - Real-time badge count
 * - Links to wiki posts
 */

import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Bell, Check, CheckCheck, Trash2, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  wikiNotificationService,
  WikiNotificationWithPost,
} from "@/services/wikiNotificationService";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceToNow } from "date-fns";
import { vi } from "date-fns/locale";

export function WikiNotificationBell() {
  const { toast } = useToast();

  const [notifications, setNotifications] = useState<
    WikiNotificationWithPost[]
  >([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    loadUnreadCount();

    // Poll for new notifications every 30 seconds
    const interval = setInterval(loadUnreadCount, 30000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (open) {
      loadNotifications();
    }
  }, [open]);

  const loadUnreadCount = async () => {
    const result = await wikiNotificationService.getUnreadCount();
    if (result.success && result.data !== undefined) {
      setUnreadCount(result.data);
    }
  };

  const loadNotifications = async () => {
    setLoading(true);

    const result = await wikiNotificationService.getUserNotifications(20, true);

    if (result.success && result.data) {
      setNotifications(result.data);
    } else {
      toast({
        title: "Lỗi",
        description: result.error || "Không thể tải thông báo",
        variant: "destructive",
      });
    }

    setLoading(false);
  };

  const handleMarkAsRead = async (
    notificationId: string,
    event: React.MouseEvent,
  ) => {
    event.preventDefault();
    event.stopPropagation();

    const result = await wikiNotificationService.markAsRead(notificationId);

    if (result.success) {
      // Update local state
      setNotifications((prev) =>
        prev.map((n) =>
          n.id === notificationId
            ? { ...n, is_read: true, read_at: new Date().toISOString() }
            : n,
        ),
      );

      // Update unread count
      setUnreadCount((prev) => Math.max(0, prev - 1));
    }
  };

  const handleMarkAllAsRead = async () => {
    const result = await wikiNotificationService.markAllAsRead();

    if (result.success) {
      toast({
        title: "Thành công",
        description: `Đã đánh dấu đọc ${result.data} thông báo`,
      });

      // Reload notifications
      loadNotifications();
      setUnreadCount(0);
    } else {
      toast({
        title: "Lỗi",
        description: result.error,
        variant: "destructive",
      });
    }
  };

  const handleDelete = async (
    notificationId: string,
    event: React.MouseEvent,
  ) => {
    event.preventDefault();
    event.stopPropagation();

    const result =
      await wikiNotificationService.deleteNotification(notificationId);

    if (result.success) {
      // Remove from local state
      setNotifications((prev) => prev.filter((n) => n.id !== notificationId));

      // Update unread count if notification was unread
      const wasUnread =
        notifications.find((n) => n.id === notificationId)?.is_read === false;
      if (wasUnread) {
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }

      toast({
        title: "Đã xóa",
        description: "Thông báo đã được xóa",
      });
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "important_announcement":
        return "⚠️";
      case "updated_post":
        return "✏️";
      default:
        return "📢";
    }
  };

  const formatTime = (dateString: string) => {
    try {
      return formatDistanceToNow(new Date(dateString), {
        addSuffix: true,
        locale: vi,
      });
    } catch {
      return "vừa xong";
    }
  };

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <Badge
              variant="destructive"
              className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-xs"
            >
              {unreadCount > 99 ? "99+" : unreadCount}
            </Badge>
          )}
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-96">
        <DropdownMenuLabel className="flex items-center justify-between">
          <span>📚 Wiki ({unreadCount} chưa đọc)</span>
          {notifications.length > 0 && unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleMarkAllAsRead}
              className="h-auto p-1 text-xs"
            >
              <CheckCheck className="h-3 w-3 mr-1" />
              Đọc tất cả
            </Button>
          )}
        </DropdownMenuLabel>

        <DropdownMenuSeparator />

        <ScrollArea className="h-[400px]">
          {loading ? (
            <div className="p-4 text-center text-sm text-gray-500">
              Đang tải...
            </div>
          ) : notifications.length === 0 ? (
            <div className="p-8 text-center">
              <Bell className="h-12 w-12 text-gray-400 mx-auto mb-3" />
              <p className="text-sm text-gray-500">Không có thông báo Wiki</p>
            </div>
          ) : (
            <div className="py-1">
              {notifications.map((notification) => (
                <Link
                  key={notification.id}
                  to={`/wiki/${notification.post.slug}`}
                  className="block"
                  onClick={() => {
                    if (!notification.is_read) {
                      handleMarkAsRead(notification.id, {} as React.MouseEvent);
                    }
                    setOpen(false);
                  }}
                >
                  <div
                    className={`
                      px-4 py-3 hover:bg-gray-50 transition-colors border-l-4
                      ${
                        notification.is_read
                          ? "border-transparent bg-white"
                          : "border-blue-500 bg-blue-50"
                      }
                    `}
                  >
                    <div className="flex items-start gap-3">
                      <div className="text-2xl flex-shrink-0">
                        {notification.post.icon_emoji ||
                          getNotificationIcon(notification.notification_type)}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <p
                            className={`text-sm font-medium line-clamp-2 ${!notification.is_read ? "font-semibold" : ""}`}
                          >
                            {notification.title}
                          </p>

                          {!notification.is_read && (
                            <div className="h-2 w-2 bg-blue-500 rounded-full flex-shrink-0 mt-1" />
                          )}
                        </div>

                        {notification.message && (
                          <p className="text-xs text-gray-600 line-clamp-2 mb-2">
                            {notification.message}
                          </p>
                        )}

                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs text-gray-500">
                            {formatTime(notification.created_at)}
                          </span>

                          <div className="flex items-center gap-1">
                            {!notification.is_read && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-6 px-2 text-xs"
                                onClick={(e) =>
                                  handleMarkAsRead(notification.id, e)
                                }
                              >
                                <Check className="h-3 w-3 mr-1" />
                                Đọc
                              </Button>
                            )}

                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-6 px-2 text-xs text-red-600 hover:text-red-700 hover:bg-red-50"
                              onClick={(e) => handleDelete(notification.id, e)}
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </ScrollArea>

        {notifications.length > 0 && (
          <>
            <DropdownMenuSeparator />
            <div className="p-2 text-center">
              <Link
                to="/wiki"
                className="text-sm text-blue-600 hover:text-blue-700 hover:underline"
                onClick={() => setOpen(false)}
              >
                Xem tất cả Wiki
                <ExternalLink className="h-3 w-3 ml-1 inline" />
              </Link>
            </div>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
