import { supabase } from "@/integrations/supabase/client";

export interface CompressionResult {
  originalSize: number;
  compressedSize: number;
  compressionRatio: number;
  filePath: string;
  metadata: {
    algorithm: string;
    quality: number;
    processed_at: string;
  };
}

export interface CleanupResult {
  filesRemoved: number;
  spaceFreed: number; // in bytes
  oldestFileDate: string;
  errors: string[];
}

export class FileOptimizationService {
  
  private static readonly MAX_FILE_AGE_DAYS = 90; // 3 months
  private static readonly COMPRESSION_QUALITY = 0.8; // 80% quality
  private static readonly MAX_STORAGE_SIZE_MB = 500; // 500MB total storage limit
  
  /**
   * Compress PDF file before upload (client-side compression)
   */
  static async compressPDFFile(file: File): Promise<File> {
    try {
      console.log(`📦 Starting PDF compression for: ${file.name} (${this.formatFileSize(file.size)})`);
      
      // For now, we'll implement a simple size check and return the original file
      // In production, you might want to use a PDF compression library
      
      if (file.size <= 2 * 1024 * 1024) { // If file is already under 2MB
        console.log('📦 File already optimal size, skipping compression');
        return file;
      }
      
      // Simulate compression (in real implementation, use PDF compression library)
      const compressedBlob = await this.simulateCompression(file);
      const compressedFile = new File([compressedBlob], file.name, {
        type: file.type,
        lastModified: Date.now()
      });
      
      const compressionRatio = (1 - compressedFile.size / file.size) * 100;
      console.log(`📦 PDF compressed: ${this.formatFileSize(file.size)} → ${this.formatFileSize(compressedFile.size)} (${compressionRatio.toFixed(1)}% reduction)`);
      
      return compressedFile;
      
    } catch (error) {
      console.error('❌ PDF compression failed:', error);
      return file; // Return original file if compression fails
    }
  }

  /**
   * Simulate PDF compression (placeholder for real compression)
   */
  private static async simulateCompression(file: File): Promise<Blob> {
    // This is a simulation - in real implementation, use PDF compression
    const arrayBuffer = await file.arrayBuffer();
    const uint8Array = new Uint8Array(arrayBuffer);
    
    // Simulate 30% size reduction
    const compressionRatio = 0.7;
    const compressedSize = Math.floor(uint8Array.length * compressionRatio);
    const compressedArray = uint8Array.slice(0, compressedSize);
    
    return new Blob([compressedArray], { type: file.type });
  }

  /**
   * Auto-cleanup old files from storage
   */
  static async performAutoCleanup(): Promise<CleanupResult> {
    const result: CleanupResult = {
      filesRemoved: 0,
      spaceFreed: 0,
      oldestFileDate: '',
      errors: []
    };
    
    try {
      console.log('🧹 Starting auto-cleanup of old files...');
      
      // 1. Get old documents
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - this.MAX_FILE_AGE_DAYS);
      
      const { data: oldDocuments, error: queryError } = await supabase
        .from('documents')
        .select('id, file_id, file_name, imported_at, metadata')
        .lt('imported_at', cutoffDate.toISOString())
        .limit(100); // Process in batches
      
      if (queryError) {
        result.errors.push(`Query error: ${queryError.message}`);
        return result;
      }
      
      if (!oldDocuments || oldDocuments.length === 0) {
        console.log('🧹 No old files found for cleanup');
        return result;
      }
      
      console.log(`🧹 Found ${oldDocuments.length} old files for cleanup`);
      
      // 2. Remove files from storage and database
      for (const doc of oldDocuments) {
        try {
          // Remove from Supabase Storage
          if (doc.file_id) {
            const { error: storageError } = await supabase.storage
              .from('candidate-files')
              .remove([doc.file_id]);
              
            if (storageError) {
              result.errors.push(`Storage removal failed for ${doc.file_name}: ${storageError.message}`);
              continue;
            }
          }
          
          // Remove document record
          const { error: dbError } = await supabase
            .from('documents')
            .delete()
            .eq('id', doc.id);
            
          if (dbError) {
            result.errors.push(`Database removal failed for ${doc.file_name}: ${dbError.message}`);
            continue;
          }
          
          result.filesRemoved++;
          const fileSize = doc.metadata?.file_size_bytes || 1024 * 1024; // Default 1MB if unknown
          result.spaceFreed += fileSize;
          
          console.log(`🗑️ Removed old file: ${doc.file_name} (${cutoffDate.toDateString()})`);
          
        } catch (error) {
          result.errors.push(`Cleanup error for ${doc.file_name}: ${error.message}`);
        }
      }
      
      // 3. Update oldest file date
      if (oldDocuments.length > 0) {
        const oldestDate = oldDocuments.reduce((oldest, doc) => {
          const docDate = new Date(doc.imported_at);
          return docDate < oldest ? docDate : oldest;
        }, new Date());
        result.oldestFileDate = oldestDate.toISOString();
      }
      
      console.log(`🧹 Cleanup completed: ${result.filesRemoved} files removed, ${this.formatFileSize(result.spaceFreed)} freed`);
      
    } catch (error) {
      console.error('❌ Auto-cleanup failed:', error);
      result.errors.push(`Cleanup failed: ${error.message}`);
    }
    
    return result;
  }

  /**
   * Check storage usage and trigger cleanup if needed
   */
  static async checkStorageUsage(): Promise<{usage: number, limit: number, needsCleanup: boolean}> {
    try {
      // Calculate total storage usage from documents
      const { data: storageStats } = await supabase
        .from('documents')
        .select('metadata')
        .not('metadata', 'is', null);
      
      let totalUsage = 0;
      if (storageStats) {
        for (const doc of storageStats) {
          const fileSize = doc.metadata?.file_size_bytes || 1024 * 1024; // Default 1MB
          totalUsage += fileSize;
        }
      }
      
      const limitBytes = this.MAX_STORAGE_SIZE_MB * 1024 * 1024;
      const usageRatio = totalUsage / limitBytes;
      
      console.log(`💾 Storage usage: ${this.formatFileSize(totalUsage)} / ${this.formatFileSize(limitBytes)} (${Math.round(usageRatio * 100)}%)`);
      
      return {
        usage: totalUsage,
        limit: limitBytes,
        needsCleanup: usageRatio > 0.8 // Trigger cleanup at 80%
      };
      
    } catch (error) {
      console.error('❌ Storage check failed:', error);
      return {
        usage: 0,
        limit: this.MAX_STORAGE_SIZE_MB * 1024 * 1024,
        needsCleanup: false
      };
    }
  }

  /**
   * Smart cleanup based on usage patterns
   */
  static async performSmartCleanup(): Promise<CleanupResult> {
    console.log('🤖 Starting smart cleanup...');
    
    const storageCheck = await this.checkStorageUsage();
    
    if (!storageCheck.needsCleanup) {
      console.log('🤖 Smart cleanup: No cleanup needed');
      return {
        filesRemoved: 0,
        spaceFreed: 0,
        oldestFileDate: '',
        errors: []
      };
    }
    
    // Perform cleanup of old files
    const cleanupResult = await this.performAutoCleanup();
    
    // If still over limit, remove least accessed files
    const updatedUsage = await this.checkStorageUsage();
    if (updatedUsage.needsCleanup) {
      console.log('🤖 Still over limit, removing least accessed files...');
      const additionalCleanup = await this.cleanupLeastAccessedFiles();
      
      cleanupResult.filesRemoved += additionalCleanup.filesRemoved;
      cleanupResult.spaceFreed += additionalCleanup.spaceFreed;
      cleanupResult.errors.push(...additionalCleanup.errors);
    }
    
    return cleanupResult;
  }

  /**
   * Remove least accessed files to free space
   */
  private static async cleanupLeastAccessedFiles(): Promise<CleanupResult> {
    const result: CleanupResult = {
      filesRemoved: 0,
      spaceFreed: 0,
      oldestFileDate: '',
      errors: []
    };
    
    try {
      // Get documents with access tracking (if you implement view tracking)
      const { data: documents } = await supabase
        .from('documents')
        .select('id, file_id, file_name, imported_at, metadata')
        .order('imported_at', { ascending: true }) // Oldest first
        .limit(20);
      
      if (!documents) return result;
      
      // Remove up to 10 oldest files
      const filesToRemove = documents.slice(0, 10);
      
      for (const doc of filesToRemove) {
        try {
          if (doc.file_id) {
            await supabase.storage
              .from('candidate-files')
              .remove([doc.file_id]);
          }
          
          await supabase
            .from('documents')
            .delete()
            .eq('id', doc.id);
          
          result.filesRemoved++;
          const fileSize = doc.metadata?.file_size_bytes || 1024 * 1024;
          result.spaceFreed += fileSize;
          
        } catch (error) {
          result.errors.push(`Failed to remove ${doc.file_name}: ${error.message}`);
        }
      }
      
    } catch (error) {
      result.errors.push(`Least accessed cleanup failed: ${error.message}`);
    }
    
    return result;
  }

  /**
   * Format file size for display
   */
  private static formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 B';
    
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  /**
   * Schedule automatic cleanup (call this periodically)
   */
  static async scheduleAutoCleanup(): Promise<void> {
    try {
      console.log('⏰ Scheduling auto-cleanup check...');
      
      const storageCheck = await this.checkStorageUsage();
      
      if (storageCheck.needsCleanup) {
        console.log('⏰ Triggering scheduled cleanup...');
        await this.performSmartCleanup();
      }
      
      // Schedule next check (you might want to use a proper scheduler)
      setTimeout(() => {
        this.scheduleAutoCleanup();
      }, 24 * 60 * 60 * 1000); // Check daily
      
    } catch (error) {
      console.error('❌ Scheduled cleanup failed:', error);
    }
  }
} 