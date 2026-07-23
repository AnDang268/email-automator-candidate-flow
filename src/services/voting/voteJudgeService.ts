import { supabase } from "@/integrations/supabase/client";
import type {
  VoteJudge,
  VoteJudgeInsert,
  VoteJudgeUpdate,
  VoteJudgeToken,
} from "@/types/voting";

export class VoteJudgeService {
  // Fetch all judges
  static async fetchAll(): Promise<VoteJudge[]> {
    const { data, error } = await supabase
      .from("vote_judges")
      .select("*")
      .order("created_at", { ascending: true });

    if (error) throw error;
    return data ?? [];
  }

  // Fetch judges with profile information
  static async fetchWithProfiles() {
    const { data, error } = await supabase
      .from("vote_judges")
      .select(
        `
        *,
        profiles!vote_judges_profile_id_fkey (
          id,
          full_name,
          email,
          role
        )
      `,
      )
      .order("created_at", { ascending: true });

    if (error) throw error;
    return data ?? [];
  }

  // Fetch judge by ID
  static async fetchById(id: string): Promise<VoteJudge | null> {
    const { data, error } = await supabase
      .from("vote_judges")
      .select("*")
      .eq("id", id)
      .single();

    if (error) throw error;
    return data;
  }

  // Fetch judge by genlink token
  static async fetchByToken(token: string) {
    // First find the token and check if it's valid
    const { data: tokenData, error: tokenError } = await supabase
      .from("vote_judge_tokens")
      .select(
        `
        *,
        vote_judges (*)
      `,
      )
      .eq("token", token)
      .is("used_at", null)
      .gt("expires_at", new Date().toISOString())
      .single();

    if (tokenError) throw tokenError;
    return tokenData;
  }

  // Create new judge
  static async create(data: VoteJudgeInsert): Promise<VoteJudge> {
    // Add current user as creator if not specified
    const insertData = {
      ...data,
      created_by:
        data.created_by ?? (await supabase.auth.getUser()).data.user?.id,
    };

    const { data: result, error } = await supabase
      .from("vote_judges")
      .insert(insertData)
      .select()
      .single();

    if (error) throw error;
    return result;
  }

  // Update judge
  static async update(id: string, data: VoteJudgeUpdate): Promise<VoteJudge> {
    const { data: result, error } = await supabase
      .from("vote_judges")
      .update(data)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;
    return result;
  }

  // Delete judge
  static async delete(id: string): Promise<void> {
    const { error } = await supabase.from("vote_judges").delete().eq("id", id);

    if (error) throw error;
  }

  // Generate judge access token
  static async generateToken(
    judgeId: string,
  ): Promise<{ token: string; link: string }> {
    const expiresAt = new Date(
      Date.now() + 7 * 24 * 60 * 60 * 1000,
    ).toISOString(); // 7 days

    const { data, error } = await supabase
      .from("vote_judge_tokens")
      .insert({
        judge_id: judgeId,
        expires_at: expiresAt,
      })
      .select("token")
      .single();

    if (error) throw error;

    const baseUrl = window.location.origin;
    const link = `${baseUrl}/voting/judge/${data.token}`;

    // Update judge's genlink
    await this.update(judgeId, { genlink: link });

    return { token: data.token, link };
  }

  // Revoke judge token (mark as used)
  static async revokeToken(token: string): Promise<void> {
    const { error } = await supabase
      .from("vote_judge_tokens")
      .update({ used_at: new Date().toISOString() })
      .eq("token", token);

    if (error) throw error;
  }

  // Get judge scoring progress
  static async getScoringProgress(judgeId: string) {
    // Get total acts
    const { data: acts, error: actsError } = await supabase
      .from("vote_acts")
      .select("id");

    if (actsError) throw actsError;

    // Get scored acts by this judge
    const { data: scores, error: scoresError } = await supabase
      .from("vote_scores")
      .select("act_id")
      .eq("judge_id", judgeId);

    if (scoresError) throw scoresError;

    const totalActs = acts?.length || 0;
    const scoredActs = scores?.length || 0;
    const completionPercentage =
      totalActs > 0 ? (scoredActs / totalActs) * 100 : 0;

    return {
      total_acts: totalActs,
      scored_acts: scoredActs,
      completion_percentage: Math.round(completionPercentage),
    };
  }

  // Get judge's last scoring activity
  static async getLastActivity(judgeId: string) {
    const { data, error } = await supabase
      .from("vote_scores")
      .select("updated_at")
      .eq("judge_id", judgeId)
      .order("updated_at", { ascending: false })
      .limit(1);

    if (error) throw error;
    return data?.[0]?.updated_at || null;
  }

  // Link judge to HR profile
  static async linkToProfile(
    judgeId: string,
    profileId: string,
  ): Promise<VoteJudge> {
    return this.update(judgeId, { profile_id: profileId });
  }

  // Unlink judge from HR profile
  static async unlinkFromProfile(judgeId: string): Promise<VoteJudge> {
    return this.update(judgeId, { profile_id: null });
  }

  // Get judges created by current user
  static async fetchMyJudges(): Promise<VoteJudge[]> {
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) throw new Error("Not authenticated");

    const { data, error } = await supabase
      .from("vote_judges")
      .select("*")
      .eq("created_by", user.user.id)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return data ?? [];
  }

  // Regenerate all judge links (admin function)
  static async regenerateAllLinks(): Promise<{
    success: number;
    total: number;
  }> {
    const judges = await this.fetchAll();
    let successCount = 0;

    for (const judge of judges) {
      try {
        await this.generateToken(judge.id);
        successCount++;
      } catch (error) {
        console.warn(
          `Failed to regenerate link for judge ${judge.name}:`,
          error,
        );
      }
    }

    return { success: successCount, total: judges.length };
  }

  // Validate token and get judge info for scoring page
  static async validateTokenForScoring(token: string) {
    try {
      const tokenData = await this.fetchByToken(token);

      if (!tokenData?.vote_judges) {
        throw new Error("Invalid or expired token");
      }

      // Get scoring progress
      const progress = await this.getScoringProgress(tokenData.vote_judges.id);

      return {
        judge: tokenData.vote_judges,
        token: tokenData,
        progress,
      };
    } catch (error) {
      throw new Error("Token validation failed: " + (error as Error).message);
    }
  }
}
