/**
 * 📄 Raw Document Storage Service
 * Handles storing and retrieving raw CV text for AI field mapping
 */

import { supabase } from '@/lib/supabase/client';

export interface RawDocumentData {
  candidate_id: string;
  raw_text: string;
  raw_pdf_url?: string;
  extraction_metadata: {
    method: string;
    confidence: number;
    extraction_date: string;
    vietnamese_chars?: number;
    total_chars: number;
    pages?: number;
    [key: string]: any;
  };
  mapped_fields?: Record<string, {
    value: any;
    confidence: number;
    source: 'ai' | 'regex' | 'manual';
  }>;
  mapping_method?: 'ai' | 'regex' | 'hybrid' | 'manual';
  mapping_timestamp?: string;
  ai_provider_used?: string;
}

export class RawDocumentService {
  /**
   * 💾 Store raw document text for a candidate
   */
  static async storeRawDocument(data: RawDocumentData): Promise<{
    success: boolean;
    id?: string;
    error?: string;
  }> {
    try {
      console.log('💾 Storing raw document for candidate:', data.candidate_id);
      console.log(`📊 Text length: ${data.raw_text.length} chars`);
      
      const { data: result, error } = await supabase
        .from('candidate_raw_documents')
        .insert({
          candidate_id: data.candidate_id,
          raw_text: data.raw_text,
          raw_pdf_url: data.raw_pdf_url,
          extraction_metadata: data.extraction_metadata,
          mapped_fields: data.mapped_fields || {},
          mapping_method: data.mapping_method || 'regex',
          mapping_timestamp: data.mapping_timestamp || new Date().toISOString(),
          ai_provider_used: data.ai_provider_used
        })
        .select('id')
        .single();
      
      if (error) {
        console.error('❌ Failed to store raw document:', error);
        return { success: false, error: error.message };
      }
      
      console.log('✅ Raw document stored successfully:', result.id);
      return { success: true, id: result.id };
      
    } catch (error: any) {
      console.error('❌ Error storing raw document:', error);
      return { success: false, error: error.message };
    }
  }
  
  /**
   * 📖 Get raw document for a candidate
   */
  static async getRawDocument(candidateId: string): Promise<{
    success: boolean;
    data?: any;
    error?: string;
  }> {
    try {
      console.log('📖 Fetching raw document for candidate:', candidateId);
      
      const { data, error } = await supabase
        .rpc('get_candidate_raw_document', { p_candidate_id: candidateId });
      
      if (error) {
        console.error('❌ Failed to fetch raw document:', error);
        return { success: false, error: error.message };
      }
      
      if (!data || data.length === 0) {
        console.log('⚠️ No raw document found for candidate');
        return { success: false, error: 'No raw document found' };
      }
      
      console.log('✅ Raw document fetched successfully');
      return { success: true, data: data[0] };
      
    } catch (error: any) {
      console.error('❌ Error fetching raw document:', error);
      return { success: false, error: error.message };
    }
  }
  
  /**
   * 🔄 Update mapped fields for existing raw document
   */
  static async updateMappedFields(
    candidateId: string,
    mappedFields: Record<string, {value: any; confidence: number; source: string}>,
    mappingMethod: 'ai' | 'regex' | 'hybrid' | 'manual',
    aiProvider?: string
  ): Promise<{success: boolean; error?: string}> {
    try {
      console.log('🔄 Updating mapped fields for candidate:', candidateId);
      
      // Get the latest raw document
      const { data: existingDoc, error: fetchError } = await supabase
        .from('candidate_raw_documents')
        .select('id')
        .eq('candidate_id', candidateId)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();
      
      if (fetchError || !existingDoc) {
        console.error('❌ No raw document found to update');
        return { success: false, error: 'No raw document found' };
      }
      
      const { error: updateError } = await supabase
        .from('candidate_raw_documents')
        .update({
          mapped_fields: mappedFields,
          mapping_method: mappingMethod,
          mapping_timestamp: new Date().toISOString(),
          ai_provider_used: aiProvider
        })
        .eq('id', existingDoc.id);
      
      if (updateError) {
        console.error('❌ Failed to update mapped fields:', updateError);
        return { success: false, error: updateError.message };
      }
      
      console.log('✅ Mapped fields updated successfully');
      return { success: true };
      
    } catch (error: any) {
      console.error('❌ Error updating mapped fields:', error);
      return { success: false, error: error.message };
    }
  }
  
  /**
   * 🔍 Search candidates by CV content
   */
  static async searchByContent(
    searchText: string,
    limit: number = 20
  ): Promise<{
    success: boolean;
    results?: Array<{
      candidate_id: string;
      candidate_name: string;
      candidate_email: string;
      match_rank: number;
      text_snippet: string;
    }>;
    error?: string;
  }> {
    try {
      console.log('🔍 Searching candidates by content:', searchText);
      
      const { data, error } = await supabase
        .rpc('search_candidates_by_cv_content', {
          p_search_text: searchText,
          p_limit: limit
        });
      
      if (error) {
        console.error('❌ Search failed:', error);
        return { success: false, error: error.message };
      }
      
      console.log(`✅ Found ${data?.length || 0} matching candidates`);
      return { success: true, results: data || [] };
      
    } catch (error: any) {
      console.error('❌ Error searching content:', error);
      return { success: false, error: error.message };
    }
  }
  
  /**
   * 🗑️ Delete raw document
   */
  static async deleteRawDocument(candidateId: string): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      console.log('🗑️ Deleting raw document for candidate:', candidateId);
      
      const { error } = await supabase
        .from('candidate_raw_documents')
        .delete()
        .eq('candidate_id', candidateId);
      
      if (error) {
        console.error('❌ Failed to delete raw document:', error);
        return { success: false, error: error.message };
      }
      
      console.log('✅ Raw document deleted successfully');
      return { success: true };
      
    } catch (error: any) {
      console.error('❌ Error deleting raw document:', error);
      return { success: false, error: error.message };
    }
  }
}
