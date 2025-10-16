/**
 * 🗄️ ShareLink Database Service
 * 
 * Service for managing ShareLink data in Supabase database
 */

import { BaseService } from './core/BaseService';
import { ServiceResult } from './core/interfaces';
import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/utils/logger';

export interface ShareLinkDocument {
  id: string;
  user_id: string;
  source_url: string;
  source_platform: string;
  title: string;
  content_summary?: string;
  word_count: number;
  generated_formats: string[];
  file_urls: Record<string, string>;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface ShareLinkBatchJob {
  id: string;
  user_id: string;
  job_title: string;
  urls: string[];
  total_urls: number;
  processed_urls: number;
  successful_urls: number;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  knowledge_file_url?: string;
  error_details?: Record<string, unknown>;
  created_at: string;
  updated_at: string;
  completed_at?: string;
}

export interface KnowledgeFileRecord {
  id: string;
  user_id: string;
  title: string;
  description?: string;
  file_url: string;
  file_size?: number;
  total_pages: number;
  total_words: number;
  source_type: 'sharelinks' | 'documents' | 'mixed';
  export_format: 'custom_gpt' | 'openai_assistant';
  batch_job_id?: string;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface ShareLinkCache {
  id: string;
  url_hash: string;
  source_url: string;
  extracted_content: Record<string, unknown>;
  extraction_method?: string;
  expires_at?: string;
  created_at: string;
}

export class ShareLinkDatabaseService extends BaseService {
  constructor() {
    super('ShareLinkDatabaseService');
  }

  /**
   * Save ShareLink document processing result
   */
  async saveDocument(document: Omit<ShareLinkDocument, 'id' | 'created_at' | 'updated_at'>): Promise<ServiceResult<ShareLinkDocument>> {
    return this.execute(
      async () => {
        logger.info('Saving ShareLink document', 'ShareLinkDatabaseService', { 
          url: document.source_url,
          platform: document.source_platform 
        });

        try {
          const { data, error } = await supabase
            .from('sharelink_documents')
            .insert(document)
            .select()
            .single();

          if (error) {
            // Check if table doesn't exist
            if (error.message.includes('relation "sharelink_documents" does not exist')) {
              logger.warn('ShareLink tables not yet created - run migrations', 'ShareLinkDatabaseService');
              throw new Error('Database tables not initialized. Please run Supabase migrations.');
            }
            throw new Error(`Failed to save document: ${error.message}`);
          }

          logger.info('ShareLink document saved', 'ShareLinkDatabaseService', { id: data.id });
          return data;
        } catch (dbError) {
          // Graceful fallback - don't break the whole flow
          logger.warn('Database save failed, continuing without persistence', 'ShareLinkDatabaseService', { error: dbError });
          throw dbError;
        }
      },
      'saveDocument'
    );
  }

  /**
   * Get user's ShareLink documents
   */
  async getUserDocuments(userId: string, limit: number = 50): Promise<ServiceResult<ShareLinkDocument[]>> {
    return this.execute(
      async () => {
        const { data, error } = await supabase
          .from('sharelink_documents')
          .select('*')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
          .limit(limit);

        if (error) {
          throw new Error(`Failed to fetch documents: ${error.message}`);
        }

        return data || [];
      },
      'getUserDocuments'
    );
  }

  /**
   * Create batch job
   */
  async createBatchJob(job: Omit<ShareLinkBatchJob, 'id' | 'created_at' | 'updated_at' | 'processed_urls' | 'successful_urls'>): Promise<ServiceResult<ShareLinkBatchJob>> {
    return this.execute(
      async () => {
        logger.info('Creating batch job', 'ShareLinkDatabaseService', { 
          title: job.job_title,
          urlCount: job.urls.length 
        });

        const { data, error } = await supabase
          .from('sharelink_batch_jobs')
          .insert({
            ...job,
            processed_urls: 0,
            successful_urls: 0
          })
          .select()
          .single();

        if (error) {
          throw new Error(`Failed to create batch job: ${error.message}`);
        }

        logger.info('Batch job created', 'ShareLinkDatabaseService', { id: data.id });
        return data;
      },
      'createBatchJob'
    );
  }

  /**
   * Update batch job progress
   */
  async updateBatchJobProgress(
    jobId: string, 
    updates: Partial<Pick<ShareLinkBatchJob, 'processed_urls' | 'successful_urls' | 'status' | 'error_details' | 'completed_at'>>
  ): Promise<ServiceResult<ShareLinkBatchJob>> {
    return this.execute(
      async () => {
        const { data, error } = await supabase
          .from('sharelink_batch_jobs')
          .update(updates)
          .eq('id', jobId)
          .select()
          .single();

        if (error) {
          throw new Error(`Failed to update batch job: ${error.message}`);
        }

        return data;
      },
      'updateBatchJobProgress'
    );
  }

  /**
   * Save knowledge file
   */
  async saveKnowledgeFile(knowledgeFile: Omit<KnowledgeFileRecord, 'id' | 'created_at' | 'updated_at'>): Promise<ServiceResult<KnowledgeFileRecord>> {
    return this.execute(
      async () => {
        logger.info('Saving knowledge file', 'ShareLinkDatabaseService', { 
          title: knowledgeFile.title,
          totalPages: knowledgeFile.total_pages 
        });

        const { data, error } = await supabase
          .from('knowledge_files')
          .insert(knowledgeFile)
          .select()
          .single();

        if (error) {
          throw new Error(`Failed to save knowledge file: ${error.message}`);
        }

        logger.info('Knowledge file saved', 'ShareLinkDatabaseService', { id: data.id });
        return data;
      },
      'saveKnowledgeFile'
    );
  }

  /**
   * Get user's knowledge files
   */
  async getUserKnowledgeFiles(userId: string): Promise<ServiceResult<KnowledgeFileRecord[]>> {
    return this.execute(
      async () => {
        const { data, error } = await supabase
          .from('knowledge_files')
          .select('*')
          .eq('user_id', userId)
          .order('created_at', { ascending: false });

        if (error) {
          throw new Error(`Failed to fetch knowledge files: ${error.message}`);
        }

        return data || [];
      },
      'getUserKnowledgeFiles'
    );
  }

  /**
   * Check cache for URL
   */
  async getCachedContent(urlHash: string): Promise<ServiceResult<ShareLinkCache | null>> {
    return this.execute(
      async () => {
        const { data, error } = await supabase
          .from('sharelink_cache')
          .select('*')
          .eq('url_hash', urlHash)
          .gt('expires_at', new Date().toISOString())
          .single();

        if (error && error.code !== 'PGRST116') { // PGRST116 = no rows found
          throw new Error(`Failed to check cache: ${error.message}`);
        }

        return data;
      },
      'getCachedContent'
    );
  }

  /**
   * Save content to cache
   */
  async saveToCache(cache: Omit<ShareLinkCache, 'id' | 'created_at'>): Promise<ServiceResult<ShareLinkCache>> {
    return this.execute(
      async () => {
        const { data, error } = await supabase
          .from('sharelink_cache')
          .insert(cache)
          .select()
          .single();

        if (error) {
          throw new Error(`Failed to save to cache: ${error.message}`);
        }

        return data;
      },
      'saveToCache'
    );
  }

  /**
   * Get processing statistics for user
   */
  async getProcessingStats(userId: string): Promise<ServiceResult<{
    totalDocuments: number;
    totalWords: number;
    platformBreakdown: Record<string, number>;
    recentActivity: ShareLinkDocument[];
  }>> {
    return this.execute(
      async () => {
        // Get total documents and words
        const { data: documents, error: docsError } = await supabase
          .from('sharelink_documents')
          .select('source_platform, word_count, title, created_at')
          .eq('user_id', userId);

        if (docsError) {
          throw new Error(`Failed to fetch stats: ${docsError.message}`);
        }

        const totalDocuments = documents?.length || 0;
        const totalWords = documents?.reduce((sum, doc) => sum + (doc.word_count || 0), 0) || 0;
        
        // Platform breakdown
        const platformBreakdown: Record<string, number> = {};
        documents?.forEach(doc => {
          platformBreakdown[doc.source_platform] = (platformBreakdown[doc.source_platform] || 0) + 1;
        });

        // Recent activity (last 10)
        const { data: recentDocs, error: recentError } = await supabase
          .from('sharelink_documents')
          .select('*')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
          .limit(10);

        if (recentError) {
          throw new Error(`Failed to fetch recent activity: ${recentError.message}`);
        }

        return {
          totalDocuments,
          totalWords,
          platformBreakdown,
          recentActivity: recentDocs || []
        };
      },
      'getProcessingStats'
    );
  }

  /**
   * Cleanup expired cache entries
   */
  async cleanupExpiredCache(): Promise<ServiceResult<number>> {
    return this.execute(
      async () => {
        const { count, error } = await supabase
          .from('sharelink_cache')
          .delete()
          .lt('expires_at', new Date().toISOString());

        if (error) {
          throw new Error(`Failed to cleanup cache: ${error.message}`);
        }

        logger.info('Cache cleanup completed', 'ShareLinkDatabaseService', { deletedCount: count });
        return count || 0;
      },
      'cleanupExpiredCache'
    );
  }
}

// Export singleton instance
export const shareLinkDatabaseService = new ShareLinkDatabaseService();

