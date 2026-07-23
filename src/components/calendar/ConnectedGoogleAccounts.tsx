/**
 * Connected Google Calendar Accounts Manager
 *
 * Displays list of connected Google Calendar accounts
 * Allows users to:
 * - See which accounts are connected
 * - Set default account
 * - Disconnect accounts
 * - Connect new accounts
 */

import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Calendar,
  CheckCircle,
  XCircle,
  Loader2,
  Plus,
  Trash2,
  Star,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { GoogleCalendarService } from "@/services/googleCalendarService";

interface GoogleCalendarAccount {
  id: string;
  account_email: string;
  account_name: string | null;
  is_default: boolean;
  is_active: boolean;
  last_sync_at: string | null;
  created_at: string;
}

export const ConnectedGoogleAccounts = () => {
  const [accounts, setAccounts] = useState<GoogleCalendarAccount[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isConnecting, setIsConnecting] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    loadAccounts();
  }, []);

  const loadAccounts = async () => {
    setIsLoading(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        throw new Error("Not authenticated");
      }

      const { data, error } = await supabase
        .from("google_calendar_accounts")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: true });

      if (error) throw error;

      setAccounts(data || []);
    } catch (error) {
      console.error("Failed to load accounts:", error);
      toast({
        title: "Lỗi tải danh sách accounts",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleConnect = async () => {
    setIsConnecting(true);
    try {
      const authUrl = await GoogleCalendarService.getAuthUrl();
      if (!authUrl) {
        throw new Error(
          "Google Calendar chưa được cấu hình. Vui lòng liên hệ admin.",
        );
      }

      // Open OAuth popup
      window.location.href = authUrl;
    } catch (error) {
      console.error("Failed to connect:", error);
      toast({
        title: "Lỗi kết nối",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
      setIsConnecting(false);
    }
  };

  const handleSetDefault = async (accountId: string) => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Set all accounts to non-default
      await supabase
        .from("google_calendar_accounts")
        .update({ is_default: false })
        .eq("user_id", user.id);

      // Set selected account as default
      const { error } = await supabase
        .from("google_calendar_accounts")
        .update({ is_default: true })
        .eq("id", accountId);

      if (error) throw error;

      toast({
        title: "Thành công",
        description: "Đã đặt account mặc định",
      });

      loadAccounts();
    } catch (error) {
      console.error("Failed to set default:", error);
      toast({
        title: "Lỗi",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    }
  };

  const handleDisconnect = async (accountId: string, email: string) => {
    if (!confirm(`Bạn có chắc muốn ngắt kết nối với ${email}?`)) {
      return;
    }

    try {
      const { error } = await supabase
        .from("google_calendar_accounts")
        .delete()
        .eq("id", accountId);

      if (error) throw error;

      toast({
        title: "Thành công",
        description: `Đã ngắt kết nối với ${email}`,
      });

      loadAccounts();
    } catch (error) {
      console.error("Failed to disconnect:", error);
      toast({
        title: "Lỗi",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-8 flex items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Connected Google Calendars
            </CardTitle>
            <CardDescription>
              Quản lý các Google Calendar accounts đã kết nối
            </CardDescription>
          </div>
          <Button onClick={handleConnect} disabled={isConnecting}>
            {isConnecting ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Plus className="h-4 w-4 mr-2" />
            )}
            {accounts.length > 0
              ? "Kết nối thêm account"
              : "Kết nối Google Calendar"}
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {accounts.length === 0 ? (
          <Alert>
            <AlertDescription>
              <div className="space-y-2">
                <p className="font-semibold">
                  Chưa có account nào được kết nối
                </p>
                <p className="text-sm text-muted-foreground">
                  Click nút "Kết nối Google Calendar" ở trên, sau đó chọn Google
                  account bạn muốn kết nối khi popup xuất hiện.
                </p>
              </div>
            </AlertDescription>
          </Alert>
        ) : (
          <div className="space-y-3">
            {accounts.map((account) => (
              <div
                key={account.id}
                className="flex items-center justify-between p-4 border rounded-lg"
              >
                <div className="flex items-center gap-3">
                  {account.is_default ? (
                    <CheckCircle className="h-5 w-5 text-green-600" />
                  ) : (
                    <Calendar className="h-5 w-5 text-gray-400" />
                  )}
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium">
                        {account.account_email}
                      </span>
                      {account.is_default && (
                        <Badge variant="default" className="text-xs">
                          Mặc định
                        </Badge>
                      )}
                    </div>
                    {account.last_sync_at && (
                      <p className="text-xs text-muted-foreground">
                        Last sync:{" "}
                        {new Date(account.last_sync_at).toLocaleString("vi-VN")}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {!account.is_default && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleSetDefault(account.id)}
                    >
                      <Star className="h-4 w-4 mr-1" />
                      Đặt mặc định
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      handleDisconnect(account.id, account.account_email)
                    }
                  >
                    <Trash2 className="h-4 w-4 text-red-600" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

        {accounts.length > 0 && (
          <Alert className="mt-4">
            <AlertDescription>
              <p className="text-sm">
                💡 <strong>Mẹo:</strong> Account mặc định sẽ được dùng tự động
                khi tạo event mới. Bạn có thể kết nối nhiều accounts để quản lý
                nhiều calendars khác nhau.
              </p>
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
};
