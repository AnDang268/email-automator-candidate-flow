import { supabase } from "@/integrations/supabase/client";
import {
  CandidateProfile,
  CandidateProfileInsert,
  CandidateProfileUpdate,
} from "@/types/database";

export class CandidateProfileService {
  static async getCandidateProfile(
    candidateId: string,
  ): Promise<CandidateProfile | null> {
    try {
      const { data, error } = await supabase
        .from("candidate_profiles")
        .select("*")
        .eq("candidate_id", candidateId)
        .maybeSingle();

      if (error) {
        console.error("Error fetching candidate profile:", error);
        throw error;
      }

      return data;
    } catch (error) {
      console.error("Error in getCandidateProfile:", error);
      throw error;
    }
  }

  static async createCandidateProfile(
    profileData: CandidateProfileInsert,
  ): Promise<CandidateProfile> {
    try {
      const { data, error } = await supabase
        .from("candidate_profiles")
        .insert(profileData)
        .select()
        .single();

      if (error) {
        console.error("Error creating candidate profile:", error);
        throw error;
      }

      return data;
    } catch (error) {
      console.error("Error in createCandidateProfile:", error);
      throw error;
    }
  }

  static async updateCandidateProfile(
    candidateId: string,
    updates: CandidateProfileUpdate,
  ): Promise<CandidateProfile> {
    try {
      const { data, error } = await supabase
        .from("candidate_profiles")
        .update(updates)
        .eq("candidate_id", candidateId)
        .select()
        .single();

      if (error) {
        console.error("Error updating candidate profile:", error);
        throw error;
      }

      return data;
    } catch (error) {
      console.error("Error in updateCandidateProfile:", error);
      throw error;
    }
  }

  static async upsertCandidateProfile(
    profileData: CandidateProfileInsert,
  ): Promise<CandidateProfile> {
    try {
      const { data, error } = await supabase
        .from("candidate_profiles")
        .upsert(profileData)
        .select()
        .single();

      if (error) {
        console.error("Error upserting candidate profile:", error);
        throw error;
      }

      return data;
    } catch (error) {
      console.error("Error in upsertCandidateProfile:", error);
      throw error;
    }
  }

  static async deleteCandidateProfile(candidateId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from("candidate_profiles")
        .delete()
        .eq("candidate_id", candidateId);

      if (error) {
        console.error("Error deleting candidate profile:", error);
        throw error;
      }
    } catch (error) {
      console.error("Error in deleteCandidateProfile:", error);
      throw error;
    }
  }
}
