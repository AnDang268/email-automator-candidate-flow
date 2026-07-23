/**
 * Google Calendar OAuth Callback Handler
 *
 * Handles the OAuth2 callback from Google after user authorizes the app
 */

import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { GoogleCalendarService } from "@/services/googleCalendarService";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function GoogleCalendarCallback() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState<"loading" | "success" | "error">(
    "loading",
  );
  const [message, setMessage] = useState(
    "Đang xử lý kết nối Google Calendar...",
  );

  useEffect(() => {
    const handleCallback = async () => {
      try {
        // Get authorization code from URL params
        const code = searchParams.get("code");
        const error = searchParams.get("error");

        if (error) {
          throw new Error(`OAuth error: ${error}`);
        }

        if (!code) {
          throw new Error("Không tìm thấy authorization code");
        }

        console.log("📥 Received authorization code, exchanging for token...");

        // Exchange code for access token
        const result = await GoogleCalendarService.exchangeCodeForToken(code);

        if (result.success) {
          setStatus("success");
          setMessage("Kết nối Google Calendar thành công!");

          // Close window after 2 seconds if opened as popup
          setTimeout(() => {
            if (window.opener) {
              window.close();
            } else {
              navigate("/calendar");
            }
          }, 2000);
        } else {
          throw new Error(result.error || "Không thể kết nối Google Calendar");
        }
      } catch (error) {
        console.error("❌ Error handling OAuth callback:", error);
        setStatus("error");
        setMessage(
          error instanceof Error
            ? error.message
            : "Đã xảy ra lỗi khi kết nối Google Calendar",
        );
      }
    };

    handleCallback();
  }, [searchParams, navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-gray-100 p-4">
      <Card className="max-w-md w-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {status === "loading" && (
              <Loader2 className="w-5 h-5 animate-spin" />
            )}
            {status === "success" && (
              <CheckCircle2 className="w-5 h-5 text-green-600" />
            )}
            {status === "error" && <XCircle className="w-5 h-5 text-red-600" />}
            Google Calendar
          </CardTitle>
          <CardDescription>Xử lý kết nối</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <p className="text-center">{message}</p>

            {status === "success" && (
              <div className="space-y-2 text-sm text-muted-foreground">
                <p>✅ Đã kết nối thành công với Google Calendar</p>
                <p>✅ Sự kiện sẽ tự động đồng bộ từ bây giờ</p>
                <p className="text-xs mt-4">
                  {window.opener
                    ? "Cửa sổ này sẽ tự động đóng..."
                    : "Đang chuyển hướng về trang lịch..."}
                </p>
              </div>
            )}

            {status === "error" && (
              <div className="space-y-4">
                <div className="text-sm text-red-600 bg-red-50 p-3 rounded-md">
                  <p className="font-semibold">Lỗi kết nối:</p>
                  <p>{message}</p>
                </div>
                <div className="space-y-2">
                  <Button
                    className="w-full"
                    onClick={() => navigate("/calendar")}
                  >
                    Quay lại trang lịch
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => window.location.reload()}
                  >
                    Thử lại
                  </Button>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
