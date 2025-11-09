/**
 * 📄 CV Storage Service
 * 
 * Hybrid storage system with 2 modes:
 * - EXTERNAL_URL: Store CV links from external sources (fast, no storage cost)
 * - SUPABASE_STORAGE: Upload and store CVs in Supabase Storage (secure, controlled)
 * 
 * Mode can be toggled via app_config table
 */

import { supabase } from '@/integrations/supabase/client';
import { BaseService } from './core/BaseService';
import { logger } from '@/utils/logger';
import type { ServiceResult } from './core/interfaces';
import { configService } from './configService';

export type CVStorageMode = 'EXTERNAL_URL' | 'SUPABASE_STORAGE';

interface CVStorageConfig {
  mode: CVStorageMode;
  bucket_name: string;
  max_file_size_mb: number;
  allowed_extensions: string[];
}

interface CVUploadResult {
  url: string;
  storage_path?: string;
  file_size?: number;
  uploaded_at?: string;
}

export class CVStorageService extends BaseService {
  private static instance: CVStorageService;
  private readonly DEFAULT_CONFIG: CVStorageConfig = {
    mode: 'SUPABASE_STORAGE', // Default to Supabase Storage for file uploads
    bucket_name: 'candidate-files',
    max_file_size_mb: 10,
    allowed_extensions: ['.pdf', '.doc', '.docx']
  };

  constructor() {
    super('CVStorageService');
  }

  static getInstance(): CVStorageService {
    if (!CVStorageService.instance) {
      CVStorageService.instance = new CVStorageService();
    }
    return CVStorageService.instance;
  }

  /**
   * Get bucket name from config
   */
  async getBucketName(): Promise<string> {
    const bucketName = await configService.getConfig('cv_storage.bucket_name', this.DEFAULT_CONFIG.bucket_name);
    return bucketName || this.DEFAULT_CONFIG.bucket_name;
  }

  /**
   * Generate file name based on candidate info
   * Format: "CV_[FullName]_[Date].[ext]" or fallback to original name
   */
  generateCandidateFileName(originalFileName: string, candidateName?: string): string {
    const extension = originalFileName.split('.').pop() || 'pdf';
    const timestamp = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
    
    if (candidateName) {
      // Sanitize name: remove special chars, spaces → underscores, max 50 chars
      const sanitizedName = candidateName
        .replace(/[^a-zA-Z0-9\s]/g, '') // Remove special chars
        .replace(/\s+/g, '_') // Spaces to underscores
        .substring(0, 50); // Max 50 chars
        
      return `CV_${sanitizedName}_${timestamp}.${extension}`;
    }
    
    // Fallback: use original name with timestamp
    const nameWithoutExt = originalFileName.replace(/\.[^/.]+$/, '');
    return `CV_${nameWithoutExt}_${timestamp}.${extension}`;
  }

  /**
   * Get current storage mode from app_config
   */
  async getStorageMode(): Promise<ServiceResult<CVStorageMode>> {
    return this.execute(
      async () => {
        const { data, error } = await supabase
          .from('app_config')
          .select('value')
          .eq('key', 'cv_storage.mode')
          .single();

        if (error && error.code !== 'PGRST116') {
          throw error;
        }

        const mode = (data?.value as CVStorageMode) || this.DEFAULT_CONFIG.mode;
        
        logger.info('Storage mode retrieved', 'CVStorageService', { mode });
        return mode;
      },
      'getStorageMode'
    );
  }

  /**
   * Set storage mode in app_config
   */
  async setStorageMode(mode: CVStorageMode): Promise<ServiceResult<void>> {
    return this.execute(
      async () => {
        const { error } = await supabase
          .from('app_config')
          .upsert({
            key: 'cv_storage.mode',
            value: mode,
            description: 'CV storage mode: EXTERNAL_URL or SUPABASE_STORAGE',
            category: 'cv_storage',
            data_type: 'string',
            is_public: true,
            is_active: true,
            updated_at: new Date().toISOString()
          });

        if (error) throw error;

        logger.info('Storage mode updated', 'CVStorageService', { mode });
      },
      'setStorageMode',
      { mode }
    );
  }

  /**
   * Upload CV file - routes to appropriate handler based on mode
   */
  async uploadCV(
    candidateId: string,
    file: File,
    forceMode?: CVStorageMode,
    candidateName?: string
  ): Promise<ServiceResult<CVUploadResult>> {
    return this.execute(
      async () => {
        // Validate file
        const validation = this.validateFile(file);
        if (!validation.valid) {
          throw new Error(validation.error);
        }

        // Get storage mode
        const modeResult = await this.getStorageMode();
        const mode = forceMode || (modeResult?.success ? modeResult.data : null) || this.DEFAULT_CONFIG.mode;

        logger.info('Uploading CV', { candidateId, fileName: file.name, mode });

        if (mode === 'SUPABASE_STORAGE') {
          return await this.uploadToSupabaseStorage(candidateId, file, candidateName);
        } else {
          // For EXTERNAL_URL mode, we can't actually upload
          // This should be called with a URL instead
          throw new Error('EXTERNAL_URL mode requires a URL, not a file upload');
        }
      },
      'uploadCV',
      { candidateId, fileName: file.name }
    );
  }

  /**
   * Save CV URL (for EXTERNAL_URL mode)
   */
  async saveCVUrl(
    candidateId: string,
    url: string
  ): Promise<ServiceResult<CVUploadResult>> {
    return this.execute(
      async () => {
        // Validate URL
        if (!this.isValidUrl(url)) {
          throw new Error('Invalid URL format');
        }

        // Update candidate cv_url
        const { error } = await supabase
          .from('candidates')
          .update({ 
            cv_url: url,
            updated_at: new Date().toISOString()
          })
          .eq('id', candidateId);

        if (error) throw error;

        logger.info('CV URL saved', { candidateId, url });

        return {
          url
        };
      },
      'saveCVUrl',
      { candidateId, url }
    );
  }

  /**
   * Upload to Supabase Storage (SUPABASE_STORAGE mode)
   */
  private async uploadToSupabaseStorage(
    candidateId: string,
    file: File,
    candidateName?: string
  ): Promise<CVUploadResult> {
    const bucketName = await this.getBucketName();
    
    // Pre-flight check: verify bucket exists
    const bucketCheck = await this.checkStorageBucketExists();
    if (!bucketCheck.success || !bucketCheck.data) {
      throw new Error(`Storage bucket '${bucketName}' not found. Please create it in Supabase Dashboard.`);
    }

    // Generate friendly file name based on candidate name
    const friendlyFileName = this.generateCandidateFileName(file.name, candidateName);
    const fileName = `${candidateId}/${friendlyFileName}`;

    // Upload to Supabase Storage
    const { error: uploadError } = await supabase.storage
      .from(bucketName)
      .upload(fileName, file, {
        cacheControl: '3600',
        upsert: true
      });

    if (uploadError) {
      throw new Error(`Upload failed: ${uploadError.message}`);
    }

    // Get public URL (bucket is configured as PUBLIC in Supabase Dashboard)
    const { data: { publicUrl } } = supabase.storage
      .from(bucketName)
      .getPublicUrl(fileName);

    // Update candidate cv_url
    const { error: updateError } = await supabase
      .from('candidates')
      .update({
        cv_url: publicUrl,
        updated_at: new Date().toISOString()
      })
      .eq('id', candidateId);

    if (updateError) {
      throw new Error(`Failed to update candidate: ${updateError.message}`);
    }

    logger.info('CV uploaded to Supabase Storage', {
      candidateId,
      fileName,
      publicUrl
    });

    return {
      url: publicUrl,
      storage_path: fileName,
      file_size: file.size,
      uploaded_at: new Date().toISOString()
    };
  }

  /**
   * Get CV URL for a candidate
   */
  async getCVUrl(candidateId: string): Promise<ServiceResult<string | null>> {
    return this.execute(
      async () => {
        const { data, error } = await supabase
          .from('candidates')
          .select('cv_url')
          .eq('id', candidateId)
          .single();

        if (error && error.code !== 'PGRST116') {
          throw error;
        }

        return data?.cv_url || null;
      },
      'getCVUrl',
      { candidateId }
    );
  }

  /**
   * Delete CV from storage (SUPABASE_STORAGE mode only)
   */
  async deleteCV(candidateId: string): Promise<ServiceResult<void>> {
    return this.execute(
      async () => {
        // Get current URL
        const urlResult = await this.getCVUrl(candidateId);
        const currentUrl = urlResult.data;

        if (!currentUrl) {
          logger.info('No CV to delete', { candidateId });
          return;
        }

        // Check storage mode
        const modeResult = await this.getStorageMode();
        const mode = modeResult.data || this.DEFAULT_CONFIG.mode;
        const bucketName = await this.getBucketName();

        if (mode === 'SUPABASE_STORAGE' && currentUrl.includes(bucketName)) {
          // Extract file path from URL
          const urlObj = new URL(currentUrl);
          const pathParts = urlObj.pathname.split(`/${bucketName}/`);
          
          if (pathParts.length > 1) {
            const filePath = pathParts[1];
            
            const { error } = await supabase.storage
              .from(bucketName)
              .remove([filePath]);

            if (error) {
              logger.warn('Failed to delete from storage', { error, filePath });
            } else {
              logger.info('CV deleted from storage', { candidateId, filePath });
            }
          }
        }

        // Clear cv_url in database
        const { error: updateError } = await supabase
          .from('candidates')
          .update({ 
            cv_url: null,
            updated_at: new Date().toISOString()
          })
          .eq('id', candidateId);

        if (updateError) {
          throw updateError;
        }

        logger.info('CV URL cleared', { candidateId });
      },
      'deleteCV',
      { candidateId }
    );
  }

  /**
   * Check if Supabase Storage bucket exists
   */
  async checkStorageBucketExists(): Promise<ServiceResult<boolean>> {
    return this.execute(
      async () => {
        const bucketName = await this.getBucketName();
        const { error } = await supabase.storage
          .from(bucketName)
          .list('', { limit: 1 });

        if (error) {
          if (error.message.includes('not found')) {
            return false;
          }
          throw error;
        }

        return true;
      },
      'checkStorageBucketExists'
    );
  }

  /**
   * Validate file before upload
   */
  private validateFile(file: File): { valid: boolean; error?: string } {
    const maxSize = this.DEFAULT_CONFIG.max_file_size_mb * 1024 * 1024;
    
    if (file.size > maxSize) {
      return {
        valid: false,
        error: `File size exceeds ${this.DEFAULT_CONFIG.max_file_size_mb}MB limit`
      };
    }

    const fileExtension = '.' + file.name.split('.').pop()?.toLowerCase();
    if (!this.DEFAULT_CONFIG.allowed_extensions.includes(fileExtension)) {
      return {
        valid: false,
        error: `File type not allowed. Allowed: ${this.DEFAULT_CONFIG.allowed_extensions.join(', ')}`
      };
    }

    return { valid: true };
  }

  /**
   * Validate URL format
   */
  private isValidUrl(url: string): boolean {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Get storage statistics (for admin dashboard)
   */
  async getStorageStats(): Promise<ServiceResult<{
    total_cvs: number;
    storage_mode: CVStorageMode;
    bucket_exists: boolean;
  }>> {
    return this.execute(
      async () => {
        // Count candidates with CVs
        const { count, error } = await supabase
          .from('candidates')
          .select('*', { count: 'exact', head: true })
          .not('cv_url', 'is', null);

        if (error) throw error;

        const modeResult = await this.getStorageMode();
        const bucketResult = await this.checkStorageBucketExists();

        return {
          total_cvs: count || 0,
          storage_mode: modeResult.data || this.DEFAULT_CONFIG.mode,
          bucket_exists: bucketResult.data || false
        };
      },
      'getStorageStats'
    );
  }
}

// Export singleton instance
export const cvStorageService = CVStorageService.getInstance();
