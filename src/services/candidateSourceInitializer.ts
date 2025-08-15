/**
 * 🔧 CANDIDATE SOURCE INITIALIZER
 * 
 * Service to initialize and manage candidate sources in database
 * Ensures clean, consistent source data without duplicates
 */

import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';

export interface CandidateSourceData {
  code: string;
  label: string;
  description?: string;
  is_active: boolean;
  sort_order: number;
}

export class CandidateSourceInitializer {
  
  /**
   * 🚀 INITIALIZE CANDIDATE SOURCES
   * Creates standard candidate sources in database
   */
  static async initializeCandidateSources(): Promise<{ success: boolean; message: string }> {
    try {
      console.log('🔧 Initializing candidate sources...');
      
      // Step 1: Check if table exists first
      const { data: tableCheck, error: tableError } = await supabase
        .from('candidate_sources')
        .select('id')
        .limit(1);
      
      if (tableError && tableError.code === '42P01') {
        return {
          success: false,
          message: 'Bảng candidate_sources chưa được tạo. Vui lòng chạy migration database trước.'
        };
      }
      
      // Step 2: Check current sources
      const currentSources = await this.getCurrentSources();
      console.log(`📊 Found ${currentSources.length} existing sources`);
      
      // Step 3: Insert standard sources
      const standardSources = this.getStandardSources();
      let insertedCount = 0;
      let updatedCount = 0;
      
      for (const source of standardSources) {
        const existing = currentSources.find(s => s.code === source.code);
        
        if (existing) {
          // Update existing source
          const { error } = await supabase
            .from('candidate_sources')
            .update({
              label: source.label,
              description: source.description,
              is_active: source.is_active,
              sort_order: source.sort_order
            })
            .eq('code', source.code);
          
          if (error) {
            console.error(`Error updating source ${source.code}:`, error);
          } else {
            updatedCount++;
          }
        } else {
          // Insert new source
          const { error } = await supabase
            .from('candidate_sources')
            .insert(source);
          
          if (error) {
            console.error(`Error inserting source ${source.code}:`, error);
          } else {
            insertedCount++;
          }
        }
      }
      
      // Step 3: Deactivate obsolete sources
      const standardCodes = standardSources.map(s => s.code);
      const obsoleteSources = currentSources.filter(s => !standardCodes.includes(s.code));
      
      for (const obsolete of obsoleteSources) {
        const { error } = await supabase
          .from('candidate_sources')
          .update({ is_active: false })
          .eq('code', obsolete.code);
        
        if (error) {
          console.error(`Error deactivating source ${obsolete.code}:`, error);
        }
      }
      
      console.log(`✅ Sources initialized: ${insertedCount} inserted, ${updatedCount} updated, ${obsoleteSources.length} deactivated`);
      
      return {
        success: true,
        message: `Đã khởi tạo ${insertedCount + updatedCount} nguồn ứng viên thành công`
      };
      
    } catch (error) {
      console.error('❌ Failed to initialize candidate sources:', error);
      return {
        success: false,
        message: `Lỗi khởi tạo nguồn ứng viên: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }
  
  /**
   * 📋 GET STANDARD SOURCES
   * Returns the standard set of candidate sources
   */
  private static getStandardSources(): CandidateSourceData[] {
    return [
      {
        code: 'WEBSITE',
        label: 'Trang web công ty',
        description: 'Ứng viên nộp đơn qua website công ty',
        is_active: true,
        sort_order: 1
      },
      {
        code: 'LINKEDIN',
        label: 'LinkedIn',
        description: 'Tìm kiếm và tuyển dụng qua LinkedIn',
        is_active: true,
        sort_order: 2
      },
      {
        code: 'FACEBOOK',
        label: 'Facebook',
        description: 'Tuyển dụng qua Facebook và các nhóm việc làm',
        is_active: true,
        sort_order: 3
      },
      {
        code: 'JOB_PORTAL',
        label: 'Cổng việc làm',
        description: 'VietnamWorks, TopCV, JobStreet và các trang tuyển dụng',
        is_active: true,
        sort_order: 4
      },
      {
        code: 'REFERRAL',
        label: 'Giới thiệu',
        description: 'Nhân viên hiện tại giới thiệu ứng viên',
        is_active: true,
        sort_order: 5
      },
      {
        code: 'HEADHUNT',
        label: 'Headhunt',
        description: 'Tìm kiếm và tiếp cận ứng viên chủ động',
        is_active: true,
        sort_order: 6
      },
      {
        code: 'CV_UPLOAD',
        label: 'Upload CV',
        description: 'Ứng viên upload CV trực tiếp vào hệ thống',
        is_active: true,
        sort_order: 7
      },
      {
        code: 'AI_IMPORT',
        label: 'AI Import',
        description: 'Import CV tự động bằng AI và xử lý ngôn ngữ thông minh',
        is_active: true,
        sort_order: 8
      },
      {
        code: 'WALK_IN',
        label: 'Walk-in',
        description: 'Ứng viên đến trực tiếp văn phòng',
        is_active: true,
        sort_order: 9
      },
      {
        code: 'EVENT',
        label: 'Sự kiện tuyển dụng',
        description: 'Job fair, career talk và các sự kiện tuyển dụng',
        is_active: true,
        sort_order: 10
      },
      {
        code: 'OTHER',
        label: 'Khác',
        description: 'Các nguồn khác không được liệt kê',
        is_active: true,
        sort_order: 99
      }
    ];
  }
  
  /**
   * 📊 GET CURRENT SOURCES
   */
  private static async getCurrentSources(): Promise<Database['public']['Tables']['candidate_sources']['Row'][]> {
    try {
      const { data, error } = await supabase
        .from('candidate_sources')
        .select('*')
        .order('sort_order');
      
      if (error) {
        if (error.code === '42P01') {
          console.warn('candidate_sources table does not exist yet');
          return [];
        }
        throw error;
      }
      return data || [];
      
    } catch (error) {
      console.warn('Could not fetch current sources:', error);
      return [];
    }
  }
  
  /**
   * 🧹 CLEAN UP CANDIDATE SOURCES
   * Removes duplicate and invalid sources
   */
  static async cleanupCandidateSources(): Promise<{ success: boolean; message: string }> {
    try {
      console.log('🧹 Cleaning up candidate sources...');
      
      // Get all sources
      const { data: sources, error } = await supabase
        .from('candidate_sources')
        .select('*')
        .order('id');
      
      if (error) throw error;
      
      if (!sources || sources.length === 0) {
        return await this.initializeCandidateSources();
      }
      
      // Find duplicates by code
      const codeMap = new Map();
      const duplicates = [];
      
      for (const source of sources) {
        if (codeMap.has(source.code)) {
          duplicates.push(source);
        } else {
          codeMap.set(source.code, source);
        }
      }
      
      // Remove duplicates (keep the first one)
      for (const duplicate of duplicates) {
        await supabase
          .from('candidate_sources')
          .delete()
          .eq('id', duplicate.id);
      }
      
      console.log(`✅ Cleanup completed: removed ${duplicates.length} duplicates`);
      
      return {
        success: true,
        message: `Đã dọn dẹp ${duplicates.length} nguồn trùng lặp`
      };
      
    } catch (error) {
      console.error('❌ Failed to cleanup candidate sources:', error);
      return {
        success: false,
        message: `Lỗi dọn dẹp nguồn ứng viên: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }
  
  /**
   * 🔍 CHECK SOURCES STATUS
   */
  static async checkSourcesStatus(): Promise<{
    hasTable: boolean;
    sourcesCount: number;
    activeSources: number;
    needsInitialization: boolean;
  }> {
    try {
      // Check if table exists and count sources
      const { data, error, count } = await supabase
        .from('candidate_sources')
        .select('*', { count: 'exact', head: true });
      
      if (error) {
        return {
          hasTable: false,
          sourcesCount: 0,
          activeSources: 0,
          needsInitialization: true
        };
      }
      
      // Count active sources
      const { count: activeCount } = await supabase
        .from('candidate_sources')
        .select('*', { count: 'exact', head: true })
        .eq('is_active', true);
      
      const needsInit = (count || 0) < 5 || (activeCount || 0) < 5;
      
      return {
        hasTable: true,
        sourcesCount: count || 0,
        activeSources: activeCount || 0,
        needsInitialization: needsInit
      };
      
    } catch (error) {
      console.error('Error checking sources status:', error);
      return {
        hasTable: false,
        sourcesCount: 0,
        activeSources: 0,
        needsInitialization: true
      };
    }
  }
  
  /**
   * 🔄 MIGRATE EXISTING SOURCES
   * Migrates from hardcoded sources to database sources
   */
  static async migrateExistingSources(): Promise<{ success: boolean; message: string }> {
    try {
      console.log('🔄 Migrating existing candidate sources...');
      
      // Check current candidates without proper sources
      const { data: candidates } = await supabase
        .from('candidates')
        .select('id, source')
        .or('source.is.null,source.eq.');
      
      if (candidates && candidates.length > 0) {
        // Update candidates with no source to use 'OTHER'
        const { error } = await supabase
          .from('candidates')
          .update({ source: 'OTHER' })
          .or('source.is.null,source.eq.');
        
        if (error) throw error;
        
        console.log(`✅ Updated ${candidates.length} candidates with missing sources`);
      }
      
      return {
        success: true,
        message: `Đã di chuyển ${candidates?.length || 0} ứng viên sang nguồn chuẩn`
      };
      
    } catch (error) {
      console.error('❌ Failed to migrate sources:', error);
      return {
        success: false,
        message: `Lỗi di chuyển nguồn: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }
}