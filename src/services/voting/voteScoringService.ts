import { supabase } from "@/integrations/supabase/client";
import type {
  VoteScore,
  VoteScoreInsert,
  VoteDetailedScore,
  VoteDetailedScoreInsert,
  VoteScoringCriteria,
} from "@/types/voting";

export class VoteScoringService {
  // Fetch all scoring criteria
  static async fetchCriteria(): Promise<VoteScoringCriteria[]> {
    const { data, error } = await supabase
      .from("vote_scoring_criteria")
      .select("*")
      .eq("is_active", true)
      .order("display_order", { ascending: true });

    if (error) throw error;
    return data ?? [];
  }

  // Fetch scores for a specific act
  static async fetchActScores(actId: string) {
    const { data, error } = await supabase
      .from("vote_scores")
      .select(
        `
        *,
        vote_judges (
          id,
          name
        )
      `,
      )
      .eq("act_id", actId)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return data ?? [];
  }

  // Fetch detailed scores for a specific act
  static async fetchActDetailedScores(actId: string) {
    const { data, error } = await supabase
      .from("vote_detailed_scores")
      .select(
        `
        *,
        vote_judges (
          id,
          name
        ),
        vote_scoring_criteria (
          id,
          name,
          weight,
          max_score
        )
      `,
      )
      .eq("act_id", actId)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return data ?? [];
  }

  // Fetch judge's scores for all acts
  static async fetchJudgeScores(judgeId: string) {
    const { data, error } = await supabase
      .from("vote_scores")
      .select(
        `
        *,
        vote_acts (
          id,
          name,
          description
        )
      `,
      )
      .eq("judge_id", judgeId)
      .order("updated_at", { ascending: false });

    if (error) throw error;
    return data ?? [];
  }

  // Fetch judge's detailed scores for a specific act
  static async fetchJudgeDetailedScores(judgeId: string, actId: string) {
    const { data, error } = await supabase
      .from("vote_detailed_scores")
      .select(
        `
        *,
        vote_scoring_criteria (
          id,
          name,
          description,
          min_score,
          max_score,
          weight
        )
      `,
      )
      .eq("judge_id", judgeId)
      .eq("act_id", actId)
      .order("vote_scoring_criteria.display_order", { ascending: true });

    if (error) throw error;
    return data ?? [];
  }

  // Submit detailed scores (automatically calculates total score)
  static async submitDetailedScores(
    judgeId: string,
    actId: string,
    detailedScores: { criteria_id: string; score: number; notes?: string }[],
  ): Promise<void> {
    try {
      // Start a transaction by grouping operations
      const { error: deleteError } = await supabase
        .from("vote_detailed_scores")
        .delete()
        .eq("judge_id", judgeId)
        .eq("act_id", actId);

      if (deleteError) throw deleteError;

      // Insert new detailed scores
      const detailedScoresData: VoteDetailedScoreInsert[] = detailedScores.map(
        (score) => ({
          judge_id: judgeId,
          act_id: actId,
          criteria_id: score.criteria_id,
          score: score.score,
          notes: score.notes || null,
          created_by: judgeId, // Use judge as creator for audit
        }),
      );

      const { error: insertError } = await supabase
        .from("vote_detailed_scores")
        .insert(detailedScoresData);

      if (insertError) throw insertError;

      // The database trigger will automatically calculate and update the total score
      // in vote_scores table
    } catch (error) {
      throw new Error("Failed to submit scores: " + (error as Error).message);
    }
  }

  // Update a single detailed score
  static async updateDetailedScore(
    judgeId: string,
    actId: string,
    criteriaId: string,
    score: number,
    notes?: string,
  ): Promise<void> {
    const { error } = await supabase.from("vote_detailed_scores").upsert(
      {
        judge_id: judgeId,
        act_id: actId,
        criteria_id: criteriaId,
        score,
        notes: notes || null,
        created_by: judgeId,
      },
      {
        onConflict: "judge_id,act_id,criteria_id",
      },
    );

    if (error) throw error;
  }

  // Delete judge's scores for an act
  static async deleteActScores(judgeId: string, actId: string): Promise<void> {
    // Delete detailed scores first (due to foreign key constraints)
    const { error: detailedError } = await supabase
      .from("vote_detailed_scores")
      .delete()
      .eq("judge_id", judgeId)
      .eq("act_id", actId);

    if (detailedError) throw detailedError;

    // Delete total score
    const { error: totalError } = await supabase
      .from("vote_scores")
      .delete()
      .eq("judge_id", judgeId)
      .eq("act_id", actId);

    if (totalError) throw totalError;
  }

  // Get scoring statistics
  static async getScoringStats() {
    // Total acts
    const { count: totalActs, error: actsError } = await supabase
      .from("vote_acts")
      .select("*", { count: "exact", head: true });

    if (actsError) throw actsError;

    // Total judges
    const { count: totalJudges, error: judgesError } = await supabase
      .from("vote_judges")
      .select("*", { count: "exact", head: true });

    if (judgesError) throw judgesError;

    // Total scores submitted
    const { count: totalScores, error: scoresError } = await supabase
      .from("vote_scores")
      .select("*", { count: "exact", head: true });

    if (scoresError) throw scoresError;

    // Completion rate
    const maxPossibleScores = (totalActs || 0) * (totalJudges || 0);
    const completionRate =
      maxPossibleScores > 0
        ? ((totalScores || 0) / maxPossibleScores) * 100
        : 0;

    return {
      total_acts: totalActs || 0,
      total_judges: totalJudges || 0,
      total_scores: totalScores || 0,
      completion_rate: Math.round(completionRate),
      max_possible_scores: maxPossibleScores,
    };
  }

  // Get judge scoring progress
  static async getJudgeScoringProgress() {
    const { data, error } = await supabase.from("vote_judges").select(`
        id,
        name,
        vote_scores (
          act_id
        )
      `);

    if (error) throw error;

    // Get total acts count
    const { count: totalActs } = await supabase
      .from("vote_acts")
      .select("*", { count: "exact", head: true });

    return (data ?? []).map((judge) => {
      const scoredActs = judge.vote_scores?.length || 0;
      const total = totalActs || 0;
      const percentage = total > 0 ? (scoredActs / total) * 100 : 0;

      return {
        judge_id: judge.id,
        judge_name: judge.name,
        total_acts: total,
        scored_acts: scoredActs,
        completion_percentage: Math.round(percentage),
      };
    });
  }

  // Calculate weighted score manually (for verification)
  static async calculateWeightedScore(
    judgeId: string,
    actId: string,
  ): Promise<number> {
    const { data, error } = await supabase
      .from("vote_detailed_scores")
      .select(
        `
        score,
        vote_scoring_criteria (
          weight
        )
      `,
      )
      .eq("judge_id", judgeId)
      .eq("act_id", actId);

    if (error) throw error;

    let totalScore = 0;
    (data ?? []).forEach(
      (item: { score: number; vote_scoring_criteria: { weight: number } }) => {
        totalScore += item.score * item.vote_scoring_criteria.weight;
      },
    );

    return totalScore;
  }

  // Reset all scores (admin function)
  static async resetAllScores(): Promise<void> {
    // Delete detailed scores first
    const { error: detailedError } = await supabase
      .from("vote_detailed_scores")
      .delete()
      .gte("id", "00000000-0000-0000-0000-000000000000");

    if (detailedError) throw detailedError;

    // Delete total scores
    const { error: totalError } = await supabase
      .from("vote_scores")
      .delete()
      .gte("id", "00000000-0000-0000-0000-000000000000");

    if (totalError) throw totalError;
  }

  // Export scoring data for analysis
  static async exportScoringData() {
    const { data, error } = await supabase
      .from("vote_detailed_scores")
      .select(
        `
        *,
        vote_acts (
          name
        ),
        vote_judges (
          name
        ),
        vote_scoring_criteria (
          name,
          weight
        )
      `,
      )
      .order("created_at", { ascending: false });

    if (error) throw error;

    return (data ?? []).map((score) => ({
      act_name: (score as { vote_acts: { name: string } }).vote_acts.name,
      judge_name: (score as { vote_judges: { name: string } }).vote_judges.name,
      criteria_name: (score as { vote_scoring_criteria: { name: string } })
        .vote_scoring_criteria.name,
      criteria_weight: (score as { vote_scoring_criteria: { weight: number } })
        .vote_scoring_criteria.weight,
      score: score.score,
      weighted_score:
        score.score *
        (score as { vote_scoring_criteria: { weight: number } })
          .vote_scoring_criteria.weight,
      notes: score.notes,
      created_at: score.created_at,
    }));
  }

  // Get leaderboard with detailed breakdown
  static async getDetailedLeaderboard() {
    const { data, error } = await supabase
      .from("vote_acts")
      .select(
        `
        id,
        name,
        description,
        vote_scores (
          score,
          judge_id,
          vote_judges (
            name
          )
        )
      `,
      )
      .order("name", { ascending: true });

    if (error) throw error;

    const results = (data ?? []).map((act) => {
      const scores = act.vote_scores || [];
      const totalScore = scores.reduce(
        (sum: number, score: { score: number }) => sum + score.score,
        0,
      );
      const averageScore = scores.length > 0 ? totalScore / scores.length : 0;

      return {
        act_id: act.id,
        act_name: act.name,
        act_description: act.description,
        total_score: totalScore,
        average_score: averageScore,
        judge_count: scores.length,
        scores: scores.map(
          (score: { vote_judges: { name: string }; score: number }) => ({
            judge_name: score.vote_judges.name,
            score: score.score,
          }),
        ),
      };
    });

    // Sort by average score (descending)
    return results.sort((a, b) => b.average_score - a.average_score);
  }
}
