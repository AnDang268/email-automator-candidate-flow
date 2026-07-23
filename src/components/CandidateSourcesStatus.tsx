/**
 * 🔧 CANDIDATE SOURCES STATUS COMPONENT
 *
 * Component to display and manage candidate sources status
 * Shows current sources and allows initialization if needed
 */

import React from "react";
import { useQuery } from "@tanstack/react-query";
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
import { Plus, Settings, CheckCircle, AlertTriangle } from "lucide-react";
import CandidateSourceService from "@/services/candidateSourceService";
import { CandidateSourceInitializer } from "@/services/candidateSourceInitializer";

interface CandidateSourcesStatusProps {
  variant?: "full" | "compact";
  showActions?: boolean;
}

export const CandidateSourcesStatus: React.FC<CandidateSourcesStatusProps> = ({
  variant = "full",
  showActions = true,
}) => {
  const { toast } = useToast();
  const [isInitializing, setIsInitializing] = React.useState(false);
  const [isCleaning, setIsCleaning] = React.useState(false);

  // Fetch sources status
  const {
    data: sources,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ["candidate_sources"],
    queryFn: CandidateSourceService.getAllSources,
  });

  // Check sources status
  const { data: status } = useQuery({
    queryKey: ["candidate_sources_status"],
    queryFn: CandidateSourceInitializer.checkSourcesStatus,
  });

  const needsInitialization =
    !sources || sources.length < 5 || status?.needsInitialization;

  // Initialize sources
  const handleInitialize = async () => {
    setIsInitializing(true);
    try {
      const result =
        await CandidateSourceInitializer.initializeCandidateSources();

      if (result.success) {
        toast({
          title: "Khởi tạo thành công",
          description: result.message,
        });
        refetch();
      } else {
        toast({
          title: "Lỗi khởi tạo",
          description: result.message,
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Lỗi hệ thống",
        description: `Không thể khởi tạo: ${error instanceof Error ? error.message : "Unknown error"}`,
        variant: "destructive",
      });
    } finally {
      setIsInitializing(false);
    }
  };

  // Cleanup sources
  const handleCleanup = async () => {
    setIsCleaning(true);
    try {
      const result = await CandidateSourceInitializer.cleanupCandidateSources();

      if (result.success) {
        toast({
          title: "Dọn dẹp thành công",
          description: result.message,
        });
        refetch();
      } else {
        toast({
          title: "Lỗi dọn dẹp",
          description: result.message,
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Lỗi hệ thống",
        description: `Không thể dọn dẹp: ${error instanceof Error ? error.message : "Unknown error"}`,
        variant: "destructive",
      });
    } finally {
      setIsCleaning(false);
    }
  };

  if (variant === "compact") {
    return (
      <div className="flex items-center gap-2">
        {needsInitialization ? (
          <Badge
            variant="outline"
            className="text-yellow-600 border-yellow-600"
          >
            <AlertTriangle className="w-3 h-3 mr-1" />
            Cần khởi tạo nguồn
          </Badge>
        ) : (
          <Badge variant="outline" className="text-green-600 border-green-600">
            <CheckCircle className="w-3 h-3 mr-1" />
            {sources?.length || 0} nguồn
          </Badge>
        )}
      </div>
    );
  }

  return (
    <Card
      className={needsInitialization ? "border-yellow-200 bg-yellow-50" : ""}
    >
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {needsInitialization ? (
              <AlertTriangle className="h-6 w-6 text-yellow-600" />
            ) : (
              <CheckCircle className="h-6 w-6 text-green-600" />
            )}
            <div>
              <CardTitle
                className={
                  needsInitialization ? "text-yellow-800" : "text-green-800"
                }
              >
                Quản lý nguồn ứng viên
              </CardTitle>
              <CardDescription
                className={
                  needsInitialization ? "text-yellow-700" : "text-green-700"
                }
              >
                {needsInitialization
                  ? "Hệ thống nguồn ứng viên cần được khởi tạo"
                  : `${sources?.length || 0} nguồn ứng viên đang hoạt động`}
              </CardDescription>
            </div>
          </div>
          {showActions && (
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleCleanup}
                disabled={isCleaning}
              >
                <Settings className="w-4 h-4 mr-2" />
                {isCleaning ? "Đang dọn dẹp..." : "Dọn dẹp"}
              </Button>
            </div>
          )}
        </div>
      </CardHeader>

      <CardContent>
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Đang tải...</p>
        ) : needsInitialization ? (
          <div className="space-y-4">
            <p className="text-sm text-yellow-700">
              Hệ thống cần khởi tạo các nguồn ứng viên chuẩn để đảm bảo hoạt
              động ổn định.
            </p>
            <Button
              onClick={handleInitialize}
              disabled={isInitializing}
              className="bg-yellow-600 hover:bg-yellow-700"
            >
              <Plus className="w-4 h-4 mr-2" />
              {isInitializing ? "Đang khởi tạo..." : "Khởi tạo nguồn ứng viên"}
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-green-700">
              Hệ thống nguồn ứng viên đang hoạt động bình thường.
            </p>
            <div className="flex flex-wrap gap-2">
              {sources?.slice(0, 8).map((source) => (
                <Badge key={source.code} variant="secondary">
                  {source.label}
                </Badge>
              ))}
              {sources && sources.length > 8 && (
                <Badge variant="outline">
                  +{sources.length - 8} nguồn khác
                </Badge>
              )}
            </div>
          </div>
        )}

        {status && (
          <div className="mt-4 pt-4 border-t">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="font-medium">Tổng nguồn:</span>{" "}
                {status.sourcesCount}
              </div>
              <div>
                <span className="font-medium">Đang hoạt động:</span>{" "}
                {status.activeSources}
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
