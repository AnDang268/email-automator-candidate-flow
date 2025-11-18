/**
 * 🎯 Interviewer Dashboard
 *
 * Personal dashboard for interviewers to:
 * - View their assigned interviews
 * - See candidate information
 * - Submit evaluations
 * - Track their interview history
 */

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  PageHeader,
  ResponsiveContainer,
  ResponsiveGrid,
  StatsCard
} from '@/components/ui/responsive-layout';
import {
  Calendar,
  Clock,
  MapPin,
  User,
  Mail,
  Phone,
  Briefcase,
  Star,
  CheckCircle2,
  History,
  AlertCircle,
  Video,
  FileText,
  Loader2,
  RefreshCw,
  Award,
  Send
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { CandidateEvaluationDialog } from '@/components/CandidateEvaluationDialog';
import { CandidateEvaluationHistory } from '@/components/CandidateEvaluationHistory';
import { InterviewSchedulingService } from '@/services/interviewSchedulingService';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';
import { toast as sonnerToast } from 'sonner';

interface InterviewSchedule {
  id: string;
  candidate_id: string;
  interview_round: string;
  scheduled_date: string;
  scheduled_time: string;
  duration_minutes: number;
  location_type: string;
  location: string;
  meeting_link?: string;
  status: string;
  notes?: string;
  interviewer_name?: string;
  interviewer_email?: string;
  candidates?: {
    id: string;
    full_name: string;
    email: string;
    phone?: string;
    position?: string;
  };
}

interface Stats {
  pending: number;
  completed: number;
  total: number;
}

const ROUND_LABELS: Record<string, string> = {
  screening: 'Sàng lọc CV',
  phone_interview: 'Phỏng vấn điện thoại',
  interview_r1: 'Phỏng vấn vòng 1',
  interview_r2: 'Phỏng vấn vòng 2',
  technical_test: 'Kiểm tra kỹ thuật',
  final_decision: 'Quyết định cuối cùng'
};

const STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  scheduled: { label: 'Đã lên lịch', color: 'bg-blue-100 text-blue-700' },
  confirmed: { label: 'Đã xác nhận', color: 'bg-green-100 text-green-700' },
  completed: { label: 'Hoàn thành', color: 'bg-gray-100 text-gray-700' },
  cancelled: { label: 'Đã hủy', color: 'bg-red-100 text-red-700' },
  rescheduled: { label: 'Đã dời lịch', color: 'bg-yellow-100 text-yellow-700' },
  no_show: { label: 'Không đến', color: 'bg-orange-100 text-orange-700' }
};

export default function InterviewerDashboard() {
  const { toast } = useToast();
  const { user, profile } = useAuth();

  // State
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [interviews, setInterviews] = useState<InterviewSchedule[]>([]);
  const [completedInterviews, setCompletedInterviews] = useState<InterviewSchedule[]>([]);
  const [stats, setStats] = useState<Stats>({ pending: 0, completed: 0, total: 0 });
  const [companyContactId, setCompanyContactId] = useState<string | null>(null);

  // Dialog states
  const [showEvaluationDialog, setShowEvaluationDialog] = useState(false);
  const [showHistoryDialog, setShowHistoryDialog] = useState(false);
  const [selectedInterview, setSelectedInterview] = useState<InterviewSchedule | null>(null);
  const [resendingEmail, setResendingEmail] = useState<string | null>(null);

  useEffect(() => {
    if (user?.email && profile) {
      findCompanyContactAndLoadInterviews();
    }
  }, [user?.email, profile]);

  const findCompanyContactAndLoadInterviews = async () => {
    setLoading(true);
    try {
      console.log('🔍 [InterviewerDashboard] Finding company contact for user:', user?.email);
      console.log('🔍 [InterviewerDashboard] User profile:', profile);
      console.log('🔍 [InterviewerDashboard] User role_code:', profile?.role_code);

      // Check if user is admin - admin sees all interviews
      const isAdmin = profile?.role_code === 'super_admin' ||
                      profile?.role_code === 'hr_admin' ||
                      profile?.role_code === 'hr_staff';

      console.log('🔍 [InterviewerDashboard] Is admin?', isAdmin);

      if (isAdmin) {
        console.log('👑 [InterviewerDashboard] User is ADMIN - Loading ALL interviews in system');
        await loadAllInterviews();
        return;
      }

      console.log('👤 [InterviewerDashboard] User is regular interviewer - Loading only assigned interviews');

      // Method 1: Try to find company contact by email
      let contactId: string | null = null;

      const { data: contact, error: contactError } = await supabase
        .from('company_contacts')
        .select('id')
        .eq('email', user?.email)
        .maybeSingle();

      if (contact && !contactError) {
        contactId = contact.id;
        console.log('✅ [InterviewerDashboard] Found company contact by email:', contactId);
      } else {
        console.log('⚠️ [InterviewerDashboard] No company contact found by email');

        // Method 2: Check if user has any interviews assigned (by interviewer_email)
        const { data: interviewCheck } = await supabase
          .from('interview_schedules')
          .select('interviewer_id')
          .eq('interviewer_email', user?.email)
          .limit(1)
          .maybeSingle();

        if (interviewCheck?.interviewer_id) {
          contactId = interviewCheck.interviewer_id;
          console.log('✅ [InterviewerDashboard] Found interviewer_id from schedules:', contactId);
        }
      }

      setCompanyContactId(contactId);

      if (contactId) {
        await loadInterviews(contactId);
      } else {
        // Try loading by email directly from interview_schedules
        await loadInterviewsByEmail(user?.email || '');
      }
    } catch (error) {
      console.error('❌ [InterviewerDashboard] Error:', error);
      toast({
        title: "Lỗi tải dữ liệu",
        description: "Không thể tải danh sách phỏng vấn",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  // Load all interviews for admin users
  const loadAllInterviews = async () => {
    try {
      console.log('📋 [InterviewerDashboard] Loading ALL interviews (admin mode)');

      // Get all pending interviews
      const { data: pendingData, error: pendingError } = await supabase
        .from('interview_schedules')
        .select('*')
        .in('status', ['scheduled', 'confirmed'])
        .gte('scheduled_date', new Date().toISOString().split('T')[0])
        .order('scheduled_date', { ascending: true });

      if (pendingError) {
        console.error('❌ Pending query error:', pendingError);
        throw pendingError;
      }

      console.log('✅ [InterviewerDashboard] All pending interviews:', pendingData?.length);

      // Fetch candidate details for each interview
      const pendingWithCandidates = await Promise.all(
        (pendingData || []).map(async (interview) => {
          const { data: candidate } = await supabase
            .from('candidates')
            .select('id, full_name, email, phone, position')
            .eq('id', interview.candidate_id)
            .maybeSingle();

          return {
            ...interview,
            candidates: candidate || {
              id: interview.candidate_id,
              full_name: 'Không tìm thấy',
              email: '',
              phone: '',
              position: ''
            }
          };
        })
      );

      setInterviews(pendingWithCandidates);

      // Get all completed interviews
      const { data: completedData, error: completedError } = await supabase
        .from('interview_schedules')
        .select('*')
        .eq('status', 'completed')
        .order('completed_at', { ascending: false })
        .limit(50);

      if (completedError) {
        console.error('❌ Completed query error:', completedError);
        throw completedError;
      }

      console.log('✅ [InterviewerDashboard] All completed interviews:', completedData?.length);

      // Fetch candidate details for completed interviews
      const completedWithCandidates = await Promise.all(
        (completedData || []).map(async (interview) => {
          const { data: candidate } = await supabase
            .from('candidates')
            .select('id, full_name, email, phone, position')
            .eq('id', interview.candidate_id)
            .maybeSingle();

          return {
            ...interview,
            candidates: candidate || {
              id: interview.candidate_id,
              full_name: 'Không tìm thấy',
              email: '',
              phone: '',
              position: ''
            }
          };
        })
      );

      setCompletedInterviews(completedWithCandidates);

      // Update stats
      setStats({
        pending: pendingWithCandidates.length,
        completed: completedWithCandidates.length,
        total: pendingWithCandidates.length + completedWithCandidates.length
      });

    } catch (error) {
      console.error('❌ [InterviewerDashboard] Error loading all interviews:', error);
      throw error;
    }
  };

  const loadInterviews = async (contactId: string) => {
    try {
      console.log('📋 [InterviewerDashboard] Loading interviews for contact:', contactId);

      // Get pending interviews - simplified query without nested select
      const { data: pendingData, error: pendingError } = await supabase
        .from('interview_schedules')
        .select('*')
        .eq('interviewer_id', contactId)
        .in('status', ['scheduled', 'confirmed'])
        .gte('scheduled_date', new Date().toISOString().split('T')[0])
        .order('scheduled_date', { ascending: true });

      if (pendingError) {
        console.error('❌ Pending query error:', pendingError);
        throw pendingError;
      }

      console.log('✅ [InterviewerDashboard] Pending interviews:', pendingData?.length);

      // Fetch candidate details for each interview
      const pendingWithCandidates = await Promise.all(
        (pendingData || []).map(async (interview) => {
          const { data: candidate } = await supabase
            .from('candidates')
            .select('id, full_name, email, phone, position')
            .eq('id', interview.candidate_id)
            .maybeSingle();

          return {
            ...interview,
            candidates: candidate || {
              id: interview.candidate_id,
              full_name: 'Không tìm thấy',
              email: '',
              phone: '',
              position: ''
            }
          };
        })
      );

      setInterviews(pendingWithCandidates);

      // Get completed interviews
      const { data: completedData, error: completedError } = await supabase
        .from('interview_schedules')
        .select('*')
        .eq('interviewer_id', contactId)
        .eq('status', 'completed')
        .order('completed_at', { ascending: false })
        .limit(20);

      if (completedError) {
        console.error('❌ Completed query error:', completedError);
        throw completedError;
      }

      console.log('✅ [InterviewerDashboard] Completed interviews:', completedData?.length);

      // Fetch candidate details for completed interviews
      const completedWithCandidates = await Promise.all(
        (completedData || []).map(async (interview) => {
          const { data: candidate } = await supabase
            .from('candidates')
            .select('id, full_name, email, phone, position')
            .eq('id', interview.candidate_id)
            .maybeSingle();

          return {
            ...interview,
            candidates: candidate || {
              id: interview.candidate_id,
              full_name: 'Không tìm thấy',
              email: '',
              phone: '',
              position: ''
            }
          };
        })
      );

      setCompletedInterviews(completedWithCandidates);

      // Update stats
      setStats({
        pending: pendingWithCandidates.length,
        completed: completedWithCandidates.length,
        total: pendingWithCandidates.length + completedWithCandidates.length
      });

    } catch (error) {
      console.error('❌ [InterviewerDashboard] Error loading interviews:', error);
      throw error;
    }
  };

  const loadInterviewsByEmail = async (email: string) => {
    try {
      console.log('📋 [InterviewerDashboard] Loading interviews by email:', email);

      // Get pending interviews by interviewer_email - simplified query
      const { data: pendingData, error: pendingError } = await supabase
        .from('interview_schedules')
        .select('*')
        .eq('interviewer_email', email)
        .in('status', ['scheduled', 'confirmed'])
        .gte('scheduled_date', new Date().toISOString().split('T')[0])
        .order('scheduled_date', { ascending: true });

      if (pendingError) {
        console.error('❌ Pending query error:', pendingError);
        throw pendingError;
      }

      console.log('✅ [InterviewerDashboard] Pending interviews by email:', pendingData?.length);

      // Fetch candidate details for each interview
      const pendingWithCandidates = await Promise.all(
        (pendingData || []).map(async (interview) => {
          const { data: candidate } = await supabase
            .from('candidates')
            .select('id, full_name, email, phone, position')
            .eq('id', interview.candidate_id)
            .maybeSingle();

          return {
            ...interview,
            candidates: candidate || {
              id: interview.candidate_id,
              full_name: 'Không tìm thấy',
              email: '',
              phone: '',
              position: ''
            }
          };
        })
      );

      setInterviews(pendingWithCandidates);

      // Get completed interviews
      const { data: completedData, error: completedError } = await supabase
        .from('interview_schedules')
        .select('*')
        .eq('interviewer_email', email)
        .eq('status', 'completed')
        .order('completed_at', { ascending: false })
        .limit(20);

      if (completedError) throw completedError;

      // Fetch candidate details for completed interviews
      const completedWithCandidates = await Promise.all(
        (completedData || []).map(async (interview) => {
          const { data: candidate } = await supabase
            .from('candidates')
            .select('id, full_name, email, phone, position')
            .eq('id', interview.candidate_id)
            .maybeSingle();

          return {
            ...interview,
            candidates: candidate || {
              id: interview.candidate_id,
              full_name: 'Không tìm thấy',
              email: '',
              phone: '',
              position: ''
            }
          };
        })
      );

      setCompletedInterviews(completedWithCandidates);

      setStats({
        pending: pendingWithCandidates.length,
        completed: completedWithCandidates.length,
        total: pendingWithCandidates.length + completedWithCandidates.length
      });

    } catch (error) {
      console.error('❌ [InterviewerDashboard] Error loading interviews by email:', error);
      throw error;
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      // Check if user is admin
      const isAdmin = profile?.role_code === 'super_admin' ||
                      profile?.role_code === 'hr_admin' ||
                      profile?.role_code === 'hr_staff';

      if (isAdmin) {
        await loadAllInterviews();
      } else if (companyContactId) {
        await loadInterviews(companyContactId);
      } else if (user?.email) {
        await loadInterviewsByEmail(user.email);
      }
      toast({
        title: "Đã làm mới",
        description: "Danh sách phỏng vấn đã được cập nhật"
      });
    } catch (error) {
      toast({
        title: "Lỗi làm mới",
        description: "Không thể cập nhật danh sách",
        variant: "destructive"
      });
    } finally {
      setRefreshing(false);
    }
  };

  const handleEvaluate = (interview: InterviewSchedule) => {
    setSelectedInterview(interview);
    setShowEvaluationDialog(true);
  };

  const handleViewHistory = (interview: InterviewSchedule) => {
    setSelectedInterview(interview);
    setShowHistoryDialog(true);
  };

  const handleEvaluationSaved = async () => {
    setShowEvaluationDialog(false);
    setSelectedInterview(null);
    await handleRefresh();
  };

  const handleResendEmail = async (interview: InterviewSchedule) => {
    setResendingEmail(interview.id);
    try {
      console.log('🔄 Resending email for interview:', interview.id);

      const result = await InterviewSchedulingService.resendInterviewNotifications(
        interview.id,
        {
          sendToInterviewer: true, // Gửi cho người phỏng vấn
          sendToCandidate: false   // Không gửi cho ứng viên
        }
      );

      if (result.success) {
        sonnerToast.success('Email đã được gửi lại thành công!', {
          description: result.message
        });
      } else {
        throw new Error(result.error || 'Không thể gửi email');
      }
    } catch (error) {
      console.error('❌ Error resending email:', error);
      sonnerToast.error('Không thể gửi lại email', {
        description: error instanceof Error ? error.message : 'Lỗi không xác định'
      });
    } finally {
      setResendingEmail(null);
    }
  };

  const formatInterviewTime = (date: string, time: string) => {
    const dateObj = new Date(`${date}T${time}`);
    return format(dateObj, "EEEE, dd/MM/yyyy 'lúc' HH:mm", { locale: vi });
  };

  const renderInterviewCard = (interview: InterviewSchedule, isPending: boolean = true) => {
    const candidate = interview.candidates;
    if (!candidate) return null;

    const statusConfig = STATUS_CONFIG[interview.status] || STATUS_CONFIG.scheduled;
    const roundLabel = ROUND_LABELS[interview.interview_round] || interview.interview_round;

    // Check if user is admin
    const isAdmin = profile?.role_code === 'super_admin' ||
                    profile?.role_code === 'hr_admin' ||
                    profile?.role_code === 'hr_staff';

    return (
      <Card key={interview.id} className="hover:shadow-lg transition-all duration-200">
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center flex-shrink-0">
                <span className="text-white font-medium text-base">
                  {candidate.full_name.charAt(0).toUpperCase()}
                </span>
              </div>
              <div className="min-w-0">
                <CardTitle className="text-base font-medium truncate">
                  {candidate.full_name}
                </CardTitle>
                <CardDescription className="truncate">
                  {candidate.position || 'Chưa xác định vị trí'}
                </CardDescription>
              </div>
            </div>
            <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
              <Badge variant={interview.status === 'completed' ? 'secondary' : 'default'}>
                {statusConfig.label}
              </Badge>
              <span className="text-xs text-muted-foreground">
                {roundLabel}
              </span>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Interviewer Info (admin only) */}
          {isAdmin && interview.interviewer_name && (
            <div className="flex items-center gap-2 text-sm bg-blue-50 border border-blue-200 rounded px-3 py-2">
              <Award className="h-4 w-4 text-blue-600" />
              <span className="text-blue-900">
                <span className="font-medium">Người phỏng vấn:</span> {interview.interviewer_name}
              </span>
            </div>
          )}

          {/* Contact Information */}
          <div>
            <p className="text-sm font-medium mb-2">Liên hệ</p>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-sm">
                <Mail className="h-4 w-4 text-muted-foreground" />
                <span className="truncate">{candidate.email || 'Không có email'}</span>
              </div>
              {candidate.phone && (
                <div className="flex items-center gap-2 text-sm">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <span>{candidate.phone}</span>
                </div>
              )}
            </div>
          </div>

          {/* Schedule Information */}
          <div>
            <p className="text-sm font-medium mb-2">Lịch phỏng vấn</p>
            <div className="bg-muted/50 rounded p-3 space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                {formatInterviewTime(interview.scheduled_date, interview.scheduled_time)}
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Clock className="h-4 w-4" />
                {interview.duration_minutes} phút
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                {interview.location_type === 'google_meet' || interview.location_type === 'zoom' || interview.location_type === 'microsoft_teams' ? (
                  <Video className="h-4 w-4" />
                ) : (
                  <MapPin className="h-4 w-4" />
                )}
                {interview.location}
              </div>
              {interview.meeting_link && (
                <a
                  href={interview.meeting_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
                >
                  Tham gia meeting →
                </a>
              )}
            </div>
          </div>

          {interview.notes && (
            <div className="text-xs bg-yellow-50 border border-yellow-100 rounded p-2">
              <FileText className="h-3 w-3 inline mr-1 text-yellow-600" />
              {interview.notes}
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-2 pt-1">
            {isPending && (
              <>
                <Button
                  size="sm"
                  onClick={() => handleEvaluate(interview)}
                  className="flex-1 min-h-[40px]"
                >
                  <Star className="h-4 w-4 mr-2" />
                  Đánh giá
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleResendEmail(interview)}
                  disabled={resendingEmail === interview.id}
                  className="flex-1 min-h-[40px]"
                  title="Gửi lại email thông báo phỏng vấn"
                >
                  {resendingEmail === interview.id ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4 mr-2" />
                  )}
                  Gửi lại
                </Button>
              </>
            )}
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleViewHistory(interview)}
              className={`${isPending ? '' : 'flex-1'} min-h-[40px]`}
            >
              <History className="h-4 w-4 mr-2" />
              Lịch sử
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <Loader2 className="h-12 w-12 animate-spin text-blue-600 mx-auto" />
          <p className="text-muted-foreground">Đang tải danh sách phỏng vấn...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header - Standard PageHeader with red background */}
      <PageHeader
        title="Phỏng vấn của tôi"
        description={`Xin chào, ${profile?.full_name || user?.email}`}
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={refreshing}
            className="bg-white hover:bg-white/90 min-h-[40px]"
          >
            {refreshing ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <RefreshCw className="h-4 w-4 mr-2" />
            )}
            Làm mới
          </Button>
        }
      />

      <ResponsiveContainer>
        {/* Stats Cards - Using StatsCard component */}
        <ResponsiveGrid cols={{ base: 1, sm: 2, lg: 3 }} className="mb-6">
          <StatsCard
            title="Chờ đánh giá"
            value={stats.pending}
            icon={<AlertCircle className="h-5 w-5" />}
            description="Số buổi phỏng vấn đang chờ"
          />
          <StatsCard
            title="Hoàn thành"
            value={stats.completed}
            icon={<CheckCircle2 className="h-5 w-5" />}
            description="Số buổi đã đánh giá"
          />
          <StatsCard
            title="Tổng cộng"
            value={stats.total}
            icon={<Star className="h-5 w-5" />}
            description="Tổng số buổi phỏng vấn"
          />
        </ResponsiveGrid>

        {/* Tabs */}
        <Tabs defaultValue="pending" className="space-y-6">
          <TabsList>
            <TabsTrigger value="pending">
              Chờ đánh giá
              {stats.pending > 0 && (
                <Badge variant="default" className="ml-2">
                  {stats.pending}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="completed">
              Đã hoàn thành
            </TabsTrigger>
          </TabsList>

          <TabsContent value="pending">
            {interviews.length === 0 ? (
              <Card className="p-12 text-center">
                <div className="w-12 h-12 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckCircle2 className="h-6 w-6 text-muted-foreground" />
                </div>
                <h3 className="text-base font-medium mb-1">Không có phỏng vấn nào</h3>
                <p className="text-sm text-muted-foreground">
                  Bạn không có lịch phỏng vấn nào sắp tới
                </p>
              </Card>
            ) : (
              <ResponsiveGrid cols={{ base: 1, md: 2, xl: 3 }}>
                {interviews.map((interview) => renderInterviewCard(interview, true))}
              </ResponsiveGrid>
            )}
          </TabsContent>

          <TabsContent value="completed">
            {completedInterviews.length === 0 ? (
              <Card className="p-12 text-center">
                <div className="w-12 h-12 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                  <History className="h-6 w-6 text-muted-foreground" />
                </div>
                <h3 className="text-base font-medium mb-1">Chưa có lịch sử</h3>
                <p className="text-sm text-muted-foreground">
                  Bạn chưa hoàn thành phỏng vấn nào
                </p>
              </Card>
            ) : (
              <ResponsiveGrid cols={{ base: 1, md: 2, xl: 3 }}>
                {completedInterviews.map((interview) => renderInterviewCard(interview, false))}
              </ResponsiveGrid>
            )}
          </TabsContent>
        </Tabs>
      </ResponsiveContainer>

      {/* Evaluation Dialog */}
      {selectedInterview && selectedInterview.candidates && (
        <CandidateEvaluationDialog
          open={showEvaluationDialog}
          onOpenChange={(open) => {
            setShowEvaluationDialog(open);
            if (!open) setSelectedInterview(null);
          }}
          candidateId={selectedInterview.candidate_id}
          candidateName={selectedInterview.candidates.full_name}
          candidateEmail={selectedInterview.candidates.email}
          position={selectedInterview.candidates.position || ''}
          defaultStage={selectedInterview.interview_round}
          onEvaluationSaved={handleEvaluationSaved}
        />
      )}

      {/* History Dialog */}
      <Dialog open={showHistoryDialog} onOpenChange={setShowHistoryDialog}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <History className="h-5 w-5" />
              Lịch sử đánh giá
            </DialogTitle>
          </DialogHeader>
          {selectedInterview && selectedInterview.candidates && (
            <CandidateEvaluationHistory
              candidateId={selectedInterview.candidate_id}
              candidateName={selectedInterview.candidates.full_name}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
