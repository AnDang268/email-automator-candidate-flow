/**
 * 🎯 Routing Template Service
 *
 * Manages dynamic interview routing templates and rounds
 * Provides helpers for loading interview stages based on routing templates
 */

import { supabase } from "@/integrations/supabase/client";

// ============================================================================
// Types & Interfaces
// ============================================================================

export interface RoutingTemplate {
  id: string;
  name: string;
  description: string | null;
  department_id: number | null;
  position_pattern: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface InterviewRound {
  id: string;
  routing_template_id: string;
  stage: string;
  stage_name: string;
  next_stage: string | null;
  requires_interviewer: boolean;
  default_roles: string[] | null;
  assigned_interviewer_ids: string[] | null; // IDs of specific interviewers
  min_interviewers: number | null;
  max_interviewers: number | null;
  auto_assign: boolean;
  display_order: number;
  is_final_stage: boolean;
  is_active: boolean;
}

export interface StageOption {
  value: string;
  label: string;
  displayOrder: number;
  requiresInterviewer: boolean;
  isFinalStage: boolean;
  nextStage: string | null;
}

interface ServiceResult<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

// ============================================================================
// Fallback Configuration
// ============================================================================

// Fallback stages if no routing template is found
// NOTE: These should RARELY be used - system should always load from database templates
const FALLBACK_STAGES: StageOption[] = [
  {
    value: "screening",
    label: "Sàng lọc CV",
    displayOrder: 1,
    requiresInterviewer: false,
    isFinalStage: false,
    nextStage: "interview_r1",
  },
  {
    value: "interview_r1",
    label: "Phỏng vấn vòng 1",
    displayOrder: 2,
    requiresInterviewer: true,
    isFinalStage: false,
    nextStage: "interview_r2",
  },
  {
    value: "interview_r2",
    label: "Phỏng vấn vòng 2",
    displayOrder: 3,
    requiresInterviewer: true,
    isFinalStage: false,
    nextStage: "final_decision",
  },
  {
    value: "final_decision",
    label: "Quyết định cuối",
    displayOrder: 4,
    requiresInterviewer: false,
    isFinalStage: true,
    nextStage: null,
  },
];

// ============================================================================
// Service Class
// ============================================================================

export class RoutingTemplateService {
  // ==========================================================================
  // Find Best Matching Template (Dynamic Lookup)
  // ==========================================================================

  /**
   * Find the best matching routing template based on department and position
   * This is useful for dynamic form lookups where we don't have a saved candidate/application yet
   */
  static async findBestMatchingTemplate(
    departmentInput: string | number | null,
    positionInput: string | null,
  ): Promise<ServiceResult<RoutingTemplate | null>> {
    try {
      console.log(
        "[RoutingTemplateService] 🔍 Finding best matching template...",
      );
      console.log(`   Department Input: "${departmentInput}"`);
      console.log(`   Position Input: "${positionInput}"`);

      // 1. Resolve Department ID
      let departmentId: number | null = null;

      if (departmentInput) {
        if (typeof departmentInput === "number") {
          departmentId = departmentInput;
        } else if (/^\d+$/.test(String(departmentInput).trim())) {
          departmentId = parseInt(String(departmentInput).trim());
        } else {
          // Look up by name
          const { data: dept } = await supabase
            .from("departments")
            .select("id")
            .ilike("name", String(departmentInput).trim())
            .single();
          if (dept) departmentId = dept.id;
        }
      }

      // 2. If Department Found, Look for Department-Specific Templates
      if (departmentId) {
        // Get all routing templates for this department
        const { data: templates } = await supabase
          .from("routing_templates")
          .select("*")
          .eq("department_id", departmentId)
          .eq("is_active", true)
          .order("created_at", { ascending: false });

        if (templates && templates.length > 0) {
          // A. If only one matches department, use it
          if (templates.length === 1) {
            return {
              success: true,
              data: templates[0],
              message: "Found department template",
            };
          }

          // B. Match by Position Pattern
          if (positionInput) {
            const matchedTemplate = templates.find((t) => {
              if (!t.position_pattern) return false;
              const pattern = t.position_pattern
                .replace(/%/g, ".*")
                .replace(/_/g, ".");
              return new RegExp(pattern, "i").test(positionInput);
            });

            if (matchedTemplate) {
              return {
                success: true,
                data: matchedTemplate,
                message: "Matched by position pattern",
              };
            }
          }

          // C. Fallback to template without pattern or first one
          const defaultDeptTemplate =
            templates.find((t) => !t.position_pattern) || templates[0];
          return {
            success: true,
            data: defaultDeptTemplate,
            message: "Using default department template",
          };
        }
      }

      // 3. Fallback: Default Global Template (No Department)
      const { data: globalTemplates } = await supabase
        .from("routing_templates")
        .select("*")
        .is("department_id", null)
        .eq("is_active", true)
        .limit(1);

      if (globalTemplates && globalTemplates.length > 0) {
        return {
          success: true,
          data: globalTemplates[0],
          message: "Using global default template",
        };
      }

      return { success: true, data: null, message: "No template found" };
    } catch (error) {
      console.error("[RoutingTemplateService] Error finding template:", error);
      return { success: false, error: "Error finding template", data: null };
    }
  }

  // ==========================================================================
  // Get Routing Template for Candidate
  // ==========================================================================

  /**
   * Get the routing template assigned to a candidate
   *
   * Lookup priority (đúng theo business logic):
   * 1) Direct assignment: candidates.routing_template_id
   * 2) Application routing: applications.routing_template_id
   * 3) **Department-based routing** (MAIN LOGIC):
   *    - Get department from applications.department
   *    - Find routing_templates WHERE department_id matches
   *    - Optional: filter by position_pattern if specified
   * 4) Fallback: Default template (department_id = NULL)
   */
  static async getCandidateRoutingTemplate(
    candidateId: string,
  ): Promise<ServiceResult<RoutingTemplate | null>> {
    try {
      console.log(
        "[RoutingTemplateService] 🔍 Getting routing template for candidate:",
        candidateId,
      );

      // Priority 1: Check if candidate has direct routing_template_id
      const { data: candidate, error: candidateError } = await supabase
        .from("candidates")
        .select("routing_template_id")
        .eq("id", candidateId)
        .single();

      if (candidateError) throw candidateError;

      if (candidate?.routing_template_id) {
        const { data: template, error: templateError } = await supabase
          .from("routing_templates")
          .select("*")
          .eq("id", candidate.routing_template_id)
          .eq("is_active", true)
          .single();

        if (templateError) {
          console.warn(
            "[RoutingTemplateService] ⚠️ Error loading routing template:",
            templateError,
          );
        } else if (template) {
          console.log(
            "[RoutingTemplateService] ✅ Found routing template from direct assignment:",
            template.name,
          );
          return {
            success: true,
            data: template,
            message: "Routing template found for candidate",
          };
        }
      }

      // Priority 2: Check most recent application for routing_template_id
      const { data: applications, error: appError } = await supabase
        .from("applications")
        .select("routing_template_id, position, department")
        .eq("candidate_id", candidateId)
        .order("created_at", { ascending: false })
        .limit(1);

      if (appError) {
        console.warn(
          "[RoutingTemplateService] ⚠️ Error loading applications:",
          appError,
        );
      }

      if (applications && applications.length > 0) {
        const app = applications[0];

        // Try application's routing_template_id
        if (app.routing_template_id) {
          const { data: template, error: templateError } = await supabase
            .from("routing_templates")
            .select("*")
            .eq("id", app.routing_template_id)
            .eq("is_active", true)
            .single();

          if (!templateError && template) {
            console.log(
              "[RoutingTemplateService] ✅ Found routing template from application:",
              template.name,
            );
            return {
              success: true,
              data: template,
              message: "Routing template found from application",
            };
          }
        }

        // Priority 3: MAIN LOGIC - Match by DEPARTMENT
        // Vị trí ứng tuyển → Thuộc phòng ban → Load route của phòng ban
        if (app.department) {
          console.log(
            "[RoutingTemplateService] 📂 Looking for department-based routing...",
          );
          console.log(`   Position: "${app.position}"`);
          console.log(`   Department: "${app.department}"`);

          // Find department by name OR by ID
          // Some applications store department as ID (number), others as name (string)
          let department = null;
          let deptError = null;

          // Check if app.department is a number (ID)
          const isNumericId = /^\d+$/.test(String(app.department).trim());

          if (isNumericId) {
            console.log(
              "[RoutingTemplateService] 🔢 Department value is numeric, searching by ID...",
            );
            const result = await supabase
              .from("departments")
              .select("id, name")
              .eq("id", parseInt(String(app.department)))
              .single();
            department = result.data;
            deptError = result.error;
          } else {
            console.log(
              "[RoutingTemplateService] 📝 Department value is text, searching by name...",
            );
            const result = await supabase
              .from("departments")
              .select("id, name")
              .ilike("name", app.department)
              .single();
            department = result.data;
            deptError = result.error;
          }

          if (deptError) {
            console.warn(
              "[RoutingTemplateService] ⚠️ Department not found:",
              app.department,
            );
          } else if (department) {
            console.log(
              `[RoutingTemplateService] ✅ Found department: "${department.name}" (ID: ${department.id})`,
            );

            // Get all routing templates for this department
            const { data: templates, error: templateError } = await supabase
              .from("routing_templates")
              .select("*")
              .eq("department_id", department.id)
              .eq("is_active", true)
              .order("created_at", { ascending: false });

            if (templateError) {
              console.warn(
                "[RoutingTemplateService] ⚠️ Error loading department templates:",
                templateError,
              );
            } else if (templates && templates.length > 0) {
              console.log(
                `[RoutingTemplateService] Found ${templates.length} template(s) for department`,
              );

              // If there's only one template for this department, use it
              if (templates.length === 1) {
                console.log(
                  "[RoutingTemplateService] ✅ Using only template for department:",
                  templates[0].name,
                );
                return {
                  success: true,
                  data: templates[0],
                  message: `Routing template found for department "${app.department}"`,
                };
              }

              // If multiple templates, try to filter by position_pattern
              let matchedTemplate = null;

              if (app.position) {
                matchedTemplate = templates.find((t) => {
                  if (!t.position_pattern) return false;

                  // Convert SQL LIKE pattern to regex (%kho% -> /.*kho.*/i)
                  const pattern = t.position_pattern
                    .replace(/%/g, ".*")
                    .replace(/_/g, ".");
                  const regex = new RegExp(pattern, "i");

                  return regex.test(app.position);
                });

                if (matchedTemplate) {
                  console.log(
                    "[RoutingTemplateService] ✅ Matched by position pattern:",
                    matchedTemplate.name,
                  );
                  console.log(
                    `   Position: "${app.position}" matched pattern: "${matchedTemplate.position_pattern}"`,
                  );
                }
              }

              // If no position match, use first template (without position_pattern) or just the first one
              if (!matchedTemplate) {
                const templateWithoutPattern = templates.find(
                  (t) => !t.position_pattern,
                );
                matchedTemplate = templateWithoutPattern || templates[0];
                console.log(
                  "[RoutingTemplateService] ✅ Using default template for department:",
                  matchedTemplate.name,
                );
              }

              return {
                success: true,
                data: matchedTemplate,
                message: `Routing template found for department "${app.department}"`,
              };
            } else {
              console.log(
                "[RoutingTemplateService] ⚠️ No routing template configured for department:",
                app.department,
              );
            }
          }
        } else {
          console.log(
            "[RoutingTemplateService] ⚠️ No department specified in application",
          );
        }
      } else {
        console.log(
          "[RoutingTemplateService] ⚠️ No applications found for candidate",
        );
      }

      // Priority 4: Fallback to default template (department_id = NULL)
      console.log(
        "[RoutingTemplateService] 🔄 Falling back to default template...",
      );
      const { data: defaultTemplates } = await supabase
        .from("routing_templates")
        .select("*")
        .is("department_id", null)
        .eq("is_active", true)
        .order("created_at", { ascending: false })
        .limit(1);

      if (defaultTemplates && defaultTemplates.length > 0) {
        console.log(
          "[RoutingTemplateService] ✅ Using default routing template:",
          defaultTemplates[0].name,
        );
        return {
          success: true,
          data: defaultTemplates[0],
          message:
            "Using default routing template (no department-specific routing found)",
        };
      }

      // No routing template found at all - will use hardcoded fallback stages
      console.log(
        "[RoutingTemplateService] ⚠️ No routing template found in database",
      );
      console.log(
        "[RoutingTemplateService] 🔄 Will use hardcoded fallback stages (4 rounds)",
      );
      return {
        success: true,
        data: null,
        message: "No routing template assigned, using fallback stages",
      };
    } catch (error) {
      console.error(
        "[RoutingTemplateService] ❌ Error getting routing template:",
        error,
      );
      return {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to get routing template",
        data: null,
      };
    }
  }

  // ==========================================================================
  // Get Interview Rounds for Routing Template
  // ==========================================================================

  /**
   * Get all interview rounds for a routing template
   * Returns ordered list of rounds
   */
  static async getTemplateRounds(
    templateId: string,
  ): Promise<ServiceResult<InterviewRound[]>> {
    try {
      console.log(
        "[RoutingTemplateService] Loading rounds for template:",
        templateId,
      );

      const { data: rounds, error } = await supabase
        .from("interview_routing_rules")
        .select(
          `
          id,
          routing_template_id,
          stage,
          stage_name,
          next_stage,
          requires_interviewer,
          default_roles,
          assigned_interviewer_ids,
          min_interviewers,
          max_interviewers,
          auto_assign,
          display_order,
          is_final_stage,
          is_active
        `,
        )
        .eq("routing_template_id", templateId)
        .eq("is_active", true)
        .order("display_order", { ascending: true });

      if (error) throw error;

      console.log(
        "[RoutingTemplateService] Loaded",
        rounds?.length || 0,
        "rounds",
      );
      return {
        success: true,
        data: rounds || [],
        message: `Loaded ${rounds?.length || 0} interview rounds`,
      };
    } catch (error) {
      console.error(
        "[RoutingTemplateService] Error loading template rounds:",
        error,
      );
      return {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to load template rounds",
        data: [],
      };
    }
  }

  // ==========================================================================
  // Get Stage Options for Candidate
  // ==========================================================================

  /**
   * Get all available stages for a candidate as dropdown options
   * Returns dynamic stages from routing template or fallback stages
   *
   * IMPORTANT: This should ALWAYS load from database templates.
   * Fallback stages are only used as last resort if database is unavailable.
   */
  static async getCandidateStageOptions(
    candidateId: string,
  ): Promise<ServiceResult<StageOption[]>> {
    try {
      console.log(
        "[RoutingTemplateService] 🎯 Getting stage options for candidate:",
        candidateId,
      );

      // Get routing template for candidate
      const templateResult =
        await this.getCandidateRoutingTemplate(candidateId);

      if (!templateResult.success) {
        console.error(
          "[RoutingTemplateService] ❌ Error getting routing template, using fallback",
        );
        return {
          success: false,
          error: templateResult.error,
          data: FALLBACK_STAGES,
        };
      }

      // If no template found, this is unexpected - log warning
      if (!templateResult.data) {
        console.warn(
          "[RoutingTemplateService] ⚠️ No routing template found for candidate!",
        );
        console.warn(
          "[RoutingTemplateService] ⚠️ This should not happen - default template should always exist",
        );
        console.warn(
          "[RoutingTemplateService] ⚠️ Using hardcoded fallback stages",
        );
        return {
          success: true,
          data: FALLBACK_STAGES,
          message:
            "WARNING: Using fallback stages (no routing template found in database)",
        };
      }

      console.log(
        "[RoutingTemplateService] ✅ Found routing template:",
        templateResult.data.name,
      );

      // Load rounds from template
      const roundsResult = await this.getTemplateRounds(templateResult.data.id);

      if (
        !roundsResult.success ||
        !roundsResult.data ||
        roundsResult.data.length === 0
      ) {
        console.warn(
          "[RoutingTemplateService] ⚠️ No rounds configured in template:",
          templateResult.data.name,
        );
        console.warn(
          "[RoutingTemplateService] ⚠️ Using hardcoded fallback stages",
        );
        return {
          success: true,
          data: FALLBACK_STAGES,
          message: `WARNING: Template "${templateResult.data.name}" has no rounds configured`,
        };
      }

      // Convert rounds to stage options
      const stageOptions: StageOption[] = roundsResult.data.map((round) => ({
        value: round.stage,
        label: round.stage_name,
        displayOrder: round.display_order,
        requiresInterviewer: round.requires_interviewer,
        isFinalStage: round.is_final_stage,
        nextStage: round.next_stage,
      }));

      console.log(
        "[RoutingTemplateService] ✅ Loaded",
        stageOptions.length,
        "stages from template:",
        templateResult.data.name,
      );
      console.log(
        "[RoutingTemplateService] 📋 Stages:",
        stageOptions.map((s) => s.label).join(" → "),
      );

      return {
        success: true,
        data: stageOptions,
        message: `Loaded ${stageOptions.length} stages from routing template "${templateResult.data.name}"`,
      };
    } catch (error) {
      console.error(
        "[RoutingTemplateService] ❌ Error getting stage options:",
        error,
      );
      return {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to get stage options",
        data: FALLBACK_STAGES,
      };
    }
  }

  // ==========================================================================
  // Get Stage Name (for display)
  // ==========================================================================

  /**
   * Get the display name for a stage value
   * Looks up in routing template or falls back to hardcoded names
   */
  static async getStageName(
    candidateId: string,
    stageValue: string,
  ): Promise<string> {
    try {
      const optionsResult = await this.getCandidateStageOptions(candidateId);
      if (optionsResult.data) {
        const stage = optionsResult.data.find((s) => s.value === stageValue);
        if (stage) return stage.label;
      }
    } catch (error) {
      console.error(
        "[RoutingTemplateService] Error getting stage name:",
        error,
      );
    }

    // Fallback to hardcoded names (Vietnamese)
    const fallbackNames: Record<string, string> = {
      screening: "Sàng lọc CV",
      interview_r1: "Phỏng vấn vòng 1",
      interview_r2: "Phỏng vấn vòng 2",
      final_decision: "Quyết định cuối",
      phone_interview: "Phỏng vấn qua điện thoại",
      technical_test: "Bài test kỹ thuật",
      offered: "Đã gửi offer",
      hired: "Đã tuyển dụng",
      rejected: "Đã từ chối",
    };

    return fallbackNames[stageValue] || stageValue;
  }

  // ==========================================================================
  // Get Next Stage
  // ==========================================================================

  /**
   * Get the next stage after a given stage
   */
  static async getNextStage(
    candidateId: string,
    currentStage: string,
  ): Promise<string | null> {
    try {
      const optionsResult = await this.getCandidateStageOptions(candidateId);
      if (optionsResult.data) {
        const stage = optionsResult.data.find((s) => s.value === currentStage);
        if (stage) return stage.nextStage;
      }
    } catch (error) {
      console.error(
        "[RoutingTemplateService] Error getting next stage:",
        error,
      );
    }

    return null;
  }

  // ==========================================================================
  // List All Routing Templates
  // ==========================================================================

  /**
   * Get all active routing templates (for admin UI)
   */
  static async getAllTemplates(
    departmentId?: number,
  ): Promise<ServiceResult<RoutingTemplate[]>> {
    try {
      let query = supabase
        .from("routing_templates")
        .select("*")
        .eq("is_active", true)
        .order("name", { ascending: true });

      if (departmentId) {
        query = query.eq("department_id", departmentId);
      }

      const { data, error } = await query;

      if (error) throw error;

      return {
        success: true,
        data: data || [],
        message: `Found ${data?.length || 0} routing templates`,
      };
    } catch (error) {
      console.error("[RoutingTemplateService] Error loading templates:", error);
      return {
        success: false,
        error:
          error instanceof Error ? error.message : "Failed to load templates",
        data: [],
      };
    }
  }

  // ==========================================================================
  // Get Templates with Pagination
  // ==========================================================================

  /**
   * Get routing templates with server-side pagination and filters
   */
  static async getTemplatesPaginated(params: {
    page?: number;
    pageSize?: number;
    sortBy?: "created_at" | "name" | "updated_at";
    sortOrder?: "asc" | "desc";
    searchTerm?: string;
    departmentFilter?: number | "all";
    activeFilter?: "all" | "active" | "inactive";
  }): Promise<
    ServiceResult<RoutingTemplate[]> & {
      total?: number;
      totalPages?: number;
      page?: number;
      pageSize?: number;
    }
  > {
    try {
      const {
        page = 1,
        pageSize = 20,
        sortBy = "created_at",
        sortOrder = "desc",
        searchTerm,
        departmentFilter,
        activeFilter,
      } = params;

      console.log(
        `🔍 RoutingTemplateService: Fetching paginated templates (page ${page}, size ${pageSize})`,
      );

      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;

      // Build query with count
      let query = supabase
        .from("routing_templates")
        .select("*", { count: "exact" });

      // Apply search filter
      if (searchTerm && searchTerm.trim() !== "") {
        query = query.or(
          `name.ilike.%${searchTerm}%,description.ilike.%${searchTerm}%`,
        );
      }

      // Apply department filter
      if (departmentFilter && departmentFilter !== "all") {
        query = query.eq("department_id", departmentFilter);
      }

      // Apply active filter
      if (activeFilter === "active") {
        query = query.eq("is_active", true);
      } else if (activeFilter === "inactive") {
        query = query.eq("is_active", false);
      }
      // 'all' means no filter on is_active

      // Apply sorting and pagination
      query = query
        .order(sortBy, { ascending: sortOrder === "asc" })
        .range(from, to);

      const { data, error, count } = await query;

      if (error) throw error;

      console.log(
        `✅ RoutingTemplateService: Fetched ${data?.length || 0} templates (total: ${count})`,
      );

      return {
        success: true,
        data: data || [],
        total: count || 0,
        page,
        pageSize,
        totalPages: Math.ceil((count || 0) / pageSize),
        message: `Loaded ${data?.length || 0} routing templates`,
      };
    } catch (error) {
      console.error(
        "[RoutingTemplateService] Error loading paginated templates:",
        error,
      );
      return {
        success: false,
        error:
          error instanceof Error ? error.message : "Failed to load templates",
        data: [],
        total: 0,
        page: 1,
        pageSize: 20,
        totalPages: 0,
      };
    }
  }

  // ==========================================================================
  // Bulk Delete Templates
  // ==========================================================================

  /**
   * Delete multiple routing templates
   * Returns list of failed deletions
   */
  static async bulkDeleteTemplates(
    templateIds: string[],
  ): Promise<
    ServiceResult<{ failed: { id: string; name: string; reason: string }[] }>
  > {
    try {
      console.log(
        `🗑️ RoutingTemplateService: Bulk deleting ${templateIds.length} templates`,
      );

      const failed: { id: string; name: string; reason: string }[] = [];

      // Get template details first
      const { data: templates, error: fetchError } = await supabase
        .from("routing_templates")
        .select("id, name")
        .in("id", templateIds);

      if (fetchError) throw fetchError;

      // Check each template for candidates
      for (const template of templates || []) {
        const { count, error: countError } = await supabase
          .from("candidates")
          .select("id", { count: "exact", head: true })
          .eq("routing_template_id", template.id);

        if (countError) {
          failed.push({
            id: template.id,
            name: template.name,
            reason: "Không thể kiểm tra ứng viên",
          });
          continue;
        }

        if (count && count > 0) {
          failed.push({
            id: template.id,
            name: template.name,
            reason: `Đang được sử dụng bởi ${count} ứng viên`,
          });
          continue;
        }

        // Safe to delete
        const { error: deleteError } = await supabase
          .from("routing_templates")
          .delete()
          .eq("id", template.id);

        if (deleteError) {
          failed.push({
            id: template.id,
            name: template.name,
            reason: "Lỗi khi xóa",
          });
        }
      }

      const successCount = templateIds.length - failed.length;
      console.log(
        `✅ RoutingTemplateService: Deleted ${successCount}/${templateIds.length} templates`,
      );

      return {
        success: true,
        data: { failed },
        message: `Đã xóa ${successCount} template(s)${failed.length > 0 ? `, ${failed.length} thất bại` : ""}`,
      };
    } catch (error) {
      console.error(
        "[RoutingTemplateService] Error bulk deleting templates:",
        error,
      );
      return {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to bulk delete templates",
        data: { failed: [] },
      };
    }
  }

  // ==========================================================================
  // Assign Routing Template to Candidate
  // ==========================================================================

  /**
   * Assign a routing template to a candidate
   */
  static async assignTemplateToCandidate(
    candidateId: string,
    templateId: string,
  ): Promise<ServiceResult<boolean>> {
    try {
      const { error } = await supabase
        .from("candidates")
        .update({ routing_template_id: templateId })
        .eq("id", candidateId);

      if (error) throw error;

      return {
        success: true,
        data: true,
        message: "Routing template assigned successfully",
      };
    } catch (error) {
      console.error(
        "[RoutingTemplateService] Error assigning template:",
        error,
      );
      return {
        success: false,
        error:
          error instanceof Error ? error.message : "Failed to assign template",
        data: false,
      };
    }
  }
}
