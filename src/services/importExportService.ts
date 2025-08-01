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
      let filePath: string | null = null;
      let extractedText: string | null = null;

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
          filePath = await this.uploadFile(file);
          const pdfResult = await this.processPDFCV(filePath);
          candidates = pdfResult.candidates || [];
          extractedText = pdfResult.extractedText || null;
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

          // 1. Create candidate (basic info)
          const newCandidate = await CandidateService.createCandidate({
            full_name: candidateData.full_name,
            email: candidateData.email,
            phone: candidateData.phone || null,
            linkedin_url: candidateData.linkedin_url || null,
            cv_url: candidateData.cv_url || null,
            source: candidateData.source || 'import',
            gender: candidateData.gender || null,
          });

          // 2. Create candidate profile (detailed CV data) if we have parsed info
          if (candidateData.experience_years || candidateData.skills || candidateData.education) {
            await this.createCandidateProfile(newCandidate.id, candidateData, extractedText);
          }

          // 3. Create document record (PDF content + metadata) for PDF imports
          if (fileExtension === '.pdf' && filePath && extractedText) {
            await this.createDocumentRecord(newCandidate.id, file.name, filePath, extractedText);
          }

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
  static async processPDFCV(filePath: string): Promise<{candidates: ParsedCandidate[], extractedText: string}> {
    try {
      const { data, error } = await supabase.functions.invoke('parse-cv', {
        body: { filePath }
      });

      if (error) throw error;
      return {
        candidates: data.candidates || [],
        extractedText: data.extractedText || ''
      };
    } catch (error) {
      console.error('Error processing PDF CV:', error);
      return {
        candidates: [],
        extractedText: ''
      };
    }
  }

  // Create candidate profile from parsed PDF data
  static async createCandidateProfile(candidateId: string, candidateData: any, extractedText: string | null) {
    try {
      const profileData = {
        candidate_id: candidateId,
        experience_years: candidateData.experience_years || null,
        skills: candidateData.skills || null,
        education: candidateData.education || null,
        certs: candidateData.certifications || null,
        language_skills: candidateData.languages || null,
        preferred_salary: candidateData.expected_salary || null,
        preferred_location: candidateData.preferred_location || null,
        availability_date: candidateData.availability_date || null,
        cv_summary: extractedText ? extractedText.substring(0, 1000) : null, // First 1000 chars as summary
        current_position: candidateData.current_position || null,
        current_company: candidateData.current_company || null,
      };

      const { error } = await supabase
        .from('candidate_profiles')
        .insert(profileData);

      if (error) {
        console.error('Error creating candidate profile:', error);
        throw error;
      }

      console.log(`✅ Created candidate profile for candidate ${candidateId}`);
    } catch (error) {
      console.error('Error in createCandidateProfile:', error);
      throw error;
    }
  }

  // Create document record for PDF import
  static async createDocumentRecord(candidateId: string, fileName: string, filePath: string, extractedText: string) {
    try {
      const documentData = {
        candidate_id: candidateId,
        file_name: fileName,
        file_id: filePath,
        content: extractedText, // Store extracted text, NOT raw PDF binary
        metadata: {
          file_type: 'pdf',
          file_path: filePath,
          processing_method: 'edge_function',
          imported_via: 'web_upload',
          file_size_bytes: null // Could add file size if needed
        },
        processing_status: 'completed',
        processing_type: 'cv_parsing',
        imported_at: new Date().toISOString(),
        processed_at: new Date().toISOString()
      };

      const { error } = await supabase
        .from('documents')
        .insert(documentData);

      if (error) {
        console.error('Error creating document record:', error);
        throw error;
      }

      console.log(`✅ Created document record for candidate ${candidateId}, file: ${fileName}`);
    } catch (error) {
      console.error('Error in createDocumentRecord:', error);
      throw error;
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