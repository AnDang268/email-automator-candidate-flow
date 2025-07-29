import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { format } from "date-fns";
import { CalendarIcon, Loader2, Send } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { CandidateWithApplication, ApplicationFormData } from "@/types/database";
import { CandidateService } from "@/services/candidateService";
import { supabase } from "@/integrations/supabase/client";

interface StatusUpdateDialogProps {
  candidate: CandidateWithApplication | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdate: () => void;
}

const statusOptions = [
  { value: 'PENDING', label: 'Chờ xử lý', color: 'secondary' },
  { value: 'INTERVIEW', label: 'Phỏng vấn', color: 'warning' },
  { value: 'ACCEPT', label: 'Chấp nhận', color: 'success' },
  { value: 'REJECT', label: 'Từ chối', color: 'destructive' }
];

export function StatusUpdateDialog({ candidate, open, onOpenChange, onUpdate }: StatusUpdateDialogProps) {
  const [status, setStatus] = useState<string>('');
  const [position, setPosition] = useState('');
  const [department, setDepartment] = useState('');
  const [interviewDate, setInterviewDate] = useState<Date>();
  const [interviewLocation, setInterviewLocation] = useState('');
  const [interviewer, setInterviewer] = useState('');
  const [salaryOffer, setSalaryOffer] = useState('');
  const [startDate, setStartDate] = useState<Date>();
  const [notes, setNotes] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [departments, setDepartments] = useState<{id: string, name: string, is_active: boolean, sort_order: number}[]>([]);
  const [interviewers, setInterviewers] = useState<{id: string, name: string, title: string, is_active: boolean, sort_order: number}[]>([]);
  const { toast } = useToast();

  // Debug state changes
  useEffect(() => {
    console.log('=== State changed ===');
    console.log('status:', status);
    console.log('position:', position);
    console.log('isLoading:', isLoading);
    console.log('Button should be disabled?', !status || !position || isLoading);
  }, [status, position, isLoading]);

  // Load candidate data when dialog opens
  useEffect(() => {
    if (open && candidate) {
      console.log('=== Loading candidate data via useEffect ===');
      console.log('candidate:', candidate);
      console.log('candidate.application:', candidate.application);
      
      const loadedStatus = candidate.application?.status || 'PENDING';
      // If no application exists, start with empty position for user to fill
      const loadedPosition = candidate.application?.position || '';
      
      console.log('Setting status to:', loadedStatus);
      console.log('Setting position to:', loadedPosition);
      console.log('Has application?', !!candidate.application);
      
      setStatus(loadedStatus);
      setPosition(loadedPosition);
      setDepartment(candidate.application?.department || '');
      setNotes(candidate.application?.notes || '');
      
      // Load interview data if exists
      if (candidate.application?.interview_date) {
        setInterviewDate(new Date(candidate.application.interview_date));
      } else {
        setInterviewDate(undefined);
      }
      setInterviewLocation(candidate.application?.interview_location || '');
      setInterviewer(candidate.application?.interviewer || '');
      
      // Load salary offer if exists
      if (candidate.application?.salary_offer) {
        setSalaryOffer(candidate.application.salary_offer.toString());
      } else {
        setSalaryOffer('');
      }
      
      console.log('=== After setting state via useEffect ===');
      console.log('status state should be:', loadedStatus);
      console.log('position state should be:', loadedPosition);
      console.log('This is a', candidate.application ? 'status update' : 'new application creation');
    }
  }, [open, candidate]);

  // Fetch departments and interviewers
  useEffect(() => {
    const fetchData = async () => {
      try {
        console.log('Fetching departments and interviewers...');
        const [deptResult, interviewersResult] = await Promise.all([
          supabase.from('departments').select('*').eq('is_active', true).order('sort_order'),
          supabase.from('interviewers').select('*').eq('is_active', true).order('sort_order')
        ]);
        
        console.log('Departments result:', deptResult);
        console.log('Interviewers result:', interviewersResult);
        
        if (deptResult.data) {
          console.log('Setting departments:', deptResult.data);
          setDepartments(deptResult.data);
        }
        if (interviewersResult.data) {
          console.log('Setting interviewers:', interviewersResult.data);
          setInterviewers(interviewersResult.data);
        }
      } catch (error) {
        console.error('Error fetching dropdown data:', error);
      }
    };

    if (open) {
      fetchData();
    }
  }, [open]);

  const resetForm = () => {
    setStatus(candidate?.application?.status || 'PENDING');
    setPosition(candidate?.application?.position || '');
    setDepartment(candidate?.application?.department || '');
    setInterviewDate(candidate?.application?.interview_date ? new Date(candidate.application.interview_date) : undefined);
    setInterviewLocation(candidate?.application?.interview_location || '');
    setInterviewer(candidate?.application?.interviewer || '');
    setSalaryOffer(candidate?.application?.salary_offer?.toString() || '');
    setStartDate(undefined);
    setNotes(candidate?.application?.notes || '');
  };

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      resetForm();
    } else if (candidate) {
      // Load full existing data when opening for edit
      console.log('=== Loading existing candidate data ===');
      console.log('candidate:', candidate);
      console.log('candidate.application:', candidate.application);
      
      const loadedStatus = candidate.application?.status || 'PENDING';
      const loadedPosition = candidate.application?.position || '';
      
      console.log('Setting status to:', loadedStatus);
      console.log('Setting position to:', loadedPosition);
      
      setStatus(loadedStatus);
      setPosition(loadedPosition);
      setDepartment(candidate.application?.department || '');
      setNotes(candidate.application?.notes || '');
      
      // Load interview data if exists
      if (candidate.application?.interview_date) {
        setInterviewDate(new Date(candidate.application.interview_date));
      }
      setInterviewLocation(candidate.application?.interview_location || '');
      setInterviewer(candidate.application?.interviewer || '');
      
      // Load salary offer if exists
      if (candidate.application?.salary_offer) {
        setSalaryOffer(candidate.application.salary_offer.toString());
      }
      
      console.log('=== After setting state ===');
      console.log('status state should be:', loadedStatus);
      console.log('position state should be:', loadedPosition);
    }
    onOpenChange(newOpen);
  };

  const handleSubmit = async () => {
    console.log('=== handleSubmit called ===');
    console.log('candidate:', candidate);
    console.log('status:', status);
    console.log('position:', position);
    console.log('department:', department);
    
    if (!candidate || !status || !position) {
      console.log('Validation failed:', { candidate: !!candidate, status: !!status, position: !!position });
      return;
    }

    setIsLoading(true);
    try {
      console.log('=== About to call CandidateService.updateApplicationStatus ===');
      
      const applicationData: ApplicationFormData = {
        status: status as 'PENDING' | 'INTERVIEW' | 'ACCEPT' | 'REJECT',
        position,
        department,
        notes,
        ...(status === 'INTERVIEW' && {
          interview_date: interviewDate?.toISOString(),
          interview_location: interviewLocation,
          interviewer: interviewer
        }),
        ...(status === 'ACCEPT' && {
          salary_offer: salaryOffer ? parseFloat(salaryOffer) : undefined
        })
      };

      console.log('Application data to send:', applicationData);
      
      const result = await CandidateService.updateApplicationStatus(candidate.id, applicationData);
      console.log('CandidateService.updateApplicationStatus result:', result);
      
      toast({
        title: "Cập nhật thành công",
        description: `Trạng thái của ${candidate.full_name} đã được cập nhật và email tự động sẽ được gửi.`,
      });
      
      onUpdate();
      handleOpenChange(false);
    } catch (error) {
      console.error('=== DETAILED ERROR in handleSubmit ===');
      console.error('Error object:', error);
      console.error('Error message:', error?.message);
      console.error('Error stack:', error?.stack);
      console.error('Error details:', error?.details);
      console.error('Error hint:', error?.hint);
      console.error('Error code:', error?.code);
      
      // More detailed error handling with better type checking
      let errorMessage = 'Không thể cập nhật trạng thái. Vui lòng thử lại.';
      
      const errorObj = error as any;
      const message = errorObj?.message || '';
      
      if (message.includes('RLS') || message.includes('permission') || message.includes('policy')) {
        errorMessage = 'Lỗi quyền truy cập. Vui lòng đăng nhập lại hoặc liên hệ quản trị viên.';
      } else if (message.includes('Network') || message.includes('network') || message.includes('connection')) {
        errorMessage = 'Lỗi kết nối mạng. Kiểm tra internet và thử lại.';
      } else if (message.includes('duplicate') || message.includes('unique') || message.includes('already exists')) {
        errorMessage = 'Thông tin trùng lặp. Vui lòng kiểm tra lại dữ liệu.';
      } else if (message.includes('validation') || message.includes('invalid')) {
        errorMessage = 'Dữ liệu không hợp lệ. Vui lòng kiểm tra lại các trường bắt buộc.';
      } else if (message.includes('timeout')) {
        errorMessage = 'Yêu cầu quá thời gian. Vui lòng thử lại.';
      } else if (message) {
        errorMessage = `Chi tiết lỗi: ${message}`;
      }

      toast({
        title: "Lỗi cập nhật",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (!candidate) return null;

  const selectedStatus = statusOptions.find(opt => opt.value === status);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <span>Cập nhật trạng thái ứng viên</span>
            <Badge variant="outline">{candidate.full_name}</Badge>
          </DialogTitle>
          <DialogDescription>
            Thay đổi trạng thái sẽ tự động kích hoạt workflow gửi email cho ứng viên.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="position">Vị trí ứng tuyển *</Label>
              <Input
                id="position"
                value={position}
                onChange={(e) => setPosition(e.target.value)}
                placeholder="Full-stack Developer"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="department">Phòng ban</Label>
              <Select value={department} onValueChange={setDepartment}>
                <SelectTrigger>
                  <SelectValue placeholder="Chọn phòng ban" />
                </SelectTrigger>
                <SelectContent className="bg-background border shadow-md z-50">
                  {departments.map((dept) => (
                    <SelectItem key={dept.id} value={dept.name}>
                      {dept.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="status">Trạng thái mới *</Label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger>
                <SelectValue placeholder="Chọn trạng thái" />
              </SelectTrigger>
              <SelectContent className="bg-background border shadow-md z-50">
                {statusOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    <div className="flex items-center space-x-2">
                      <Badge variant={option.color as "default" | "secondary" | "destructive" | "outline"} className="text-xs">
                        {option.label}
                      </Badge>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {status === 'INTERVIEW' && (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label>Ngày phỏng vấn</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "justify-start text-left font-normal",
                          !interviewDate && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {interviewDate ? format(interviewDate, "dd/MM/yyyy") : "Chọn ngày"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar
                        mode="single"
                        selected={interviewDate}
                        onSelect={setInterviewDate}
                        initialFocus
                        className="pointer-events-auto"
                      />
                    </PopoverContent>
                  </Popover>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="interviewer">Người phỏng vấn</Label>
                  <Select value={interviewer} onValueChange={setInterviewer}>
                    <SelectTrigger>
                      <SelectValue placeholder="Chọn người phỏng vấn" />
                    </SelectTrigger>
                    <SelectContent className="bg-background border shadow-md z-50">
                      {interviewers.map((person) => (
                        <SelectItem key={person.id} value={person.name}>
                          {person.name} - {person.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="interview-location">Địa điểm phỏng vấn</Label>
                <Input
                  id="interview-location"
                  value={interviewLocation}
                  onChange={(e) => setInterviewLocation(e.target.value)}
                  placeholder="66 An Dương Vương, P. An Lạc, TP. HCM"
                />
              </div>
            </>
          )}

          {status === 'ACCEPT' && (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="salary">Mức lương (VNĐ/tháng)</Label>
                  <Input
                    id="salary"
                    type="number"
                    value={salaryOffer}
                    onChange={(e) => setSalaryOffer(e.target.value)}
                    placeholder="15000000"
                  />
                </div>
                <div className="grid gap-2">
                  <Label>Ngày bắt đầu làm việc</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "justify-start text-left font-normal",
                          !startDate && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {startDate ? format(startDate, "dd/MM/yyyy") : "Chọn ngày"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar
                        mode="single"
                        selected={startDate}
                        onSelect={setStartDate}
                        initialFocus
                        className="pointer-events-auto"
                      />
                    </PopoverContent>
                  </Popover>
                </div>
              </div>
            </>
          )}

          <div className="grid gap-2">
            <Label htmlFor="notes">Ghi chú</Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Thêm ghi chú nếu cần..."
              className="min-h-[80px]"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => handleOpenChange(false)}>
            Hủy
          </Button>
          <Button 
            onClick={() => {
              console.log('Button clicked! State values:', { status, position, isLoading });
              console.log('Button disabled?', !status || !position || isLoading);
              handleSubmit();
            }} 
            disabled={!status || !position || isLoading}
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Đang xử lý...
              </>
            ) : (
              <>
                <Send className="mr-2 h-4 w-4" />
                Cập nhật & Gửi Email
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
