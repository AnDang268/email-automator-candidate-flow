import { supabase } from "@/integrations/supabase/client";
import type {
  AIExtractionPrompt,
  CreateAIPromptDTO,
  UpdateAIPromptDTO,
  AIExtractionResult,
} from "@/types/aiPrompt";

export class AIPromptService {
  /**
   * Lấy tất cả prompts đang active, sắp xếp theo priority
   */
  static async getActivePrompts(): Promise<AIExtractionPrompt[]> {
    const { data, error } = await supabase
      .from("ai_extraction_prompts")
      .select("*")
      .eq("is_active", true)
      .order("priority", { ascending: true });

    if (error) {
      console.error("Error fetching active prompts:", error);
      throw error;
    }

    return data || [];
  }

  /**
   * Lấy tất cả prompts (cho admin UI)
   */
  static async getAllPrompts(): Promise<AIExtractionPrompt[]> {
    const { data, error } = await supabase
      .from("ai_extraction_prompts")
      .select("*")
      .order("priority", { ascending: true });

    if (error) {
      console.error("Error fetching all prompts:", error);
      throw error;
    }

    return data || [];
  }

  /**
   * Lấy prompt theo field_name
   */
  static async getPromptByField(
    fieldName: string,
  ): Promise<AIExtractionPrompt | null> {
    const { data, error } = await supabase
      .from("ai_extraction_prompts")
      .select("*")
      .eq("field_name", fieldName)
      .eq("is_active", true)
      .single();

    if (error) {
      console.error(`Error fetching prompt for ${fieldName}:`, error);
      return null;
    }

    return data;
  }

  /**
   * Tạo prompt mới
   */
  static async createPrompt(
    dto: CreateAIPromptDTO,
  ): Promise<AIExtractionPrompt> {
    const { data: userData } = await supabase.auth.getUser();

    const { data, error } = await supabase
      .from("ai_extraction_prompts")
      .insert({
        ...dto,
        created_by: userData?.user?.id,
        updated_by: userData?.user?.id,
      })
      .select()
      .single();

    if (error) {
      console.error("Error creating prompt:", error);
      throw error;
    }

    return data;
  }

  /**
   * Cập nhật prompt
   */
  static async updatePrompt(
    dto: UpdateAIPromptDTO,
  ): Promise<AIExtractionPrompt> {
    const { id, ...updates } = dto;
    const { data: userData } = await supabase.auth.getUser();

    const { data, error } = await supabase
      .from("ai_extraction_prompts")
      .update({
        ...updates,
        updated_by: userData?.user?.id,
      })
      .eq("id", id)
      .select()
      .single();

    if (error) {
      console.error("Error updating prompt:", error);
      throw error;
    }

    return data;
  }

  /**
   * Xóa prompt
   */
  static async deletePrompt(id: string): Promise<void> {
    const { error } = await supabase
      .from("ai_extraction_prompts")
      .delete()
      .eq("id", id);

    if (error) {
      console.error("Error deleting prompt:", error);
      throw error;
    }
  }

  /**
   * Toggle active/inactive
   */
  static async togglePromptActive(
    id: string,
    isActive: boolean,
  ): Promise<void> {
    const { data: userData } = await supabase.auth.getUser();

    const { error } = await supabase
      .from("ai_extraction_prompts")
      .update({
        is_active: isActive,
        updated_by: userData?.user?.id,
      })
      .eq("id", id);

    if (error) {
      console.error("Error toggling prompt active:", error);
      throw error;
    }
  }

  /**
   * Cập nhật priority (reorder)
   */
  static async updatePromptPriorities(
    updates: Array<{ id: string; priority: number }>,
  ): Promise<void> {
    const { data: userData } = await supabase.auth.getUser();

    // Batch update
    const promises = updates.map(({ id, priority }) =>
      supabase
        .from("ai_extraction_prompts")
        .update({
          priority,
          updated_by: userData?.user?.id,
        })
        .eq("id", id),
    );

    const results = await Promise.allSettled(promises);

    const errors = results.filter((r) => r.status === "rejected");
    if (errors.length > 0) {
      console.error("Error updating priorities:", errors);
      throw new Error(`Failed to update ${errors.length} prompt priorities`);
    }
  }

  /**
   * Validate and clean name - Check for role keywords and invalid characters
   */
  private static validateAndCleanName(name: string): {
    valid: boolean;
    cleaned?: string;
    error?: string;
  } {
    if (!name || typeof name !== "string") {
      return { valid: false, error: "Tên không được để trống" };
    }

    const trimmedName = name.trim();

    // ✅ Check for role keywords (CRITICAL!)
    const roleKeywordsPattern =
      /(Chủ tịch|Chủ Tịch|CT\.|CT |HĐQT|Giám đốc|Giám Đốc|GĐ\.|GD\.|TGĐ|Trưởng phòng|Trưởng Phòng|TP\.|Phó|Phó giám đốc|Kế toán|Kế Toán|Manager|Director|CEO|CFO|CTO|COO|CMO|VP|Vice President|President|Chairman|Head of|Lead|Senior Manager|HR Manager|Recruiter|Account Manager|Accountant)/i;

    if (roleKeywordsPattern.test(trimmedName)) {
      console.error(`🚨 AI extracted name with role keyword: "${trimmedName}"`);
      return {
        valid: false,
        error: `Tên chứa chức danh không hợp lệ: "${trimmedName}"`,
      };
    }

    // ✅ Check for invalid characters (numbers, special chars)
    if (/[\d@#$%^&*()_+=[\]{};:"\\|<>?/]/.test(trimmedName)) {
      return {
        valid: false,
        error: `Tên chứa ký tự không hợp lệ: "${trimmedName}"`,
      };
    }

    // ✅ Check word count (Vietnamese/English names: 2-5 words)
    const words = trimmedName.split(/\s+/).filter((w) => w.length > 0);
    if (words.length < 2 || words.length > 5) {
      return {
        valid: false,
        error: `Tên phải có 2-5 từ (hiện tại: ${words.length} từ)`,
      };
    }

    // ✅ Check for common invalid patterns
    const invalidPatterns = [
      /^(Email|Phone|Address|CV|Resume|Curriculum)/i,
      /^(Họ tên|Họ và tên|Full Name|Name)/i,
      /^(Ứng viên|Candidate|Applicant)/i,
    ];

    for (const pattern of invalidPatterns) {
      if (pattern.test(trimmedName)) {
        return {
          valid: false,
          error: `Tên không hợp lệ (chứa label): "${trimmedName}"`,
        };
      }
    }

    // ✅ Format to Title Case (Nguyễn Văn A)
    const cleaned = words
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(" ");

    return { valid: true, cleaned };
  }

  /**
   * Validate extraction result theo prompt config
   */
  static validateResult(
    result: any,
    prompt: AIExtractionPrompt,
  ): AIExtractionResult {
    let validated = true;
    let validation_error: string | undefined;
    let cleanedValue = result;

    // Check required
    if (prompt.is_required && !result) {
      validated = false;
      validation_error = `${prompt.display_name} là trường bắt buộc`;
    }

    // Check type
    if (result) {
      switch (prompt.field_type) {
        case "number":
          if (isNaN(Number(result))) {
            validated = false;
            validation_error = `${prompt.display_name} phải là số`;
          }
          break;
        case "email":
          const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
          if (!emailRegex.test(result)) {
            validated = false;
            validation_error = `${prompt.display_name} không đúng định dạng email`;
          }
          break;
        case "phone":
          const phoneRegex = /^(\+84|0)[0-9]{9,10}$/;
          if (!phoneRegex.test(result.replace(/[\s\-\.]/g, ""))) {
            validated = false;
            validation_error = `${prompt.display_name} không đúng định dạng số điện thoại`;
          }
          break;
      }

      // ✅ NEW: Special validation for full_name field
      if (validated && prompt.field_name === "full_name") {
        const nameValidation = this.validateAndCleanName(result);
        if (!nameValidation.valid) {
          validated = false;
          validation_error = nameValidation.error;
          console.error(`🚨 Name validation failed:`, nameValidation.error);
        } else {
          cleanedValue = nameValidation.cleaned;
          console.log(
            `✅ Name validated and cleaned: "${result}" → "${cleanedValue}"`,
          );
        }
      }

      // Custom regex validation
      if (validated && prompt.validation_regex) {
        try {
          const customRegex = new RegExp(prompt.validation_regex);
          if (!customRegex.test(String(cleanedValue))) {
            validated = false;
            validation_error = `${prompt.display_name} không khớp với pattern yêu cầu`;
          }
        } catch (e) {
          console.error("Invalid validation regex:", e);
        }
      }
    }

    return {
      field_name: prompt.field_name,
      value: cleanedValue, // ✅ Return cleaned value (Title Case for names)
      validated,
      validation_error,
    };
  }
}
