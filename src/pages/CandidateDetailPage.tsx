/**
 * Candidate Detail Page
 *
 * Standalone page to view candidate details
 * Accessible via direct URL: /candidates/:id
 */

import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { CandidateDetailDialog } from "@/components/CandidateDetailDialog";
import { CandidateService } from "@/services/candidateService";
import { CandidateWithApplication } from "@/types/database";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function CandidateDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [candidate, setCandidate] = useState<CandidateWithApplication | null>(
    null,
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCandidate = async () => {
      if (!id) {
        toast({
          title: "Lỗi",
          description: "Không tìm thấy ID ứng viên",
          variant: "destructive",
        });
        navigate("/");
        return;
      }

      try {
        setLoading(true);
        const result = await CandidateService.getCandidateById(id);

        if (result.success && result.data) {
          setCandidate(result.data);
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
  }, [id, navigate, toast]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <Loader2 className="h-12 w-12 animate-spin text-blue-600 mx-auto" />
          <p className="text-muted-foreground">
            Đang tải thông tin ứng viên...
          </p>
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
    <div className="min-h-screen py-8">
      <div className="container max-w-4xl mx-auto">
        <Button variant="ghost" onClick={() => navigate("/")} className="mb-4">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Quay lại
        </Button>

        <CandidateDetailDialog
          open={true}
          onOpenChange={(open) => {
            if (!open) {
              navigate("/");
            }
          }}
          candidate={candidate}
        />
      </div>
    </div>
  );
}
