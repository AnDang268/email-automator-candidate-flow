/**
 * 🎯 Routing Template Service
 *
 * Manages dynamic interview routing templates and rounds
 * Provides helpers for loading interview stages based on routing templates
 */

import { supabase } from '@/integrations/supabase/client';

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
const FALLBACK_STAGES: StageOption[] = [
  {
    value: 'screening',
    label: 'Screening (CV Review)',
    displayOrder: 1,
    requiresInterviewer: false,
    isFinalStage: false,
    nextStage: 'interview_r1'
  },
  {
    value: 'interview_r1',
    label: 'Interview Round 1',
    displayOrder: 2,
    requiresInterviewer: true,
    isFinalStage: false,
    nextStage: 'interview_r2'
  },
  {
    value: 'interview_r2',
    label: 'Interview Round 2',
    displayOrder: 3,
    requiresInterviewer: true,
    isFinalStage: false,
    nextStage: 'final_decision'
  },
  {
    value: 'final_decision',
    label: 'Final Decision',
    displayOrder: 4,
    requiresInterviewer: false,
    isFinalStage: true,
    nextStage: null
  }
];

// ============================================================================
// Service Class
// ============================================================================

export class RoutingTemplateService {

  // ==========================================================================
  // Get Routing Template for Candidate
  // ==========================================================================

  /**
   * Get the routing template assigned to a candidate
   * Lookup priority:
   * 1) Direct assignment on candidate
   * 2) From most recent application's routing_template_id
   * 3) **Auto-find by POSITION pattern from application**
   * 4) Auto-find by department from application
   * 5) Fallback to default template (department_id = NULL, position_pattern = NULL)
   */
  static async getCandidateRoutingTemplate(
    candidateId: string
  ): Promise<ServiceResult<RoutingTemplate | null>> {
    try {
      console.log('[RoutingTemplateService] Getting routing template for candidate:', candidateId);

      // First, check if candidate has a direct routing_template_id
      const { data: candidate, error: candidateError } = await supabase
        .from('candidates')
        .select('routing_template_id')
        .eq('id', candidateId)
        .single();

      if (candidateError) throw candidateError;

      if (candidate?.routing_template_id) {
        // Load the routing template
        const { data: template, error: templateError } = await supabase
          .from('routing_templates')
          .select('*')
          .eq('id', candidate.routing_template_id)
          .eq('is_active', true)
          .single();

        if (templateError) {
          console.warn('[RoutingTemplateService] Error loading routing template:', templateError);
        } else if (template) {
          console.log('[RoutingTemplateService] Found routing template from candidate:', template.name);
          return {
            success: true,
            data: template,
            message: 'Routing template found for candidate'
          };
        }
      }

      // If not found on candidate, check most recent application
      const { data: applications, error: appError } = await supabase
        .from('applications')
        .select('routing_template_id, position, department')
        .eq('candidate_id', candidateId)
        .order('created_at', { ascending: false })
        .limit(1);

      if (appError) {
        console.warn('[RoutingTemplateService] Error loading applications:', appError);
      }

      // Try to load from application's routing_template_id
      if (applications && applications.length > 0 && applications[0].routing_template_id) {
        const { data: template, error: templateError } = await supabase
          .from('routing_templates')
          .select('*')
          .eq('id', applications[0].routing_template_id)
          .eq('is_active', true)
          .single();

        if (!templateError && template) {
          console.log('[RoutingTemplateService] Found routing template from application:', template.name);
          return {
            success: true,
            data: template,
            message: 'Routing template found from application'
          };
        }
      }

      // **NEW PRIORITY: Try to auto-find by POSITION pattern**
      if (applications && applications.length > 0 && applications[0].position) {
        const position = applications[0].position;
        console.log('[RoutingTemplateService] Trying to find template by position:', position);

        // Find routing template with matching position_pattern
        const { data: templates, error: templateError } = await supabase
          .from('routing_templates')
          .select('*')
          .not('position_pattern', 'is', null)
          .eq('is_active', true)
          .order('created_at', { ascending: false });

        if (!templateError && templates && templates.length > 0) {
          // Find template where position matches the pattern
          const matchedTemplate = templates.find(t => {
            if (!t.position_pattern) return false;

            // Convert SQL LIKE pattern to regex
            // %kho% -> /kho/i
            const pattern = t.position_pattern
              .replace(/%/g, '.*')
              .replace(/_/g, '.');

            const regex = new RegExp(pattern, 'i');
            return regex.test(position);
          });

          if (matchedTemplate) {
            console.log('[RoutingTemplateService] ✅ Found routing template by position pattern:', matchedTemplate.name);
            console.log(`   Position: "${position}" matched pattern: "${matchedTemplate.position_pattern}"`);
            return {
              success: true,
              data: matchedTemplate,
              message: `Routing template found for position "${position}"`
            };
          } else {
            console.log('[RoutingTemplateService] No template matched position pattern');
          }
        }
      }

      // Try to auto-find by department from application
      if (applications && applications.length > 0 && applications[0].department) {
        const departmentName = applications[0].department;
        console.log('[RoutingTemplateService] Trying to find template by department:', departmentName);

        // Find department by name
        const { data: department } = await supabase
          .from('departments')
          .select('id')
          .ilike('name', departmentName)
          .single();

        if (department) {
          console.log('[RoutingTemplateService] Found department ID:', department.id);

          // Find routing template for this department
          const { data: templates, error: templateError } = await supabase
            .from('routing_templates')
            .select('*')
            .eq('department_id', department.id)
            .eq('is_active', true)
            .order('created_at', { ascending: false })
            .limit(1);

          if (!templateError && templates && templates.length > 0) {
            console.log('[RoutingTemplateService] Found routing template by department:', templates[0].name);
            return {
              success: true,
              data: templates[0],
              message: `Routing template found for department "${departmentName}"`
            };
          }
        }
      }

      // Fallback: Try to find default template (department_id = NULL, position_pattern = NULL)
      console.log('[RoutingTemplateService] Trying to find default template');
      const { data: defaultTemplates } = await supabase
        .from('routing_templates')
        .select('*')
        .is('department_id', null)
        .is('position_pattern', null)
        .eq('is_active', true)
        .order('created_at', { ascending: false })
        .limit(1);

      if (defaultTemplates && defaultTemplates.length > 0) {
        console.log('[RoutingTemplateService] Found default routing template:', defaultTemplates[0].name);
        return {
          success: true,
          data: defaultTemplates[0],
          message: 'Using default routing template (no position/department specified)'
        };
      }

      // No routing template found at all
      console.log('[RoutingTemplateService] No routing template found, will use fallback stages');
      return {
        success: true,
        data: null,
        message: 'No routing template assigned, using fallback stages'
      };

    } catch (error) {
      console.error('[RoutingTemplateService] Error getting routing template:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get routing template',
        data: null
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
    templateId: string
  ): Promise<ServiceResult<InterviewRound[]>> {
    try {
      console.log('[RoutingTemplateService] Loading rounds for template:', templateId);

      const { data: rounds, error } = await supabase
        .from('interview_routing_rules')
        .select('*')
        .eq('routing_template_id', templateId)
        .eq('is_active', true)
        .order('display_order', { ascending: true });

      if (error) throw error;

      console.log('[RoutingTemplateService] Loaded', rounds?.length || 0, 'rounds');
      return {
        success: true,
        data: rounds || [],
        message: `Loaded ${rounds?.length || 0} interview rounds`
      };

    } catch (error) {
      console.error('[RoutingTemplateService] Error loading template rounds:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to load template rounds',
        data: []
      };
    }
  }

  // ==========================================================================
  // Get Stage Options for Candidate
  // ==========================================================================

  /**
   * Get all available stages for a candidate as dropdown options
   * Returns dynamic stages from routing template or fallback stages
   */
  static async getCandidateStageOptions(
    candidateId: string
  ): Promise<ServiceResult<StageOption[]>> {
    try {
      // Get routing template for candidate
      const templateResult = await this.getCandidateRoutingTemplate(candidateId);

      if (!templateResult.success) {
        return {
          success: false,
          error: templateResult.error,
          data: FALLBACK_STAGES
        };
      }

      // If no template found, use fallback
      if (!templateResult.data) {
        console.log('[RoutingTemplateService] Using fallback stages');
        return {
          success: true,
          data: FALLBACK_STAGES,
          message: 'Using fallback stages (no routing template)'
        };
      }

      // Load rounds from template
      const roundsResult = await this.getTemplateRounds(templateResult.data.id);

      if (!roundsResult.success || !roundsResult.data || roundsResult.data.length === 0) {
        console.warn('[RoutingTemplateService] No rounds found in template, using fallback');
        return {
          success: true,
          data: FALLBACK_STAGES,
          message: 'Using fallback stages (no rounds in template)'
        };
      }

      // Convert rounds to stage options
      const stageOptions: StageOption[] = roundsResult.data.map(round => ({
        value: round.stage,
        label: round.stage_name,
        displayOrder: round.display_order,
        requiresInterviewer: round.requires_interviewer,
        isFinalStage: round.is_final_stage,
        nextStage: round.next_stage
      }));

      console.log('[RoutingTemplateService] Loaded', stageOptions.length, 'stage options from template');
      return {
        success: true,
        data: stageOptions,
        message: `Loaded ${stageOptions.length} stages from routing template "${templateResult.data.name}"`
      };

    } catch (error) {
      console.error('[RoutingTemplateService] Error getting stage options:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get stage options',
        data: FALLBACK_STAGES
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
    stageValue: string
  ): Promise<string> {
    try {
      const optionsResult = await this.getCandidateStageOptions(candidateId);
      if (optionsResult.data) {
        const stage = optionsResult.data.find(s => s.value === stageValue);
        if (stage) return stage.label;
      }
    } catch (error) {
      console.error('[RoutingTemplateService] Error getting stage name:', error);
    }

    // Fallback to hardcoded names
    const fallbackNames: Record<string, string> = {
      screening: 'Screening (CV Review)',
      interview_r1: 'Interview Round 1',
      interview_r2: 'Interview Round 2',
      final_decision: 'Final Decision',
      offered: 'Offered',
      hired: 'Hired',
      rejected: 'Rejected'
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
    currentStage: string
  ): Promise<string | null> {
    try {
      const optionsResult = await this.getCandidateStageOptions(candidateId);
      if (optionsResult.data) {
        const stage = optionsResult.data.find(s => s.value === currentStage);
        if (stage) return stage.nextStage;
      }
    } catch (error) {
      console.error('[RoutingTemplateService] Error getting next stage:', error);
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
    departmentId?: number
  ): Promise<ServiceResult<RoutingTemplate[]>> {
    try {
      let query = supabase
        .from('routing_templates')
        .select('*')
        .eq('is_active', true)
        .order('name', { ascending: true });

      if (departmentId) {
        query = query.eq('department_id', departmentId);
      }

      const { data, error } = await query;

      if (error) throw error;

      return {
        success: true,
        data: data || [],
        message: `Found ${data?.length || 0} routing templates`
      };

    } catch (error) {
      console.error('[RoutingTemplateService] Error loading templates:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to load templates',
        data: []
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
    templateId: string
  ): Promise<ServiceResult<boolean>> {
    try {
      const { error } = await supabase
        .from('candidates')
        .update({ routing_template_id: templateId })
        .eq('id', candidateId);

      if (error) throw error;

      return {
        success: true,
        data: true,
        message: 'Routing template assigned successfully'
      };

    } catch (error) {
      console.error('[RoutingTemplateService] Error assigning template:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to assign template',
        data: false
      };
    }
  }
}
