/**
 * Evaluation Form Page
 *
 * Standalone page for candidate evaluation
 * Accessible via direct URL: /evaluations?candidate=:id
 */

import { useSearchParams, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { CandidateEvaluationDialog } from '@/components/CandidateEvaluationDialog';
import { CandidateService } from '@/services/candidateService';
import { CandidateWithApplication } from '@/types/database';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function EvaluationFormPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const candidateId = searchParams.get('candidate');
  const [candidate, setCandidate] = useState<CandidateWithApplication | null>(null);
  const [loading, setLoading] = useState(true);
  const [showDialog, setShowDialog] = useState(false);

  useEffect(() => {
    const fetchCandidate = async () => {
      if (!candidateId) {
        toast({
          title: "Lỗi",
          description: "Không tìm thấy ID ứng viên trong URL",
          variant: "destructive"
        });
        navigate('/');
        return;
      }

      try {
        setLoading(true);
        const result = await CandidateService.getCandidateById(candidateId);

        if (result.success && result.data) {
          setCandidate(result.data);
          setShowDialog(true);
        } else {
          throw new Error(result.error || 'Không thể tải thông tin ứng viên');
        }
      } catch (error) {
        console.error('Error loading candidate:', error);
        toast({
          title: "Lỗi tải dữ liệu",
          description: error instanceof Error ? error.message : "Không thể tải thông tin ứng viên",
          variant: "destructive"
        });
        navigate('/');
      } finally {
        setLoading(false);
      }
    };

    fetchCandidate();
  }, [candidateId, navigate, toast]);

  const handleEvaluationSaved = () => {
    toast({
      title: "Đã lưu đánh giá",
      description: "Đánh giá của bạn đã được lưu thành công"
    });
    navigate('/');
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
          <p className="text-muted-foreground">Ứng viên không tồn tại hoặc đã bị xóa</p>
          <Button onClick={() => navigate('/')}>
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
        <div className="mb-6">
          <Button
            variant="ghost"
            onClick={() => navigate('/')}
            className="mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Quay lại
          </Button>

          <div className="bg-white rounded-lg shadow p-6 mb-4">
            <h1 className="text-2xl font-bold mb-2">Đánh giá ứng viên</h1>
            <p className="text-muted-foreground">
              Điền thông tin đánh giá cho ứng viên: <span className="font-semibold">{candidate.full_name}</span>
            </p>
            {candidate.position && (
              <p className="text-sm text-muted-foreground mt-1">
                Vị trí: {candidate.position}
              </p>
            )}
          </div>
        </div>

        {candidate && showDialog && (
          <CandidateEvaluationDialog
            open={showDialog}
            onOpenChange={(open) => {
              setShowDialog(open);
              if (!open) {
                navigate('/');
              }
            }}
            candidateId={candidate.id}
            candidateName={candidate.full_name}
            candidateEmail={candidate.email || ''}
            position={candidate.position || ''}
            onEvaluationSaved={handleEvaluationSaved}
          />
        )}
      </div>
    </div>
  );
}
