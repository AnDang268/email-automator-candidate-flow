/**
 * Evaluation Form Page
 *
 * Standalone page for candidate evaluation
 * Accessible via direct URL: /evaluations?candidate=:id
 */

import { useSearchParams, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { CandidateEvaluationDialog } from "@/components/CandidateEvaluationDialog";
import { CandidateService } from "@/services/candidateService";
import { CandidateWithApplication } from "@/types/database";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function EvaluationFormPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const candidateId = searchParams.get("candidate");
  const [candidate, setCandidate] = useState<CandidateWithApplication | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [showDialog, setShowDialog] = useState(false);

  useEffect(() => {
    const fetchCandidate = async () => {
      if (!candidateId) {
        toast({
          title: "Lỗi",
          description: "Không tìm thấy ID ứng viên trong URL",
          variant: "destructive",
        });
        navigate("/");
        return;
      }

      try {
        setLoading(true);
        const result = await CandidateService.getCandidateById(candidateId);

        if (result.success && result.data) {
          setCandidate(result.data);
          setShowDialog(true);
        } else {
          throw new Error(result.error || "Không thể tải thông tin ứng viên");
        }
      } catch (error) {
        console.error("Error loading candidate:", error);
        toast({
          title: "Lỗi tải dữ liệu",
          description:
            error instanceof Error
              ? error.message
              : "Không thể tải thông tin ứng viên",
          variant: "destructive",
        });
        navigate("/");
      } finally {
        setLoading(false);
      }
    };

    fetchCandidate();
  }, [candidateId, navigate, toast]);

  const handleEvaluationSaved = () => {
    toast({
      title: "Đã lưu đánh giá",
      description: "Đánh giá của bạn đã được lưu thành công",
    });
    navigate("/");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <Loader2 className="h-12 w-12 animate-spin text-blue-600 mx-auto" />
          <p className="text-muted-foreground">Đang tải form đánh giá...</p>
        </div>
      </div>
    );
  }

  if (!candidate) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <h2 className="text-2xl font-bold">Không tìm thấy ứng viên</h2>
          <p className="text-muted-foreground">
            Ứng viên không tồn tại hoặc đã bị xóa
          </p>
          <Button onClick={() => navigate("/")}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Quay lại trang chủ
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container bod-report-theme-root flex flex-col h-screen overflow-hidden bg-slate-50/50">
      <div className="page-header-wrapper sticky top-0 z-[50] bg-background shadow-sm border-b flex-shrink-0">
        <PageHeader
          title="Đánh giá ứng viên"
          description={
            candidate
              ? `Điền thông tin đánh giá cho ứng viên: ${candidate.full_name}`
              : "Đang tải thông tin ứng viên..."
          }
          breadcrumbs={[
            { label: "Trang chủ", href: "/" },
            { label: "Phỏng vấn", href: "/interviews" },
          ]}
          actions={
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate("/")}
              className="bg-white hover:bg-white/90"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Quay lại
            </Button>
          }
        />
      </div>

      <div className="page-body p-6 overflow-y-auto">
        <div className="max-w-4xl mx-auto">
          {candidate && (
            <div className="bg-white rounded-lg shadow-sm border p-6 mb-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold text-xl">
                  {candidate.full_name.charAt(0)}
                </div>
                <div>
                  <h2 className="text-xl font-bold">{candidate.full_name}</h2>
                  <div className="flex items-center gap-4 mt-1 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <FileText className="h-4 w-4" />
                      {candidate.position || "N/A"}
                    </span>
                    <span>{candidate.email}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {candidate && showDialog && (
            <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
              <CandidateEvaluationDialog
                open={showDialog}
                onOpenChange={(open) => {
                  setShowDialog(open);
                  if (!open) {
                    navigate("/");
                  }
                }}
                candidateId={candidate.id}
                candidateName={candidate.full_name}
                position={candidate.position || ""}
                onEvaluationSaved={handleEvaluationSaved}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
