import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogFooter 
} from '@/components/ui/dialog';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  CheckCircle, 
  Clock, 
  Users, 
  Mail, 
  ArrowRight, 
  Calendar,
  User,
  Building
} from 'lucide-react';
import { toast } from 'sonner';

interface InterviewFlowData {
  application_id: string;
  candidate_id: string;
  candidate_name: string;
  candidate_email: string;
  position: string;
  department: string;
  current_round: number;
  total_rounds: number;
  flow_status: string;
  
  // Round details
  round1_interviewer: string;
  round1_status: string;
  round1_scheduled_date: string;
  
  round2_interviewer: string;
  round2_status: string;
  round2_scheduled_date: string;
  
  round3_interviewer: string;
  round3_status: string;
  round3_scheduled_date: string;
  
  current_interviewer: string;
  current_round_status: string;
  rounds_passed: number;
}

interface DepartmentInterviewer {
  id: string;
  department: string;
  round_number: number;
  interviewer_name: string;
  interviewer_title: string;
  interviewer_email: string;
}

const InterviewFlowManager: React.FC = () => {
  const [flows, setFlows] = useState<InterviewFlowData[]>([]);
  const [departmentInterviewers, setDepartmentInterviewers] = useState<DepartmentInterviewer[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedFlow, setSelectedFlow] = useState<InterviewFlowData | null>(null);
  const [advanceNotes, setAdvanceNotes] = useState('');
  const [nextInterviewer, setNextInterviewer] = useState('');

  useEffect(() => {
    fetchInterviewFlows();
    fetchDepartmentInterviewers();
  }, []);

  const fetchInterviewFlows = async () => {
    try {
      const { data, error } = await supabase
        .from('interview_flow_summary')
        .select('*')
        .order('flow_updated_at', { ascending: false });

      if (error) throw error;
      setFlows(data || []);
    } catch (error) {
      console.error('Error fetching interview flows:', error);
      toast.error('Không thể tải danh sách phỏng vấn');
    } finally {
      setLoading(false);
    }
  };

  const fetchDepartmentInterviewers = async () => {
    try {
      const { data, error } = await supabase
        .from('department_interviewers')
        .select('*')
        .eq('is_active', true)
        .order('department')
        .order('round_number');

      if (error) throw error;
      setDepartmentInterviewers(data || []);
    } catch (error) {
      console.error('Error fetching department interviewers:', error);
    }
  };

  const getInterviewerForRound = (department: string, round: number) => {
    return departmentInterviewers.find(
      i => i.department === department && i.round_number === round
    );
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'passed': return 'default';
      case 'scheduled': return 'secondary';
      case 'completed': return 'outline';
      case 'pending': return 'outline';
      case 'failed': return 'destructive';
      default: return 'secondary';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'passed': return <CheckCircle className="h-4 w-4" />;
      case 'scheduled': return <Calendar className="h-4 w-4" />;
      case 'completed': return <Clock className="h-4 w-4" />;
      default: return <Clock className="h-4 w-4" />;
    }
  };

  const handleAdvanceToNextRound = async (flow: InterviewFlowData) => {
    if (flow.current_round >= 3) {
      toast.error('Ứng viên đã ở vòng cuối cùng');
      return;
    }

    const nextRound = flow.current_round + 1;
    const suggestedInterviewer = getInterviewerForRound(flow.department, nextRound);
    
    setSelectedFlow(flow);
    setNextInterviewer(suggestedInterviewer?.interviewer_name || '');
    setAdvanceNotes('');
  };

  const confirmAdvanceToNextRound = async () => {
    if (!selectedFlow) return;

    try {
      // Gọi stored procedure để advance round
      const { data, error } = await supabase.rpc('advance_interview_to_next_round', {
        application_id_param: selectedFlow.application_id,
        current_round_notes: advanceNotes || null
      });

      if (error) throw error;

      if (data?.success) {
        toast.success(`✅ Đã chuyển sang vòng ${data.current_round}`);
        
        // Refresh data
        await fetchInterviewFlows();
        
        // Close dialog
        setSelectedFlow(null);
        setAdvanceNotes('');
        setNextInterviewer('');
      } else {
        toast.error(data?.message || 'Có lỗi xảy ra');
      }
    } catch (error) {
      console.error('Error advancing to next round:', error);
      toast.error('Không thể chuyển vòng phỏng vấn');
    }
  };

  const sendEmailForCurrentRound = async (flow: InterviewFlowData) => {
    try {
      // Reset email flags để trigger email mới
      const { error } = await supabase
        .from('applications')
        .update({
          email_sent: false,
          auto_processed: false,
          last_action_date: new Date().toISOString()
        })
        .eq('id', flow.application_id);

      if (error) throw error;

      toast.success('✅ Đã trigger gửi email cho vòng hiện tại');
    } catch (error) {
      console.error('Error triggering email:', error);
      toast.error('Không thể gửi email');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <Clock className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p>Đang tải dữ liệu phỏng vấn...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2">🎯 Quản lý Flow Phỏng vấn</h1>
        <p className="text-muted-foreground">
          Theo dõi và quản lý quy trình phỏng vấn nhiều vòng theo từng phòng ban
        </p>
      </div>

      {flows.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center p-8">
            <Users className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">Chưa có flow phỏng vấn nào</h3>
            <p className="text-muted-foreground text-center">
              Khi có ứng viên chuyển trạng thái sang "INTERVIEW", flow sẽ tự động xuất hiện ở đây.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6">
          {flows.map((flow) => (
            <Card key={flow.application_id} className="overflow-hidden">
              <CardHeader className="pb-4">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <CardTitle className="flex items-center gap-2">
                      <User className="h-5 w-5" />
                      {flow.candidate_name}
                    </CardTitle>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Building className="h-4 w-4" />
                        {flow.department}
                      </span>
                      <span>•</span>
                      <span>{flow.position}</span>
                      <span>•</span>
                      <span>{flow.candidate_email}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <Badge variant="outline">
                      Vòng {flow.current_round}/{flow.total_rounds}
                    </Badge>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-6">
                {/* Progress Bar */}
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${(flow.rounds_passed / flow.total_rounds) * 100}%` }}
                  />
                </div>

                {/* Rounds */}
                <div className="grid md:grid-cols-3 gap-4">
                  {/* Round 1 */}
                  <div className={`p-4 rounded-lg border ${flow.current_round === 1 ? 'border-blue-500 bg-blue-50' : flow.round1_status === 'PASSED' ? 'border-green-500 bg-green-50' : 'border-gray-200'}`}>
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-semibold">Vòng 1 - Sơ tuyển</h4>
                      <Badge variant={getStatusBadgeVariant(flow.round1_status)}>
                        {getStatusIcon(flow.round1_status)}
                        {flow.round1_status || 'Pending'}
                      </Badge>
                    </div>
                    <div className="space-y-1 text-sm text-muted-foreground">
                      <p><strong>Người PV:</strong> {flow.round1_interviewer || 'Chưa xác định'}</p>
                      {flow.round1_scheduled_date && (
                        <p><strong>Ngày PV:</strong> {new Date(flow.round1_scheduled_date).toLocaleDateString('vi-VN')}</p>
                      )}
                    </div>
                  </div>

                  {/* Round 2 */}
                  <div className={`p-4 rounded-lg border ${flow.current_round === 2 ? 'border-blue-500 bg-blue-50' : flow.round2_status === 'PASSED' ? 'border-green-500 bg-green-50' : 'border-gray-200'}`}>
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-semibold">Vòng 2 - Chuyên môn</h4>
                      <Badge variant={getStatusBadgeVariant(flow.round2_status)}>
                        {getStatusIcon(flow.round2_status)}
                        {flow.round2_status || 'Pending'}
                      </Badge>
                    </div>
                    <div className="space-y-1 text-sm text-muted-foreground">
                      <p><strong>Người PV:</strong> {flow.round2_interviewer || 'Chưa xác định'}</p>
                      {flow.round2_scheduled_date && (
                        <p><strong>Ngày PV:</strong> {new Date(flow.round2_scheduled_date).toLocaleDateString('vi-VN')}</p>
                      )}
                    </div>
                  </div>

                  {/* Round 3 */}
                  <div className={`p-4 rounded-lg border ${flow.current_round === 3 ? 'border-blue-500 bg-blue-50' : flow.round3_status === 'PASSED' ? 'border-green-500 bg-green-50' : 'border-gray-200'}`}>
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-semibold">Vòng 3 - Cuối cùng</h4>
                      <Badge variant={getStatusBadgeVariant(flow.round3_status)}>
                        {getStatusIcon(flow.round3_status)}
                        {flow.round3_status || 'Pending'}
                      </Badge>
                    </div>
                    <div className="space-y-1 text-sm text-muted-foreground">
                      <p><strong>Người PV:</strong> {flow.round3_interviewer || 'Chưa xác định'}</p>
                      {flow.round3_scheduled_date && (
                        <p><strong>Ngày PV:</strong> {new Date(flow.round3_scheduled_date).toLocaleDateString('vi-VN')}</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-3 pt-4 border-t">
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => sendEmailForCurrentRound(flow)}
                    className="flex items-center gap-2"
                  >
                    <Mail className="h-4 w-4" />
                    Gửi email vòng {flow.current_round}
                  </Button>

                  {flow.current_round < 3 && (
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button 
                          size="sm"
                          onClick={() => handleAdvanceToNextRound(flow)}
                          className="flex items-center gap-2"
                        >
                          <ArrowRight className="h-4 w-4" />
                          Chuyển vòng {flow.current_round + 1}
                        </Button>
                      </DialogTrigger>

                      <DialogContent className="sm:max-w-md">
                        <DialogHeader>
                          <DialogTitle>
                            Chuyển {flow.candidate_name} sang vòng {flow.current_round + 1}
                          </DialogTitle>
                        </DialogHeader>

                        <div className="space-y-4">
                          <div>
                            <label className="text-sm font-medium">Người phỏng vấn tiếp theo:</label>
                            <Select value={nextInterviewer} onValueChange={setNextInterviewer}>
                              <SelectTrigger>
                                <SelectValue placeholder="Chọn người phỏng vấn..." />
                              </SelectTrigger>
                              <SelectContent>
                                {departmentInterviewers
                                  .filter(i => i.department === flow.department && i.round_number === flow.current_round + 1)
                                  .map(interviewer => (
                                    <SelectItem key={interviewer.id} value={interviewer.interviewer_name}>
                                      {interviewer.interviewer_name} - {interviewer.interviewer_title}
                                    </SelectItem>
                                  ))
                                }
                              </SelectContent>
                            </Select>
                          </div>

                          <div>
                            <label className="text-sm font-medium">Ghi chú vòng {flow.current_round}:</label>
                            <Textarea
                              placeholder="Nhận xét về vòng phỏng vấn vừa qua..."
                              value={advanceNotes}
                              onChange={(e) => setAdvanceNotes(e.target.value)}
                              rows={3}
                            />
                          </div>
                        </div>

                        <DialogFooter>
                          <Button variant="outline" onClick={() => setSelectedFlow(null)}>
                            Hủy
                          </Button>
                          <Button onClick={confirmAdvanceToNextRound}>
                            Xác nhận chuyển vòng
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  )}

                  {flow.current_round === 3 && flow.round3_status === 'PASSED' && (
                    <Badge variant="default" className="bg-green-600">
                      ✅ Hoàn thành tất cả vòng
                    </Badge>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default InterviewFlowManager;