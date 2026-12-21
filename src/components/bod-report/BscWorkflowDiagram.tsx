import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, CheckCircle2, Compass, FileBarChart2, Layers, Target } from "lucide-react";

interface WorkflowStep {
  step: string;
  title: string;
  desc: string;
  targetTab: string;
  phase: string;
}

const WORKFLOW_STEPS: WorkflowStep[] = [
  {
    step: "B1",
    title: "Đánh giá & VRIO",
    desc: "Điểm mạnh, Lợi thế cạnh tranh, 7 KSF & VRIO",
    targetTab: "strategy",
    phase: "Chiến lược",
  },
  {
    step: "B2",
    title: "SWOT & TOWS",
    desc: "Ma trận S/W/O/T & Gợi ý tổ hợp SO/WO/ST/WT",
    targetTab: "strategy",
    phase: "Chiến lược",
  },
  {
    step: "B3",
    title: "Kết quả chiến lược",
    desc: "Chỉ tiêu đầu ra định lượng & Copy Prompt AI",
    targetTab: "strategy",
    phase: "Chiến lược",
  },
  {
    step: "B4",
    title: "Bản đồ chiến lược",
    desc: "Mục tiêu 4 góc nhìn & liên kết Nhân–Quả (BR-06)",
    targetTab: "bsc",
    phase: "Triển khai",
  },
  {
    step: "B5",
    title: "Mô hình Xương cá",
    desc: "Bẻ nhỏ CSF + KPI về từng Phòng ban",
    targetTab: "strategy",
    phase: "Triển khai",
  },
  {
    step: "B6",
    title: "Đo lường & Chỉ tiêu",
    desc: "Bảng 15 cột, 4 ngưỡng (Min/Ngưỡng/Target/Max)",
    targetTab: "strategy",
    phase: "Triển khai",
  },
  {
    step: "B7",
    title: "Phân bổ Tỉ trọng",
    desc: "Tổng 4 phương diện = 100%, validate theo phòng",
    targetTab: "strategy",
    phase: "Triển khai",
  },
  {
    step: "B8",
    title: "Action Plan & WBS",
    desc: "Đầu việc WBS, tiến độ, ngân sách, minh chứng",
    targetTab: "action-plan",
    phase: "Thực thi",
  },
  {
    step: "B9",
    title: "Báo cáo & Dashboard",
    desc: "Tổng hợp điểm BSC, Radar 4 trục, Xét duyệt",
    targetTab: "dashboard",
    phase: "Báo cáo",
  },
];

export function BscWorkflowDiagram({
  onNavigateTab,
}: {
  onNavigateTab: (tab: string) => void;
}) {
  return (
    <div className="space-y-5">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Compass className="h-5 w-5 text-accent" />
            Sơ đồ Quy trình Triển khai BSC Hoàn chỉnh (B1 → B9 &amp; Báo cáo)
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            Bấm trực tiếp vào từng bước bên dưới để mở nhanh màn hình thao tác tương ứng.
          </p>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {WORKFLOW_STEPS.map((item, idx) => (
              <button
                key={item.step}
                type="button"
                onClick={() => onNavigateTab(item.targetTab)}
                className="group text-left p-4 rounded-xl border border-border bg-surface hover:border-accent hover:bg-accent/5 transition-all flex flex-col justify-between gap-2 shadow-sm"
              >
                <div className="flex items-center justify-between w-full">
                  <Badge variant="secondary" className="text-[11px] font-bold">
                    {item.step} · {item.phase}
                  </Badge>
                  <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-accent group-hover:translate-x-0.5 transition-transform" />
                </div>
                <div>
                  <div className="text-sm font-bold text-foreground group-hover:text-accent">
                    {idx + 1}. {item.title}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {item.desc}
                  </p>
                </div>
              </button>
            ))}
          </div>

          <div className="mt-5 p-3.5 rounded-xl bg-muted/30 border border-border/60 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-muted-foreground">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>
                Luồng dữ liệu khép kín: <strong>Chiến lược (B1–B3)</strong> →{" "}
                <strong>Bản đồ &amp; Xương cá (B4–B7)</strong> →{" "}
                <strong>WBS (B8)</strong> → <strong>Báo cáo BOD (B9)</strong>.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigateTab("formulas")}
                className="inline-flex items-center gap-1 text-accent font-semibold hover:underline"
              >
                <Layers className="h-3.5 w-3.5" /> Tra cứu Công thức
              </button>
              <span className="text-muted-foreground">·</span>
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
