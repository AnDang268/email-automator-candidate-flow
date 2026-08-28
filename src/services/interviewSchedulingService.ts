/**
 * 📅 Interview Scheduling Service
 *
 * Manages interview scheduling, auto-assignment, and email notifications
 * Part of the multi-round interview routing system
 */

import { supabase } from "@/integrations/supabase/client";
import type { EvaluationStage } from "@/types/evaluation";
import { toast } from "sonner";
import { CalendarEventService } from "./calendarEventService";
import { companyInfoService } from "./companyInfoService";
import { UnifiedEmailService } from "./unifiedEmailService";
import { generateGoogleCalendarUrl, generateIcsContent } from "@/utils/calendarUtils";

// ============================================================================
// Types & Interfaces
// ============================================================================

export interface InterviewSchedule {
  id: string;
  candidate_id: string;
  application_id?: string;
  evaluation_id?: string;

  interview_round: string; // Now supports dynamic stages from routing templates
  scheduled_date: string; // Date
  scheduled_time: string; // Time
  duration_minutes: number;

  location_type:
    | "office"
    | "google_meet"
    | "zoom"
    | "microsoft_teams"
    | "other";
  location: string;
  meeting_link?: string;

  interviewer_id: string;
  interviewer_name: string;
  interviewer_email: string;
  interviewer_phone?: string;
  interviewer_role?: string;

  status:
    | "scheduled"
    | "confirmed"
    | "completed"
    | "cancelled"
    | "rescheduled"
    | "no_show";

  invitation_sent_at?: string;
  reminder_sent_at?: string;
  confirmed_at?: string;
  completed_at?: string;
  cancelled_at?: string;

  notes?: string;
  cancellation_reason?: string;
  reschedule_count: number;

  created_at: string;
  updated_at: string;
  created_by?: string;
}

export interface InterviewerOption {
  id: string;
  interviewer_code: string;
  full_name: string;
  position_title: string;
  email: string;
  phone?: string;
  extension?: string;
  department_id?: number;
  department_name?: string;
  department_code?: string;
  can_send_emails?: boolean;
  can_be_hr_contact?: boolean;
  pendingInterviews?: number;
}

export interface CreateInterviewScheduleInput {
  candidateId: string;
  candidateName: string;
  candidateEmail: string;
  candidatePhone?: string;
  candidateGender?: string; // Added for correct title generation
  position: string;
  applicationId?: string;
  evaluationId?: string;

  interviewRound: string; // Now supports dynamic stages from routing templates
  scheduledDate: Date;
  scheduledTime: string;
  durationMinutes: number;

  locationType: "office" | "google_meet" | "zoom" | "microsoft_teams" | "other";
  location: string;
  meetingLink?: string;

  interviewerId: string;
  interviewerName: string;
  interviewerEmail: string;
  interviewerPhone?: string;
  interviewerRole?: string;

  notes?: string;

  // Email notification config
  emailConfig?: {
    sendToInterviewer: boolean;
    sendToCandidate: boolean;
  };
}

interface ServiceResult<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

// ============================================================================
// Interview Routing Rules (Cache)
// ============================================================================

interface RoutingRule {
  nextStage: EvaluationStage | null;
  requiresInterviewer: boolean;
  defaultRoles: string[];
  assignedInterviewerIds?: string[];
  autoSelectFromPool?: boolean;
  stageName?: string; // Human-readable stage name from routing_templates
}

// In-memory cache for routing rules
let cachedRoutingRules: Record<string, RoutingRule> | null = null;
let lastCacheTime: number = 0;
const CACHE_DURATION_MS = 5 * 60 * 1000; // 5 minutes

// Fallback hardcoded rules (used if database is unavailable)
const FALLBACK_ROUTING_RULES: Record<string, RoutingRule> = {
  screening: {
    nextStage: "interview_r1" as const,
    requiresInterviewer: true,
    defaultRoles: [
      "technical_lead",
      "senior_developer",
      "team_lead",
      "manager",
    ],
  },
  interview_r1: {
    nextStage: "interview_r2" as const,
    requiresInterviewer: true,
    defaultRoles: ["manager", "director", "department_head", "technical_lead"],
  },
  interview_r2: {
    nextStage: "final_decision" as const,
    requiresInterviewer: false,
    defaultRoles: ["director", "ceo", "department_head", "hr_manager"],
  },
  final_decision: {
    nextStage: null,
    requiresInterviewer: false,
    defaultRoles: [],
  },
};

// ============================================================================
// Service Class
// ============================================================================

export class InterviewSchedulingService {
  // ==========================================================================
  // Routing Rules Management
  // ==========================================================================

  /**
   * Load routing rules from database (with caching)
   */
  private static async loadRoutingRules(): Promise<
    Record<string, RoutingRule>
  > {
    // Return cached rules if still valid
    const now = Date.now();
    if (cachedRoutingRules && now - lastCacheTime < CACHE_DURATION_MS) {
      return cachedRoutingRules;
    }

    try {
      console.log(
        "[InterviewScheduling] Loading routing rules from database...",
      );

      const { data, error } = await supabase
        .from("interview_routing_rules")
        .select("*")
        .eq("is_active", true);

      if (error) throw error;

      if (!data || data.length === 0) {
        console.warn(
          "[InterviewScheduling] No routing rules found, using fallback",
        );
        return FALLBACK_ROUTING_RULES;
      }

      // Transform database rules to service format
      const rules: Record<string, RoutingRule> = {};
      for (const rule of data) {
        rules[rule.stage] = {
          nextStage: rule.next_stage as EvaluationStage | null,
          requiresInterviewer: rule.requires_interviewer,
          defaultRoles: Array.isArray(rule.default_roles)
            ? rule.default_roles
            : [],
          assignedInterviewerIds: Array.isArray(rule.assigned_interviewer_ids)
            ? rule.assigned_interviewer_ids
            : [],
          autoSelectFromPool: rule.auto_select_from_pool ?? true,
          stageName: rule.stage_name, // Add human-readable stage name
        };
      }

      // Cache the rules
      cachedRoutingRules = rules;
      lastCacheTime = now;

      console.log(
        "[InterviewScheduling] Routing rules loaded:",
        Object.keys(rules),
      );
      return rules;
    } catch (error) {
      console.error(
        "[InterviewScheduling] Error loading routing rules:",
        error,
      );
      console.warn("[InterviewScheduling] Using fallback routing rules");
      return FALLBACK_ROUTING_RULES;
    }
  }

  /**
   * Clear routing rules cache (call after updating rules)
   */
  static clearRoutingCache(): void {
    cachedRoutingRules = null;
    lastCacheTime = 0;
    console.log("[InterviewScheduling] Routing rules cache cleared");
  }

  /**
   * Get human-readable stage name from routing rules
   * Returns cached stage name if available, otherwise returns the stage code itself
   */
  static async getStageName(stage: string): Promise<string> {
    try {
      // Load routing rules (will use cache if valid)
      const rules = await this.loadRoutingRules();

      // Return stage name if found, otherwise return stage code
      return rules[stage]?.stageName || stage;
    } catch (error) {
      console.warn(
        "[InterviewScheduling] Error getting stage name, using stage code:",
        error,
      );
      return stage;
    }
  }

  // ==========================================================================
  // Auto-Assign Interviewer
  // ==========================================================================

  /**
   * Get suggested interviewers for next round based on load balancing
   */
  static async getSuggestedInterviewers(
    nextRound: string, // Accept any stage name, not just interview_r1/r2
    departmentId?: string,
    routingTemplateId?: string, // Add routing template ID for department-specific rules
  ): Promise<ServiceResult<InterviewerOption[]>> {
    try {
      console.log(
        "[InterviewScheduling] Getting interviewers for stage:",
        nextRound,
        "dept:",
        departmentId,
        "template:",
        routingTemplateId,
      );

      // DIRECT QUERY: Get routing rule for the specific stage being scheduled
      // Query by routing_template_id first (most specific), then fallback
      let ruleData = null;
      let ruleError = null;

      // Try 1: Query by stage AND routing_template_id (most specific)
      if (routingTemplateId) {
        const result = await supabase
          .from("interview_routing_rules")
          .select("*")
          .eq("stage", nextRound)
          .eq("routing_template_id", routingTemplateId)
          .eq("is_active", true)
          .maybeSingle();

        ruleData = result.data;
        ruleError = result.error;

        if (ruleData) {
          console.log(
            "[InterviewScheduling] Found rule by template_id:",
            routingTemplateId,
          );
        }
      }

      // Try 2: Query by stage AND department_id
      if (!ruleData && departmentId) {
        const deptId = parseInt(String(departmentId));
        const result = await supabase
          .from("interview_routing_rules")
          .select("*")
          .eq("stage", nextRound)
          .eq("department_id", deptId)
          .eq("is_active", true)
          .maybeSingle();

        if (!result.error && result.data) {
          ruleData = result.data;
          console.log(
            "[InterviewScheduling] Found rule by department_id:",
            deptId,
          );
        }
      }

      // Try 3: Query by stage only (get first one with assigned_interviewer_ids if possible)
      if (!ruleData) {
        const result = await supabase
          .from("interview_routing_rules")
          .select("*")
          .eq("stage", nextRound)
          .eq("is_active", true)
          .order("created_at", { ascending: false })
          .limit(10); // Get multiple to find one with assigned IDs

        if (!result.error && result.data && result.data.length > 0) {
          // Prefer rule with assigned_interviewer_ids
          ruleData =
            result.data.find(
              (r) =>
                r.assigned_interviewer_ids &&
                r.assigned_interviewer_ids.length > 0,
            ) || result.data[0];
          console.log(
            "[InterviewScheduling] Found rule by stage only, hasAssignedIds:",
            ruleData.assigned_interviewer_ids?.length > 0,
          );
        }
      }

      let routingRule: RoutingRule;

      if (ruleError || !ruleData) {
        console.warn(
          `[InterviewScheduling] No routing rule found for stage "${nextRound}", using defaults`,
        );
        // Create a default rule
        routingRule = {
          nextStage: null,
          requiresInterviewer: true,
          defaultRoles: ["hr", "manager", "interviewer"],
          assignedInterviewerIds: [],
          autoSelectFromPool: true,
        };
      } else {
        console.log("[InterviewScheduling] Using routing rule:", {
          id: ruleData.id,
          stage: ruleData.stage,
          stage_name: ruleData.stage_name,
          routing_template_id: ruleData.routing_template_id,
          assigned_interviewer_ids: ruleData.assigned_interviewer_ids,
          default_roles: ruleData.default_roles,
          requires_interviewer: ruleData.requires_interviewer,
        });

        routingRule = {
          nextStage: ruleData.next_stage as EvaluationStage | null,
          requiresInterviewer: ruleData.requires_interviewer,
          defaultRoles: Array.isArray(ruleData.default_roles)
            ? ruleData.default_roles
            : [],
          assignedInterviewerIds: Array.isArray(
            ruleData.assigned_interviewer_ids,
          )
            ? ruleData.assigned_interviewer_ids
            : [],
          autoSelectFromPool: ruleData.auto_select_from_pool ?? true,
        };
      }

      if (!routingRule.requiresInterviewer) {
        return {
          success: true,
          data: [],
          message: "No interviewer required for this stage",
        };
      }

      // Query company_contacts for potential interviewers
      let contacts: any[] = [];

      // PRIORITY 1: If routing rule has assigned_interviewer_ids, query directly by those IDs
      if (
        routingRule.assignedInterviewerIds &&
        routingRule.assignedInterviewerIds.length > 0
      ) {
        console.log(
          "[InterviewScheduling] Querying by assigned_interviewer_ids:",
          routingRule.assignedInterviewerIds,
        );

        const { data: assignedContacts, error: assignedError } = await supabase
          .from("company_contacts")
          .select("*")
          .in("id", routingRule.assignedInterviewerIds);

        if (assignedError) {
          console.warn(
            "[InterviewScheduling] Error querying assigned interviewers:",
            assignedError,
          );
        } else if (assignedContacts && assignedContacts.length > 0) {
          contacts = assignedContacts;
          console.log(
            "[InterviewScheduling] Found",
            contacts.length,
            "assigned interviewers from routing rules",
          );
        }
      }

      // PRIORITY 2: If no assigned IDs or query failed, try general query
      if (contacts.length === 0) {
        console.log(
          "[InterviewScheduling] No assigned interviewers, querying all contacts...",
        );

        let queryError: any = null;

        try {
          let query = supabase
            .from("company_contacts")
            .select("*")
            .eq("is_active", true)
            .eq("can_be_interviewer", true);

          // Filter by department if specified
          if (departmentId) {
            query = query.eq("department_id", departmentId);
          }

          const result = await query;
          contacts = result.data || [];
          queryError = result.error;
        } catch (err) {
          console.warn(
            "[InterviewScheduling] Query with can_be_interviewer failed, falling back:",
            err,
          );
          queryError = err;
        }

        // Fallback: If can_be_interviewer column doesn't exist or query failed
        if (queryError || contacts.length === 0) {
          console.log("[InterviewScheduling] Fallback: querying all contacts");

          // Try basic query without column filters
          const { data: allContacts, error: allError } = await supabase
            .from("company_contacts")
            .select("*");

          if (allError) {
            throw allError;
          }

          // Filter in JS
          if (allContacts && allContacts.length > 0) {
            const hasIsActive = "is_active" in allContacts[0];
            const hasIsInterviewer = "is_interviewer" in allContacts[0];
            const hasCanBeInterviewer = "can_be_interviewer" in allContacts[0];

            if (hasCanBeInterviewer && hasIsActive) {
              contacts = allContacts.filter(
                (c: any) =>
                  c.can_be_interviewer === true && c.is_active !== false,
              );
            } else if (hasIsInterviewer && hasIsActive) {
              contacts = allContacts.filter(
                (c: any) => c.is_interviewer === true && c.is_active !== false,
              );
            } else if (hasIsActive) {
              contacts = allContacts.filter((c: any) => c.is_active !== false);
            } else {
              contacts = allContacts;
            }

            // Filter by department if specified
            if (departmentId && contacts.length > 0) {
              const deptIdNum = parseInt(String(departmentId));
              contacts = contacts.filter(
                (c: any) =>
                  c.department_id === deptIdNum ||
                  c.department_id === departmentId,
              );
            }
          } else {
            contacts = [];
          }

          console.log(
            "[InterviewScheduling] Fallback found:",
            contacts.length,
            "contacts",
          );
        }
      }

      if (!contacts || contacts.length === 0) {
        return {
          success: false,
          error:
            "No available interviewers found. Please check interview_routing_rules.assigned_interviewer_ids or company_contacts table.",
          data: [],
        };
      }

      // PRIORITY 3: If not using assigned pool, filter by default roles
      let filteredContacts = contacts;
      const hasAssignedPool =
        routingRule.assignedInterviewerIds &&
        routingRule.assignedInterviewerIds.length > 0;

      if (
        !hasAssignedPool &&
        routingRule.defaultRoles &&
        routingRule.defaultRoles.length > 0
      ) {
        filteredContacts = contacts.filter((contact) => {
          const positionCode = contact.position_code?.toLowerCase() || "";
          const positionTitle = contact.position_title?.toLowerCase() || "";

          return routingRule.defaultRoles.some((role) => {
            const roleWords = role.toLowerCase().replace(/_/g, " ").split(" ");

            // Match if position code or title contains any of the role words
            return roleWords.some(
              (word) =>
                positionCode.includes(word) || positionTitle.includes(word),
            );
          });
        });

        console.log("[InterviewScheduling] Filter by roles:", {
          totalContacts: contacts.length,
          filteredCount: filteredContacts.length,
          routingRoles: routingRule.defaultRoles,
        });

        // If no one matches roles, use all contacts
        if (filteredContacts.length === 0) {
          filteredContacts = contacts;
        }
      }

      const interviewerContacts = filteredContacts;

      // Load balancing: Get pending interview count for each
      const interviewersWithLoad = await Promise.all(
        interviewerContacts.map(async (contact) => {
          const { count } = await supabase
            .from("interview_schedules")
            .select("*", { count: "exact", head: true })
            .eq("interviewer_id", contact.id)
            .in("status", ["scheduled", "confirmed"]);

          // Handle both old and new schema
          const interviewer: InterviewerOption = {
            id: contact.id,
            interviewer_code:
              contact.employee_code ||
              contact.position_code ||
              String(contact.id).substring(0, 8),
            full_name: contact.full_name,
            position_title: contact.position_title || "",
            email: contact.email,
            phone: contact.phone || undefined,
            extension: contact.extension || undefined,
            department_id: contact.department_id || undefined,
            department_name:
              (contact.departments as any)?.name || contact.department,
            department_code: (contact.departments as any)?.code,
            can_send_emails: contact.can_send_emails ?? false,
            can_be_hr_contact: contact.can_be_hr_contact ?? false,
            pendingInterviews: count || 0,
          };

          return interviewer;
        }),
      );

      // Sort by pending count (ascending) - least busy first
      interviewersWithLoad.sort(
        (a, b) => (a.pendingInterviews || 0) - (b.pendingInterviews || 0),
      );

      return {
        success: true,
        data: interviewersWithLoad,
        message: `Found ${interviewersWithLoad.length} available interviewers`,
      };
    } catch (error) {
      console.error("Error getting suggested interviewers:", error);
      return {
        success: false,
        error:
          error instanceof Error ? error.message : "Failed to get interviewers",
        data: [],
      };
    }
  }

  // ==========================================================================
  // Create Interview Schedule
  // ==========================================================================

  /**
   * Schedule an interview and send notifications
   */
  static async scheduleInterview(
    input: CreateInterviewScheduleInput,
  ): Promise<ServiceResult<InterviewSchedule>> {
    try {
      console.log(
        "[InterviewScheduling] Starting scheduleInterview with input:",
        {
          candidateId: input.candidateId,
          interviewRound: input.interviewRound,
          scheduledDate: input.scheduledDate,
          scheduledTime: input.scheduledTime,
          interviewerId: input.interviewerId,
        },
      );

      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) {
        console.error("[InterviewScheduling] User not authenticated");
        throw new Error("User not authenticated");
      }
      console.log(
        "[InterviewScheduling] User authenticated:",
        userData.user.id,
      );

      // Validate date is not in the past
      const scheduleDateStr = input.scheduledDate.toISOString().split("T")[0];
      console.log(
        "[InterviewScheduling] Schedule date string:",
        scheduleDateStr,
      );

      const scheduleDateTime = new Date(
        `${scheduleDateStr}T${input.scheduledTime}`,
      );
      console.log("[InterviewScheduling] Schedule datetime:", scheduleDateTime);

      if (scheduleDateTime < new Date()) {
        console.warn("[InterviewScheduling] Date is in the past");
        return {
          success: false,
          error: "Cannot schedule interview in the past",
        };
      }

      // Check for duplicate interview schedules (same stage + date + time)
      console.log("[InterviewScheduling] Checking for existing schedules...");
      const scheduledDateStr = input.scheduledDate.toISOString().split("T")[0];

      const { data: existingSchedules, error: checkError } = await supabase
        .from("interview_schedules")
        .select("id, interview_round, scheduled_date, scheduled_time, status")
        .eq("candidate_id", input.candidateId)
        .eq("interview_round", input.interviewRound)
        .in("status", ["scheduled", "confirmed", "rescheduled"])
        .limit(10);

      if (checkError) {
        console.warn(
          "[InterviewScheduling] Error checking existing schedules:",
          checkError,
        );
      } else if (existingSchedules && existingSchedules.length > 0) {
        // Check for exact duplicate (same stage + date + time + interviewer)
        const exactDuplicate = existingSchedules.find(
          (existing) =>
            existing.scheduled_date === scheduledDateStr &&
            existing.scheduled_time === input.scheduledTime,
        );

        if (exactDuplicate) {
          // Block: exact duplicate found
          const existingDate = new Date(
            exactDuplicate.scheduled_date,
          ).toLocaleDateString("vi-VN");
          console.warn(
            "[InterviewScheduling] Exact duplicate found:",
            exactDuplicate,
          );
          return {
            success: false,
            error: `Ứng viên đã có lịch phỏng vấn ${input.interviewRound} vào ngày ${existingDate} lúc ${exactDuplicate.scheduled_time} (trùng hoàn toàn). Vui lòng chọn ngày/giờ khác.`,
          };
        }

        // Check if same interviewer already has this slot booked for another candidate
        const { data: interviewerConflict } = await supabase
          .from("interview_schedules")
          .select("id, interviewer_name, scheduled_date, scheduled_time")
          .eq("interviewer_id", input.interviewerId)
          .eq("scheduled_date", scheduledDateStr)
          .eq("scheduled_time", input.scheduledTime)
          .in("status", ["scheduled", "confirmed", "rescheduled"])
          .limit(1)
          .single();

        if (interviewerConflict) {
          const conflictDate = new Date(
            interviewerConflict.scheduled_date,
          ).toLocaleDateString("vi-VN");
          console.warn(
            "[InterviewScheduling] Interviewer conflict found:",
            interviewerConflict,
          );
          return {
            success: false,
            error: `Người phỏng vấn ${input.interviewerName} đã có lịch vào ngày ${conflictDate} lúc ${interviewerConflict.scheduled_time}. Vui lòng chọn giờ khác.`,
          };
        }

        // Auto-cancel old schedules with different date/time (reschedule flow)
        console.log(
          "[InterviewScheduling] Found existing schedules with different date/time, auto-canceling:",
          existingSchedules,
        );

        for (const existing of existingSchedules) {
          const { error: cancelError } = await supabase
            .from("interview_schedules")
            .update({
              status: "cancelled",
              cancelled_at: new Date().toISOString(),
              cancellation_reason:
                "Automatically cancelled - rescheduled to new date/time",
            })
            .eq("id", existing.id);

          if (cancelError) {
            console.error(
              "[InterviewScheduling] Error canceling old schedule:",
              cancelError,
            );
          } else {
            const existingDate = new Date(
              existing.scheduled_date,
            ).toLocaleDateString("vi-VN");
            console.log(
              `[InterviewScheduling] Cancelled old schedule: ${existingDate} ${existing.scheduled_time}`,
            );
          }
        }

        toast.info(
          `Đã tự động hủy ${existingSchedules.length} lịch phỏng vấn cũ cho ${input.interviewRound}`,
        );
      }
      console.log("[InterviewScheduling] Proceeding to create new schedule");

      // Create interview schedule record
      console.log("[InterviewScheduling] Inserting into database...");
      const { data: schedule, error: createError } = await supabase
        .from("interview_schedules")
        .insert({
          candidate_id: input.candidateId,
          application_id: input.applicationId || null,
          evaluation_id: input.evaluationId || null,

          interview_round: input.interviewRound,
          scheduled_date: input.scheduledDate.toISOString().split("T")[0],
          scheduled_time: input.scheduledTime,
          duration_minutes: input.durationMinutes,

          location_type: input.locationType,
          location: input.location,
          meeting_link: input.meetingLink || null,

          interviewer_id: input.interviewerId,
          interviewer_name: input.interviewerName,
          interviewer_email: input.interviewerEmail,
          interviewer_phone: input.interviewerPhone || null,
          interviewer_role: input.interviewerRole || null,

          status: "scheduled",
          notes: input.notes || null,
          reschedule_count: 0,

          created_by: userData.user.id,
        })
        .select()
        .single();

      if (createError) {
        console.error(
          "[InterviewScheduling] Database insert error:",
          createError,
        );

        // Provide user-friendly error messages based on error type
        let userMessage = "Không thể tạo lịch phỏng vấn";

        if (createError.code === "23514") {
          // CHECK constraint violation
          userMessage = `Lỗi ràng buộc dữ liệu: Vòng phỏng vấn "${input.interviewRound}" không hợp lệ. Vui lòng apply migration 20251117000002_fix_interview_round_constraint.sql để hỗ trợ các vòng tùy chỉnh.`;
        } else if (createError.code === "42501") {
          // RLS policy violation
          userMessage =
            "Bạn không có quyền tạo lịch phỏng vấn. Vui lòng kiểm tra role của bạn.";
        } else if (createError.code === "23503") {
          // Foreign key violation
          userMessage =
            "Dữ liệu tham chiếu không hợp lệ (ứng viên, người phỏng vấn không tồn tại).";
        } else {
          userMessage = `Lỗi database: ${createError.message} (${createError.code})`;
        }

        throw new Error(userMessage);
      }

      console.log(
        "[InterviewScheduling] Schedule created successfully:",
        schedule.id,
      );

      // Update evaluation record if provided
      if (input.evaluationId) {
        console.log(
          "[InterviewScheduling] Updating evaluation record:",
          input.evaluationId,
        );
        const { error: evalError } = await supabase
          .from("candidate_evaluations")
          .update({
            next_interview_date: scheduleDateTime.toISOString(),
            next_interview_round: input.interviewRound,
            next_interviewer_id: input.interviewerId,
            next_interviewer_name: input.interviewerName,
            interview_schedule_id: schedule.id,
          })
          .eq("id", input.evaluationId);

        if (evalError) {
          console.warn(
            "[InterviewScheduling] Error updating evaluation (non-critical):",
            evalError,
          );
        }
      }

      // Update candidate current stage
      console.log("[InterviewScheduling] Updating candidate stage...");
      const { error: candidateError } = await supabase
        .from("candidates")
        .update({
          current_stage: input.interviewRound,
          current_stage_updated_at: new Date().toISOString(),
          next_interview_scheduled: true,
        })
        .eq("id", input.candidateId);

      if (candidateError) {
        console.warn(
          "[InterviewScheduling] Error updating candidate (non-critical):",
          candidateError,
        );
      }

      // Send email notifications
      console.log("[InterviewScheduling] Sending email notifications...");
      try {
        await this.sendInterviewNotifications(schedule, input);
        console.log("✅ Email notifications sent successfully");
      } catch (emailError) {
        console.error("❌ Error sending email notifications:", emailError);
        toast.error(
          "Lịch phỏng vấn đã tạo nhưng gửi email thất bại. Vui lòng gửi thủ công.",
        );
        // Don't fail - schedule was already created
      }

      // Automatically create calendar event from interview schedule
      try {
        console.log(
          "📅 Creating calendar event for interview schedule:",
          schedule.id,
        );
        const calendarResult =
          await CalendarEventService.createEventFromInterview(schedule.id);

        if (calendarResult.success) {
          console.log(
            "✅ Calendar event created successfully:",
            calendarResult.data?.id,
          );
          toast.success("Đã tạo sự kiện trên Calendar");
        } else {
          console.error(
            "❌ Calendar event creation failed:",
            calendarResult.error,
          );
          toast.warning(
            `Lịch đã tạo nhưng không thể thêm vào Calendar: ${calendarResult.error}`,
          );
          // Don't fail the entire operation if calendar creation fails
        }
      } catch (calendarError) {
        console.error("❌ Error creating calendar event:", calendarError);
        toast.warning(
          "Lịch đã tạo nhưng không thể thêm vào Calendar. Vui lòng thêm thủ công.",
        );
        // Don't fail the entire operation if calendar creation fails
      }

      return {
        success: true,
        data: schedule,
        message: "Interview scheduled successfully",
      };
    } catch (error) {
      console.error("Error scheduling interview:", error);
      return {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to schedule interview",
      };
    }
  }

  // ==========================================================================
  // Email Notifications
  // ==========================================================================

  /**
   * Send email notifications for interview schedule
   */
  private static async sendInterviewNotifications(
    schedule: InterviewSchedule,
    input: CreateInterviewScheduleInput,
  ): Promise<void> {
    try {
      console.log(
        "📧 Sending interview notifications for schedule:",
        schedule.id,
      );

      // Get email config - default to sending to interviewer only
      const emailConfig = input.emailConfig || {
        sendToInterviewer: true,
        sendToCandidate: false,
      };

      console.log("📧 Email config:", emailConfig);

      // If both are disabled, skip entirely
      if (!emailConfig.sendToInterviewer && !emailConfig.sendToCandidate) {
        console.log("⏸️ Email notifications disabled by user config");
        return;
      }

      // Format date and time
      const interviewDate = new Date(schedule.scheduled_date);
      const formattedDate = interviewDate.toLocaleDateString("vi-VN", {
        weekday: "long",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });

      // Convert interview round to Vietnamese (use dynamic stage name from database)
      const interviewRoundLabel = await this.getStageName(input.interviewRound);

      // Get HR contact info and company variables using the SERVICE
      const companyVariablesResult =
        await companyInfoService.getEmailVariables();
      // Fallback object to ensure we don't crash if service fails
      const baseCompanyVariables =
        companyVariablesResult.success && companyVariablesResult.data
          ? companyVariablesResult.data
          : {
              companyName: "Công ty TNHH Kiên Thành Tín",
              companyAddress: "30 Đường số 5, Phường Bình Phú, TP.HCM",
              companyWebsite: "www.kienthanhtin.com",
              companyEmail: "nhansu@kienthanhtin.com",
              hrManagerName: "Phòng Nhân sự",
              hrManagerTitle: "HR Department",
              contactPhone: "0919 534 349",
              // Missing many fields but better than nothing
            };

      // Map gender to Vietnamese title
      const getCandidateTitle = (gender?: string): string => {
        const g = gender?.toLowerCase();
        if (g === "male" || g === "nam") return "Anh";
        if (g === "female" || g === "nữ" || g === "nu") return "Chị";
        return "Anh/Chị";
      };

      const candidateTitle = getCandidateTitle(input.candidateGender);

      // Prepare meeting link HTML
      const meetingLinkHtml = input.meetingLink
        ? `<p>🔗 Link tham gia: <a href="${input.meetingLink}">${input.meetingLink}</a></p>`
        : "";

      const meetingLinkText = input.meetingLink
        ? `🔗 Link tham gia: ${input.meetingLink}`
        : "";

      // Get base URL for links
      const baseUrl = window.location.origin || "http://localhost:5173";

      // 1. Send INTERVIEWER_ASSIGNMENT to interviewer (if enabled)
      if (emailConfig.sendToInterviewer) {
        console.log(
          `→ Sending INTERVIEWER_ASSIGNMENT to ${input.interviewerEmail}`,
        );

        // Generate Google Calendar Link and ICS attachment
        const gcalLink = generateGoogleCalendarUrl({
          title: `Phỏng vấn Vòng ${interviewRoundLabel}: ${input.candidateName} - ${input.position}`,
          description: `Phỏng vấn ứng viên: ${input.candidateName}\nVị trí: ${input.position}\nVòng: ${interviewRoundLabel}\nNgười phỏng vấn: ${input.interviewerName}\nHồ sơ ứng viên: ${baseUrl}/candidates/${input.candidateId}\nForm đánh giá: ${baseUrl}/evaluations?candidate=${input.candidateId}\n${input.notes ? `Ghi chú: ${input.notes}` : ""}`,
          startDate: schedule.scheduled_date,
          startTime: schedule.scheduled_time.substring(0, 5),
          durationMinutes: schedule.duration_minutes,
          location: schedule.location || "Online",
          attendeeEmails: [input.interviewerEmail, input.candidateEmail].filter(Boolean) as string[],
        });

        const icsContent = generateIcsContent({
          title: `Phỏng vấn Vòng ${interviewRoundLabel}: ${input.candidateName} - ${input.position}`,
          description: `Phỏng vấn ứng viên: ${input.candidateName}\nVị trí: ${input.position}\nVòng: ${interviewRoundLabel}\nNgười phỏng vấn: ${input.interviewerName}\nHồ sơ ứng viên: ${baseUrl}/candidates/${input.candidateId}\nForm đánh giá: ${baseUrl}/evaluations?candidate=${input.candidateId}\n${input.notes ? `Ghi chú: ${input.notes}` : ""}`,
          startDate: schedule.scheduled_date,
          startTime: schedule.scheduled_time.substring(0, 5),
          durationMinutes: schedule.duration_minutes,
          location: schedule.location || "Online",
          attendees: [
            { name: input.interviewerName, email: input.interviewerEmail },
            { name: input.candidateName, email: input.candidateEmail }
          ].filter(a => !!a.email)
        });

        const icsBase64 = typeof window !== "undefined"
          ? window.btoa(unescape(encodeURIComponent(icsContent)))
          : Buffer.from(icsContent).toString("base64");

        const icsAttachment = {
          filename: `invite-${schedule.id}.ics`,
          content: icsBase64,
          encoding: "base64",
          contentType: "text/calendar; charset=utf-8; method=REQUEST",
        };

        const interviewerVariables: Record<string, string> = {
          // Spread company variables first so they can be overridden if needed (though unlikely here)
          ...baseCompanyVariables,

          candidateName: input.candidateName,
          candidateEmail: input.candidateEmail,
          candidatePhone: input.candidatePhone || "Không có",
          candidateTitle,
          position: input.position,
          interviewRound: interviewRoundLabel,
          interviewDate: formattedDate,
          interviewTime: schedule.scheduled_time,
          interviewLocation: schedule.location,
          duration: schedule.duration_minutes.toString(),
          meetingLink: meetingLinkHtml || meetingLinkText,
          interviewerName: input.interviewerName,
          interviewerTitle: input.interviewerRole || "Anh/Chị",
          candidateProfileLink: `${baseUrl}/candidates/${input.candidateId}`,
          evaluationFormLink: `${baseUrl}/evaluations?candidate=${input.candidateId}`,
          notes: input.notes || "",
          googleCalendarLink: gcalLink,
        };

        const interviewerEmailResult =
          await UnifiedEmailService.sendUnifiedEmail({
            to: input.interviewerEmail,
            candidateName: input.candidateName,
            templateCode: "TEMPLATE_INTERVIEWER_ASSIGNMENT",
            variables: interviewerVariables,
            attachments: [icsAttachment],
          });

        if (interviewerEmailResult.success) {
          console.log("✅ Interviewer assignment email sent successfully");
        } else {
          console.warn(
            "⚠️ Failed to send interviewer email:",
            interviewerEmailResult.message,
          );
        }
      } else {
        console.log(
          `⏸️ Skipping interviewer email (disabled by config): ${input.interviewerEmail}`,
        );
      }

      // 2. Send INTERVIEW_INVITATION to candidate (if enabled)
      if (emailConfig.sendToCandidate) {
        console.log(
          `→ Sending INTERVIEW_INVITATION to ${input.candidateEmail}`,
        );

        const candidateVariables: Record<string, string> = {
          // Spread company variables first - THIS IS CRITICAL for proper signature generation
          // UnifiedEmailService needs keys like hrManagerName, companyName etc. to exist in this object
          ...baseCompanyVariables,

          candidateName: input.candidateName,
          candidateTitle,
          position: input.position,
          interviewRound: interviewRoundLabel,
          interviewDate: formattedDate,
          interviewTime: schedule.scheduled_time,
          interviewLocation: schedule.location,
          duration: schedule.duration_minutes.toString(),
          meetingLink: meetingLinkHtml || meetingLinkText,
          interviewerName: input.interviewerName,
          // Overwrite generic contactPerson with specific HR info if needed, or stick to base vars
          // For interview templates, "contactPerson" usually refers to the HR contact
        };

        const candidateEmailResult = await UnifiedEmailService.sendUnifiedEmail(
          {
            to: input.candidateEmail,
            candidateName: input.candidateName,
            templateCode: "TEMPLATE_INTERVIEW_INVITATION",
            variables: candidateVariables,
          },
        );

        if (candidateEmailResult.success) {
          console.log("✅ Candidate invitation email sent successfully");
        } else {
          console.warn(
            "⚠️ Failed to send candidate email:",
            candidateEmailResult.message,
          );
        }
      } else {
        console.log(
          `⏸️ Skipping candidate email (disabled by config): ${input.candidateEmail}`,
        );
      }

      // 3. Schedule reminder 24h before (log for now, can implement with cron/background job)
      const reminderTime = new Date(schedule.scheduled_date);
      reminderTime.setDate(reminderTime.getDate() - 1);
      console.log(`→ Reminder scheduled for ${reminderTime.toISOString()}`);

      // Update notification tracking
      await supabase
        .from("interview_schedules")
        .update({
          invitation_sent_at: new Date().toISOString(),
        })
        .eq("id", schedule.id);

      console.log("✅ Interview notification process completed");
    } catch (error) {
      console.error("Error sending interview notifications:", error);
      // Don't throw - notifications are not critical
    }
  }

  /**
   * Resend interview notification emails
   * Call this to resend emails for an existing interview schedule
   */
  static async resendInterviewNotifications(
    interviewScheduleId: string,
    options: {
      sendToInterviewer: boolean;
      sendToCandidate: boolean;
    },
  ): Promise<ServiceResult<{ sentTo: string[] }>> {
    try {
      console.log(
        "🔄 Resending interview notifications for schedule:",
        interviewScheduleId,
      );

      // Get interview schedule with candidate info
      const { data: schedule, error: fetchError } = await supabase
        .from("interview_schedules")
        .select(
          `
          *,
          candidates (
            id,
            full_name,
            email,
            phone,
            gender,
            position
          )
        `,
        )
        .eq("id", interviewScheduleId)
        .single();

      if (fetchError || !schedule) {
        return { success: false, error: "Interview schedule not found" };
      }

      const candidate = (schedule as any).candidates;
      if (!candidate) {
        return { success: false, error: "Candidate not found" };
      }

      // Build input for notification function
      const input: CreateInterviewScheduleInput = {
        candidateId: candidate.id,
        candidateName: candidate.full_name,
        candidateEmail: candidate.email,
        candidatePhone: candidate.phone || undefined,
        candidateGender: candidate.gender || undefined,
        position: candidate.position,
        interviewRound: schedule.interview_round,
        scheduledDate: new Date(schedule.scheduled_date),
        scheduledTime: schedule.scheduled_time,
        durationMinutes: schedule.duration_minutes,
        locationType: schedule.location_type,
        location: schedule.location,
        meetingLink: schedule.meeting_link,
        interviewerId: schedule.interviewer_id,
        interviewerName: schedule.interviewer_name,
        interviewerEmail: schedule.interviewer_email,
        interviewerPhone: schedule.interviewer_phone,
        interviewerRole: schedule.interviewer_role,
        notes: schedule.notes,
        // Email notification config
        emailConfig: options,
      };

      // Send notifications
      await this.sendInterviewNotifications(
        schedule as unknown as InterviewSchedule,
        input,
      );

      const sentTo: string[] = [];
      if (options.sendToInterviewer) sentTo.push(schedule.interviewer_name);
      if (options.sendToCandidate) sentTo.push(candidate.full_name);

      return {
        success: true,
        data: { sentTo },
        message: `Email notifications resent to: ${sentTo.join(", ")}`,
      };
    } catch (error) {
      console.error("Error resending interview notifications:", error);
      return {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to resend notifications",
      };
    }
  }

  // ==========================================================================
  // Get Interview Schedules
  // ==========================================================================

  /**
   * Get interviewer's pending interviews
   */
  static async getInterviewerPendingInterviews(
    interviewerId: string,
  ): Promise<ServiceResult<InterviewSchedule[]>> {
    try {
      const { data, error } = await supabase
        .from("interview_schedules")
        .select(
          `
          *,
          candidates (
            id,
            full_name,
            email,
            phone,
            position
          )
        `,
        )
        .eq("interviewer_id", interviewerId)
        .in("status", ["scheduled", "confirmed"])
        .gte("scheduled_date", new Date().toISOString().split("T")[0])
        .order("scheduled_date", { ascending: true })
        .order("scheduled_time", { ascending: true });

      if (error) throw error;

      return {
        success: true,
        data: data || [],
        message: `Found ${data?.length || 0} pending interviews`,
      };
    } catch (error) {
      console.error("Error getting pending interviews:", error);
      return {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to get pending interviews",
        data: [],
      };
    }
  }

  /**
   * Get candidate's next interview
   */
  static async getCandidateNextInterview(
    candidateId: string,
  ): Promise<ServiceResult<InterviewSchedule | null>> {
    try {
      const { data, error } = await supabase
        .from("interview_schedules")
        .select("*")
        .eq("candidate_id", candidateId)
        .in("status", ["scheduled", "confirmed"])
        .gte("scheduled_date", new Date().toISOString().split("T")[0])
        .order("scheduled_date", { ascending: true })
        .order("scheduled_time", { ascending: true })
        .limit(1)
        .maybeSingle();

      if (error) throw error;

      return {
        success: true,
        data: data || null,
        message: data ? "Next interview found" : "No upcoming interview",
      };
    } catch (error) {
      console.error("Error getting candidate next interview:", error);
      return {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to get next interview",
        data: null,
      };
    }
  }

  // ==========================================================================
  // Complete Interview
  // ==========================================================================

  /**
   * Mark interview as completed
   */
  static async completeInterview(
    scheduleId: string,
    evaluationId: string,
  ): Promise<ServiceResult<boolean>> {
    try {
      const { error } = await supabase
        .from("interview_schedules")
        .update({
          status: "completed",
          completed_at: new Date().toISOString(),
          evaluation_id: evaluationId,
        })
        .eq("id", scheduleId);

      if (error) throw error;

      // TODO: Send EVALUATION_COMPLETED_NOTIFY to HR

      return {
        success: true,
        data: true,
        message: "Interview marked as completed",
      };
    } catch (error) {
      console.error("Error completing interview:", error);
      return {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to complete interview",
        data: false,
      };
    }
  }

  // ==========================================================================
  // Reschedule Interview
  // ==========================================================================

  /**
   * Reschedule an interview
   */
  static async rescheduleInterview(
    scheduleId: string,
    newDate: Date,
    newTime: string,
    reason?: string,
  ): Promise<ServiceResult<InterviewSchedule>> {
    try {
      // Get current schedule
      const { data: currentSchedule, error: getError } = await supabase
        .from("interview_schedules")
        .select(
          `
          *,
          candidates (
            id,
            full_name,
            email,
            phone,
            gender,
            position
          )
        `,
        )
        .eq("id", scheduleId)
        .single();

      if (getError) throw getError;
      if (!currentSchedule) throw new Error("Interview schedule not found");

      const candidateData = (currentSchedule as any).candidates;
      if (!candidateData?.email) {
        throw new Error(
          "Candidate email not found for rescheduling notification",
        );
      }

      // Update schedule
      const { data: updated, error: updateError } = await supabase
        .from("interview_schedules")
        .update({
          scheduled_date: newDate.toISOString().split("T")[0],
          scheduled_time: newTime,
          status: "rescheduled",
          reschedule_count: (currentSchedule.reschedule_count || 0) + 1,
          notes: reason
            ? `${currentSchedule.notes || ""}\n\nRescheduled: ${reason}`
            : currentSchedule.notes,
        })
        .eq("id", scheduleId)
        .select()
        .single();

      if (updateError) throw updateError;

      // TODO: Send INTERVIEW_RESCHEDULED email to both interviewer and candidate

      return {
        success: true,
        data: updated,
        message: "Interview rescheduled successfully",
      };
    } catch (error) {
      console.error("Error rescheduling interview:", error);
      return {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to reschedule interview",
      };
    }
  }

  // ==========================================================================
  // Cancel Interview
  // ==========================================================================

  /**
   * Cancel an interview
   */
  static async cancelInterview(
    scheduleId: string,
    reason: string,
  ): Promise<ServiceResult<boolean>> {
    try {
      const { error } = await supabase
        .from("interview_schedules")
        .update({
          status: "cancelled",
          cancelled_at: new Date().toISOString(),
          cancellation_reason: reason,
        })
        .eq("id", scheduleId);

      if (error) throw error;

      // TODO: Send cancellation email to both interviewer and candidate

      return {
        success: true,
        data: true,
        message: "Interview cancelled successfully",
      };
    } catch (error) {
      console.error("Error cancelling interview:", error);
      return {
        success: false,
        error:
          error instanceof Error ? error.message : "Failed to cancel interview",
        data: false,
      };
    }
  }

  // ==========================================================================
  // Helper Functions
  // ==========================================================================

  /**
   * Get next interview round based on current stage
   * Note: This is synchronous for backward compatibility, uses cached rules
   */
  static getNextInterviewRound(
    currentStage: EvaluationStage,
  ): "interview_r1" | "interview_r2" | null {
    // Use cached rules if available, otherwise fallback
    const rules = cachedRoutingRules || FALLBACK_ROUTING_RULES;
    const rule = rules[currentStage];
    return rule?.nextStage === "interview_r1" ||
      rule?.nextStage === "interview_r2"
      ? rule.nextStage
      : null;
  }

  /**
   * Check if stage requires interviewer
   * Note: This is synchronous for backward compatibility, uses cached rules
   */
  static requiresInterviewer(stage: EvaluationStage): boolean {
    // Use cached rules if available, otherwise fallback
    const rules = cachedRoutingRules || FALLBACK_ROUTING_RULES;
    return rules[stage]?.requiresInterviewer || false;
  }
}
