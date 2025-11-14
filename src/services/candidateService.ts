import { supabase } from "@/integrations/supabase/client";
import {
  Candidate,
  Application,
  CandidateWithApplication,
  CandidateInsert,
  CandidateUpdate,
  ApplicationUpdate,
  ApplicationFormData,
} from "@/types/database";

// Pagination types
export interface PaginationParams {
  page: number;
  pageSize: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  statusFilter?: string; // ⭐ NEW: Filter by application status
  searchTerm?: string;   // ⭐ NEW: Search by name/email
  sourceFilter?: string; // ⭐ NEW: Filter by source
  positionFilter?: string; // ⭐ NEW: Filter by position
}

export interface PaginatedResult<T> {
  success: boolean;
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  error?: any;
}

export class CandidateService {
  // Helper function to log HR actions
  static async logHRAction(
    applicationId: string,
    actionType: string,
    oldValue: string | null = null,
    newValue: string | null = null,
    performedBy: string = "SYSTEM",
    source: string = "OTHER",
    metadata: unknown = {},
  ) {
    try {
      const { data: hrActionResult, error: hrActionError } = await supabase
        .from("hr_actions")
        .insert({
          application_id: applicationId,
          action_type: actionType,
          old_value: oldValue,
          new_value: newValue,
          performed_by: performedBy,
          performed_at: new Date().toISOString(),
          source: source,
          metadata: metadata,
        });

      if (hrActionError) {
        return { success: false, error: hrActionError };
      } else {
        return { success: true, data: hrActionResult };
      }
    } catch (error) {
      return { success: false, error };
    }
  }
  // Fetch all candidates with their applications
  static async getCandidatesWithApplications(): Promise<{
    success: boolean;
    data?: CandidateWithApplication[];
    error?: any;
  }> {
    try {
      console.log('🔍 CandidateService: Fetching candidates with applications...');

      // ⚡ OPTIMIZED: Single query with proper joins instead of multiple queries
      const { data: candidates, error: candidatesError } = await supabase
        .from("candidates")
        .select(`
          *,
          candidate_profiles (
            preferred_industries,
            career_objectives,
            current_position,
            preferred_location,
            career_level,
            skills
          ),
          applications!candidate_id (*)
        `)
        .order("created_at", { ascending: false });

      if (candidatesError) {
        console.error('❌ CandidateService: Error fetching candidates:', candidatesError);
        return { success: false, error: candidatesError };
      }

      console.log('✅ CandidateService: Fetched candidates:', candidates?.length || 0);

      if (!candidates || candidates.length === 0) {
        console.log('⚠️ CandidateService: No candidates found');
        return { success: true, data: [] };
      }

      // ⚡ Map candidates with their most recent application (applications already joined)
      const candidatesWithApplications: CandidateWithApplication[] = candidates.map((candidate: any) => {
        const candidateApplications = candidate.applications || [];
        // Sort by created_at desc to get the latest
        const latestApplication = candidateApplications.length > 0
          ? candidateApplications.sort((a: any, b: any) =>
              new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
            )[0]
          : null;

        // Remove applications array from candidate object
        const { applications, ...candidateData } = candidate;

        return {
          ...candidateData,
          application: latestApplication,
        };
      });

      console.log('✅ CandidateService: Combined data successfully (optimized single query)');
      return { success: true, data: candidatesWithApplications };
    } catch (error) {
      console.error("❌ CandidateService: Error fetching candidates with applications:", error);
      return { success: false, data: [], error };
    }
  }

  // Fetch candidates with pagination support
  static async getCandidatesWithApplicationsPaginated(
    params: PaginationParams
  ): Promise<PaginatedResult<CandidateWithApplication>> {
    try {
      const {
        page = 1,
        pageSize = 20,
        sortBy = 'created_at',
        sortOrder = 'desc',
        statusFilter,
        searchTerm,
        sourceFilter,
        positionFilter
      } = params;

      console.log(`🔍 CandidateService: Fetching paginated candidates (page ${page}, size ${pageSize}, filters:`, {
        statusFilter,
        searchTerm,
        sourceFilter,
        positionFilter
      });
      
      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;

      // Build query with filters
      let query = supabase
        .from("candidates")
        .select("*", { count: 'exact' });

      // ⭐ Apply source filter
      if (sourceFilter && sourceFilter !== 'all') {
        query = query.eq('source', sourceFilter);
      }

      // ⭐ Apply search filter
      if (searchTerm && searchTerm.trim() !== '') {
        query = query.or(`full_name.ilike.%${searchTerm}%,email.ilike.%${searchTerm}%`);
      }

      // Apply sorting and pagination
      query = query
        .order(sortBy, { ascending: sortOrder === 'asc' })
        .range(from, to);

      const { data: candidates, error: candidatesError, count } = await query;

      if (candidatesError) {
        console.error('❌ CandidateService: Error fetching paginated candidates:', candidatesError);
        throw candidatesError;
      }

      const total = count || 0;
      const totalPages = Math.ceil(total / pageSize);

      console.log(`✅ CandidateService: Fetched ${candidates?.length || 0} candidates (total: ${total})`);

      if (!candidates || candidates.length === 0) {
        return {
          success: true,
          data: [],
          total,
          page,
          pageSize,
          totalPages
        };
      }

      // Fetch applications for these candidates
      const candidateIds = candidates.map((c) => c.id);
      const { data: applications, error: applicationsError } = await supabase
        .from("applications")
        .select("*")
        .in("candidate_id", candidateIds)
        .order("created_at", { ascending: false });

      if (applicationsError) {
        console.error('❌ CandidateService: Error fetching applications:', applicationsError);
        throw applicationsError;
      }

      // Combine candidates with their most recent application
      let candidatesWithApplications: CandidateWithApplication[] =
        candidates.map((candidate) => {
          const candidateApplications =
            applications?.filter((app) => app.candidate_id === candidate.id) ||
            [];
          const latestApplication = candidateApplications[0];

          return {
            ...candidate,
            application: latestApplication,
          };
        });

      // ⭐ CRITICAL: Tab "Ứng Viên" ONLY shows candidates WITH applications
      // This separates it from "Talent Pool" which shows candidates WITHOUT applications
      candidatesWithApplications = candidatesWithApplications.filter(c =>
        c.application !== null && c.application !== undefined
      );

      console.log(`📊 After application filter: ${candidatesWithApplications.length} candidates WITH applications`);

      // ⭐ Apply status filter AFTER ensuring candidates have applications
      if (statusFilter && statusFilter !== 'all') {
        candidatesWithApplications = candidatesWithApplications.filter(c =>
          c.application?.status === statusFilter
        );
        console.log(`📊 After status filter (${statusFilter}): ${candidatesWithApplications.length} candidates`);
      }

      // ⭐ Apply position filter AFTER joining with applications
      if (positionFilter && positionFilter !== 'all') {
        console.log(`🎯 Applying position filter: "${positionFilter}"`);
        const positionLower = positionFilter.toLowerCase().trim();

        candidatesWithApplications = candidatesWithApplications.filter(c => {
          // Check application position (primary source for Candidates tab)
          const appPosition = c.application?.position?.toLowerCase().trim();
          if (appPosition && (appPosition.includes(positionLower) || positionLower.includes(appPosition))) {
            return true;
          }

          // Fallback: Check suggested_position from CV
          const suggestedPosition = (c as any).suggested_position?.toLowerCase().trim();
          if (suggestedPosition && (suggestedPosition.includes(positionLower) || positionLower.includes(suggestedPosition))) {
            return true;
          }

          return false;
        });

        console.log(`📊 After position filter: ${candidatesWithApplications.length} candidates`);
      }

      // Recalculate total after all filters
      const filteredTotal = candidatesWithApplications.length;
      const filteredTotalPages = Math.ceil(filteredTotal / pageSize);

      return {
        success: true,
        data: candidatesWithApplications,
        total: filteredTotal, // ⭐ Use filtered count
        page,
        pageSize,
        totalPages: filteredTotalPages // ⭐ Use filtered pages
      };
    } catch (error) {
      console.error("❌ CandidateService: Error fetching paginated candidates:", error);
      return {
        success: false,
        data: [],
        total: 0,
        page: params.page,
        pageSize: params.pageSize,
        totalPages: 0,
        error
      };
    }
  }

  // Get candidate statistics by tab
  static async getCandidateStats(tabType: 'candidates' | 'talent-pool' = 'candidates'): Promise<{
    success: boolean;
    stats?: {
      total: number;
      pending: number;
      interview: number;
      accepted: number;
      rejected: number;
    };
    error?: any;
  }> {
    try {
      console.log(`🔍 CandidateService: Fetching stats for tab: ${tabType}`);

      // Fetch all candidates
      const { data: candidates, error: candidatesError } = await supabase
        .from("candidates")
        .select("id");

      if (candidatesError) {
        console.error('❌ Error fetching candidates for stats:', candidatesError);
        return { success: false, error: candidatesError };
      }

      const candidateIds = candidates?.map(c => c.id) || [];

      // Fetch all applications
      const { data: applications, error: applicationsError } = await supabase
        .from("applications")
        .select("candidate_id, status")
        .in("candidate_id", candidateIds);

      if (applicationsError) {
        console.error('❌ Error fetching applications for stats:', applicationsError);
        return { success: false, error: applicationsError };
      }

      if (tabType === 'candidates') {
        // Ứng viên tab: candidates WITH applications
        const candidatesWithApps = new Set(applications?.map(a => a.candidate_id) || []);

        // Get status counts for candidates with applications
        const statusCounts = {
          pending: applications?.filter(a => a.status === 'PENDING').length || 0,
          interview: applications?.filter(a => a.status === 'INTERVIEW').length || 0,
          accepted: applications?.filter(a => a.status === 'ACCEPT').length || 0,
          rejected: applications?.filter(a => a.status === 'REJECT').length || 0,
        };

        const stats = {
          total: candidatesWithApps.size,
          pending: statusCounts.pending,
          interview: statusCounts.interview,
          accepted: statusCounts.accepted,
          rejected: statusCounts.rejected,
        };

        console.log('✅ Candidate stats (Ứng viên):', stats);
        return { success: true, stats };
      } else {
        // Talent Pool tab: candidates WITHOUT applications
        const candidatesWithApps = new Set(applications?.map(a => a.candidate_id) || []);
        const talentPoolCount = candidateIds.filter(id => !candidatesWithApps.has(id)).length;

        const stats = {
          total: talentPoolCount,
          pending: 0,
          interview: 0,
          accepted: 0,
          rejected: 0,
        };

        console.log('✅ Candidate stats (Talent Pool):', stats);
        return { success: true, stats };
      }
    } catch (error) {
      console.error('❌ Error fetching candidate stats:', error);
      return { success: false, error };
    }
  }

  // Simple candidates fetch (for fallback)
  static async getSimpleCandidates(): Promise<{
    success: boolean;
    data?: CandidateWithApplication[];
    error?: any;
  }> {
    try {
      console.log('🔍 CandidateService: Simple fetch...');

      const { data: candidates, error } = await supabase
        .from("candidates")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100);

      if (error) {
        console.error('❌ CandidateService: Simple fetch error:', error);
        return { success: false, error };
      }

      console.log('✅ CandidateService: Simple fetch success:', candidates?.length || 0);

      // Transform to expected format (without applications for simplicity)
      const transformedData: CandidateWithApplication[] = (candidates || []).map(candidate => ({
        ...candidate,
        application: null
      }));

      return { success: true, data: transformedData };
    } catch (error) {
      console.error("❌ CandidateService: Simple fetch exception:", error);
      return { success: false, error };
    }
  }

  // Create a new candidate
  static async createCandidate(
    candidateData: CandidateInsert,
  ): Promise<Candidate> {
    try {
      // First check if candidate with this email already exists
      if (candidateData.email) {
        const { data: existingCandidate } = await supabase
          .from("candidates")
          .select("id, email, full_name")
          .eq("email", candidateData.email)
          .maybeSingle();

        if (existingCandidate) {
          console.warn(`⚠️ Candidate with email ${candidateData.email} already exists:`, existingCandidate);
          throw new Error(`Ứng viên với email ${candidateData.email} đã tồn tại: ${existingCandidate.full_name}`);
        }
      }

      // Validate source field - must be a non-empty string
      if (!candidateData.source || typeof candidateData.source !== 'string' || candidateData.source.trim() === '') {
        console.error("🚨 Invalid source field:", candidateData.source);
        throw new Error(`Source field is required and must be a valid string. Received: ${candidateData.source}`);
      }

      console.log("🔍 Inserting candidate with data:", {
        ...candidateData,
        phone: candidateData.phone?.substring(0, 5) + "***" // Hide phone for security
      });

      const { data, error } = await supabase
        .from("candidates")
        .insert(candidateData)
        .select()
        .single();

      if (error) {
        console.error("🚨 Database insert error:", {
          code: error.code,
          message: error.message,
          details: error.details,
          hint: error.hint,
          candidateEmail: candidateData.email,
          candidateSource: candidateData.source,
          fullError: error // Log full error object for debugging
        });

        // Handle specific constraint violations
        if (error.code === '23505') {
          if (error.message.includes('email')) {
            throw new Error(`Email ${candidateData.email} đã tồn tại trong hệ thống`);
          }
          if (error.message.includes('candidates_pkey')) {
            throw new Error(`Lỗi khóa chính khi tạo ứng viên ${candidateData.email}`);
          }
          // Generic unique constraint violation
          throw new Error(`Dữ liệu trùng lặp: ${error.message}`);
        }

        if (error.code === '23503') {
          throw new Error(`Lỗi ràng buộc dữ liệu (foreign key): ${error.message}`);
        }

        throw error;
      }
      return data;
    } catch (error) {
      console.error("Error creating candidate:", error);
      throw error;
    }
  }

  // Update candidate information
  static async updateCandidate(
    candidateId: string,
    updates: CandidateUpdate,
  ): Promise<Candidate> {
    try {
      const { data, error } = await supabase
        .from("candidates")
        .update(updates)
        .eq("id", candidateId)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error("Error updating candidate:", error);
      throw error;
    }
  }

  // Status transition validation
  private static validateStatusTransition(
    oldStatus: string | null,
    newStatus: string,
  ): boolean {
    const validTransitions: Record<string, string[]> = {
      // New applications
      null: ["PENDING"],
      // From PENDING
      PENDING: ["PENDING", "INTERVIEW", "REJECT"],
      // From INTERVIEW
      INTERVIEW: ["INTERVIEW", "ACCEPT", "REJECT", "PENDING"], // Allow back to PENDING
      // Terminal states (allow self-updates for field changes)
      ACCEPT: ["ACCEPT", "INTERVIEW"], // Allow back to INTERVIEW for corrections
      REJECT: ["REJECT", "INTERVIEW"], // Allow back to INTERVIEW for corrections
    };

    const key = oldStatus || "null";
    return validTransitions[key]?.includes(newStatus) || false;
  }

  // Update application status and details
  static async updateApplicationStatus(
    candidateId: string,
    applicationData: ApplicationFormData,
  ): Promise<Application> {
    try {
      // Check auth state first
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) {
        console.error("Auth error:", authError);
        throw new Error(`Authentication error: ${authError.message}`);
      }

      if (!user) {
        console.error("No authenticated user found");
        throw new Error("User must be authenticated to update application");
      }

      // First, check if an application exists for this candidate
      const { data: applications, error: fetchError } = await supabase
        .from("applications")
        .select("*")
        .eq("candidate_id", candidateId)
        .order("created_at", { ascending: false })
        .limit(1);

      if (fetchError) {
        console.error("Error fetching existing application:", fetchError);
        throw fetchError;
      }

      const existingApplication =
        applications && applications.length > 0 ? applications[0] : null;

      // Validate status transition
      if (existingApplication) {
        const isValidTransition = this.validateStatusTransition(
          existingApplication.status,
          applicationData.status,
        );
        if (!isValidTransition) {
          throw new Error(
            `Invalid status transition from ${existingApplication.status} to ${applicationData.status}`,
          );
        }
      }

      // Check if status is actually changing to trigger email
      const statusChanged =
        existingApplication &&
        existingApplication.status !== applicationData.status;

      // Determine email template based on status (only for INTERVIEW, ACCEPT, REJECT)
      const templateCode =
        applicationData.status === "INTERVIEW"
          ? "TEMPLATE_INTERVIEW_INVITATION"
          : applicationData.status === "ACCEPT"
            ? "TEMPLATE_JOB_OFFER"
            : applicationData.status === "REJECT"
              ? "TEMPLATE_POLITE_REJECTION"
              : null;

      // Validate required fields
      if (!applicationData.position || applicationData.position.trim() === "") {
        throw new Error("Position is required");
      }

      // Prepare application data for upsert - only include non-null values
      const finalUpsertData: Partial<ApplicationUpdate> = {
        candidate_id: candidateId,
        status: applicationData.status,
        position: applicationData.position.trim(),
        last_action_date: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      // Only add optional fields if they have values
      if (applicationData.department)
        finalUpsertData.department = applicationData.department;
      // Robust fix: Only set priority if valid and not empty/null/undefined
      const validPriorities = ["HIGH", "NORMAL", "LOW"];
      let priorityValue = applicationData.priority;
      if (typeof priorityValue === "string") {
        priorityValue = priorityValue.trim().toUpperCase() as "HIGH" | "NORMAL" | "LOW";
      }
      if (priorityValue && validPriorities.includes(priorityValue)) {
        finalUpsertData.priority = priorityValue as ApplicationUpdate["priority"];
      } else {
        // Remove priority from upsert object if not valid
        if ("priority" in finalUpsertData) delete finalUpsertData.priority;
      }
      if (applicationData.hr_handler)
        finalUpsertData.hr_handler = applicationData.hr_handler;
      if (applicationData.notes) finalUpsertData.notes = applicationData.notes;
      if (applicationData.interview_date)
        finalUpsertData.interview_date = applicationData.interview_date;
      if (applicationData.interview_location)
        finalUpsertData.interview_location = applicationData.interview_location;
      if (applicationData.interviewer)
        finalUpsertData.interviewer = applicationData.interviewer;
      if (applicationData.interview_type)
        finalUpsertData.interview_type = applicationData.interview_type;
      if (applicationData.salary_offer)
        finalUpsertData.salary_offer = applicationData.salary_offer;
      if (applicationData.start_date)
        finalUpsertData.start_date = applicationData.start_date;
      if (applicationData.decision_reason)
        finalUpsertData.decision_reason = applicationData.decision_reason;

      // Set email template based on status (only for email-triggering statuses)
      if (templateCode) {
        finalUpsertData.email_template = templateCode;
      }

      // Enhanced email handling - using EmailTemplateService with database templates
      if (
        statusChanged &&
        ["INTERVIEW", "ACCEPT", "REJECT"].includes(applicationData.status) &&
        templateCode
      ) {
        console.log(
          `Status changed from ${existingApplication.status} to ${applicationData.status} - sending email with template ${templateCode}`,
        );

        try {
          // Get candidate data for email
          const { data: candidateData } = await supabase
            .from('candidates')
            .select('*')
            .eq('id', candidateId)
            .single();

          if (candidateData) {
            // Use UnifiedEmailService with complete variables for signature generation
            const emailVariables = {
              candidateName: candidateData.name || candidateData.full_name || 'Ứng viên',
              candidateTitle: 'Anh/Chị',
              position: applicationData.position || 'Vị trí ứng tuyển',
              interviewDate: applicationData.interview_date || '',
              interviewTime: '10:00 AM', // Fixed: interview_time doesn't exist in ApplicationFormData
              interviewLocation: applicationData.interview_location || 'Văn phòng công ty',
              interviewer: applicationData.interviewer || 'Ban phỏng vấn',
              contactPerson: 'Phòng Nhân sự',
              contactPhone: '0919 534 349',
              hrManagerName: 'Trần Thúy Ngọc',
              hrManagerTitle: 'Nhân viên Nhân sự hành chính',
              companyName: '',
              companyEmail: 'nhansu@kienthanhtin.com',
              companyWebsite: 'www.kienthanhtin.com',
              companyAddress: '66 An Dương Vương, P. An Lạc, Quận 6, TP. HCM',
              supportPhone: '0919 534 349',
              supportEmail: 'nhansu@kienthanhtin.com',
              companyTaxCode: '0316371367',
              companyPhone: '0919 534 349',
              startDate: applicationData.start_date || '',
              salaryOffer: applicationData.salary_offer || '',
              jobBenefits: 'Lương cạnh tranh, bảo hiểm xã hội đầy đủ'
            };

            // Import and use UnifiedEmailService instead of direct API call
            const { UnifiedEmailService } = await import('./unifiedEmailService');
            const result = await UnifiedEmailService.sendStatusEmail({
              to: candidateData.email,
              candidateName: emailVariables.candidateName,
              templateCode: templateCode,
              variables: emailVariables as Record<string, string>
            });

            if (result.success) {
              console.log(`✅ Email sent successfully to ${candidateData.email}`);
              finalUpsertData.email_sent = true;
            } else {
              console.error(`❌ Email failed: ${result.message}`);
            }
          }
        } catch (emailError) {
          console.error('❌ Email sending error:', emailError);
          // Continue with database update even if email fails
        }

        // Also keep the database trigger as backup
        // The fn_candidate_status_webhook function will handle fallback cases
      } else if (statusChanged) {
        // For other status changes (like back to PENDING), no emails will be triggered
        console.log(
          `Status changed to ${applicationData.status} - no email will be sent (not an email-triggering status)`,
        );
      }

      // For new applications, set initial values
      if (!existingApplication) {
        finalUpsertData.applied_date = new Date().toISOString();
        finalUpsertData.created_at = new Date().toISOString();
        finalUpsertData.email_sent = false;
        finalUpsertData.auto_processed = false;
      }

      let data;

      if (existingApplication) {
        // Update existing application
        const { data: updateData, error: updateError } = await supabase
          .from("applications")
          .update(finalUpsertData)
          .eq("id", existingApplication.id)
          .select()
          .maybeSingle();

        if (updateError) {
          console.error("Database error during update:", updateError);
          console.error("Update error details:", {
            message: updateError.message,
            details: updateError.details,
            hint: updateError.hint,
            code: updateError.code,
          });
          throw updateError;
        }
        if (!updateData) {
          throw new Error("No application row was updated. Please check candidate_id and application id.");
        }
        data = updateData;
        console.log("Application updated successfully:", data);

        // Additional logging for status change debugging
        if (
          statusChanged &&
          ["INTERVIEW", "ACCEPT", "REJECT"].includes(applicationData.status)
        ) {
          console.log("Post-update verification:", {
            applicationId: data.id,
            newStatus: data.status,
            emailSent: data.email_sent,
            autoProcessed: data.auto_processed,
            emailTemplate: data.email_template,
          });
        }
      } else {
        // Create new application
        const { data: insertData, error: insertError } = await supabase
          .from("applications")
          .insert(finalUpsertData)
          .select()
          .maybeSingle();

        if (insertError) {
          console.error("Database error during insert:", insertError);
          console.error("Insert error details:", {
            message: insertError.message,
            details: insertError.details,
            hint: insertError.hint,
            code: insertError.code,
          });
          throw insertError;
        }
        if (!insertData) {
          throw new Error("No application row was inserted. Please check candidate_id and input data.");
        }
        data = insertData;
        console.log("Application created successfully:", data);
      }

      // Log hr_action for tracking (only for email-triggering statuses)
      if (["INTERVIEW", "ACCEPT", "REJECT"].includes(applicationData.status)) {
        const actionType = existingApplication
          ? "STATUS_CHANGE"
          : "APPLICATION_CREATED";
        const oldValue = existingApplication
          ? existingApplication.status
          : null;

        await CandidateService.logHRAction(
          data.id,
          actionType,
          oldValue,
          applicationData.status,
          "SYSTEM",
          existingApplication ? "application_update" : "application_creation",
          {
            candidate_id: candidateId,
            position: applicationData.position,
            previous_status: oldValue,
            new_status: applicationData.status,
            changed_at: new Date().toISOString(),
            email_will_be_sent: true,
          },
        );
      }

      return data;
    } catch (error) {
      console.error("Error updating application status:", error);
      throw error;
    }
  }

  // Search candidates by name or email
  static async searchCandidates(
    searchTerm: string,
  ): Promise<CandidateWithApplication[]> {
    try {
      const { data: candidates, error } = await supabase
        .from("candidates")
        .select("*")
        .or(`full_name.ilike.%${searchTerm}%,email.ilike.%${searchTerm}%`)
        .order("created_at", { ascending: false });

      if (error) throw error;

      if (!candidates || candidates.length === 0) {
        return [];
      }

      // Fetch applications for searched candidates
      const candidateIds = candidates.map((c) => c.id);
      const { data: applications, error: applicationsError } = await supabase
        .from("applications")
        .select("*")
        .in("candidate_id", candidateIds)
        .order("created_at", { ascending: false });

      if (applicationsError) throw applicationsError;

      // Combine with applications
      const candidatesWithApplications: CandidateWithApplication[] =
        candidates.map((candidate) => {
          const candidateApplications =
            applications?.filter((app) => app.candidate_id === candidate.id) ||
            [];
          const latestApplication = candidateApplications[0];

          return {
            ...candidate,
            application: latestApplication,
          };
        });

      return candidatesWithApplications;
    } catch (error) {
      console.error("Error searching candidates:", error);
      throw error;
    }
  }

  // Filter candidates by status
  static async getCandidatesByStatus(
    status: string,
  ): Promise<CandidateWithApplication[]> {
    try {
      const { data: applications, error: applicationsError } = await supabase
        .from("applications")
        .select("*, candidates(*)")
        .eq("status", status)
        .order("created_at", { ascending: false });

      if (applicationsError) throw applicationsError;

      const candidatesWithApplications: CandidateWithApplication[] = (
        applications || []
      ).map((app) => ({
        ...(app.candidates as Candidate),
        application: {
          ...app,
          candidates: undefined, // Remove nested candidates data
        } as Application,
      }));

      return candidatesWithApplications;
    } catch (error) {
      console.error("Error filtering candidates by status:", error);
      throw error;
    }
  }

  // Get Talent Pool candidates (candidates WITHOUT applications)
  static async getTalentPoolCandidates(): Promise<{
    success: boolean;
    data?: CandidateWithApplication[];
    error?: any;
  }> {
    try {
      console.log('🔍 CandidateService: Fetching Talent Pool candidates...');
      
      // Get all candidates with applications
      const result = await this.getCandidatesWithApplications();
      
      if (!result.success || !result.data) {
        console.error('❌ CandidateService: Failed to fetch candidates for Talent Pool');
        return { success: false, error: result.error };
      }

      // Filter candidates WITHOUT any application record
      // Talent Pool = candidates who have NOT created any application yet
      // Dashboard = candidates who HAVE created application (any status: PENDING/INTERVIEW/ACCEPT/REJECT)
      const talentPoolCandidates = result.data.filter(
        (candidate) => candidate.application === null || candidate.application === undefined
      );

      console.log('✅ CandidateService: Talent Pool candidates:', talentPoolCandidates.length);
      console.log('📊 CandidateService: Total candidates:', result.data.length, '| Talent Pool:', talentPoolCandidates.length, '| With applications:', result.data.length - talentPoolCandidates.length);

      return { success: true, data: talentPoolCandidates };
    } catch (error) {
      console.error("❌ CandidateService: Error fetching Talent Pool candidates:", error);
      return { success: false, error };
    }
  }

  // Get Talent Pool candidates with pagination
  static async getTalentPoolCandidatesPaginated(
    params: PaginationParams
  ): Promise<PaginatedResult<CandidateWithApplication>> {
    try {
      const { 
        page = 1, 
        pageSize = 20, 
        sortBy = 'created_at', 
        sortOrder = 'desc',
        searchTerm,
        positionFilter
      } = params;
      
      console.log(`🔍 CandidateService: Fetching paginated Talent Pool (page ${page}, size ${pageSize}, filters:`, {
        searchTerm,
        positionFilter
      });

      // Get all talent pool candidates first (filter logic)
      const allResult = await this.getTalentPoolCandidates();
      
      if (!allResult.success || !allResult.data) {
        return {
          success: false,
          data: [],
          total: 0,
          page,
          pageSize,
          totalPages: 0,
          error: allResult.error
        };
      }

      let filteredCandidates = allResult.data;

      // ⭐ Apply search filter
      if (searchTerm && searchTerm.trim() !== '') {
        const searchLower = searchTerm.toLowerCase().trim();
        filteredCandidates = filteredCandidates.filter(candidate =>
          candidate.full_name?.toLowerCase().includes(searchLower) ||
          candidate.email?.toLowerCase().includes(searchLower)
        );
      }

      // ⭐ POSITION FILTER - Use correct field: suggested_position
      if (positionFilter && positionFilter !== 'all') {
        console.log(`🎯 Applying position filter: "${positionFilter}"`);
        console.log(`📊 Before filter: ${filteredCandidates.length} candidates`);

        // 🔍 DEBUG: Log first 3 candidates' position data
        filteredCandidates.slice(0, 3).forEach((c, idx) => {
          console.log(`   Candidate ${idx + 1}: ${c.full_name}`);
          console.log(`      - suggested_position: "${(c as any).suggested_position || 'NULL'}"`);
          console.log(`      - position: "${(c as any).position || 'NULL'}"`);
        });

        filteredCandidates = filteredCandidates.filter(candidate => {
          const positionLower = positionFilter.toLowerCase().trim();
          let matches = false;
          let matchSource = '';

          // 🔄 MATCHING: Check suggested_position (AI-extracted from CV)

          // SOURCE 1: suggested_position (CORRECT FIELD from candidates table)
          if ((candidate as any).suggested_position) {
            const candidatePosition = (candidate as any).suggested_position.toLowerCase().trim();
            if (candidatePosition.includes(positionLower) || positionLower.includes(candidatePosition)) {
              matches = true;
              matchSource = 'suggested_position';
            }
          }
          
          // SOURCE 3: Full name contains position (for generic matches)
          if (!matches) {
            const fullName = (candidate as any).full_name?.toLowerCase() || '';
            // Check if position is mentioned in name context (very loose matching)
            if (positionLower.length > 3 && fullName.includes(positionLower.substring(0, 4))) {
              matches = true;
              matchSource = 'name_context';
            }
          }
          
          // SOURCE 4: Applications position (for candidates with applications)
          if (!matches && (candidate as any).applications && (candidate as any).applications.length > 0) {
            const hasMatchingApp = (candidate as any).applications.some((app: any) => {
              const appPos = app.position?.toLowerCase()?.trim();
              return appPos && (appPos.includes(positionLower) || positionLower.includes(appPos));
            });
            if (hasMatchingApp) {
              matches = true;
              matchSource = 'applications.position';
            }
          }
          
          // SOURCE 5: Profile industry matching
          if (!matches) {
            const profile = (candidate as any).candidate_profiles || candidate.profile;
            if (profile) {
              const industries = profile.preferred_industries?.toLowerCase()?.trim() || '';
              const objectives = profile.career_objectives?.toLowerCase()?.trim() || '';
              
              if (industries.includes(positionLower) || objectives.includes(positionLower)) {
                matches = true;
                matchSource = 'profile_data';
              }
            }
          }
          
          // 🎯 FALLBACK: If no strict match, include candidate if they have ANY position data
          // This ensures we don't exclude candidates just because of minor naming differences
          if (!matches) {
            const hasAnyPositionData = !!(
              (candidate as any).position || 
              (candidate as any).position_applied ||
              (candidate as any).suggested_position ||
              ((candidate as any).candidate_profiles?.preferred_industries) ||
              ((candidate as any).applications?.length > 0)
            );
            
            if (hasAnyPositionData) {
              // For now, be more lenient - include if they have position data
              // matches = true;
              // matchSource = 'has_position_data';
            }
          }
          
          // Simple debug log (only log matches, not every candidate)
          if (matches) {
            console.log(`✅ Match: ${candidate.full_name} via ${matchSource}`);
          }

          return matches;
        });

        console.log(`🔍 After position filter: ${filteredCandidates.length} candidates match "${positionFilter}" (filtered from ${allResult.data.length} total)`);
      }

      const total = filteredCandidates.length;
      const totalPages = Math.ceil(total / pageSize);

      // Apply sorting
      const sortedCandidates = [...filteredCandidates].sort((a, b) => {
        const aValue = (a as any)[sortBy];
        const bValue = (b as any)[sortBy];
        
        if (sortOrder === 'asc') {
          return aValue > bValue ? 1 : -1;
        } else {
          return aValue < bValue ? 1 : -1;
        }
      });

      // Apply pagination
      const from = (page - 1) * pageSize;
      const to = from + pageSize;
      const paginatedCandidates = sortedCandidates.slice(from, to);

      console.log(`✅ CandidateService: Returning ${paginatedCandidates.length}/${total} Talent Pool candidates (filtered from ${allResult.data.length})`);

      return {
        success: true,
        data: paginatedCandidates,
        total,
        page,
        pageSize,
        totalPages
      };
    } catch (error) {
      console.error("❌ CandidateService: Error fetching paginated Talent Pool:", error);
      return {
        success: false,
        data: [],
        total: 0,
        page: params.page,
        pageSize: params.pageSize,
        totalPages: 0,
        error
      };
    }
  }

  // Delete candidate and all related data
  static async deleteCandidate(candidateId: string): Promise<void> {
    try {
      console.log(`🗑️ Deleting candidate and all associated data: ${candidateId}`);
      
      // Delete in correct order due to foreign key constraints
      // 1. Delete CV files from storage FIRST (before database records)
      try {
        const cvStorageService = (await import('./cvStorageService')).CVStorageService.getInstance();
        const cvDeleteResult = await cvStorageService.deleteCV(candidateId);
        if (cvDeleteResult.success) {
          console.log(`✅ CV files deleted for candidate: ${candidateId}`);
        } else {
          console.warn(`⚠️ CV deletion warning for ${candidateId}:`, cvDeleteResult.error);
        }
      } catch (cvError) {
        console.warn(`⚠️ CV deletion failed for ${candidateId}:`, cvError);
        // Continue with database deletion even if CV deletion fails
      }

      // 2. Delete applications
      const { error: applicationsError } = await supabase
        .from("applications")
        .delete()
        .eq("candidate_id", candidateId);

      if (applicationsError) throw applicationsError;
      console.log(`✅ Applications deleted for candidate: ${candidateId}`);

      // 3. Delete candidate profiles
      const { error: profileError } = await supabase
        .from("candidate_profiles")
        .delete()
        .eq("candidate_id", candidateId);

      if (profileError) throw profileError;
      console.log(`✅ Profile deleted for candidate: ${candidateId}`);

      // 4. Finally delete the candidate record
      const { error: candidateError } = await supabase
        .from("candidates")
        .delete()
        .eq("id", candidateId);

      if (candidateError) throw candidateError;
      console.log(`✅ Candidate record deleted: ${candidateId}`);
    } catch (error) {
      console.error("Error deleting candidate:", error);
      throw error;
    }
  }
}
