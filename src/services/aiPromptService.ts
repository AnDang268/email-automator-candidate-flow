import { supabase } from '@/integrations/supabase/client';
import type { 
  AIExtractionPrompt, 
  CreateAIPromptDTO, 
  UpdateAIPromptDTO,
  AIExtractionResult 
} from '@/types/aiPrompt';

export class AIPromptService {
  /**
   * Lấy tất cả prompts đang active, sắp xếp theo priority
   */
  static async getActivePrompts(): Promise<AIExtractionPrompt[]> {
    const { data, error } = await supabase
      .from('ai_extraction_prompts')
      .select('*')
      .eq('is_active', true)
      .order('priority', { ascending: true });

    if (error) {
      console.error('Error fetching active prompts:', error);
      throw error;
    }

    return data || [];
  }

  /**
   * Lấy tất cả prompts (cho admin UI)
   */
  static async getAllPrompts(): Promise<AIExtractionPrompt[]> {
    const { data, error } = await supabase
      .from('ai_extraction_prompts')
      .select('*')
      .order('priority', { ascending: true });

    if (error) {
      console.error('Error fetching all prompts:', error);
      throw error;
    }

    return data || [];
  }

  /**
   * Lấy prompt theo field_name
   */
  static async getPromptByField(fieldName: string): Promise<AIExtractionPrompt | null> {
    const { data, error } = await supabase
      .from('ai_extraction_prompts')
      .select('*')
      .eq('field_name', fieldName)
      .eq('is_active', true)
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
  static async createPrompt(dto: CreateAIPromptDTO): Promise<AIExtractionPrompt> {
    const { data: userData } = await supabase.auth.getUser();
    
    const { data, error } = await supabase
      .from('ai_extraction_prompts')
      .insert({
        ...dto,
        created_by: userData?.user?.id,
        updated_by: userData?.user?.id,
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating prompt:', error);
      throw error;
    }

    return data;
  }

  /**
   * Cập nhật prompt
   */
  static async updatePrompt(dto: UpdateAIPromptDTO): Promise<AIExtractionPrompt> {
    const { id, ...updates } = dto;
    const { data: userData } = await supabase.auth.getUser();

    const { data, error } = await supabase
      .from('ai_extraction_prompts')
      .update({
        ...updates,
        updated_by: userData?.user?.id,
      })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Error updating prompt:', error);
      throw error;
    }

    return data;
  }

  /**
   * Xóa prompt
   */
  static async deletePrompt(id: string): Promise<void> {
    const { error } = await supabase
      .from('ai_extraction_prompts')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting prompt:', error);
      throw error;
    }
  }

  /**
   * Toggle active/inactive
   */
  static async togglePromptActive(id: string, isActive: boolean): Promise<void> {
    const { data: userData } = await supabase.auth.getUser();

    const { error } = await supabase
      .from('ai_extraction_prompts')
      .update({ 
        is_active: isActive,
        updated_by: userData?.user?.id,
      })
      .eq('id', id);

    if (error) {
      console.error('Error toggling prompt active:', error);
      throw error;
    }
  }

  /**
   * Cập nhật priority (reorder)
   */
  static async updatePromptPriorities(updates: Array<{ id: string; priority: number }>): Promise<void> {
    const { data: userData } = await supabase.auth.getUser();

    // Batch update
    const promises = updates.map(({ id, priority }) =>
      supabase
        .from('ai_extraction_prompts')
        .update({ 
          priority,
          updated_by: userData?.user?.id,
        })
        .eq('id', id)
    );

    const results = await Promise.allSettled(promises);
    
    const errors = results.filter(r => r.status === 'rejected');
    if (errors.length > 0) {
      console.error('Error updating priorities:', errors);
      throw new Error(`Failed to update ${errors.length} prompt priorities`);
    }
  }

  /**
   * Validate extraction result theo prompt config
   */
  static validateResult(result: any, prompt: AIExtractionPrompt): AIExtractionResult {
    let validated = true;
    let validation_error: string | undefined;

    // Check required
    if (prompt.is_required && !result) {
      validated = false;
      validation_error = `${prompt.display_name} là trường bắt buộc`;
    }

    // Check type
    if (result) {
      switch (prompt.field_type) {
        case 'number':
          if (isNaN(Number(result))) {
            validated = false;
            validation_error = `${prompt.display_name} phải là số`;
          }
          break;
        case 'email':
          const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
          if (!emailRegex.test(result)) {
            validated = false;
            validation_error = `${prompt.display_name} không đúng định dạng email`;
          }
          break;
        case 'phone':
          const phoneRegex = /^(\+84|0)[0-9]{9,10}$/;
          if (!phoneRegex.test(result.replace(/[\s\-\.]/g, ''))) {
            validated = false;
            validation_error = `${prompt.display_name} không đúng định dạng số điện thoại`;
          }
          break;
      }

      // Custom regex validation
      if (validated && prompt.validation_regex) {
        try {
          const customRegex = new RegExp(prompt.validation_regex);
          if (!customRegex.test(String(result))) {
            validated = false;
            validation_error = `${prompt.display_name} không khớp với pattern yêu cầu`;
          }
        } catch (e) {
          console.error('Invalid validation regex:', e);
        }
      }
    }

    return {
      field_name: prompt.field_name,
      value: result,
      validated,
      validation_error,
    };
  }
}
