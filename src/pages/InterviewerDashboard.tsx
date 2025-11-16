import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Calendar, Clock, User, MapPin, Video,
  CheckCircle2, AlertCircle, Star, RefreshCw,
  FileText, Mail, Phone
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { CandidateEvaluationDialog } from '@/components/CandidateEvaluationDialog';
import { CandidateEvaluationHistory } from '@/components/CandidateEvaluationHistory';
import {
  PageHeader,
  ResponsiveContainer,
  ResponsiveGrid
} from '@/components/ui/responsive-layout';
import { HeaderActionButton } from '@/components/ui/header-action-button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

interface InterviewSchedule {
  id: string;
  candidate_id: string;
  interview_round: string;
  scheduled_date: string;
  scheduled_time: string;
  duration_minutes: number;
  location_type: 'office' | 'google_meet' | 'zoom' | 'microsoft_teams' | 'other';
  location: string | null;
  meeting_link: string | null;
  status: 'scheduled' | 'confirmed' | 'completed' | 'cancelled' | 'rescheduled' | 'no_show';
  notes: string | null;
  created_at: string;
  // Candidate info
  candidate?: {
    id: string;
    full_name: string;
    email: string;
    phone: string | null;
    current_stage: string | null;
  };
  // Application info
  application?: {
    id: string;
    position: string;
    department: string | null;
  };
}

const InterviewerDashboard = () => {
  const navigate = useNavigate();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<{ id: string; email: string; full_name: string } | null>(null);
  const [pendingInterviews, setPendingInterviews] = useState<InterviewSchedule[]>([]);
  const [completedInterviews, setCompletedInterviews] = useState<InterviewSchedule[]>([]);
  const [activeTab, setActiveTab] = useState('pending');

  // Evaluation dialog state
  const [evaluationCandidate, setEvaluationCandidate] = useState<{
    id: string;
    full_name: string;
    email: string;
    position: string;
    applicationId: string | null;
    currentStage: string;
    departmentId?: string;
  } | null>(null);
  const [showEvaluationDialog, setShowEvaluationDialog] = useState(false);

  // History dialog state
  const [historyCandidate, setHistoryCandidate] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [showHistoryDialog, setShowHistoryDialog] = useState(false);

  // Fetch current user
  const fetchCurrentUser = useCallback(async () => {
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError) throw userError;
      if (!user) {
        navigate('/auth');
        return;
      }

      // Get profile
      const { data: profile } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('id', user.id)
        .single();

      setCurrentUser({
        id: user.id,
        email: user.email || '',
        full_name: profile?.full_name || user.email || 'Unknown'
      });

      return user.id;
    } catch (error) {
      console.error('Error fetching user:', error);
      toast({
        title: 'Lỗi',
        description: 'Không thể tải thông tin người dùng',
        variant: 'destructive'
      });
      return null;
    }
  }, [navigate, toast]);

  // Fetch interviews assigned to current user
  const fetchInterviews = useCallback(async (userId: string) => {
    try {
      setLoading(true);
      console.log('📅 Fetching interviews for user:', userId);

      // Fetch all interviews where current user is the interviewer
      const { data: interviews, error } = await supabase
        .from('interview_schedules')
        .select(`
          *,
          candidates!candidate_id (
            id,
            full_name,
            email,
            phone,
            current_stage
          )
        `)
        .eq('interviewer_id', userId)
        .order('scheduled_date', { ascending: true });

      if (error) {
        console.error('Error fetching interviews:', error);
        throw error;
      }

      console.log('✅ Fetched interviews:', interviews?.length || 0);

      // Separate pending and completed
      const pending: InterviewSchedule[] = [];
      const completed: InterviewSchedule[] = [];

      for (const interview of interviews || []) {
        // Get application info for candidate
        const { data: apps } = await supabase
          .from('applications')
          .select('id, position, department')
          .eq('candidate_id', interview.candidate_id)
          .order('created_at', { ascending: false })
          .limit(1);

        const interviewWithApp: InterviewSchedule = {
          ...interview,
          candidate: interview.candidates,
          application: apps?.[0] || null
        };

        if (interview.status === 'completed') {
          completed.push(interviewWithApp);
        } else if (interview.status !== 'cancelled') {
          pending.push(interviewWithApp);
        }
      }

      setPendingInterviews(pending);
      setCompletedInterviews(completed);

    } catch (error) {
      console.error('Error:', error);
      toast({
        title: 'Lỗi',
        description: 'Không thể tải danh sách phỏng vấn',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  // Initial load
  useEffect(() => {
    const init = async () => {
      const userId = await fetchCurrentUser();
      if (userId) {
        await fetchInterviews(userId);
      }
    };
    init();
  }, [fetchCurrentUser, fetchInterviews]);

  // Handle refresh
  const handleRefresh = async () => {
    if (currentUser) {
      await fetchInterviews(currentUser.id);
      toast({
        title: 'Đã làm mới',
        description: 'Danh sách phỏng vấn đã được cập nhật'
      });
    }
  };

  // Open evaluation dialog
  const openEvaluationDialog = (interview: InterviewSchedule) => {
    if (!interview.candidate) return;

    setEvaluationCandidate({
      id: interview.candidate.id,
      full_name: interview.candidate.full_name,
      email: interview.candidate.email,
      position: interview.application?.position || '',
      applicationId: interview.application?.id || null,
      currentStage: interview.interview_round, // Use interview round as current stage
      departmentId: interview.application?.department || undefined
    });
    setShowEvaluationDialog(true);
  };

  // Open history dialog
  const openHistoryDialog = (interview: InterviewSchedule) => {
    if (!interview.candidate) return;
    setHistoryCandidate({
      id: interview.candidate.id,
      name: interview.candidate.full_name
    });
    setShowHistoryDialog(true);
  };

  // Format date
  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('vi-VN', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  // Format time
  const formatTime = (timeStr: string) => {
    return timeStr.substring(0, 5); // HH:MM
  };

  // Get location icon
  const getLocationIcon = (type: string) => {
    switch (type) {
      case 'google_meet':
      case 'zoom':
      case 'microsoft_teams':
        return <Video className="h-4 w-4" />;
      default:
        return <MapPin className="h-4 w-4" />;
    }
  };

  // Get location label
  const getLocationLabel = (type: string) => {
    switch (type) {
      case 'google_meet': return 'Google Meet';
      case 'zoom': return 'Zoom';
      case 'microsoft_teams': return 'Microsoft Teams';
      case 'office': return 'Văn phòng';
      default: return 'Khác';
    }
  };

  // Get status badge
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'scheduled':
        return <Badge variant="outline" className="bg-blue-50 text-blue-700">Đã lên lịch</Badge>;
      case 'confirmed':
        return <Badge variant="outline" className="bg-green-50 text-green-700">Đã xác nhận</Badge>;
      case 'completed':
        return <Badge variant="outline" className="bg-gray-50 text-gray-700">Hoàn thành</Badge>;
      case 'no_show':
        return <Badge variant="outline" className="bg-red-50 text-red-700">Không tham gia</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  // Get round label
  const getRoundLabel = (round: string) => {
    switch (round) {
      case 'interview_r1': return 'Vòng 1';
      case 'interview_r2': return 'Vòng 2';
      case 'screening': return 'Sàng lọc';
      case 'final_decision': return 'Quyết định cuối';
      default: return round;
    }
  };

  // Interview card component
  const InterviewCard = ({ interview, showActions = true }: { interview: InterviewSchedule; showActions?: boolean }) => (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-lg flex items-center gap-2">
              <User className="h-5 w-5 text-blue-500" />
              {interview.candidate?.full_name || 'Unknown'}
            </CardTitle>
            <CardDescription className="mt-1">
              {interview.application?.position || 'Chưa có vị trí'}
            </CardDescription>
          </div>
          <div className="flex flex-col items-end gap-1">
            {getStatusBadge(interview.status)}
            <Badge variant="secondary">{getRoundLabel(interview.interview_round)}</Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Date & Time */}
        <div className="flex items-center gap-4 text-sm">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Calendar className="h-4 w-4" />
            <span>{formatDate(interview.scheduled_date)}</span>
          </div>
          <div className="flex items-center gap-2 text-muted-foreground">
            <Clock className="h-4 w-4" />
            <span>{formatTime(interview.scheduled_time)} ({interview.duration_minutes} phút)</span>
          </div>
        </div>

        {/* Location */}
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          {getLocationIcon(interview.location_type)}
          <span>{getLocationLabel(interview.location_type)}</span>
          {interview.meeting_link && (
            <a
              href={interview.meeting_link}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:underline ml-2"
            >
              Tham gia meeting
            </a>
          )}
          {interview.location && (
            <span className="text-muted-foreground">- {interview.location}</span>
          )}
        </div>

        {/* Candidate contact */}
        <div className="flex flex-wrap items-center gap-4 text-sm">
          {interview.candidate?.email && (
            <div className="flex items-center gap-1 text-muted-foreground">
              <Mail className="h-4 w-4" />
              <span>{interview.candidate.email}</span>
            </div>
          )}
          {interview.candidate?.phone && (
            <div className="flex items-center gap-1 text-muted-foreground">
              <Phone className="h-4 w-4" />
              <span>{interview.candidate.phone}</span>
            </div>
          )}
        </div>

        {/* Notes */}
        {interview.notes && (
          <div className="text-sm bg-muted/50 p-2 rounded">
            <strong>Ghi chú:</strong> {interview.notes}
          </div>
        )}

        {/* Actions */}
        {showActions && (
          <div className="flex gap-2 pt-2 border-t">
            <Button
              size="sm"
              onClick={() => openEvaluationDialog(interview)}
              className="flex items-center gap-1"
            >
              <Star className="h-4 w-4" />
              Đánh giá
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => openHistoryDialog(interview)}
              className="flex items-center gap-1"
            >
              <FileText className="h-4 w-4" />
              Lịch sử
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );

  return (
    <>
      <ResponsiveContainer>
        <PageHeader
          title="Phỏng vấn của tôi"
          subtitle={`Xin chào ${currentUser?.full_name || 'Interviewer'}! Dưới đây là danh sách phỏng vấn được giao cho bạn.`}
          icon={Calendar}
        >
          <HeaderActionButton
            icon={RefreshCw}
            label="Làm mới"
            onClick={handleRefresh}
            variant="outline"
          />
        </PageHeader>

        {/* Stats */}
        <ResponsiveGrid cols={3} className="mb-6">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <AlertCircle className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Chờ phỏng vấn</p>
                  <p className="text-2xl font-bold">{pendingInterviews.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-green-100 rounded-lg">
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Đã hoàn thành</p>
                  <p className="text-2xl font-bold">{completedInterviews.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-100 rounded-lg">
                  <Star className="h-5 w-5 text-purple-600" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Tổng số</p>
                  <p className="text-2xl font-bold">{pendingInterviews.length + completedInterviews.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </ResponsiveGrid>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList>
            <TabsTrigger value="pending" className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4" />
              Chờ phỏng vấn ({pendingInterviews.length})
            </TabsTrigger>
            <TabsTrigger value="completed" className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" />
              Đã hoàn thành ({completedInterviews.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="pending" className="mt-4">
            {loading ? (
              <div className="text-center py-8 text-muted-foreground">
                Đang tải...
              </div>
            ) : pendingInterviews.length === 0 ? (
              <Card>
                <CardContent className="py-8 text-center text-muted-foreground">
                  <Calendar className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Không có phỏng vấn nào đang chờ</p>
                </CardContent>
              </Card>
            ) : (
              <ResponsiveGrid cols={2}>
                {pendingInterviews.map((interview) => (
                  <InterviewCard key={interview.id} interview={interview} />
                ))}
              </ResponsiveGrid>
            )}
          </TabsContent>

          <TabsContent value="completed" className="mt-4">
            {loading ? (
              <div className="text-center py-8 text-muted-foreground">
                Đang tải...
              </div>
            ) : completedInterviews.length === 0 ? (
              <Card>
                <CardContent className="py-8 text-center text-muted-foreground">
                  <CheckCircle2 className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Chưa có phỏng vấn nào hoàn thành</p>
                </CardContent>
              </Card>
            ) : (
              <ResponsiveGrid cols={2}>
                {completedInterviews.map((interview) => (
                  <InterviewCard key={interview.id} interview={interview} showActions={true} />
                ))}
              </ResponsiveGrid>
            )}
          </TabsContent>
        </Tabs>
      </ResponsiveContainer>

      {/* Evaluation Dialog */}
      {evaluationCandidate && (
        <CandidateEvaluationDialog
          open={showEvaluationDialog}
          onOpenChange={setShowEvaluationDialog}
          candidateId={evaluationCandidate.id}
          candidateName={evaluationCandidate.full_name}
          candidateEmail={evaluationCandidate.email}
          position={evaluationCandidate.position}
          applicationId={evaluationCandidate.applicationId}
          departmentId={evaluationCandidate.departmentId}
          defaultStage={evaluationCandidate.currentStage}
          onEvaluationSaved={() => {
            setShowEvaluationDialog(false);
            setEvaluationCandidate(null);
            // Refresh interviews
            if (currentUser) {
              fetchInterviews(currentUser.id);
            }
            toast({
              title: '✅ Đã lưu đánh giá',
              description: 'Đánh giá của bạn đã được ghi nhận'
            });
          }}
        />
      )}

      {/* Evaluation History Dialog */}
      <Dialog open={showHistoryDialog} onOpenChange={setShowHistoryDialog}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Lịch sử đánh giá: {historyCandidate?.name}</DialogTitle>
          </DialogHeader>
          {historyCandidate && (
            <CandidateEvaluationHistory
              candidateId={historyCandidate.id}
              candidateName={historyCandidate.name}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};

export default InterviewerDashboard;
