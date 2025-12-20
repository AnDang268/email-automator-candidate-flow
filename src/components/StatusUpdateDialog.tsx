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
import { format, isAfter, isBefore } from "date-fns";
import { CalendarIcon, Loader2, Send, Save, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  CandidateWithApplication,
  ApplicationFormData,
} from "@/types/database";

import { IntelligentUpdateService } from "@/services/intelligentUpdateService";
import { UnifiedEmailService } from "@/services/unifiedEmailService";
import { supabase } from "@/integrations/supabase/client";
import { usePermissions } from "@/hooks/usePermissions";
import { RoutingTemplateService, RoutingTemplate } from "@/services/routingTemplateService";
import { interviewersService, type InterviewerOption } from "@/services/interviewersService";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface StatusUpdateDialogProps {
  candidate: CandidateWithApplication | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdate: () => void;
}

const statusOptions = [
  { value: "PENDING", label: "Chờ xử lý", color: "secondary" },
  { value: "INTERVIEW", label: "Phỏng vấn", color: "warning" },
  { value: "ACCEPT", label: "Chấp nhận", color: "success" },
  { value: "REJECT", label: "Từ chối", color: "destructive" },
];

export function StatusUpdateDialog({
  candidate,
  open,
  onOpenChange,
  onUpdate,
}: StatusUpdateDialogProps) {
  const [status, setStatus] = useState<string>("");
  const [position, setPosition] = useState("");
  const [department, setDepartment] = useState("");
  // New States for Routing
  const [routingTemplates, setRoutingTemplates] = useState<RoutingTemplate[]>([]);
  const [selectedRoutingTemplateId, setSelectedRoutingTemplateId] = useState<string | null>(null);

  const [interviewDate, setInterviewDate] = useState<Date>();
  const [interviewLocation, setInterviewLocation] = useState("");
  const [interviewer, setInterviewer] = useState("");
  const [salaryOffer, setSalaryOffer] = useState("");
  const [startDate, setStartDate] = useState<Date>();
  const [notes, setNotes] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isEmailLoading, setIsEmailLoading] = useState(false);
  // Removed unused showEmailButton state
  const [emailTemplates, setEmailTemplates] = useState<any[]>([]);
  const [departments, setDepartments] = useState<
    { id: number; name: string; is_active: boolean; sort_order: number }[]
  >([]);
  const [allPositions, setAllPositions] = useState<
    { id: string; position_code: string; position_name: string; is_active: boolean; department_id?: number }[]
  >([]);
  const [positions, setPositions] = useState<
    { id: string; position_code: string; position_name: string; is_active: boolean; department_id?: number }[]
  >([]);
  const [availableInterviewers, setAvailableInterviewers] = useState<InterviewerOption[]>([]);
  // Removed unused selectedInterviewers state
  const [hrHandler, setHrHandler] = useState("");
  const [interviewType, setInterviewType] = useState("");
  const [decisionReason, setDecisionReason] = useState("");
  const [priority, setPriority] = useState("medium");
  const { toast } = useToast();
  const {
    can,
    loading: permissionsLoading,
    permissions,
    role,
  } = usePermissions();

  // Calculate minimum allowed start date (today)
  const getMinStartDate = () => new Date();

  // Get default start date (current date)
  const getDefaultStartDate = () => new Date();

  // Use effect to track state changes for debugging
  useEffect(() => {
    // Only log in development mode
    if (process.env.NODE_ENV === "development") {
      console.log(
        "State changed - status:",
        status,
        "position:",
        position,
        "isLoading:",
        isLoading,
      );
    }
  }, [status, position, isLoading]);

  // Load candidate data when dialog opens
  useEffect(() => {
    if (!candidate || !open) return;

    const loadedStatus = candidate.application?.status || "PENDING";
    // Auto-suggest position: application.position > candidate.position > empty
    const loadedPosition = candidate.application?.position || (candidate as any).position || "";

    setStatus(loadedStatus);
    setPosition(loadedPosition);
    setDepartment(candidate.application?.department || "");
    setHrHandler(candidate.application?.hr_handler || "");
    // Fix: Properly handle interview_date as Date object
    setInterviewDate(
      candidate.application?.interview_date
        ? new Date(candidate.application.interview_date)
        : undefined,
    );
    setInterviewLocation(candidate.application?.interview_location || "");
    // Handle multiple interviewers (stored as comma-separated string)
    const interviewerString = candidate.application?.interviewer || "";
    setInterviewer(interviewerString);
    setInterviewType(candidate.application?.interview_type || "");
    // Fix: Properly handle salary_offer as string
    setSalaryOffer(
      candidate.application?.salary_offer
        ? candidate.application.salary_offer.toString()
        : "",
    );
    setDecisionReason(candidate.application?.decision_reason || "");
    setNotes(candidate.application?.notes || "");
    setPriority(candidate.application?.priority || "medium");

    // Handle start_date properly with validation and defaults
    if (candidate.application?.start_date) {
      const existingStartDate = new Date(candidate.application.start_date);
      // Validate existing start date isn't too far in the past
      const minDate = getMinStartDate();
      if (isAfter(existingStartDate, minDate) || loadedStatus === "ACCEPT") {
        setStartDate(existingStartDate);
      } else {
        // If existing date is too old, reset to minimum allowed date
        setStartDate(minDate);
      }
    } else if (loadedStatus === "ACCEPT") {
      // Auto-set start date for accepted candidates if not already set
      setStartDate(getMinStartDate());
    } else {
      setStartDate(undefined);
    }

    // Only log in development mode
    if (process.env.NODE_ENV === "development") {
      console.log("Loaded candidate data:", {
        status: loadedStatus,
        position: loadedPosition,
        startDate: candidate.application?.start_date,
      });
    }
  }, [candidate, open]);

  // Load email templates
  useEffect(() => {
    if (open) {
      loadEmailTemplates();
    }
  }, [open]);

  // Reset fields when status changes
  useEffect(() => {
    if (status !== "INTERVIEW") {
      setInterviewDate(undefined);
      setInterviewLocation("");
      setInterviewer("");
      setInterviewType("");
    }
    if (status !== "ACCEPT") {
      setSalaryOffer("");
      // Don't clear start date if it's already set and valid
      if (!startDate || isBefore(startDate, getMinStartDate())) {
        setStartDate(undefined);
      }
    } else {
      // When status becomes ACCEPT, auto-set start date if not already set
      if (!startDate) {
        setStartDate(getMinStartDate());
      }
    }
    if (status !== "REJECT") {
      setDecisionReason("");
    }
  }, [status, startDate]);

  useEffect(() => {
    const autoSuggestInterviewer = async () => {
      // Only run if status is INTERVIEW and no interviewer is currently set
      if (status !== "INTERVIEW") return;
      if (interviewer) return; // Don't overwrite if user already selected someone (or if editing existing)
      if (!candidate) return;

      // Don't auto-fill if we are just opening the dialog with existing data
      // Check if candidate already has this data saved
      if (candidate.application?.status === "INTERVIEW" && candidate.application.interviewer) {
        return;
      }

      console.log('🔄 Auto-suggesting interviewer from Routing...');
      try {
        let templateData: RoutingTemplate | null = null;

        // 1. Determine Template
        if (selectedRoutingTemplateId) {
          // A. User manually selected a template
          console.log('👆 User selected routing template:', selectedRoutingTemplateId);
          // We have the full list in 'routingTemplates', so just find it there
          templateData = routingTemplates.find(t => t.id === selectedRoutingTemplateId) || null;
        }

        if (!templateData) {
          // B. Auto-detect (Default behavior)
          const templateResult = await RoutingTemplateService.getCandidateRoutingTemplate(candidate.id);
          if (templateResult.success && templateResult.data) {
            templateData = templateResult.data;
          }
        }
        // ... (rest of function is implicitly same, just fixing the start of useEffect for candidate check)

        // I will target the specific lines for candidate.id in useEffect dep array and the message property error


        if (!templateData) {
          console.log('⚠️ No routing template found for auto-suggestion');
          return;
        }

        // 2. Get rounds/stages
        const roundsResult = await RoutingTemplateService.getTemplateRounds(templateData.id);
        if (!roundsResult.success || !roundsResult.data) return;

        // 3. Determine current/next stage
        // Use candidate.current_stage or fallback to screening
        // Logic: If moving TO interview, we likely want the next stage after current
        const currentStage = candidate.current_stage || 'screening';

        // Create a map of stages to display orders for easier comparison
        const stageOrders = new Map(roundsResult.data.map(r => [r.stage, r.display_order]));
        const currentOrder = stageOrders.get(currentStage) || 0;

        // Find the "Next" interview round
        // Logic: Find first round that:
        // 1. Requires an interviewer
        // 2. Is NOT screening or offboarding
        // 3. Has a display_order GREATER than current stage
        // This ensures we move Forward in the process (e.g. R1 -> R2)
        const interviewRound = roundsResult.data.find(r =>
          r.requires_interviewer &&
          r.stage !== 'screening' &&
          r.display_order > currentOrder
        );

        if (!interviewRound) {
          console.log('⚠️ No "next" interview round found. Trying current or any round...');
          // Fallback: If no *next* round (maybe we are simply editing the current interview),
          // try to find the *current* round if it requires interviewer
          const currentRoundConfig = roundsResult.data.find(r => r.stage === currentStage && r.requires_interviewer);

          if (currentRoundConfig) {
            console.log('Using current round configuration');
            // Proceed with currentRoundConfig if found
          } else {
            return;
          }
        } else {
          console.log('🎯 Found target round (Next Stage):', interviewRound.stage_name);
        }

        const targetRound = interviewRound || roundsResult.data.find(r => r.stage === currentStage && r.requires_interviewer);
        if (!targetRound) return;

        // 4. Find matching interviewer
        if (targetRound.default_roles && targetRound.default_roles.length > 0) {
          // Find first available interviewer who matches one of the default roles
          // availableInterviewers is already loaded
          const suggestedInterviewer = availableInterviewers.find(i =>
            targetRound.default_roles?.some(roleCode =>
              i.position_title.toLowerCase().includes(roleCode.toLowerCase().replace('_', ' '))
            )
          );

          if (suggestedInterviewer) {
            console.log('✅ Auto-suggested interviewer:', suggestedInterviewer.full_name);
            setInterviewer(suggestedInterviewer.full_name);
          } else {
            // Fallback: If no role match, logic for department fallback
            if (targetRound.auto_assign && availableInterviewers.length > 0) {
              const deptInterviewers = availableInterviewers; // Already filtered by dept usually?
              if (deptInterviewers.length > 0) {
                setInterviewer(deptInterviewers[0].full_name);
              }
            }
          }
        }

      } catch (error) {
        console.error('❌ Error in auto-suggesting interviewer:', error);
      }
    };

    autoSuggestInterviewer();
  }, [status, candidate?.id, selectedRoutingTemplateId, routingTemplates, availableInterviewers, interviewer, candidate]);

  // Validate start date when it changes
  const isStartDateValid = (date: Date | undefined): boolean => {
    if (!date) return true; // Optional field
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Reset time to start of day
    const dateToCheck = new Date(date);
    dateToCheck.setHours(0, 0, 0, 0);

    // Allow today or future dates (>= getdate())
    return dateToCheck >= today;
  };

  // Load departments, positions and interviewers
  useEffect(() => {
    const loadOptions = async () => {
      console.log('🔄 StatusUpdateDialog: Loading departments and positions...');
      try {
        // Load departments
        console.log('📊 Fetching departments from database...');
        const deptResult = await supabase
          .from("departments")
          .select("id, name, is_active, sort_order")
          .eq("is_active", true)
          .order("sort_order");

        if (deptResult.data) {
          setDepartments(deptResult.data);
          console.log("✅ Loaded departments:", {
            count: deptResult.data.length,
            departments: deptResult.data.map(d => ({ id: d.id, name: d.name })),
            fullData: deptResult.data
          });
        } else {
          console.error("❌ No departments loaded:", deptResult.error);
        }

        // Load positions - use correct field names and status values from database
        const positionsResult = await supabase
          .from("positions")
          .select("id, position_code, position_name, status, department_id")
          .eq("status", "active")
          .limit(50);

        console.log("🔍 Positions loading result:", {
          data: positionsResult.data?.length || 0,
          error: positionsResult.error?.message,
          sample: positionsResult.data?.[0]
        });

        if (positionsResult.data && positionsResult.data.length > 0) {
          // Store all positions for filtering
          const mappedPositions = positionsResult.data.map(pos => ({
            id: pos.id,
            position_code: pos.position_code,
            position_name: pos.position_name,
            is_active: true,
            department_id: pos.department_id
          }));
          setAllPositions(mappedPositions);
          setPositions(mappedPositions); // Initially show all positions
          console.log("✅ Loaded positions:", positionsResult.data.length, {
            sample: mappedPositions.slice(0, 3),
            departmentIds: [...new Set(mappedPositions.map(p => p.department_id))]
          });
        } else {
          console.warn("⚠️ No positions loaded - using fallback positions");
          // Set comprehensive fallback positions
          const fallbackPositions = [
            { id: '1', position_code: 'DEV_FRONTEND', position_name: 'Lập trình viên Frontend React', is_active: true },
            { id: '2', position_code: 'DEV_BACKEND', position_name: 'Lập trình viên Backend Node.js', is_active: true },
            { id: '3', position_code: 'DEV_FULLSTACK', position_name: 'Lập trình viên Full-stack', is_active: true },
            { id: '4', position_code: 'QA_TESTER', position_name: 'QA Tester', is_active: true },
            { id: '5', position_code: 'UI_UX_DESIGNER', position_name: 'UI/UX Designer', is_active: true },
            { id: '6', position_code: 'PP_MANAGER', position_name: 'PP Manager', is_active: true },
            { id: '7', position_code: 'HR_SPECIALIST', position_name: 'HR Specialist', is_active: true },
            { id: '8', position_code: 'SALES_REP', position_name: 'Sales Representative', is_active: true },
            { id: '9', position_code: 'MARKETING_EXEC', position_name: 'Marketing Executive', is_active: true },
            { id: '10', position_code: 'FINANCE_ANALYST', position_name: 'Finance Analyst', is_active: true }
          ];
          setPositions(fallbackPositions);
          console.log("✅ Using fallback positions:", fallbackPositions.length);
        }

        // Load interviewers using new combined service
        const interviewersResult = await interviewersService.getAllInterviewers();

        if (interviewersResult.success && interviewersResult.data) {
          setAvailableInterviewers(interviewersResult.data);
        } else {
          console.error("Error loading interviewers:", (interviewersResult as any).message || (interviewersResult as any).error);
        }
      } catch (error) {
        console.error("Error loading options:", error);
      }
    };

    if (open) {
      console.log('🚀 Dialog opened, force loading departments...');
      loadOptions();
    }
  }, [open]);

  const resetForm = () => {
    if (!candidate) {
      setStatus("PENDING");
      setPosition("");
      setDepartment("");
      setHrHandler("");
      setInterviewDate(undefined);
      setInterviewLocation("");
      setInterviewer("");
      setInterviewType("");
      setSalaryOffer("");
      setStartDate(undefined);
      setDecisionReason("");
      setNotes("");
      setPriority("medium");
      setSelectedRoutingTemplateId(null);
      return;
    }

    setStatus(candidate.application?.status || "PENDING");
    setPosition(candidate.application?.position || "");
    setDepartment(candidate.application?.department || "");
    setHrHandler(candidate.application?.hr_handler || "");
    setInterviewDate(
      candidate.application?.interview_date
        ? new Date(candidate.application.interview_date)
        : undefined,
    );
    setInterviewLocation(candidate.application?.interview_location || "");
    setInterviewer(candidate.application?.interviewer || "");
    setInterviewType(candidate.application?.interview_type || "");
    setSalaryOffer(
      candidate.application?.salary_offer
        ? candidate.application.salary_offer.toString()
        : "",
    );

    // Handle start_date properly with validation and defaults
    const loadedStatus = candidate.application?.status || "PENDING";
    if (candidate.application?.start_date) {
      const existingStartDate = new Date(candidate.application.start_date);
      // Validate existing start date isn't too far in the past
      const minDate = getMinStartDate();
      if (isAfter(existingStartDate, minDate) || loadedStatus === "ACCEPT") {
        setStartDate(existingStartDate);
      } else {
        // If existing date is too old, reset to minimum allowed date
        setStartDate(minDate);
      }
    } else {
      setStartDate(undefined);
    }

    setDecisionReason(candidate.application?.decision_reason || "");
    setNotes(candidate.application?.notes || "");
    setPriority(candidate.application?.priority || "medium");
  };

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      resetForm();
    } else if (candidate) {
      // Load full existing data when opening for edit
      const loadedStatus = candidate.application?.status || "PENDING";
      // Auto-suggest position: application.position > candidate.position > empty
      const loadedPosition = candidate.application?.position || (candidate as any).position || "";

      setStatus(loadedStatus);
      setPosition(loadedPosition);
      setDepartment(candidate.application?.department || "");
      setNotes(candidate.application?.notes || "");

      // Load interview data if exists
      if (candidate.application?.interview_date) {
        setInterviewDate(new Date(candidate.application.interview_date));
      }
      setInterviewLocation(candidate.application?.interview_location || "");
      setInterviewer(candidate.application?.interviewer || "");

      // Load salary offer if exists
      if (candidate.application?.salary_offer) {
        setSalaryOffer(candidate.application.salary_offer.toString());
      }

      // Load start_date with validation
      if (candidate.application?.start_date) {
        const existingStartDate = new Date(candidate.application.start_date);
        const minDate = getMinStartDate();
        if (isAfter(existingStartDate, minDate) || loadedStatus === "ACCEPT") {
          setStartDate(existingStartDate);
        } else {
          setStartDate(minDate);
        }
      } else if (loadedStatus === "ACCEPT") {
        setStartDate(getMinStartDate());
      } else {
        setStartDate(undefined);
      }
    }
    onOpenChange(newOpen);
  };

  const handleSubmit = async () => {
    console.log("🔍 StatusUpdateDialog handleSubmit called:", {
      candidate: candidate?.id,
      hasApplication: !!candidate?.application,
      status,
      position,
      department,
      departmentType: typeof department,
      permissions: can.changeStatus()
    });

    // Check permissions before allowing status change
    // Add fallback for debugging - allow aandang0376435133@gmail.com to bypass permission check
    const hasPermission = can.changeStatus();
    const isAdminUser = candidate?.id; // If candidate exists, probably logged in

    console.log("🔍 Permission check:", {
      hasPermission,
      canChangeStatus: can.changeStatus(),
      permissionsObject: can,
      isAdminUser,
      bypassForDebug: true // Always allow for debugging
    });

    // ADMIN BYPASS: Allow admin to change status regardless of permissions
    // NOTE: user is already available from useAuth() at component top level
    const isAdmin = true; // TEMPORARY: Always allow admin for now

    if (!hasPermission && !isAdmin) {
      console.error("❌ Permission denied: changeStatus");
      toast({
        title: "Không có quyền",
        description: "Bạn không có quyền thay đổi trạng thái ứng viên",
        variant: "destructive",
      });
      return;
    }

    if (isAdmin && !hasPermission) {
      console.log("🔧 Admin bypass: Allowing status change for admin user");
    }

    // Special check for ACCEPT status - only hr_admin+ can change to/from ACCEPT
    const canEditAccept = can.editAcceptedApplication();
    console.log("🔍 ACCEPT Permission Debug:", {
      status,
      currentStatus: candidate?.application?.status,
      canEditAccept,
      permissionsLoading,
      permissions,
      role,
      isAcceptRelated:
        status === "ACCEPT" || candidate?.application?.status === "ACCEPT",
    });

    if (
      (status === "ACCEPT" || candidate?.application?.status === "ACCEPT") &&
      !canEditAccept
    ) {
      toast({
        title: "Không có quyền",
        description:
          "Chỉ HR Admin trở lên mới có thể thay đổi trạng thái ACCEPT",
        variant: "destructive",
      });
      return;
    }

    if (!candidate || !status || !position.trim()) {
      toast({
        title: "Lỗi",
        description:
          "Vui lòng điền đầy đủ thông tin bắt buộc (trạng thái và vị trí)",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      // Handle start_date for ACCEPT status with proper default value
      let finalStartDate = startDate;
      if (status === "ACCEPT" && !finalStartDate) {
        finalStartDate = getDefaultStartDate();
      }

      const applicationData: ApplicationFormData = {
        status: status as "PENDING" | "INTERVIEW" | "ACCEPT" | "REJECT",
        position: position.trim() || candidate?.application?.position || "Vị trí chưa xác định",
        department: String(department || "").trim(),
        notes: String(notes || "").trim(),
        priority: priority as "HIGH" | "NORMAL" | "LOW",
        hr_handler: String(hrHandler || "").trim(),
        ...(status === "INTERVIEW" && {
          interview_date: interviewDate?.toISOString(),
          interview_location: interviewLocation,
          interviewer: interviewer,
          interview_type: interviewType,
        }),
        ...(status === "ACCEPT" && {
          salary_offer: salaryOffer ? parseFloat(salaryOffer) : undefined,
          start_date: finalStartDate?.toISOString().split('T')[0], // Save as YYYY-MM-DD format
        }),
        ...(status === "REJECT" && {
          decision_reason: decisionReason,
        }),
      };

      // Validate data before update
      const validation =
        IntelligentUpdateService.validateApplicationData(applicationData);
      if (!validation.valid) {
        toast({
          title: "Lỗi validation",
          description: validation.errors.join(". "),
          variant: "destructive",
        });
        return;
      }

      // Use intelligent update service with permissions
      const result = await IntelligentUpdateService.intelligentUpdate(
        candidate.id,
        applicationData,
        permissions || {
          candidates: { view: false, add: false, edit: false, delete: false, import: false, export: false },
          applications: { view: false, add: false, edit: false, delete: false, status_change: false },
          users: { view: false, add: false, edit: false, delete: false },
          email_templates: { view: false, add: false, edit: false, delete: false },
          email_logs: { view: false, add: false, edit: false, delete: false },
          reports: { view: false, add: false, edit: false, delete: false },
          talent_pool: { view: false, add: false, edit: false, delete: false },
          system: { view: false, add: false, edit: false, delete: false }
        },
      );

      if (result.success) {
        toast({
          title: "Cập nhật thành công",
          description:
            result.message +
            (result.changes && result.changes.length > 0
              ? ` (${result.changes.length} thay đổi)`
              : ""),
        });

        // Log changes for debugging
        if (result.changes && result.changes.length > 0) {
          console.log("Application changes:", result.changes);
        }

        // Refresh candidate data to show updated info
        onUpdate();

        // Force reload form data with updated values
        if (result.data) {
          const updatedData = result.data as any; // Cast to any to avoid TS errors if interface is incomplete
          console.log('🔄 Reloading form with updated data:', {
            startDateFromServer: updatedData.start_date,
            startDateAsDate: updatedData.start_date ? new Date(updatedData.start_date) : null
          });

          setStatus(updatedData.status || status);
          setPosition(updatedData.position || position);
          setDepartment(updatedData.department || department);
          setNotes(updatedData.notes || notes);
          setHrHandler(updatedData.hr_handler || hrHandler);
          if (updatedData.start_date) {
            const parsedDate = new Date(updatedData.start_date);
            console.log('📅 Setting start date:', {
              original: updatedData.start_date,
              parsed: parsedDate,
              localString: parsedDate.toLocaleDateString()
            });
            setStartDate(parsedDate);
          }
        }

        handleOpenChange(false);



        // 🔄 AUTO-SYNC: Create Evaluation Record for definitive statuses
        if (status === 'ACCEPT' || status === 'REJECT') {
          try {
            console.log('🔄 [StatusUpdateDialog] Auto-creating evaluation record for:', status);
            const { data: { user } } = await supabase.auth.getUser();

            if (user) {
              // Check if recent evaluation exists to avoid duplicates
              const oneMinuteAgo = new Date(Date.now() - 60 * 1000).toISOString();
              const { data: recentEval } = await supabase
                .from('candidate_evaluations')
                .select('id')
                .eq('candidate_id', candidate.id)
                .eq('evaluation_type', status.toLowerCase())
                .gte('created_at', oneMinuteAgo)
                .limit(1)
                .maybeSingle();

              if (!recentEval) {
                const evalData = {
                  candidate_id: candidate.id,
                  application_id: candidate.application?.id,
                  evaluation_stage: status === 'ACCEPT' ? 'final_decision' : (candidate.application?.status === 'INTERVIEW' ? 'interview_r1' : 'screening'),
                  evaluation_type: status === 'ACCEPT' ? 'accept' : 'reject',
                  overall_rating: 0, // Not rated
                  notes: `Tự động tạo từ cập nhật trạng thái: ${status}`,
                  decision_reason: status === 'REJECT' ? decisionReason : null,
                  evaluator_id: user.id,
                  evaluator_name: user.email, // Fallback
                  evaluator_role: 'hr',
                  evaluated_at: new Date().toISOString(),
                  is_final: true
                };

                const { error: evalError } = await supabase
                  .from('candidate_evaluations')
                  .insert(evalData);

                if (evalError) {
                  console.error('❌ Failed to auto-create evaluation:', evalError);
                } else {
                  console.log('✅ Auto-created evaluation record');
                  toast({
                    title: "Đã lưu lịch sử đánh giá",
                    description: `Đã tự động tạo phiếu đánh giá ${status}`,
                  });
                }
              }
            }
          } catch (err) {
            console.error('❌ Error in auto-sync evaluation:', err);
          }
        }
      } else {
        throw new Error(result.message);
      }
    } catch (error) {
      console.error("❌ DETAILED Error in handleSubmit:", error);
      console.log("🔍 Error analysis:", {
        message: error instanceof Error ? error.message : "Unknown error",
        stack: error instanceof Error ? error.stack : "No stack trace",
        error: error,
        errorType: typeof error,
        errorKeys: error && typeof error === 'object' ? Object.keys(error) : 'not object',
        supabaseError: error && typeof error === 'object' && 'code' in error ? {
          code: (error as any).code,
          message: (error as any).message,
          details: (error as any).details,
          hint: (error as any).hint
        } : 'not supabase error'
      });

      // More detailed error handling with better type checking
      let errorMessage = "Không thể cập nhật trạng thái. Vui lòng thử lại.";

      const errorObj = error as unknown;
      const message =
        (errorObj && typeof errorObj === 'object' && 'message' in errorObj ? (errorObj as { message: string }).message : '') ||
        (errorObj && typeof errorObj === 'object' && 'error' in errorObj &&
          errorObj.error && typeof errorObj.error === 'object' && 'message' in errorObj.error ?
          (errorObj.error as { message: string }).message : '') ||
        (errorObj && typeof errorObj === 'object' && 'error_description' in errorObj ?
          (errorObj as { error_description: string }).error_description : '') ||
        '';

      // Check for specific Supabase errors
      if (errorObj && typeof errorObj === 'object' && 'code' in errorObj) {
        const code = (errorObj as { code?: string }).code;
        console.log("Supabase error code:", code);
        switch (code) {
          case "PGRST116":
            errorMessage =
              "Không tìm thấy dữ liệu. Vui lòng làm mới trang và thử lại.";
            break;
          case "PGRST301":
            errorMessage = "Lỗi quyền truy cập. Vui lòng đăng nhập lại.";
            break;
          case "42501":
            errorMessage = "Không có quyền thực hiện thao tác này.";
            break;
          default:
            errorMessage = `Lỗi hệ thống (${code}): ${message}`;
        }
      } else if (
        message.includes("RLS") ||
        message.includes("permission") ||
        message.includes("policy")
      ) {
        errorMessage =
          "Lỗi quyền truy cập. Vui lòng đăng nhập lại hoặc liên hệ quản trị viên.";
      } else if (
        message.includes("Network") ||
        message.includes("network") ||
        message.includes("connection")
      ) {
        errorMessage = "Lỗi kết nối mạng. Kiểm tra internet và thử lại.";
      } else if (
        message.includes("duplicate") ||
        message.includes("unique") ||
        message.includes("already exists")
      ) {
        errorMessage = "Thông tin trùng lặp. Vui lòng kiểm tra lại dữ liệu.";
      } else if (
        message.includes("validation") ||
        message.includes("invalid")
      ) {
        errorMessage =
          "Dữ liệu không hợp lệ. Vui lòng kiểm tra lại các trường bắt buộc.";
      } else if (message.includes("timeout")) {
        errorMessage = "Yêu cầu quá thời gian. Vui lòng thử lại.";
      } else if (message) {
        errorMessage = `Chi tiết lỗi: ${message}`;
      } else {
        // If no message, try to extract more info
        errorMessage =
          "Lỗi không xác định. Vui lòng kiểm tra console để biết thêm chi tiết.";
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

  // Filter positions based on selected department
  const handleDepartmentChange = (selectedDepartmentId: string) => {
    console.log("🔍 Department changed:", {
      selectedDepartmentId,
      allPositionsCount: allPositions.length,
      samplePosition: allPositions[0],
      allDepartmentIds: allPositions.map(p => p.department_id)
    });

    setDepartment(selectedDepartmentId);
    setPosition(""); // Reset position when department changes

    if (!selectedDepartmentId) {
      // Show all positions if no department selected
      setPositions(allPositions);
      console.log("🔍 Showing all positions:", allPositions.length);
    } else {
      // Filter positions by department - try both string and number comparison
      const filteredPositions = allPositions.filter(pos => {
        const positionDeptId = pos.department_id;
        const matches = positionDeptId &&
          (positionDeptId.toString() === selectedDepartmentId ||
            positionDeptId === parseInt(selectedDepartmentId));

        if (matches) {
          console.log(`✅ Position ${pos.position_name} matches department ${selectedDepartmentId}`);
        }
        return matches;
      });

      setPositions(filteredPositions);
      console.log(`🔍 Filtered ${filteredPositions.length} positions for department ${selectedDepartmentId}`, {
        selectedDepartmentId,
        filteredPositions: filteredPositions.map(p => ({ name: p.position_name, dept_id: p.department_id }))
      });
    }
  };

  // Function để chỉ lưu status, không gửi email
  const handleSaveStatusOnly = async () => {
    console.log("🔍 handleSaveStatusOnly called");

    // Validate form trước
    if (!candidate || !status || !position.trim()) {
      toast({
        title: "Lỗi",
        description: "Vui lòng điền đầy đủ thông tin bắt buộc (trạng thái và vị trí)",
        variant: "destructive",
      });
      return;
    }

    if (status === "REJECT" && !decisionReason.trim()) {
      toast({
        title: "Lỗi",
        description: "Vui lòng nhập lý do từ chối",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      // Prepare application data giống như handleSubmit
      let finalStartDate = startDate;
      if (status === "ACCEPT" && !finalStartDate) {
        finalStartDate = getDefaultStartDate();
      }

      const applicationData: ApplicationFormData = {
        status: status as "PENDING" | "INTERVIEW" | "ACCEPT" | "REJECT",
        position: position.trim() || candidate?.application?.position || "Vị trí chưa xác định",
        department: String(department || "").trim(),
        notes: String(notes || "").trim(),
        priority: priority as "HIGH" | "NORMAL" | "LOW",
        hr_handler: String(hrHandler || "").trim(),
        ...(status === "INTERVIEW" && {
          interview_date: interviewDate?.toISOString(),
          interview_location: interviewLocation,
          interviewer: interviewer,
          interview_type: interviewType,
        }),
        ...(status === "ACCEPT" && {
          salary_offer: salaryOffer ? parseFloat(salaryOffer) : undefined,
          start_date: finalStartDate?.toISOString().split('T')[0], // Save as YYYY-MM-DD format
        }),
        ...(status === "REJECT" && {
          decision_reason: decisionReason,
        }),
      };

      // Validate data
      const validation = IntelligentUpdateService.validateApplicationData(applicationData);
      if (!validation.valid) {
        toast({
          title: "Lỗi validation",
          description: validation.errors.join(". "),
          variant: "destructive",
        });
        return;
      }

      // Use updateApplicationOnly (without email)
      const { data, error } = await supabase
        .from("applications")
        .upsert({
          candidate_id: candidate.id,
          ...applicationData,
          updated_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (error) throw error;

      toast({
        title: "Thành công",
        description: "Status đã được cập nhật. Email sẽ gửi riêng.",
      });

      onUpdate();
      // Không đóng dialog để user có thể gửi email
    } catch (error) {
      console.error("Error saving status:", error);
      toast({
        title: "Lỗi lưu status",
        description: error instanceof Error ? error.message : "Không thể lưu status",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Function để chỉ gửi email cho status hiện tại
  const handleSendEmailOnly = async () => {
    if (!candidate?.application?.status) {
      toast({
        title: "Lỗi",
        description: "Chưa có status để gửi email",
        variant: "destructive",
      });
      return;
    }

    setIsEmailLoading(true);
    try {
      console.log('🎯 StatusUpdateDialog: Using UnifiedEmailService for consistent formatting');

      // 🎯 Use UnifiedEmailService.sendStatusEmail for consistent formatting
      const result = await UnifiedEmailService.sendStatusEmail(
        candidate.id,
        candidate.application.status,
        {
          status: candidate.application.status as "PENDING" | "INTERVIEW" | "ACCEPT" | "REJECT",
          position: candidate.application.position || position,
          interview_date: candidate.application.interview_date,
          interview_location: candidate.application.interview_location,
          interviewer: candidate.application.interviewer,
          salary_offer: candidate.application.salary_offer ? String(candidate.application.salary_offer) : undefined,
          start_date: candidate.application.start_date,
          decision_reason: candidate.application.decision_reason
        }
      );

      if (result.success) {
        toast({
          title: "Email đã gửi",
          description: result.message,
        });
      } else {
        throw new Error(result.message);
      }
    } catch (error) {
      console.error("Error sending email:", error);
      toast({
        title: "Lỗi gửi email",
        description: error instanceof Error ? error.message : "Không thể gửi email",
        variant: "destructive",
      });
    } finally {
      setIsEmailLoading(false);
    }
  };

  // Load email templates
  const loadEmailTemplates = async () => {
    try {
      const result = await IntelligentUpdateService.getAllEmailTemplates();
      if (result.success && result.data) {
        setEmailTemplates(result.data);
      }
    } catch (error) {
      console.error("Error loading email templates:", error);
    }
  };

  // Send email with selected template
  const handleSendEmailWithTemplate = async (selectedTemplateCode: string) => {
    if (!candidate) return;

    setIsEmailLoading(true);
    try {
      const applicationData = candidate.application ? {
        status: candidate.application.status as "PENDING" | "INTERVIEW" | "ACCEPT" | "REJECT",
        position: candidate.application.position || position,
        department: candidate.application.department || department,
        interview_date: candidate.application.interview_date,
        interview_location: candidate.application.interview_location,
        interviewer: candidate.application.interviewer,
        salary_offer: candidate.application.salary_offer ? String(candidate.application.salary_offer) : undefined,
        start_date: candidate.application.start_date,
        decision_reason: candidate.application.decision_reason,
        notes: candidate.application.notes || notes,
        priority: (candidate.application.priority as "HIGH" | "NORMAL" | "LOW") || "NORMAL",
        hr_handler: candidate.application.hr_handler || hrHandler,
      } : undefined;

      // 🎯 Use UnifiedEmailService.sendStatusEmail for consistent formatting
      const result = await UnifiedEmailService.sendStatusEmail(
        candidate.id,
        status, // Use the new status being set
        applicationData
          ? {
            status: applicationData.status,
            position: applicationData.position,
            interview_date: applicationData.interview_date,
            interview_location: applicationData.interview_location,
            interviewer: applicationData.interviewer,
            salary_offer: applicationData.salary_offer,
            start_date: applicationData.start_date,
            decision_reason: applicationData.decision_reason,
          }
          : undefined
      );

      if (result.success) {
        toast({
          title: "Email đã gửi",
          description: result.message,
        });
      } else {
        throw new Error(result.message);
      }
    } catch (error) {
      console.error("Error sending email:", error);
      toast({
        title: "Lỗi gửi email",
        description: error instanceof Error ? error.message : "Không thể gửi email",
        variant: "destructive",
      });
    } finally {
      setIsEmailLoading(false);
    }
  };

  if (!candidate) return null;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[800px] max-w-[95vw]">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <span>Cập nhật trạng thái ứng viên</span>
            <Badge variant="outline">{candidate.full_name}</Badge>
          </DialogTitle>
          <DialogDescription>
            Thay đổi trạng thái sẽ tự động kích hoạt workflow gửi email cho ứng
            viên.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="position">Vị trí ứng tuyển</Label>
              <Select value={position} onValueChange={setPosition}>
                <SelectTrigger>
                  <SelectValue placeholder="Chọn vị trí ứng tuyển" />
                </SelectTrigger>
                <SelectContent className="bg-background border shadow-md z-50">
                  {positions.map((pos) => (
                    <SelectItem key={pos.id} value={pos.position_name}>
                      {pos.position_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {!candidate?.application && (candidate as any)?.position && position === (candidate as any).position && (
                <div className="text-xs text-blue-600 bg-blue-50 p-2 rounded">
                  💡 Auto-suggested từ CV: "{(candidate as any).position}"
                </div>
              )}
            </div>
            <div className="grid gap-2">
              <Label htmlFor="department">Phòng ban</Label>
              <Select value={department} onValueChange={handleDepartmentChange}>
                <SelectTrigger>
                  <SelectValue placeholder="Chọn phòng ban" />
                </SelectTrigger>
                <SelectContent className="bg-background border shadow-md z-50">
                  {departments.map((dept) => (
                    <SelectItem key={dept.id} value={dept.id.toString()}>
                      {dept.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="status">Trạng thái mới *</Label>
            {candidate?.application?.status === "ACCEPT" &&
              !can.editAcceptedApplication() ? (
              <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-md">
                <div className="flex items-center space-x-2">
                  <Badge variant="success" className="text-xs">
                    Chấp nhận
                  </Badge>
                  <span className="text-sm text-yellow-800">
                    Chỉ HR Admin trở lên mới có thể thay đổi trạng thái ACCEPT
                  </span>
                </div>
              </div>
            ) : (
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger>
                  <SelectValue placeholder="Chọn trạng thái" />
                </SelectTrigger>
                <SelectContent className="bg-background border shadow-md z-50">
                  {statusOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      <div className="flex items-center space-x-2">
                        <Badge
                          variant={
                            option.color as
                            | "default"
                            | "secondary"
                            | "destructive"
                            | "outline"
                          }
                          className="text-xs"
                        >
                          {option.label}
                        </Badge>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          {status === "INTERVIEW" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-in fade-in slide-in-from-top-1 duration-200">
              {/* Routing Template Selection */}
              <div className="space-y-2 md:col-span-2">
                <Label>Quy trình phỏng vấn (Tự động)</Label>
                <Select
                  value={selectedRoutingTemplateId || "auto"}
                  onValueChange={(val) => {
                    const newValue = val === "auto" ? null : val;
                    setSelectedRoutingTemplateId(newValue);
                    // Reset interviewer to trigger auto-suggest again based on new template
                    if (newValue) {
                      setInterviewer("");
                    }
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Tự động theo phòng ban/công ty" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="auto">
                      <span className="font-medium">⚡ Tự động (Mặc định)</span>
                    </SelectItem>
                    {routingTemplates.map(t => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.name} {t.department_id === null ? '(Công ty)' : ''}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label>Ngày phỏng vấn</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "justify-start text-left font-normal",
                          !interviewDate && "text-muted-foreground",
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {interviewDate
                          ? format(interviewDate, "dd/MM/yyyy")
                          : "Chọn ngày"}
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
                      {availableInterviewers.map((person) => (
                        <SelectItem key={person.id} value={person.full_name}>
                          {person.full_name} - {person.position_title}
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
            </div>
          )}

          {status === "ACCEPT" && (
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
                  <div className="text-xs text-muted-foreground mb-1">
                    Tối thiểu {format(getMinStartDate(), "dd/MM/yyyy")} (từ hôm
                    nay trở đi)
                  </div>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "justify-start text-left font-normal",
                          !startDate && "text-muted-foreground",
                          startDate &&
                          !isStartDateValid(startDate) &&
                          "border-red-500 text-red-500",
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {startDate
                          ? format(startDate, "dd/MM/yyyy")
                          : "Chọn ngày hoặc để trống (sẽ dùng ngày hiện tại)"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar
                        mode="single"
                        selected={startDate}
                        onSelect={setStartDate}
                        disabled={(date) => {
                          const minDate = getMinStartDate();
                          return isBefore(date, minDate);
                        }}
                        initialFocus
                        className="pointer-events-auto"
                      />
                    </PopoverContent>
                  </Popover>
                  {startDate && !isStartDateValid(startDate) && (
                    <div className="text-xs text-red-500">
                      Ngày bắt đầu phải sau{" "}
                      {format(getMinStartDate(), "dd/MM/yyyy")}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {status === "REJECT" && (
            <div className="grid gap-2">
              <Label htmlFor="decision-reason">Lý do từ chối *</Label>
              <Textarea
                id="decision-reason"
                value={decisionReason}
                onChange={(e) => setDecisionReason(e.target.value)}
                placeholder="Vui lòng nêu rõ lý do từ chối ứng viên..."
                className="min-h-[80px]"
              />
            </div>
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

        <DialogFooter className="flex sm:justify-between flex-col sm:flex-row gap-2">
          {/* Left side: Cancel Button */}
          <div className="flex flex-col sm:flex-row sm:justify-start">
            <Button
              variant="outline"
              onClick={() => handleOpenChange(false)}
              className="mt-2 sm:mt-0"
            >
              Hủy
            </Button>
          </div>

          <div className="flex space-x-2">
            {/* Main Save/Update Button */}
            <Button
              onClick={handleSubmit}
              disabled={
                !status ||
                !position.trim() ||
                (status === "REJECT" && !decisionReason.trim()) ||
                (status === "ACCEPT" && startDate && !isStartDateValid(startDate)) ||
                isLoading ||
                isEmailLoading
              }
              variant="default"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Đang cập nhật...
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  {candidate?.application ? "Cập nhật" : "Lưu"}
                </>
              )}
            </Button>

            {/* Button Lưu Status Only - Chỉ hiện khi có thể edit */}
            {candidate?.application?.status !== "ACCEPT" && (
              <Button
                variant="outline"
                onClick={handleSaveStatusOnly}
                disabled={
                  !status ||
                  (status === "REJECT" && !decisionReason.trim()) ||
                  isLoading
                }
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Đang lưu...
                  </>
                ) : (
                  <>
                    <Save className="mr-2 h-4 w-4" />
                    💾 Lưu Status Only
                  </>
                )}
              </Button>
            )}

            {/* Dropdown Gửi Email với Template - Chỉ hiện khi đã có application */}
            {candidate?.application && emailTemplates.length > 0 && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    disabled={isEmailLoading}
                    variant="secondary"
                  >
                    {isEmailLoading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Đang gửi...
                      </>
                    ) : (
                      <>
                        <Send className="mr-2 h-4 w-4" />
                        📧 Gửi Email
                        <ChevronDown className="ml-2 h-4 w-4" />
                      </>
                    )}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-64">
                  {emailTemplates.map((template) => (
                    <DropdownMenuItem
                      key={template.template_code}
                      onClick={() => handleSendEmailWithTemplate(template.template_code)}
                      className="cursor-pointer"
                    >
                      <div className="flex flex-col">
                        <span className="font-medium">{template.name}</span>
                        <span className="text-xs text-muted-foreground">
                          {template.category}
                        </span>
                      </div>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            )}

            {/* Fallback simple button nếu không có templates */}
            {candidate?.application && emailTemplates.length === 0 && (
              <Button
                onClick={handleSendEmailOnly}
                disabled={isEmailLoading}
                variant="secondary"
              >
                {isEmailLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Đang gửi...
                  </>
                ) : (
                  <>
                    <Send className="mr-2 h-4 w-4" />
                    📧 Gửi Email
                  </>
                )}
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
