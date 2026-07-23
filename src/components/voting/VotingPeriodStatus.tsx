import React from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { supabase } from "@/integrations/supabase/client";
import {
  Clock,
  CheckCircle,
  Calendar,
  Play,
  Square,
  Users,
  Trophy,
} from "lucide-react";

interface VotingPeriodStatusProps {
  showDetails?: boolean;
  variant?: "full" | "compact";
}

interface VotingPeriodInfo {
  contest_name: string;
  contest_start_date?: string;
  contest_end_date?: string;
  scoring_deadline?: string;
  public_results_enabled: boolean;
}

type PeriodStatus =
  | "not_started"
  | "contest_active"
  | "scoring_active"
  | "scoring_ended"
  | "results_available"
  | "no_dates_set";

export const VotingPeriodStatus: React.FC<VotingPeriodStatusProps> = ({
  showDetails = false,
  variant = "full",
}) => {
  // Fetch voting system settings
  const { data: settings, isLoading } = useQuery({
    queryKey: ["voting_settings"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("vote_system_settings")
        .select(
          "contest_name, contest_start_date, contest_end_date, scoring_deadline, public_results_enabled",
        )
        .single();

      if (error) {
        console.warn("No voting settings found:", error);
        return null;
      }

      return data as VotingPeriodInfo;
    },
  });

  // Determine current period status
  const getPeriodStatus = (): {
    status: PeriodStatus;
    label: string;
    color: string;
    icon: React.ReactNode;
  } => {
    if (!settings) {
      return {
        status: "no_dates_set",
        label: "Chưa cài đặt",
        color: "gray",
        icon: <Clock className="w-4 h-4" />,
      };
    }

    const now = new Date();
    const startDate = settings.contest_start_date
      ? new Date(settings.contest_start_date)
      : null;
    const endDate = settings.contest_end_date
      ? new Date(settings.contest_end_date)
      : null;
    const scoringDeadline = settings.scoring_deadline
      ? new Date(settings.scoring_deadline)
      : null;

    // If no dates are set
    if (!startDate && !endDate && !scoringDeadline) {
      return {
        status: "no_dates_set",
        label: "Chưa cài đặt thời gian",
        color: "gray",
        icon: <Calendar className="w-4 h-4" />,
      };
    }

    // Before contest starts
    if (startDate && now < startDate) {
      return {
        status: "not_started",
        label: "Chưa bắt đầu",
        color: "blue",
        icon: <Clock className="w-4 h-4" />,
      };
    }

    // Contest is active (between start and end)
    if (startDate && endDate && now >= startDate && now <= endDate) {
      return {
        status: "contest_active",
        label: "Cuộc thi đang diễn ra",
        color: "green",
        icon: <Play className="w-4 h-4" />,
      };
    }

    // Contest ended, but scoring is still open
    if (
      scoringDeadline &&
      now <= scoringDeadline &&
      (!endDate || now > endDate)
    ) {
      return {
        status: "scoring_active",
        label: "Đang chấm điểm",
        color: "orange",
        icon: <Users className="w-4 h-4" />,
      };
    }

    // Scoring deadline passed
    if (scoringDeadline && now > scoringDeadline) {
      return {
        status: "scoring_ended",
        label: "Kết thúc chấm điểm",
        color: "red",
        icon: <Square className="w-4 h-4" />,
      };
    }

    // Results available
    if (
      settings.public_results_enabled &&
      (scoringDeadline ? now > scoringDeadline : true)
    ) {
      return {
        status: "results_available",
        label: "Có kết quả",
        color: "purple",
        icon: <Trophy className="w-4 h-4" />,
      };
    }

    // Default case - contest active
    return {
      status: "contest_active",
      label: "Đang hoạt động",
      color: "green",
      icon: <CheckCircle className="w-4 h-4" />,
    };
  };

  // Calculate time remaining
  const getTimeRemaining = (targetDate: string) => {
    const now = new Date();
    const target = new Date(targetDate);
    const diffMs = target.getTime() - now.getTime();

    if (diffMs <= 0) return null;

    const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    const hours = Math.floor(
      (diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60),
    );
    const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

    if (days > 0) return `${days} ngày ${hours} giờ`;
    if (hours > 0) return `${hours} giờ ${minutes} phút`;
    return `${minutes} phút`;
  };

  // Calculate progress percentage
  const getProgress = (): number => {
    if (!settings?.contest_start_date || !settings?.scoring_deadline) return 0;

    const start = new Date(settings.contest_start_date);
    const end = new Date(settings.scoring_deadline);
    const now = new Date();

    if (now < start) return 0;
    if (now > end) return 100;

    const total = end.getTime() - start.getTime();
    const elapsed = now.getTime() - start.getTime();

    return Math.round((elapsed / total) * 100);
  };

  if (isLoading) {
    return (
      <Card className={variant === "compact" ? "p-3" : ""}>
        <CardContent className={variant === "compact" ? "p-0" : "py-4"}>
          <div className="flex items-center gap-2">
            <div className="animate-pulse w-4 h-4 bg-gray-200 rounded"></div>
            <div className="animate-pulse w-24 h-4 bg-gray-200 rounded"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const periodInfo = getPeriodStatus();
  const progress = getProgress();

  if (variant === "compact") {
    return (
      <Card className="p-3">
        <CardContent className="p-0">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {periodInfo.icon}
              <span className="text-sm font-medium">{periodInfo.label}</span>
            </div>
            <Badge
              variant={
                periodInfo.color === "green"
                  ? "default"
                  : periodInfo.color === "orange"
                    ? "secondary"
                    : periodInfo.color === "red"
                      ? "destructive"
                      : "outline"
              }
            >
              {settings?.contest_name || "Cuộc thi"}
            </Badge>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {periodInfo.icon}
            <div>
              <CardTitle className="text-lg">{periodInfo.label}</CardTitle>
              <CardDescription>
                {settings?.contest_name || "Tên cuộc thi chưa được cài đặt"}
              </CardDescription>
            </div>
          </div>
          <Badge
            variant={
              periodInfo.color === "green"
                ? "default"
                : periodInfo.color === "orange"
                  ? "secondary"
                  : periodInfo.color === "red"
                    ? "destructive"
                    : "outline"
            }
          >
            {periodInfo.status}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Timeline Progress */}
        {settings?.contest_start_date && settings?.scoring_deadline && (
          <div>
            <div className="flex justify-between text-sm text-muted-foreground mb-2">
              <span>Tiến độ tổng thể</span>
              <span>{progress}%</span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>
        )}

        {/* Time Information */}
        {showDetails && settings && (
          <div className="grid gap-3 text-sm">
            {settings.contest_start_date && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Bắt đầu:</span>
                <span>
                  {new Date(settings.contest_start_date).toLocaleString(
                    "vi-VN",
                  )}
                </span>
              </div>
            )}

            {settings.contest_end_date && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Kết thúc:</span>
                <span>
                  {new Date(settings.contest_end_date).toLocaleString("vi-VN")}
                </span>
              </div>
            )}

            {settings.scoring_deadline && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Hạn chấm điểm:</span>
                <span>
                  {new Date(settings.scoring_deadline).toLocaleString("vi-VN")}
                </span>
              </div>
            )}

            {/* Time remaining */}
            {(() => {
              const now = new Date();
              let nextDeadline = null;
              let deadlineLabel = "";

              if (
                settings.contest_start_date &&
                now < new Date(settings.contest_start_date)
              ) {
                nextDeadline = settings.contest_start_date;
                deadlineLabel = "Thời gian còn lại đến khi bắt đầu";
              } else if (
                settings.contest_end_date &&
                now < new Date(settings.contest_end_date)
              ) {
                nextDeadline = settings.contest_end_date;
                deadlineLabel = "Thời gian còn lại của cuộc thi";
              } else if (
                settings.scoring_deadline &&
                now < new Date(settings.scoring_deadline)
              ) {
                nextDeadline = settings.scoring_deadline;
                deadlineLabel = "Thời gian còn lại để chấm điểm";
              }

              if (nextDeadline) {
                const remaining = getTimeRemaining(nextDeadline);
                if (remaining) {
                  return (
                    <div className="flex justify-between border-t pt-3 mt-3">
                      <span className="text-muted-foreground font-medium">
                        {deadlineLabel}:
                      </span>
                      <span className="font-semibold text-orange-600">
                        {remaining}
                      </span>
                    </div>
                  );
                }
              }

              return null;
            })()}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
