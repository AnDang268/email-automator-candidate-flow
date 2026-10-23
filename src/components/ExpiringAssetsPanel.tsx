import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import {
  Bell,
  AlertTriangle,
  Clock,
  ArrowRight,
  ShieldCheck,
  CalendarDays,
  Activity,
  ChevronRight,
  Check,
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

const parseExpiryDate = (name: string, note: string) => {
  const text = `${name || ""} ${note || ""}`;
  
  // Pattern 1: T9/2026, T12/2026, t10/2026, T3/2026
  const p1 = /[tT](\d{1,2})\/(\d{4})/;
  let match = text.match(p1);
  if (match) {
    return { month: parseInt(match[1]), year: parseInt(match[2]) };
  }
  
  // Pattern 2: --> T9/2026 or similar
  const p2 = /-->\s*[tT]?(\d{1,2})\/(\d{4})/;
  match = text.match(p2);
  if (match) {
    return { month: parseInt(match[1]), year: parseInt(match[2]) };
  }

  // Pattern 3: tháng 9/2026 or tháng 12 năm 2026
  const p3 = /tháng\s*(\d{1,2})(?:\/|\s*năm\s*)(\d{4})/i;
  match = text.match(p3);
  if (match) {
    return { month: parseInt(match[1]), year: parseInt(match[2]) };
  }

  // Pattern 4: Hạn đến 12/2026 or 10/2026
  const p4 = /(?:hạn\s*đến|đến|hạn)\s*(\d{1,2})\/(\d{4})/i;
  match = text.match(p4);
  if (match) {
    return { month: parseInt(match[1]), year: parseInt(match[2]) };
  }

  // Pattern 5: general MM/YYYY (where YYYY is 2025-2030)
  const p5 = /\b(0?[1-9]|1[0-2])\/(202[5-9]|2030)\b/;
  match = text.match(p5);
  if (match) {
    return { month: parseInt(match[1]), year: parseInt(match[2]) };
  }

  return null;
};

export function ExpiringAssetsPanel() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [expiringAssets, setExpiringAssets] = useState<ExpiringItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOpen, setIsOpen] = useState(false);
  const [dismissedIds, setDismissedIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem("dismissed-renewal-warnings");
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem("dismissed-renewal-warnings", JSON.stringify(dismissedIds));
    } catch (e) {
      console.error("Failed to save dismissed warnings", e);
    }
  }, [dismissedIds]);

  const handleDismiss = (id: string) => {
    setDismissedIds((prev) => [...prev, id]);
  };

  const handleResetDismissed = () => {
    setDismissedIds([]);
  };

  const handleQuickRenew = async (item: ExpiringItem) => {
    try {
      const today = new Date();
      const currentExpiry = new Date(item.end_date);
      const baseDate = currentExpiry > today ? currentExpiry : today;
      const newDate = new Date(baseDate);
      newDate.setFullYear(newDate.getFullYear() + 1);
      const newDateStr = newDate.toISOString().split("T")[0];

      if (item.type.includes("Ngân sách")) {
        const { error } = await supabase
          .from("budget_items")
          .update({
            note: (item.name ? `[ĐÃ GIA HẠN ${newDate.getFullYear()}] ` : "") + (item.provider || ""),
            updated_at: new Date().toISOString(),
          })
          .eq("id", item.id);
        if (error) throw error;
      } else if (item.type.includes("Tài sản")) {
        const isSubscription = item.type.includes("Thuê bao");
        const updateField = isSubscription
          ? { subscription_renew_date: newDateStr }
          : { warranty_end_date: newDateStr };
        const { error } = await supabase
          .from("assets")
          .update(updateField)
          .eq("id", item.id);
        if (error) throw error;
      } else if (item.type.includes("Hợp đồng")) {
        const { error } = await supabase
          .from("contracts")
          .update({ end_date: newDateStr })
          .eq("id", item.id);
        if (error) throw error;
      } else if (item.type.includes("Tài nguyên")) {
        const { error } = await supabase
          .from("user_resources")
          .update({ expiry_date: newDateStr })
          .eq("id", item.id);
        if (error) throw error;
      }

      toast({
        title: "Đã gia hạn thành công!",
        description: `Đã cập nhật gia hạn cho "${item.name}" đến ngày ${newDate.toLocaleDateString("vi-VN")}.`,
      });

      handleDismiss(item.id);
      await fetchExpiring();
    } catch (err: any) {
      console.error("Failed to renew item:", err);
      toast({
        title: "Lỗi cập nhật gia hạn",
        description: err.message,
        variant: "destructive",
      });
    }
  };

  const fetchExpiring = async () => {
    setLoading(true);
    try {
      const today = new Date();
      
      // Get warning days configuration from app_config dynamically
      let alertLimit = 30; // default fallback
      try {
        const { data: configData } = await supabase
          .from("app_config")
          .select("value")
          .eq("key", "it_budget.alert_days")
          .maybeSingle();
        
        if (configData && configData.value) {
          alertLimit = parseInt(configData.value) || 30;
        }
      } catch (configErr) {
        console.warn("Failed to load warning days config in ExpiringAssetsPanel:", configErr);
      }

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
              path: `/contracts?search=${encodeURIComponent(c.contract_number)}`,
            };
          })
          .filter((c) => c.days_remaining <= alertLimit);
      }

      // 2. User Resources
      const { data: resources, error: resourceErr } = await supabase
        .from("user_resources")
        .select(`
          id, 
          resource_name, 
          expiry_date, 
          status, 
          resource_type,
          profiles:employee_id (
            full_name
          )
        `)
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
            const employeeName = (r.profiles as any)?.full_name || "N/A";
            return {
              id: r.id,
              name: r.resource_name,
              code: employeeName,
              type: "Tài nguyên cấp phát",
              provider: r.resource_type,
              end_date: r.expiry_date,
              days_remaining: days,
              is_expired: days < 0,
              path: `/user-resources?search=${encodeURIComponent(r.resource_name)}`,
            };
          })
          .filter((r) => r.days_remaining <= alertLimit);
      }

      // 3. Budget Items (IT software/services planned with expiry dates in name/note)
      let expiringBudgetItems: ExpiringItem[] = [];
      try {
        const { data: budgetItems, error: budgetErr } = await supabase
          .from("budget_items")
          .select(`
            id, 
            name, 
            note, 
            status, 
            year, 
            category,
            actual_spent,
            purchase_requests(id),
            assets(id),
            user_resources(id),
            asset_maintenance_logs(id),
            contracts(id)
          `)
          .eq("year", today.getFullYear());

        if (!budgetErr && budgetItems) {
          expiringBudgetItems = (budgetItems as any[])
            .map((item) => {
              const parsed = parseExpiryDate(item.name, item.note);
              if (!parsed) return null;

              // Check if already executed / renewed
              const hasLinkedPR = Array.isArray(item.purchase_requests) && item.purchase_requests.length > 0;
              const hasLinkedAsset = Array.isArray(item.assets) && item.assets.length > 0;
              const hasLinkedResource = Array.isArray(item.user_resources) && item.user_resources.length > 0;
              const hasLinkedMaint = Array.isArray(item.asset_maintenance_logs) && item.asset_maintenance_logs.length > 0;
              const hasLinkedContract = Array.isArray(item.contracts) && item.contracts.length > 0;
              const isExecuted =
                (item.actual_spent || 0) > 0 ||
                hasLinkedPR ||
                hasLinkedAsset ||
                hasLinkedResource ||
                hasLinkedMaint ||
                hasLinkedContract ||
                (item.note || "").toLowerCase().includes("[đã gia hạn]") ||
                (item.note || "").toLowerCase().includes("đã gia hạn");

              if (isExecuted) return null;

              // Construct date on 1st of that month (conservative alerting)
              const expiryDate = new Date(parsed.year, parsed.month - 1, 1);
              const days = Math.ceil(
                (expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
              );

              return {
                id: item.id,
                name: item.name,
                code: `Ngân sách ${item.year}`,
                type: "Ngân sách (Kế hoạch gia hạn)",
                provider: item.category || "IT Budget",
                end_date: expiryDate.toISOString().split("T")[0],
                days_remaining: days,
                is_expired: days < 0,
                path: `/budget?tab=plan&search=${encodeURIComponent(item.name)}`,
              };
            })
            .filter((item): item is ExpiringItem => 
              item !== null && 
              item.days_remaining >= -30 && // recently expired (last 30 days)
              item.days_remaining <= alertLimit // expiring soon (using dynamic alertLimit)
            );
        }
      } catch (budgetErr) {
        console.warn("Failed to fetch expiring budget items:", budgetErr);
      }

      // 4. Assets (Tài sản - Thuê bao & Bảo hành)
      let expiringAssetsList: ExpiringItem[] = [];
      try {
        const { data: assets, error: assetErr } = await supabase
          .from("assets")
          .select("id, asset_name, asset_code, subscription_renew_date, warranty_end_date, status, category")
          .eq("status", "ACTIVE");

        if (!assetErr && assets) {
          expiringAssetsList = assets
            .map((a) => {
              const dateToUse = a.subscription_renew_date || a.warranty_end_date;
              if (!dateToUse) return null;

              const expDate = new Date(dateToUse);
              const days = Math.ceil(
                (expDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
              );

              const isSubscription = !!a.subscription_renew_date;
              return {
                id: a.id,
                name: a.asset_name,
                code: a.asset_code || "N/A",
                type: isSubscription ? "Tài sản (Thuê bao)" : "Tài sản (Hạn bảo hành)",
                provider: a.category || "IT Asset",
                end_date: dateToUse,
                days_remaining: days,
                is_expired: days < 0,
                path: `/assets?search=${encodeURIComponent(a.asset_code || "")}`,
              };
            })
            .filter((a): a is ExpiringItem => 
              a !== null && 
              a.days_remaining >= -30 && 
              a.days_remaining <= alertLimit // using dynamic alertLimit for all assets
            );
        }
      } catch (assetErr) {
        console.warn("Failed to fetch expiring assets:", assetErr);
      }

      const combined = [
        ...expiringContracts,
        ...expiringResources,
        ...expiringBudgetItems,
        ...expiringAssetsList,
      ];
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

  const visibleAssets = expiringAssets.filter((item) => !dismissedIds.includes(item.id));
  const alertCount = visibleAssets.length;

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
        className="w-full sm:max-w-[700px] p-0 flex flex-col bg-white border-l border-slate-200"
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
                  <div className="flex items-center gap-2">
                    <span>Danh sách cảnh báo ({alertCount})</span>
                    {dismissedIds.length > 0 && (
                      <button
                        onClick={handleResetDismissed}
                        className="text-primary hover:underline font-semibold ml-2 normal-case tracking-normal text-[10px]"
                        title="Khôi phục các cảnh báo đã tạm ẩn"
                      >
                        (Khôi phục {dismissedIds.length} đã ẩn)
                      </button>
                    )}
                  </div>
                  <Activity className="w-3.5 h-3.5" />
                </div>
                
                <div className="space-y-3">
                  {visibleAssets.map((item) => {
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
                              <span className="font-medium text-slate-700 text-right max-w-[420px] truncate">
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

                        <div className="mt-4 pt-3 border-t border-slate-50 flex flex-wrap justify-between items-center gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-xs text-slate-400 hover:text-slate-600 font-medium h-8 px-2 flex items-center gap-1 hover:bg-slate-50"
                            onClick={() => handleDismiss(item.id)}
                            title="Tạm ẩn cảnh báo này"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Ẩn thông báo
                          </Button>

                          <div className="flex items-center gap-1.5 ml-auto">
                            <Button
                              variant="outline"
                              size="sm"
                              className="text-xs text-emerald-700 bg-emerald-50 border-emerald-200 hover:bg-emerald-100 font-semibold h-8 px-2.5 flex items-center gap-1 shadow-none"
                              onClick={() => handleQuickRenew(item)}
                              title="Cập nhật gia hạn thêm 1 năm và bỏ cảnh báo"
                            >
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                              Đã gia hạn (+1 năm)
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-xs text-primary hover:text-primary/95 font-semibold h-8 px-2 flex items-center gap-1 hover:bg-slate-50"
                              onClick={() => {
                                setIsOpen(false);
                                navigate(item.path);
                              }}
                            >
                              Chi tiết
                              <ChevronRight className="w-3.5 h-3.5" />
                            </Button>
                          </div>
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
