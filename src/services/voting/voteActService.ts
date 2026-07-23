import { supabase } from "@/integrations/supabase/client";
import type { VoteAct, VoteActInsert, VoteActUpdate } from "@/types/voting";

export class VoteActService {
  // Fetch all acts
  static async fetchAll(): Promise<VoteAct[]> {
    const { data, error } = await supabase
      .from("vote_acts")
      .select("*")
      .order("created_at", { ascending: true });

    if (error) throw error;
    return data ?? [];
  }

  // Fetch act by ID
  static async fetchById(id: string): Promise<VoteAct | null> {
    const { data, error } = await supabase
      .from("vote_acts")
      .select("*")
      .eq("id", id)
      .single();

    if (error) throw error;
    return data;
  }

  // Fetch acts with scores and statistics
  static async fetchWithScores() {
    const { data, error } = await supabase
      .from("vote_acts")
      .select(
        `
        *,
        vote_scores (
          id,
          score,
          judge_id,
          vote_judges (
            id,
            name
          )
        ),
        vote_detailed_scores (
          id,
          score,
          notes,
          judge_id,
          criteria_id,
          vote_scoring_criteria (
            id,
            name,
            weight
          )
        )
      `,
      )
      .order("created_at", { ascending: true });

    if (error) throw error;

    // Calculate statistics for each act
    return (data ?? []).map((act) => ({
      ...act,
      average_score:
        act.vote_scores?.length > 0
          ? act.vote_scores.reduce(
              (sum: number, score: { score: number }) => sum + score.score,
              0,
            ) / act.vote_scores.length
          : 0,
      total_judges: act.vote_scores?.length || 0,
      completion_rate: act.vote_scores?.length || 0, // Can be enhanced to show percentage
    }));
  }

  // Create new act
  static async create(data: VoteActInsert): Promise<VoteAct> {
    // Add current user as creator if not specified
    const insertData = {
      ...data,
      created_by:
        data.created_by ?? (await supabase.auth.getUser()).data.user?.id,
    };

    const { data: result, error } = await supabase
      .from("vote_acts")
      .insert(insertData)
      .select()
      .single();

    if (error) throw error;
    return result;
  }

  // Update act
  static async update(id: string, data: VoteActUpdate): Promise<VoteAct> {
    const { data: result, error } = await supabase
      .from("vote_acts")
      .update(data)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;
    return result;
  }

  // Delete act
  static async delete(id: string): Promise<void> {
    const { error } = await supabase.from("vote_acts").delete().eq("id", id);

    if (error) throw error;
  }

  // Get acts owned by current user
  static async fetchMyActs(): Promise<VoteAct[]> {
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) throw new Error("Not authenticated");

    const { data, error } = await supabase
      .from("vote_acts")
      .select("*")
      .eq("created_by", user.user.id)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return data ?? [];
  }

  // Get leaderboard data
  static async getLeaderboard() {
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
        ),
        vote_detailed_scores (
          score,
          criteria_id,
          vote_scoring_criteria (
            name,
            weight,
            max_score
          )
        )
      `,
      )
      .order("created_at", { ascending: true });

    if (error) throw error;

    return (data ?? [])
      .map((act) => {
        const totalScore =
          act.vote_scores?.reduce(
            (sum: number, score: { score: number }) => sum + score.score,
            0,
          ) || 0;
        const judgeCount = act.vote_scores?.length || 0;
        const averageScore = judgeCount > 0 ? totalScore / judgeCount : 0;

        // Calculate detailed scores by criteria
        const criteriaScores =
          act.vote_detailed_scores?.reduce(
            (
              acc: Record<
                string,
                {
                  criteria_name: string;
                  weight: number;
                  max_score: number;
                  scores: number[];
                }
              >,
              score: {
                criteria_id: string;
                score: number;
                vote_scoring_criteria: {
                  name: string;
                  weight: number;
                  max_score: number;
                };
              },
            ) => {
              const criteriaId = score.criteria_id;
              if (!acc[criteriaId]) {
                acc[criteriaId] = {
                  criteria_name: score.vote_scoring_criteria.name,
                  weight: score.vote_scoring_criteria.weight,
                  max_score: score.vote_scoring_criteria.max_score,
                  scores: [],
                };
              }
              acc[criteriaId].scores.push(score.score);
              return acc;
            },
            {},
          ) || {};

        const detailedScores = Object.values(criteriaScores).map(
          (criteria: {
            criteria_name: string;
            weight: number;
            scores: number[];
          }) => ({
            criteria_name: criteria.criteria_name,
            average_score:
              criteria.scores.reduce(
                (sum: number, score: number) => sum + score,
                0,
              ) / criteria.scores.length,
            weight: criteria.weight,
            weighted_average:
              (criteria.scores.reduce(
                (sum: number, score: number) => sum + score,
                0,
              ) /
                criteria.scores.length) *
              criteria.weight,
          }),
        );

        return {
          act_id: act.id,
          act_name: act.name,
          act_description: act.description,
          total_score: totalScore,
          average_score: averageScore,
          judge_count: judgeCount,
          detailed_scores: detailedScores,
        };
      })
      .sort((a, b) => b.average_score - a.average_score);
  }
}
