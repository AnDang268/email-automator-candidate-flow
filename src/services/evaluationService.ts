/**
 * 📊 Evaluation Service
 *
 * Handles CRUD operations for candidate evaluations
 */

import { supabase } from "@/integrations/supabase/client";
import type {
  CandidateEvaluation,
  CreateEvaluationInput,
  UpdateEvaluationInput,
  EvaluationSummary,
  EvaluatorStatistics,
} from "@/types/evaluation";

export class EvaluationService {
  /**
   * Create a new evaluation
   *
   * @param input - Evaluation data
   * @param onBehalfOf - Optional: If HR is entering evaluation on behalf of interviewer
   *                      { name: "Interviewer Name", role: "interviewer", department: "Tech" }
   */
  static async createEvaluation(
    input: CreateEvaluationInput,
    onBehalfOf?: { name: string; role: string; department?: string },
  ): Promise<{
    success: boolean;
    data?: CandidateEvaluation;
    error?: any;
  }> {
    try {
      // Get current user info (who is entering the data)
      const { data: userData, error: userError } =
        await supabase.auth.getUser();
      if (userError || !userData.user) {
        throw new Error("User not authenticated");
      }

      let evaluatorId = userData.user.id;
      let evaluatorName = "";
      let evaluatorRole = input.evaluator_role || "hr";
      let evaluatorDepartment = input.evaluator_department;

      // If HR is entering on behalf of interviewer
      if (onBehalfOf) {
        // Keep the actual interviewer's info in the record
        evaluatorId = userData.user.id; // Still track who entered the data
        evaluatorName = `${onBehalfOf.name} (nhập bởi HR)`;
        evaluatorRole = onBehalfOf.role as any;
        evaluatorDepartment = onBehalfOf.department;
      } else {
        // Get current user profile for name
        const { data: profile } = await supabase
          .from("auth.users")
          .select("raw_user_meta_data")
          .eq("id", userData.user.id)
          .single();

        evaluatorName =
          profile?.raw_user_meta_data?.full_name ||
          profile?.raw_user_meta_data?.name ||
          userData.user.email?.split("@")[0] ||
          "Unknown";
      }

      // Create evaluation record
      const { data, error } = await supabase
        .from("candidate_evaluations")
        .insert({
          ...input,
          evaluator_id: evaluatorId,
          evaluator_name: evaluatorName,
          evaluator_role: evaluatorRole,
          evaluator_department: evaluatorDepartment,
        })
        .select()
        .single();

      if (error) {
        console.error("❌ Error creating evaluation:", error);
        throw error;
      }

      console.log("✅ Evaluation created successfully:", data.id);
      return { success: true, data };
    } catch (error) {
      console.error("❌ EvaluationService.createEvaluation error:", error);
      return { success: false, error };
    }
  }

  /**
   * Update an existing evaluation
   */
  static async updateEvaluation(
    evaluationId: string,
    input: UpdateEvaluationInput,
  ): Promise<{
    success: boolean;
    data?: CandidateEvaluation;
    error?: any;
  }> {
    try {
      const { data, error } = await supabase
        .from("candidate_evaluations")
        .update(input)
        .eq("id", evaluationId)
        .select()
        .single();

      if (error) {
        console.error("❌ Error updating evaluation:", error);
        throw error;
      }

      console.log("✅ Evaluation updated successfully:", evaluationId);
      return { success: true, data };
    } catch (error) {
      console.error("❌ EvaluationService.updateEvaluation error:", error);
      return { success: false, error };
    }
  }

  /**
   * Get evaluations for a candidate
   */
  static async getCandidateEvaluations(candidateId: string): Promise<{
    success: boolean;
    data?: CandidateEvaluation[];
    error?: any;
  }> {
    try {
      const { data, error } = await supabase
        .from("candidate_evaluations")
        .select("*")
        .eq("candidate_id", candidateId)
        .order("evaluated_at", { ascending: false });

      if (error) {
        console.error("❌ Error fetching evaluations:", error);
        throw error;
      }

      return { success: true, data: data || [] };
    } catch (error) {
      console.error(
        "❌ EvaluationService.getCandidateEvaluations error:",
        error,
      );
      return { success: false, error };
    }
  }

  /**
   * Get evaluation summary for a candidate
   */
  static async getCandidateEvaluationSummary(candidateId: string): Promise<{
    success: boolean;
    data?: EvaluationSummary;
    error?: any;
  }> {
    try {
      const { data, error } = await supabase.rpc(
        "get_candidate_evaluation_summary",
        {
          p_candidate_id: candidateId,
        },
      );

      if (error) {
        console.error("❌ Error fetching evaluation summary:", error);
        throw error;
      }

      return { success: true, data };
    } catch (error) {
      console.error(
        "❌ EvaluationService.getCandidateEvaluationSummary error:",
        error,
      );
      return { success: false, error };
    }
  }

  /**
   * Get statistics for an evaluator
   */
  static async getEvaluatorStatistics(
    evaluatorId: string,
    days: number = 30,
  ): Promise<{
    success: boolean;
    data?: EvaluatorStatistics;
    error?: any;
  }> {
    try {
      const { data, error } = await supabase.rpc("get_evaluator_statistics", {
        p_evaluator_id: evaluatorId,
        p_days: days,
      });

      if (error) {
        console.error("❌ Error fetching evaluator statistics:", error);
        throw error;
      }

      return { success: true, data };
    } catch (error) {
      console.error(
        "❌ EvaluationService.getEvaluatorStatistics error:",
        error,
      );
      return { success: false, error };
    }
  }

  /**
   * Get latest evaluation for a candidate
   */
  static async getLatestEvaluation(candidateId: string): Promise<{
    success: boolean;
    data?: CandidateEvaluation | null;
    error?: any;
  }> {
    try {
      const { data, error } = await supabase
        .from("candidate_evaluations")
        .select("*")
        .eq("candidate_id", candidateId)
        .order("evaluated_at", { ascending: false })
        .limit(1)
        .single();

      if (error) {
        // Not found is not an error
        if (error.code === "PGRST116") {
          return { success: true, data: null };
        }
        console.error("❌ Error fetching latest evaluation:", error);
        throw error;
      }

      return { success: true, data };
    } catch (error) {
      console.error("❌ EvaluationService.getLatestEvaluation error:", error);
      return { success: false, error };
    }
  }

  /**
   * Get evaluations by stage
   */
  static async getEvaluationsByStage(
    stage: string,
    limit: number = 100,
  ): Promise<{
    success: boolean;
    data?: CandidateEvaluation[];
    error?: any;
  }> {
    try {
      const { data, error } = await supabase
        .from("candidate_evaluations")
        .select("*")
        .eq("evaluation_stage", stage)
        .order("evaluated_at", { ascending: false })
        .limit(limit);

      if (error) {
        console.error("❌ Error fetching evaluations by stage:", error);
        throw error;
      }

      return { success: true, data: data || [] };
    } catch (error) {
      console.error("❌ EvaluationService.getEvaluationsByStage error:", error);
      return { success: false, error };
    }
  }

  /**
   * Check if candidate can be re-evaluated
   */
  static async canReEvaluate(candidateId: string): Promise<{
    success: boolean;
    canReEvaluate: boolean;
    reason?: string;
  }> {
    try {
      // Get latest evaluation
      const latestResult = await this.getLatestEvaluation(candidateId);

      if (!latestResult.success) {
        return {
          success: false,
          canReEvaluate: false,
          reason: "Error checking evaluation status",
        };
      }

      if (!latestResult.data) {
        return {
          success: true,
          canReEvaluate: true,
          reason: "No previous evaluations",
        };
      }

      const latest = latestResult.data;

      // Can't re-evaluate if final decision is reject and can_reconsider is false
      if (
        latest.is_final &&
        latest.evaluation_type === "reject" &&
        !latest.can_reconsider
      ) {
        return {
          success: true,
          canReEvaluate: false,
          reason: "Final rejection - cannot reconsider",
        };
      }

      // Can't re-evaluate within 24 hours unless it's marked as can_reconsider
      const evaluatedAt = new Date(latest.evaluated_at);
      const hoursSinceEval =
        (Date.now() - evaluatedAt.getTime()) / (1000 * 60 * 60);

      if (hoursSinceEval < 24 && !latest.can_reconsider) {
        return {
          success: true,
          canReEvaluate: false,
          reason: `Must wait ${Math.ceil(24 - hoursSinceEval)} hours before re-evaluation`,
        };
      }

      return { success: true, canReEvaluate: true };
    } catch (error) {
      console.error("❌ EvaluationService.canReEvaluate error:", error);
      return {
        success: false,
        canReEvaluate: false,
        reason: "Error checking evaluation status",
      };
    }
  }

  /**
   * Delete evaluation (soft delete - mark as cancelled)
   * Note: RLS prevents actual deletion for audit trail
   */
  static async cancelEvaluation(evaluationId: string): Promise<{
    success: boolean;
    error?: any;
  }> {
    try {
      // Mark as cancelled by updating notes
      const { error } = await supabase
        .from("candidate_evaluations")
        .update({
          notes:
            "[CANCELLED] " +
              (await this.getEvaluation(evaluationId)).data?.notes || "",
        })
        .eq("id", evaluationId);

      if (error) {
        console.error("❌ Error cancelling evaluation:", error);
        throw error;
      }

      console.log("✅ Evaluation cancelled:", evaluationId);
      return { success: true };
    } catch (error) {
      console.error("❌ EvaluationService.cancelEvaluation error:", error);
      return { success: false, error };
    }
  }

  /**
   * Get single evaluation by ID
   */
  private static async getEvaluation(evaluationId: string): Promise<{
    success: boolean;
    data?: CandidateEvaluation;
    error?: any;
  }> {
    try {
      const { data, error } = await supabase
        .from("candidate_evaluations")
        .select("*")
        .eq("id", evaluationId)
        .single();

      if (error) {
        console.error("❌ Error fetching evaluation:", error);
        throw error;
      }

      return { success: true, data };
    } catch (error) {
      console.error("❌ EvaluationService.getEvaluation error:", error);
      return { success: false, error };
    }
  }

  /**
   * Delete a single evaluation (hard delete)
   */
  static async deleteEvaluation(evaluationId: string): Promise<{
    success: boolean;
    error?: any;
  }> {
    try {
      const { error } = await supabase
        .from("candidate_evaluations")
        .delete()
        .eq("id", evaluationId);

      if (error) {
        console.error("❌ Error deleting evaluation:", error);
        throw error;
      }

      console.log("✅ Evaluation deleted:", evaluationId);
      return { success: true };
    } catch (error) {
      console.error("❌ EvaluationService.deleteEvaluation error:", error);
      return { success: false, error };
    }
  }

  /**
   * Delete multiple evaluations (batch delete)
   */
  static async batchDeleteEvaluations(evaluationIds: string[]): Promise<{
    success: boolean;
    deletedCount: number;
    errors: Array<{ id: string; error: any }>;
  }> {
    try {
      if (!evaluationIds.length) {
        return { success: true, deletedCount: 0, errors: [] };
      }

      console.log(`🗑️ Batch deleting ${evaluationIds.length} evaluations...`);

      const { error, count } = await supabase
        .from("candidate_evaluations")
        .delete()
        .in("id", evaluationIds);

      if (error) {
        console.error("❌ Error batch deleting evaluations:", error);
        throw error;
      }

      console.log(
        `✅ Batch deleted ${count || evaluationIds.length} evaluations`,
      );
      return {
        success: true,
        deletedCount: count || evaluationIds.length,
        errors: [],
      };
    } catch (error) {
      console.error(
        "❌ EvaluationService.batchDeleteEvaluations error:",
        error,
      );
      return {
        success: false,
        deletedCount: 0,
        errors: evaluationIds.map((id) => ({ id, error })),
      };
    }
  }

  /**
   * Delete all evaluations for a candidate
   */
  static async deleteAllCandidateEvaluations(candidateId: string): Promise<{
    success: boolean;
    deletedCount: number;
    error?: any;
  }> {
    try {
      console.log(`🗑️ Deleting all evaluations for candidate: ${candidateId}`);

      const { error, count } = await supabase
        .from("candidate_evaluations")
        .delete()
        .eq("candidate_id", candidateId);

      if (error) {
        console.error("❌ Error deleting all candidate evaluations:", error);
        throw error;
      }

      console.log(`✅ Deleted ${count || 0} evaluations for candidate`);
      return { success: true, deletedCount: count || 0 };
    } catch (error) {
      console.error(
        "❌ EvaluationService.deleteAllCandidateEvaluations error:",
        error,
      );
      return { success: false, deletedCount: 0, error };
    }
  }
}
