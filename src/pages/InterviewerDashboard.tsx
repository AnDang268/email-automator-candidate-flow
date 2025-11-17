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
  Award
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { CandidateEvaluationDialog } from '@/components/CandidateEvaluationDialog';
import { CandidateEvaluationHistory } from '@/components/CandidateEvaluationHistory';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';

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
    position_applied?: string;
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

  useEffect(() => {
    if (user?.email) {
      findCompanyContactAndLoadInterviews();
    }
  }, [user?.email]);

  const findCompanyContactAndLoadInterviews = async () => {
    setLoading(true);
    try {
      console.log('🔍 [InterviewerDashboard] Finding company contact for user:', user?.email);
      console.log('🔍 [InterviewerDashboard] User role:', profile?.role_code);

      // Check if user is admin - admin sees all interviews
      const isAdmin = profile?.role_code === 'super_admin' ||
                      profile?.role_code === 'hr_admin' ||
                      profile?.role_code === 'hr_staff';

      if (isAdmin) {
        console.log('👑 [InterviewerDashboard] User is admin, loading all interviews');
        await loadAllInterviews();
        return;
      }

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
            .select('id, full_name, email, phone, position_applied')
            .eq('id', interview.candidate_id)
            .maybeSingle();

          return {
            ...interview,
            candidates: candidate || {
              id: interview.candidate_id,
              full_name: 'Không tìm thấy',
              email: '',
              phone: '',
              position_applied: ''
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
            .select('id, full_name, email, phone, position_applied')
            .eq('id', interview.candidate_id)
            .maybeSingle();

          return {
            ...interview,
            candidates: candidate || {
              id: interview.candidate_id,
              full_name: 'Không tìm thấy',
              email: '',
              phone: '',
              position_applied: ''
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
            .select('id, full_name, email, phone, position_applied')
            .eq('id', interview.candidate_id)
            .maybeSingle();

          return {
            ...interview,
            candidates: candidate || {
              id: interview.candidate_id,
              full_name: 'Không tìm thấy',
              email: '',
              phone: '',
              position_applied: ''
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
            .select('id, full_name, email, phone, position_applied')
            .eq('id', interview.candidate_id)
            .maybeSingle();

          return {
            ...interview,
            candidates: candidate || {
              id: interview.candidate_id,
              full_name: 'Không tìm thấy',
              email: '',
              phone: '',
              position_applied: ''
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
            .select('id, full_name, email, phone, position_applied')
            .eq('id', interview.candidate_id)
            .maybeSingle();

          return {
            ...interview,
            candidates: candidate || {
              id: interview.candidate_id,
              full_name: 'Không tìm thấy',
              email: '',
              phone: '',
              position_applied: ''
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
            .select('id, full_name, email, phone, position_applied')
            .eq('id', interview.candidate_id)
            .maybeSingle();

          return {
            ...interview,
            candidates: candidate || {
              id: interview.candidate_id,
              full_name: 'Không tìm thấy',
              email: '',
              phone: '',
              position_applied: ''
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

  const formatInterviewTime = (date: string, time: string) => {
    const dateObj = new Date(`${date}T${time}`);
    return format(dateObj, "EEEE, dd/MM/yyyy 'lúc' HH:mm", { locale: vi });
  };

  const renderInterviewCard = (interview: InterviewSchedule, isPending: boolean = true) => {
    const candidate = interview.candidates;
    const statusConfig = STATUS_CONFIG[interview.status] || STATUS_CONFIG.scheduled;
    const roundLabel = ROUND_LABELS[interview.interview_round] || interview.interview_round;

    // Check if user is admin
    const isAdmin = profile?.role_code === 'super_admin' ||
                    profile?.role_code === 'hr_admin' ||
                    profile?.role_code === 'hr_staff';

    // Fallback candidate info if not found
    const candidateName = candidate?.full_name || 'Ứng viên không xác định';
    const candidateEmail = candidate?.email || 'Không có email';
    const candidatePhone = candidate?.phone || '';
    const candidatePosition = candidate?.position_applied || 'Chưa xác định vị trí';

    return (
      <Card key={interview.id} className="group bg-white border border-gray-200 rounded-lg overflow-hidden hover:border-gray-300 hover:shadow-lg transition-all duration-200">
        {/* Header with candidate name - prominent display */}
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 px-4 py-3 border-b">
          <div className="flex items-start justify-between">
            <div className="flex-1 min-w-0">
              <h3 className="text-lg font-semibold text-gray-900 truncate flex items-center gap-2">
                <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-white font-bold text-sm">
                    {candidateName.charAt(0).toUpperCase()}
                  </span>
                </div>
                {candidateName}
              </h3>
              <p className="text-sm text-gray-600 mt-1 font-medium">
                {candidatePosition}
              </p>
            </div>
            <div className="flex flex-col items-end gap-1">
              <Badge className={statusConfig.color}>
                {statusConfig.label}
              </Badge>
              <Badge variant="secondary" className="text-xs">
                {roundLabel}
              </Badge>
            </div>
          </div>
        </div>

        <CardContent className="p-4 space-y-4">
          {/* Interviewer Info (for admin view) */}
          {isAdmin && interview.interviewer_name && (
            <div className="flex items-center gap-2 p-2 bg-amber-50 rounded-md border border-amber-100">
              <Award className="h-4 w-4 text-amber-600 flex-shrink-0" />
              <div className="text-sm">
                <span className="font-medium text-amber-800">Người phỏng vấn:</span>
                <span className="text-amber-700 ml-1">{interview.interviewer_name}</span>
              </div>
            </div>
          )}

          {/* Candidate Contact Info */}
          <div className="space-y-2">
            <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Thông tin liên hệ
            </h4>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-sm text-gray-700">
                <Mail className="h-4 w-4 text-gray-400 flex-shrink-0" />
                <span className="truncate">{candidateEmail}</span>
              </div>
              {candidatePhone && (
                <div className="flex items-center gap-2 text-sm text-gray-700">
                  <Phone className="h-4 w-4 text-gray-400 flex-shrink-0" />
                  <span>{candidatePhone}</span>
                </div>
              )}
            </div>
          </div>

          {/* Interview Schedule */}
          <div className="space-y-2">
            <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Lịch phỏng vấn
            </h4>
            <div className="bg-gray-50 rounded-md p-3 space-y-2 border">
              <div className="flex items-center gap-2 text-sm font-medium text-gray-900">
                <Calendar className="h-4 w-4 text-blue-600 flex-shrink-0" />
                <span>{formatInterviewTime(interview.scheduled_date, interview.scheduled_time)}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Clock className="h-4 w-4 text-gray-400 flex-shrink-0" />
                <span>Thời lượng: {interview.duration_minutes} phút</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-600">
                {interview.location_type === 'google_meet' || interview.location_type === 'zoom' || interview.location_type === 'microsoft_teams' ? (
                  <Video className="h-4 w-4 text-purple-500 flex-shrink-0" />
                ) : (
                  <MapPin className="h-4 w-4 text-green-500 flex-shrink-0" />
                )}
                <span>{interview.location}</span>
              </div>
              {interview.meeting_link && (
                <a
                  href={interview.meeting_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800 hover:underline mt-1"
                >
                  <Video className="h-3 w-3" />
                  Tham gia cuộc họp
                </a>
              )}
            </div>
          </div>

          {interview.notes && (
            <div className="bg-yellow-50 p-2 rounded-md text-xs text-yellow-800 border border-yellow-100">
              <FileText className="h-3 w-3 inline mr-1" />
              <span className="font-medium">Ghi chú:</span> {interview.notes}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-2 pt-2">
            {isPending && candidate && (
              <Button
                size="sm"
                onClick={() => handleEvaluate(interview)}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
              >
                <Star className="h-4 w-4 mr-1.5" />
                Đánh giá ứng viên
              </Button>
            )}
            {candidate && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleViewHistory(interview)}
                className={isPending ? "flex-1" : "w-full"}
              >
                <History className="h-4 w-4 mr-1.5" />
                Xem lịch sử
              </Button>
            )}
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
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Award className="h-7 w-7 text-blue-600" />
            Phỏng vấn của tôi
          </h1>
          <p className="text-muted-foreground">
            Xin chào, {profile?.full_name || user?.email}
          </p>
        </div>
        <Button
          variant="outline"
          onClick={handleRefresh}
          disabled={refreshing}
        >
          {refreshing ? (
            <Loader2 className="h-4 w-4 animate-spin mr-2" />
          ) : (
            <RefreshCw className="h-4 w-4 mr-2" />
          )}
          Làm mới
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-blue-600 font-medium">Chờ phỏng vấn</p>
                <p className="text-3xl font-bold text-blue-700">{stats.pending}</p>
              </div>
              <AlertCircle className="h-10 w-10 text-blue-400" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-green-600 font-medium">Đã hoàn thành</p>
                <p className="text-3xl font-bold text-green-700">{stats.completed}</p>
              </div>
              <CheckCircle2 className="h-10 w-10 text-green-400" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-purple-600 font-medium">Tổng cộng</p>
                <p className="text-3xl font-bold text-purple-700">{stats.total}</p>
              </div>
              <Star className="h-10 w-10 text-purple-400" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="pending" className="space-y-4">
        <TabsList>
          <TabsTrigger value="pending" className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4" />
            Chờ đánh giá
            {stats.pending > 0 && (
              <Badge variant="destructive" className="ml-1 text-xs">
                {stats.pending}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="completed" className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            Đã hoàn thành
          </TabsTrigger>
        </TabsList>

        <TabsContent value="pending">
          {interviews.length === 0 ? (
            <Card className="p-8 text-center">
              <CheckCircle2 className="h-16 w-16 text-green-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">Không có phỏng vấn nào</h3>
              <p className="text-muted-foreground">
                Bạn không có lịch phỏng vấn nào sắp tới. Hãy kiểm tra lại sau!
              </p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {interviews.map((interview) => renderInterviewCard(interview, true))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="completed">
          {completedInterviews.length === 0 ? (
            <Card className="p-8 text-center">
              <History className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">Chưa có lịch sử</h3>
              <p className="text-muted-foreground">
                Bạn chưa hoàn thành phỏng vấn nào.
              </p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {completedInterviews.map((interview) => renderInterviewCard(interview, false))}
            </div>
          )}
        </TabsContent>
      </Tabs>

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
          position={selectedInterview.candidates.position_applied || ''}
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
