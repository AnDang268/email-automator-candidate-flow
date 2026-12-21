import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  ArrowDown,
  ArrowRight,
  CheckCircle2,
  Compass,
  FileBarChart2,
  Layers,
} from "lucide-react";

interface WorkflowStep {
  step: string;
  title: string;
  desc: string;
  targetTab: string;
}

interface WorkflowPhase {
  phase: string;
  badgeClass: string;
  borderClass: string;
  steps: WorkflowStep[];
}

const WORKFLOW_PHASES: WorkflowPhase[] = [
  {
    phase: "Giai đoạn 1 · Xây dựng Chiến lược (B1–B3)",
    badgeClass: "bg-sky-100 text-sky-800 border-sky-200",
    borderClass: "border-sky-200/80 bg-sky-50/20",
    steps: [
      {
        step: "B1",
        title: "Đánh giá & VRIO",
        desc: "Điểm mạnh, Lợi thế cạnh tranh, 7 KSF & VRIO",
        targetTab: "strategy",
      },
      {
        step: "B2",
        title: "SWOT & TOWS",
        desc: "Ma trận S/W/O/T & Gợi ý tổ hợp SO/WO/ST/WT",
        targetTab: "strategy",
      },
      {
        step: "B3",
        title: "Kết quả chiến lược",
        desc: "Chỉ tiêu đầu ra định lượng & Copy Prompt AI",
        targetTab: "strategy",
      },
    ],
  },
  {
    phase: "Giai đoạn 2 · Triển khai Bản đồ, Xương cá & Đo lường (B4–B7)",
    badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-200",
    borderClass: "border-emerald-200/80 bg-emerald-50/20",
    steps: [
      {
        step: "B4",
        title: "Bản đồ chiến lược",
        desc: "4 Trụ cột BSC & liên kết Nhân–Quả (BR-06)",
        targetTab: "bsc",
      },
      {
        step: "B5",
        title: "Mô hình Xương cá",
        desc: "Bẻ nhỏ CSF + KPI về từng Phòng ban",
        targetTab: "strategy",
      },
      {
        step: "B6",
        title: "Đo lường & Chỉ tiêu",
        desc: "Bảng 15 cột, 4 ngưỡng (Min/Ngưỡng/Target/Max)",
        targetTab: "strategy",
      },
      {
        step: "B7",
        title: "Phân bổ Tỉ trọng",
        desc: "Tổng 4 phương diện = 100%, validate theo phòng",
        targetTab: "strategy",
      },
    ],
  },
  {
    phase: "Giai đoạn 3 · Thực thi WBS & Báo cáo BOD (B8–B9)",
    badgeClass: "bg-amber-100 text-amber-800 border-amber-200",
    borderClass: "border-amber-200/80 bg-amber-50/20",
    steps: [
      {
        step: "B8",
        title: "Action Plan & WBS",
        desc: "Đầu việc WBS, tiến độ, ngân sách, minh chứng",
        targetTab: "action-plan",
      },
      {
        step: "B9",
        title: "Báo cáo & Dashboard",
        desc: "Tổng hợp điểm BSC, Radar 4 trục, Xét duyệt",
        targetTab: "dashboard",
      },
    ],
  },
];

export function BscWorkflowDiagram({
  onNavigateTab,
}: {
  onNavigateTab: (tab: string) => void;
}) {
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Compass className="h-5 w-5 text-accent" />
            Sơ đồ Quy trình Triển khai BSC Hoàn chỉnh (B1 → B9 &amp; Báo cáo)
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            Luồng dữ liệu khép kín từ Chiến lược đến Thực thi &amp; Báo cáo BOD — bấm trực tiếp vào từng bước để mở màn hình tương ứng.
          </p>
        </CardHeader>
        <CardContent className="space-y-3">
          {WORKFLOW_PHASES.map((group, pIdx) => (
            <div key={group.phase} className="space-y-2">
              <div className={`p-4 rounded-xl border ${group.borderClass} space-y-3`}>
                <Badge variant="outline" className={`text-[11px] font-bold ${group.badgeClass}`}>
                  {group.phase}
                </Badge>

                <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-2">
                  {group.steps.map((item, sIdx) => (
                    <div key={item.step} className="flex flex-col lg:flex-row items-center gap-2 flex-1">
                      <button
                        type="button"
                        onClick={() => onNavigateTab(item.targetTab)}
                        className="w-full group text-left p-3.5 rounded-xl border border-border bg-background hover:border-accent hover:shadow-md transition-all flex flex-col justify-between gap-1.5"
                      >
                        <div className="flex items-center justify-between w-full">
                          <span className="inline-flex items-center justify-center h-6 px-2 rounded-md bg-primary text-primary-foreground text-[11px] font-extrabold">
                            {item.step}
                          </span>
                          <ArrowRight className="h-3.5 w-3.5 text-muted-foreground group-hover:text-accent group-hover:translate-x-0.5 transition-transform" />
                        </div>
                        <div className="text-xs font-bold text-foreground group-hover:text-accent mt-0.5">
                          {item.title}
                        </div>
                        <p className="text-[11px] text-muted-foreground leading-snug">
                          {item.desc}
                        </p>
                      </button>
                      {sIdx < group.steps.length - 1 && (
                        <ArrowRight className="hidden lg:block h-4 w-4 text-muted-foreground shrink-0" />
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {pIdx < WORKFLOW_PHASES.length - 1 && (
                <div className="flex justify-center">
                  <div className="h-6 w-6 rounded-full bg-muted border border-border flex items-center justify-center">
                    <ArrowDown className="h-3.5 w-3.5 text-muted-foreground" />
                  </div>
                </div>
              )}
            </div>
          ))}

          <div className="mt-4 p-3.5 rounded-xl bg-muted/30 border border-border/60 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-muted-foreground">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>
                Dữ liệu kế thừa tự động: <strong>B1–B3</strong> → <strong>B4–B7</strong> → <strong>B8 (WBS)</strong> → <strong>B9 (Báo cáo BOD)</strong>.
              </span>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigateTab("formulas")}
                className="inline-flex items-center gap-1 text-accent font-semibold hover:underline"
              >
                <Layers className="h-3.5 w-3.5" /> Tra cứu Công thức
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab("dashboard")}
                className="inline-flex items-center gap-1 text-accent font-semibold hover:underline"
              >
                <FileBarChart2 className="h-3.5 w-3.5" /> Mở Báo cáo Tổng quan
              </button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
