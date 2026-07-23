import { supabase } from "@/integrations/supabase/client";

export interface Survey {
  id: string;
  title: string;
  description: string | null;
  settings: {
    duplicate_check: "none" | "email" | "phone" | "both" | "all";
    paging: "all" | "pagination" | "section";
    questions_per_page: number;
    passing_threshold?: number;
    theme_color?: string;
    background_image?: string;
    survey_type?: string;
    company_id?: string;
    use_system_theme?: boolean;
    font_family?: string;
    base_font_size?: string;
    border_radius?: string;
    email_notifications?: {
      enabled: boolean;
      subject: string;
      content: string;
    };
  };
  is_published: boolean;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  response_count?: number;
}

export interface SurveyQuestion {
  id?: string;
  survey_id: string;
  title: string;
  hint: string | null;
  type:
    | "text"
    | "paragraph"
    | "radio"
    | "checkbox"
    | "likert"
    | "nps"
    | "select";
  options: any; // string[] for choices, or { min_label, max_label, min_value, max_value } for scales
  required: boolean;
  sort_order: number;
  section_title: string | null;
  image_url?: string | null;
}

export interface SurveyResponse {
  id: string;
  survey_id: string;
  email: string | null;
  phone: string | null;
  respondent_info: {
    name?: string;
    department?: string;
    [key: string]: any;
  };
  answers: Record<string, any>; // { question_id: value }
  submitted_at: string;
}

export class SurveyService {
  // Fetch all surveys with response counts
  static async fetchSurveys(): Promise<Survey[]> {
    const { data: surveys, error: surveysError } = await supabase
      .from("surveys")
      .select("*")
      .order("created_at", { ascending: false });

    if (surveysError) throw surveysError;

    // Get response counts
    const { data: counts, error: countsError } = await supabase
      .from("survey_responses")
      .select("survey_id");

    if (countsError) throw countsError;

    const countMap = (counts ?? []).reduce(
      (acc: Record<string, number>, item) => {
        acc[item.survey_id] = (acc[item.survey_id] || 0) + 1;
        return acc;
      },
      {},
    );

    return (surveys ?? []).map((survey) => ({
      ...survey,
      settings:
        typeof survey.settings === "string"
          ? JSON.parse(survey.settings)
          : survey.settings,
      response_count: countMap[survey.id] || 0,
    }));
  }

  // Fetch a single survey details
  static async fetchSurveyById(id: string): Promise<Survey> {
    const { data, error } = await supabase
      .from("surveys")
      .select("*")
      .eq("id", id)
      .single();

    if (error) throw error;
    return {
      ...data,
      settings:
        typeof data.settings === "string"
          ? JSON.parse(data.settings)
          : data.settings,
    };
  }

  // Fetch all questions for a survey
  static async fetchQuestions(surveyId: string): Promise<SurveyQuestion[]> {
    const { data, error } = await supabase
      .from("survey_questions")
      .select("*")
      .eq("survey_id", surveyId)
      .order("sort_order", { ascending: true });

    if (error) throw error;
    return (data ?? []).map((q) => ({
      ...q,
      options:
        typeof q.options === "string" ? JSON.parse(q.options) : q.options,
    }));
  }

  // Create a new survey
  static async createSurvey(
    survey: Omit<Survey, "id" | "created_at" | "updated_at" | "created_by">,
  ): Promise<Survey> {
    const { data, error } = await supabase
      .from("surveys")
      .insert([survey])
      .select()
      .single();

    if (error) throw error;
    return {
      ...data,
      settings:
        typeof data.settings === "string"
          ? JSON.parse(data.settings)
          : data.settings,
    };
  }

  // Update survey details/settings
  static async updateSurvey(
    id: string,
    survey: Partial<Omit<Survey, "id" | "created_at" | "updated_at">>,
  ): Promise<Survey> {
    const { data, error } = await supabase
      .from("surveys")
      .update(survey)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;
    return {
      ...data,
      settings:
        typeof data.settings === "string"
          ? JSON.parse(data.settings)
          : data.settings,
    };
  }

  // Delete a survey
  static async deleteSurvey(id: string): Promise<void> {
    const { error } = await supabase.from("surveys").delete().eq("id", id);

    if (error) throw error;
  }

  // Save survey questions (updates existing, inserts new ones, deletes removed ones)
  static async saveQuestions(
    surveyId: string,
    questions: SurveyQuestion[],
  ): Promise<SurveyQuestion[]> {
    try {
      // 1. Fetch current questions in database to identify deletions
      const { data: existingData, error: fetchError } = await supabase
        .from("survey_questions")
        .select("id")
        .eq("survey_id", surveyId);

      if (fetchError) throw fetchError;

      const existingIds = (existingData ?? []).map((q) => q.id);
      const incomingIds = questions
        .map((q) => q.id)
        .filter(Boolean) as string[];

      // 2. Identify questions to delete
      const idsToDelete = existingIds.filter((id) => !incomingIds.includes(id));
      if (idsToDelete.length > 0) {
        const { error: deleteError } = await supabase
          .from("survey_questions")
          .delete()
          .in("id", idsToDelete);
        if (deleteError) throw deleteError;
      }

      if (questions.length === 0) return [];

      // 3. Upsert incoming questions
      const formattedQuestions = questions.map((q, idx) => {
        const item: any = {
          survey_id: surveyId,
          title: q.title,
          hint: q.hint || null,
          type: q.type,
          options: q.options
            ? typeof q.options === "string"
              ? q.options
              : JSON.stringify(q.options)
            : null,
          required: q.required,
          sort_order: idx + 1,
          section_title: q.section_title || null,
          image_url: q.image_url || null,
        };
        if (q.id) {
          item.id = q.id;
        }
        return item;
      });

      const { data, error: upsertError } = await supabase
        .from("survey_questions")
        .upsert(formattedQuestions)
        .select();

      if (upsertError) throw upsertError;

      // Re-fetch sorted to ensure order
      const { data: sortedData, error: sortError } = await supabase
        .from("survey_questions")
        .select("*")
        .eq("survey_id", surveyId)
        .order("sort_order", { ascending: true });

      if (sortError) throw sortError;

      return (sortedData ?? []).map((q) => ({
        ...q,
        options:
          typeof q.options === "string" ? JSON.parse(q.options) : q.options,
      }));
    } catch (err) {
      throw new Error("Failed to save questions: " + (err as Error).message);
    }
  }

  // Check if a respondent has already taken the survey (using RPC)
  static async checkDuplicate(
    surveyId: string,
    email: string | null,
    phone: string | null,
    name: string | null = null,
    rule: string = "both",
  ): Promise<boolean> {
    const { data, error } = await supabase.rpc("check_survey_duplicate", {
      p_survey_id: surveyId,
      p_email: email || null,
      p_phone: phone || null,
      p_name: name || null,
      p_rule: rule,
    });

    if (error) throw error;
    return !!data;
  }

  // Submit survey response
  static async submitResponse(
    response: Omit<SurveyResponse, "id" | "submitted_at">,
  ): Promise<void> {
    // 1. Check duplicate if rules require
    const survey = await this.fetchSurveyById(response.survey_id);
    const rule = survey.settings.duplicate_check;

    if (rule !== "none") {
      const email = response.email;
      const phone = response.phone;
      const name = response.respondent_info?.name || null;

      const isDup = await this.checkDuplicate(
        response.survey_id,
        email,
        phone,
        name,
        rule,
      );
      if (isDup) {
        throw new Error("Duplicate submission detected.");
      }
    }

    // 2. Insert response
    const { error } = await supabase.from("survey_responses").insert([
      {
        survey_id: response.survey_id,
        email: response.email || null,
        phone: response.phone || null,
        respondent_info: response.respondent_info,
        answers: response.answers,
      },
    ]);

    if (error) throw error;
  }

  // Fetch all responses for a survey (Admin view)
  static async fetchResponses(surveyId: string): Promise<SurveyResponse[]> {
    const { data, error } = await supabase
      .from("survey_responses")
      .select("*")
      .eq("survey_id", surveyId)
      .order("submitted_at", { ascending: false });

    if (error) throw error;
    return (data ?? []).map((r) => ({
      ...r,
      respondent_info:
        typeof r.respondent_info === "string"
          ? JSON.parse(r.respondent_info)
          : r.respondent_info,
      answers:
        typeof r.answers === "string" ? JSON.parse(r.answers) : r.answers,
    }));
  }

  // Delete a single survey response
  static async deleteResponse(id: string): Promise<void> {
    const { error } = await supabase
      .from("survey_responses")
      .delete()
      .eq("id", id);

    if (error) throw error;
  }

  // Delete all responses for a survey (Reset survey)
  static async resetResponses(surveyId: string): Promise<void> {
    const { error } = await supabase
      .from("survey_responses")
      .delete()
      .eq("survey_id", surveyId);

    if (error) throw error;
  }

  // Update survey settings (dynamic settings column)
  static async updateSettings(
    id: string,
    settings: Survey["settings"],
  ): Promise<void> {
    const { error } = await supabase
      .from("surveys")
      .update({ settings })
      .eq("id", id);

    if (error) throw error;
  }
}
