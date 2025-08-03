import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Mail, RefreshCw, Play } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

export function EmailAutomationTest() {
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState<{
    unprocessed: number;
    processed: number;
    total: number;
  } | null>(null);
  const { toast } = useToast();

  const checkQueue = async () => {
    setLoading(true);
    try {
      const { data: unprocessed } = await supabase
        .from("webhook_queue")
        .select("*", { count: "exact" })
        .eq("processed", false);

      const { data: processed } = await supabase
        .from("webhook_queue")
        .select("*", { count: "exact" })
        .eq("processed", true);

      const { data: total } = await supabase
        .from("webhook_queue")
        .select("*", { count: "exact" });

      setStats({
        unprocessed: unprocessed?.length || 0,
        processed: processed?.length || 0,
        total: total?.length || 0,
      });
    } catch (error) {
      console.error("Error checking queue:", error);
      toast({
        title: "Lỗi kiểm tra queue",
        description: "Không thể kiểm tra webhook queue",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const processEmails = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke(
        "process-email-automation",
      );

      if (error) {
        console.error("Edge function error:", error);
        throw error;
      }

      console.log("Email processing result:", data);

      toast({
        title: "Email automation thành công",
        description: `Đã xử lý ${data?.processed || 0} webhook(s)`,
      });

      // Refresh stats after processing
      await checkQueue();
    } catch (error) {
      console.error("Error processing emails:", error);
      toast({
        title: "Lỗi xử lý email",
        description: "Không thể xử lý email automation",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Mail className="h-5 w-5" />
          <span>Email Automation Test</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <Button
            onClick={checkQueue}
            variant="outline"
            size="sm"
            disabled={loading}
          >
            <RefreshCw
              className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`}
            />
            Kiểm tra Queue
          </Button>

          <Button
            onClick={processEmails}
            variant="default"
            size="sm"
            disabled={loading}
          >
            <Play className="h-4 w-4 mr-2" />
            Xử lý Email
          </Button>
        </div>

        {stats && (
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center p-3 border rounded">
              <div className="text-2xl font-bold">{stats.unprocessed}</div>
              <Badge variant="warning" className="mt-1">
                Chưa xử lý
              </Badge>
            </div>
            <div className="text-center p-3 border rounded">
              <div className="text-2xl font-bold">{stats.processed}</div>
              <Badge variant="success" className="mt-1">
                Đã xử lý
              </Badge>
            </div>
            <div className="text-center p-3 border rounded">
              <div className="text-2xl font-bold">{stats.total}</div>
              <Badge variant="outline" className="mt-1">
                Tổng cộng
              </Badge>
            </div>
          </div>
        )}

        <div className="text-sm text-muted-foreground">
          <p>
            <strong>Cách hoạt động:</strong>
          </p>
          <ul className="list-disc list-inside space-y-1">
            <li>
              Khi thay đổi trạng thái ứng viên, hệ thống tạo webhook event
            </li>
            <li>Edge function sẽ xử lý các webhook và gửi email tương ứng</li>
            <li>INTERVIEW → Thư mời phỏng vấn</li>
            <li>ACCEPT → Thư mời làm việc</li>
            <li>REJECT → Thư từ chối lịch sự</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}
