import { supabase } from "@/integrations/supabase/client";
import { CandidateService } from "./candidateService";
import { FileProcessingService, ParsedCandidate } from "./fileProcessingService";
import { CandidateFormData, CandidateWithApplication } from "@/types/database";

export interface ImportResult {
  success: number;
  failed: number;
  errors: string[];
  duplicates: number;
}

export class ImportExportService {
  // Upload file to storage
  static async uploadFile(file: File): Promise<string> {
    const timestamp = Date.now();
    const fileName = `${timestamp}_${file.name}`;
    
    const { data, error } = await supabase.storage
      .from('candidate-files')
      .upload(fileName, file);

    if (error) throw error;
    return data.path;
  }

  // Import candidates from file
  static async importCandidates(file: File): Promise<ImportResult> {
    const result: ImportResult = {
      success: 0,
      failed: 0,
      errors: [],
      duplicates: 0
    };

    try {
      // Validate file
      const validation = FileProcessingService.validateFile(file);
      if (!validation.valid) {
        throw new Error(validation.error);
      }

      let candidates: ParsedCandidate[] = [];

      // Parse based on file type
      const fileExtension = file.name.toLowerCase().substring(file.name.lastIndexOf('.'));
      
      switch (fileExtension) {
        case '.csv':
          candidates = await FileProcessingService.parseCSV(file);
          break;
        case '.xlsx':
        case '.xls':
          candidates = await FileProcessingService.parseExcel(file);
          break;
        case '.json':
          candidates = await FileProcessingService.parseJSON(file);
          break;
        case '.pdf': {
          // Upload PDF and process with edge function
          const filePath = await this.uploadFile(file);
          candidates = await this.processPDFCV(filePath);
          break;
        }
        default:
          throw new Error('Unsupported file format');
      }

      // Process each candidate
      for (const candidateData of candidates) {
        try {
          // Check for duplicate email
          const existing = await this.checkDuplicateEmail(candidateData.email);
          if (existing) {
            result.duplicates++;
            result.errors.push(`Duplicate email: ${candidateData.email}`);
            continue;
          }

          // Create candidate
          await CandidateService.createCandidate({
            full_name: candidateData.full_name,
            email: candidateData.email,
            phone: candidateData.phone || null,
            linkedin_url: candidateData.linkedin_url || null,
            cv_url: candidateData.cv_url || null,
            source: candidateData.source || 'import',
            gender: candidateData.gender || null,
          });

          result.success++;
        } catch (error) {
          result.failed++;
          result.errors.push(`Failed to create ${candidateData.full_name}: ${error}`);
        }
      }

      return result;
    } catch (error) {
      result.failed++;
      result.errors.push(`Import failed: ${error}`);
      return result;
    }
  }

  // Process PDF CV using edge function
  static async processPDFCV(filePath: string): Promise<ParsedCandidate[]> {
    try {
      const { data, error } = await supabase.functions.invoke('parse-cv', {
        body: { filePath }
      });

      if (error) throw error;
      return data.candidates || [];
    } catch (error) {
      console.error('Error processing PDF CV:', error);
      return [];
    }
  }

  // Check for duplicate email
  static async checkDuplicateEmail(email: string): Promise<boolean> {
    const { data, error } = await supabase
      .from('candidates')
      .select('id')
      .eq('email', email)
      .maybeSingle();

    if (error) throw error;
    return !!data;
  }

  // Export candidates to various formats
  static async exportCandidates(
    candidates: CandidateWithApplication[],
    format: 'csv' | 'excel' | 'json'
  ): Promise<void> {
    const candidateData: CandidateFormData[] = candidates.map(candidate => ({
      full_name: candidate.full_name,
      email: candidate.email,
      phone: candidate.phone || '',
      linkedin_url: candidate.linkedin_url || '',
      cv_url: candidate.cv_url || '',
      source: candidate.source || '',
      gender: candidate.gender || '',
    }));

    const timestamp = new Date().toISOString().split('T')[0];
    
    switch (format) {
      case 'csv': {
        const csvContent = FileProcessingService.exportToCSV(candidateData);
        FileProcessingService.downloadFile(
          csvContent,
          `candidates_export_${timestamp}.csv`,
          'text/csv'
        );
        break;
      }
        
      case 'excel': {
        const excelContent = FileProcessingService.exportToExcel(candidateData);
        FileProcessingService.downloadFile(
          excelContent,
          `candidates_export_${timestamp}.xlsx`,
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        );
        break;
      }
        
      case 'json': {
        const jsonContent = FileProcessingService.exportToJSON(candidateData);
        FileProcessingService.downloadFile(
          jsonContent,
          `candidates_export_${timestamp}.json`,
          'application/json'
        );
        break;
      }
    }
  }

  // Get import statistics
  static async getImportStats(): Promise<{
    totalImported: number;
    recentImports: number;
  }> {
    try {
      const { count: totalImported } = await supabase
        .from('candidates')
        .select('*', { count: 'exact', head: true })
        .eq('source', 'import');

      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);

      const { count: recentImports } = await supabase
        .from('candidates')
        .select('*', { count: 'exact', head: true })
        .eq('source', 'import')
        .gte('created_at', weekAgo.toISOString());

      return {
        totalImported: totalImported || 0,
        recentImports: recentImports || 0,
      };
    } catch (error) {
      console.error('Error getting import stats:', error);
      return { totalImported: 0, recentImports: 0 };
    }
  }
}