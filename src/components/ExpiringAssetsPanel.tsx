import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  AlertTriangle,
  Clock,
  ArrowRight,
  ShieldCheck,
  CalendarDays,
  Activity,
  ChevronRight,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetDescription,
} from "@/components/ui/sheet";

interface ExpiringItem {
  id: string;
  name: string;
  code: string;
  type: string;
  provider: string;
  end_date: string;
  days_remaining: number;
  is_expired: boolean;
  path: string;
}

export function ExpiringAssetsPanel() {
  const navigate = useNavigate();
  const [expiringAssets, setExpiringAssets] = useState<ExpiringItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOpen, setIsOpen] = useState(false);

  const fetchExpiring = async () => {
    setLoading(true);
    try {
      const today = new Date();
      const alertLimit = 30; // 30 days threshold

      // 1. Contracts
      const { data: contracts, error: contractErr } = await supabase
        .from("contracts")
        .select("id, contract_number, contract_title, counterparty_name, end_date, status")
        .eq("status", "ACTIVE")
        .not("end_date", "is", null);

      let expiringContracts: ExpiringItem[] = [];
      if (!contractErr && contracts) {
        expiringContracts = contracts
          .map((c) => {
            const endDate = new Date(c.end_date);
            const days = Math.ceil(
              (endDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
            );
            return {
              id: c.id,
              name: c.contract_title,
              code: c.contract_number,
              type: "Hợp đồng / Dịch vụ",
              provider: c.counterparty_name,
              end_date: c.end_date,
              days_remaining: days,
              is_expired: days < 0,
              path: "/contracts",
            };
          })
          .filter((c) => c.days_remaining <= alertLimit);
      }

      // 2. User Resources
      const { data: resources, error: resourceErr } = await supabase
        .from("user_resources")
        .select("id, employee_name, resource_name, expiry_date, status, resource_type")
        .eq("status", "ACTIVE")
        .not("expiry_date", "is", null);

      let expiringResources: ExpiringItem[] = [];
      if (!resourceErr && resources) {
        expiringResources = resources
          .map((r) => {
            const expDate = new Date(r.expiry_date);
            const days = Math.ceil(
              (expDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
            );
            return {
              id: r.id,
              name: r.resource_name,
              code: r.employee_name || "N/A",
              type: "Tài nguyên cấp phát",
              provider: r.resource_type,
              end_date: r.expiry_date,
              days_remaining: days,
              is_expired: days < 0,
              path: "/user-resources",
            };
          })
          .filter((r) => r.days_remaining <= alertLimit);
      }

      const combined = [...expiringContracts, ...expiringResources];
      combined.sort((a, b) => a.days_remaining - b.days_remaining);
      setExpiringAssets(combined);
    } catch (err) {
      console.warn("Failed to fetch expiring items for panel:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExpiring();
    // Refresh periodically if panel is open
    if (isOpen) {
      fetchExpiring();
    }
  }, [isOpen]);

  const alertCount = expiringAssets.length;

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-full"
          aria-label="Cảnh báo hết hạn tài sản"
        >
          <Bell className="w-5 h-5" strokeWidth={1.75} />
          {alertCount > 0 && (
            <span className="absolute top-0 right-0 min-w-5 h-5 bg-red-500 text-white text-[10px] font-bold px-1.5 rounded-full flex items-center justify-center border-2 border-white shadow-sm num">
              {alertCount > 99 ? "99+" : alertCount}
            </span>
          )}
        </Button>
      </SheetTrigger>

      <SheetContent
        side="right"
        className="w-full sm:max-w-md p-0 flex flex-col bg-white border-l border-slate-200"
      >
        <div className="p-6 border-b border-slate-100">
          <SheetHeader className="text-left space-y-1.5">
            <div className="flex items-center gap-2 text-amber-600">
              <AlertTriangle className="w-5 h-5" strokeWidth={2} />
              <SheetTitle className="text-lg font-bold tracking-tight text-slate-900 font-sans">
                Cảnh báo gia hạn
              </SheetTitle>
            </div>
            <SheetDescription className="text-slate-500 text-xs font-sans">
              Theo dõi và quản lý thời hạn của các hợp đồng dịch vụ, tên miền hoặc tài nguyên IT cấp phát.
            </SheetDescription>
          </SheetHeader>
        </div>

        <div className="flex-1 overflow-hidden">
          {loading ? (
            <div className="h-full flex items-center justify-center flex-col gap-2 p-6 text-slate-400">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              <span className="text-xs font-sans">Đang tải dữ liệu...</span>
            </div>
          ) : alertCount === 0 ? (
            <div className="h-full flex flex-col items-center justify-center p-8 text-center bg-slate-50/30">
              <div className="w-16 h-16 bg-green-50 rounded-full flex items-center justify-center mb-4 text-green-600 border border-green-100 shadow-sm">
                <ShieldCheck className="w-8 h-8" strokeWidth={1.5} />
              </div>
              <h3 className="font-semibold text-slate-800 text-base font-sans">
                Hệ thống an toàn
              </h3>
              <p className="text-xs text-slate-500 mt-2 max-w-xs font-sans leading-relaxed">
                Không có tài sản, hợp đồng hay tài nguyên nào sắp hết hạn trong vòng 30 ngày tới.
              </p>
            </div>
          ) : (
            <ScrollArea className="h-full px-6 py-4">
              <div className="space-y-4">
                <div className="flex justify-between items-center text-slate-400 text-[11px] eyebrow font-semibold pb-1 border-b border-slate-50">
                  <span>Danh sách cảnh báo ({alertCount})</span>
                  <Activity className="w-3.5 h-3.5" />
                </div>
                
                <div className="space-y-3">
                  {expiringAssets.map((item) => {
                    const isCritical = item.days_remaining <= 7;
                    const isExpired = item.days_remaining < 0;

                    return (
                      <div
                        key={item.id}
                        className="group flex flex-col justify-between p-4 bg-white border border-slate-100 hover:border-slate-200 hover:shadow-sm rounded-xl transition-all duration-200"
                      >
                        <div>
                          <div className="flex justify-between items-start gap-2 mb-2">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-sans">
                              {item.type}
                            </span>
                            <Badge
                              variant="outline"
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full border border-current shadow-none num ${
                                isExpired
                                  ? "bg-red-50 text-red-700"
                                  : isCritical
                                    ? "bg-rose-50 text-rose-700"
                                    : "bg-amber-50 text-amber-700"
                              }`}
                            >
                              {isExpired
                                ? "Đã hết hạn"
                                : `Còn ${item.days_remaining} ngày`}
                            </Badge>
                          </div>
                          
                          <h4 className="font-semibold text-slate-800 text-sm mb-1 leading-snug group-hover:text-primary transition-colors font-sans">
                            {item.name}
                          </h4>
                          
                          <div className="space-y-1 mt-2 text-xs text-slate-500 font-sans">
                            <div className="flex justify-between">
                              <span className="text-slate-400">Mã:</span>
                              <span className="font-mono font-semibold text-slate-700">{item.code}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-400">
                                {item.type === "Hợp đồng / Dịch vụ" ? "Đối tác:" : "Loại:"}
                              </span>
                              <span className="font-medium text-slate-700 text-right max-w-[200px] truncate">
                                {item.provider}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-400">Ngày hết hạn:</span>
                              <span className="font-semibold text-slate-700 num">
                                {new Date(item.end_date).toLocaleDateString("vi-VN")}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="mt-4 pt-3 border-t border-slate-50 flex justify-end">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-xs text-primary hover:text-primary/95 font-semibold h-8 px-2 flex items-center gap-1 hover:bg-slate-50"
                            onClick={() => {
                              setIsOpen(false);
                              navigate(item.path);
                            }}
                          >
                            Gia hạn ngay
                            <ChevronRight className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </ScrollArea>
          )}
        </div>

        {alertCount > 0 && (
          <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
            <span className="text-xs text-slate-500 font-sans">
              Hiển thị tối đa các tài sản cần xử lý gấp.
            </span>
            <Button
              variant="outline"
              size="sm"
              className="text-xs font-semibold h-8"
              onClick={() => {
                setIsOpen(false);
                navigate("/contracts");
              }}
            >
              Hợp đồng <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
