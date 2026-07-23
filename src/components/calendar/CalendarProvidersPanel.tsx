/**
 * Calendar Providers Panel
 *
 * Manage multiple calendar providers (Google, Outlook)
 * Allows users to connect/disconnect different calendar services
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
import { useToast } from "@/hooks/use-toast";
import {
  CheckCircle2,
  XCircle,
  Loader2,
  Calendar as CalendarIcon,
  Mail,
} from "lucide-react";
import { CalendarProviderFactory } from "@/services/calendar/CalendarProviderFactory";
import type { ICalendarProvider } from "@/services/calendar/types";

interface ProviderStatus {
  provider: ICalendarProvider;
  isConfigured: boolean;
  isEnabled: boolean;
  isConnected: boolean;
  authUrl: string;
}

export function CalendarProvidersPanel() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [providers, setProviders] = useState<ProviderStatus[]>([]);
  const [connecting, setConnecting] = useState<string | null>(null);

  useEffect(() => {
    loadProviders();
  }, []);

  const loadProviders = async () => {
    setLoading(true);
    try {
      const allProviders = CalendarProviderFactory.getAllProviders();
      const statuses: ProviderStatus[] = [];

      for (const provider of allProviders) {
        const config = await provider.isConfigured();
        const isConnected = await provider.isConnected();
        const authUrl =
          config.configured && config.enabled
            ? await provider.getAuthUrl()
            : "";

        statuses.push({
          provider,
          isConfigured: config.configured,
          isEnabled: config.enabled,
          isConnected,
          authUrl,
        });
      }

      setProviders(statuses);
    } catch (error) {
      console.error("Error loading providers:", error);
      toast({
        title: "Lỗi",
        description: "Không thể tải danh sách calendar providers",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleConnect = async (providerStatus: ProviderStatus) => {
    if (!providerStatus.authUrl) {
      toast({
        title: "Lỗi",
        description: `${providerStatus.provider.providerName} chưa được cấu hình`,
        variant: "destructive",
      });
      return;
    }

    try {
      setConnecting(providerStatus.provider.providerType);
      toast({
        title: "Đang kết nối",
        description: `Đang mở cửa sổ xác thực ${providerStatus.provider.providerName}...`,
      });

      // Open OAuth window
      const width = 600;
      const height = 700;
      const left = window.screen.width / 2 - width / 2;
      const top = window.screen.height / 2 - height / 2;

      const authWindow = window.open(
        providerStatus.authUrl,
        `${providerStatus.provider.providerName} Authorization`,
        `width=${width},height=${height},left=${left},top=${top}`,
      );

      if (!authWindow) {
        throw new Error(
          "Không thể mở cửa sổ xác thực. Vui lòng cho phép popup.",
        );
      }

      // Poll for OAuth callback
      const pollTimer = setInterval(() => {
        try {
          if (authWindow.closed) {
            clearInterval(pollTimer);
            setConnecting(null);

            // Recheck connection after auth window closes
            setTimeout(async () => {
              const isConnected = await providerStatus.provider.isConnected();
              if (isConnected) {
                toast({
                  title: "Thành công!",
                  description: `Đã kết nối ${providerStatus.provider.providerName} thành công`,
                });
                loadProviders();
              } else {
                toast({
                  title: "Thông báo",
                  description: "Quá trình xác thực đã bị hủy hoặc thất bại",
                  variant: "destructive",
                });
              }
            }, 1500);
          }
        } catch (error) {
          console.log("Polling error (expected):", error);
        }
      }, 1000);

      // Timeout after 5 minutes
      setTimeout(() => {
        if (!authWindow.closed) {
          authWindow.close();
          clearInterval(pollTimer);
          setConnecting(null);
          toast({
            title: "Timeout",
            description: "Quá trình xác thực đã hết thời gian chờ",
            variant: "destructive",
          });
        }
      }, 300000);
    } catch (error) {
      setConnecting(null);
      console.error("Connect error:", error);
      toast({
        title: "Lỗi kết nối",
        description:
          error instanceof Error ? error.message : "Không thể kết nối",
        variant: "destructive",
      });
    }
  };

  const handleDisconnect = async (providerStatus: ProviderStatus) => {
    try {
      const result = await providerStatus.provider.disconnect();
      if (result.success) {
        toast({
          title: "Thành công",
          description: `Đã ngắt kết nối ${providerStatus.provider.providerName}`,
        });
        loadProviders();
      } else {
        toast({
          title: "Lỗi",
          description: "Không thể ngắt kết nối",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Error disconnecting:", error);
      toast({
        title: "Lỗi",
        description: "Đã xảy ra lỗi khi ngắt kết nối",
        variant: "destructive",
      });
    }
  };

  const getProviderIcon = (providerType: string) => {
    switch (providerType) {
      case "google":
        return <CalendarIcon className="w-5 h-5 text-blue-600" />;
      case "outlook":
        return <Mail className="w-5 h-5 text-blue-500" />;
      default:
        return <CalendarIcon className="w-5 h-5" />;
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="py-8">
          <div className="flex items-center justify-center gap-2">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>Đang tải calendar providers...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="text-sm text-muted-foreground">
        Kết nối với các calendar services để tự động đồng bộ sự kiện
      </div>

      {providers.map((providerStatus) => (
        <Card
          key={providerStatus.provider.providerType}
          className={
            providerStatus.isConnected
              ? "border-green-300 bg-green-50"
              : !providerStatus.isConfigured
                ? "border-gray-200 bg-gray-50"
                : ""
          }
        >
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {getProviderIcon(providerStatus.provider.providerType)}
                <div>
                  <CardTitle className="text-lg">
                    {providerStatus.provider.providerName}
                  </CardTitle>
                  <CardDescription className="mt-1">
                    {providerStatus.provider.providerType === "google" &&
                      "Đồng bộ với Google Calendar và Google Meet"}
                    {providerStatus.provider.providerType === "outlook" &&
                      "Đồng bộ với Outlook Calendar và Microsoft Teams"}
                  </CardDescription>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {providerStatus.isConnected ? (
                  <Badge variant="default" className="bg-green-600">
                    <CheckCircle2 className="w-3 h-3 mr-1" />
                    Đã kết nối
                  </Badge>
                ) : !providerStatus.isConfigured ? (
                  <Badge variant="secondary">
                    <XCircle className="w-3 h-3 mr-1" />
                    Chưa cấu hình
                  </Badge>
                ) : !providerStatus.isEnabled ? (
                  <Badge variant="outline">Đã tắt</Badge>
                ) : (
                  <Badge variant="outline">Chưa kết nối</Badge>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex justify-end gap-2">
              {!providerStatus.isConfigured ? (
                <Button variant="outline" size="sm" disabled>
                  Cần cấu hình trong Admin Panel
                </Button>
              ) : !providerStatus.isEnabled ? (
                <Button variant="outline" size="sm" disabled>
                  Provider đã bị tắt
                </Button>
              ) : providerStatus.isConnected ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleDisconnect(providerStatus)}
                >
                  Ngắt kết nối
                </Button>
              ) : (
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => handleConnect(providerStatus)}
                  disabled={connecting !== null}
                >
                  {connecting === providerStatus.provider.providerType ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Đang kết nối...
                    </>
                  ) : (
                    `Kết nối với ${providerStatus.provider.providerName}`
                  )}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
