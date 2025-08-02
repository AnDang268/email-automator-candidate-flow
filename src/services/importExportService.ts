import { supabase } from "@/integrations/supabase/client";
import { CandidateService } from "./candidateService";
import { FileProcessingService, ParsedCandidate } from "./fileProcessingService";
import { CandidateFormData, CandidateWithApplication } from "@/types/database";
import { ClientSidePDFParser } from "./clientSidePDFParser";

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
          try {
            filePath = await this.uploadFile(file);
            const pdfResult = await this.processPDFCV(filePath);
            candidates = pdfResult.candidates || [];
            extractedText = pdfResult.extractedText || null;
            
            // If Edge Function fails, try client-side PDF processing
            if (!candidates || candidates.length === 0) {
              console.warn('⚠️ Edge Function failed, trying client-side PDF processing...');
              console.log('🔍 PDF File Details:', {
                name: file.name,
                size: file.size,
                type: file.type,
                lastModified: file.lastModified
              });
              
              try {
                console.log('🚀 Starting client-side PDF extraction...');
                const clientExtracted = await ClientSidePDFParser.processPDFFile(file);
                console.log('📋 Raw client extraction result:', clientExtracted);
                
                // Validate extracted data
                console.log('🔍 Validating extracted data...');
                const validation = ClientSidePDFParser.validateExtractedData(clientExtracted);
                console.log('📊 Validation result:', validation);
                
                if (validation.isValid) {
                  console.log('✅ Client extraction passed validation');
                  
                  // Use client-extracted data
                  let finalEmail = clientExtracted.email;
                  console.log('📧 Original extracted email:', finalEmail);
                  
                  // Generate fallback email if needed
                  if (!finalEmail && clientExtracted.full_name && clientExtracted.full_name !== 'Unknown Name') {
                    const nameParts = clientExtracted.full_name.toLowerCase().split(' ');
                    if (nameParts.length >= 2) {
                      const lastName = nameParts[nameParts.length - 1].replace(/[^\w]/g, '');
                      const firstName = nameParts[0].replace(/[^\w]/g, '');
                      finalEmail = `${firstName}.${lastName}@candidate.local`;
                      console.log(`📧 Generated name-based fallback email: ${finalEmail}`);
                    } else {
                      finalEmail = `candidate.${Date.now()}@candidate.local`;
                      console.log(`📧 Generated timestamp fallback email: ${finalEmail}`);
                    }
                  } else if (!finalEmail) {
                    finalEmail = `candidate.${Date.now()}@candidate.local`;
                    console.log(`📧 Generated default fallback email: ${finalEmail}`);
                  }
                  
                  const candidateFromClient = {
                    full_name: clientExtracted.full_name,
                    email: finalEmail || `candidate.${Date.now()}@candidate.local`,
                    phone: clientExtracted.phone || '',
                    address: clientExtracted.address || null,
                    linkedin_url: clientExtracted.linkedin_url || null,
                    cv_url: filePath,
                    source: 'cv_upload', // Better source than pdf_fallback
                    gender: clientExtracted.gender || null
                  };
                  
                  console.log('👤 Final candidate data from client:', candidateFromClient);
                  
                  candidates = [candidateFromClient];
                  extractedText = clientExtracted.extractedText;
                  
                  console.log('✅ Client-side extraction successful:', {
                    name: clientExtracted.full_name,
                    email: candidateFromClient.email,
                    phone: clientExtracted.phone,
                    generatedEmail: !clientExtracted.email,
                    textLength: extractedText?.length || 0
                  });
                  
                  // Only add warnings, not block the import
                  if (validation.issues.length > 0) {
                    result.errors.push(`PDF processing info for ${file.name}: ${validation.issues.join(', ')}`);
                    console.log('⚠️ Added validation warnings:', validation.issues);
                  }
                } else {
                  console.error('❌ Client-side extraction failed validation:', validation.issues);
                  throw new Error(`Client-side extraction failed validation: ${validation.issues.join(', ')}`);
                }
                
              } catch (clientError) {
                console.error('📄 Client-side PDF processing failed with error:', clientError);
                console.error('📄 Error stack:', clientError.stack);
                console.error('📄 Error details:', {
                  message: clientError.message,
                  name: clientError.name,
                  fileName: file.name,
                  timestamp: new Date().toISOString()
                });
                
                // Final fallback: create basic candidate record
                console.warn('🔄 Falling back to basic candidate creation...');
                const basicCandidate = this.createBasicCandidateFromFilename(file.name, filePath);
                console.log('👤 Basic candidate fallback:', basicCandidate);
                
                candidates = [basicCandidate];
                extractedText = `PDF file: ${file.name} (both server and client extraction failed)`;
                result.errors.push(`PDF processing failed for ${file.name}: ${clientError.message} (created basic record)`);
              }
            } else {
              console.log('✅ Edge Function extraction successful, skipping client-side processing');
            }
          } catch (error) {
            console.error('📄 PDF processing failed:', error);
            // Fallback: create basic candidate record
            filePath = await this.uploadFile(file);
            const basicCandidate = this.createBasicCandidateFromFilename(file.name, filePath);
            candidates = [basicCandidate];
            extractedText = `PDF file: ${file.name} (parsing failed: ${error.message})`;
            result.errors.push(`PDF parsing warning for ${file.name}: ${error.message} (created basic record)`);
          }
          break;
        }
        default:
          throw new Error('Unsupported file format');
      }

      // Process each candidate
      for (const candidateData of candidates) {
        try {
          // Enhanced duplicate checking
          const duplicateCheck = await this.checkDuplicates(candidateData, file.name, extractedText);
          if (duplicateCheck.isDuplicate) {
            result.duplicates++;
            result.errors.push(duplicateCheck.reason!);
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
          if (candidateData.experience_years || candidateData.skills || candidateData.education || extractedText) {
            await this.createCandidateProfile(newCandidate.id, candidateData, extractedText);
          }

          // 3. Create document record (PDF content + metadata) for PDF imports
          if (filePath && extractedText) {
            await this.createDocumentRecord(newCandidate.id, file.name, filePath, extractedText);
          }

          result.success++;
        } catch (error) {
          result.failed++;
          // Enhanced error handling to prevent TypeError issues
          const errorMessage = error instanceof Error ? error.message : String(error);
          const candidateName = candidateData?.full_name || 'Unknown candidate';
          
          console.error(`❌ Failed to process candidate "${candidateName}":`, {
            error: errorMessage,
            candidateData: candidateData,
            stack: error instanceof Error ? error.stack : undefined
          });
          
          result.errors.push(`Failed to process candidate ${candidateName}: ${errorMessage}`);
        }
      }

      console.log('✅ Import process completed:', {
        success: result.success,
        failed: result.failed,
        duplicates: result.duplicates,
        totalErrors: result.errors.length
      });

      return result;
    } catch (error) {
      // Top-level error handling with comprehensive logging
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.error('💥 Import process failed completely:', {
        error: errorMessage,
        fileName: file?.name || 'Unknown file',
        fileSize: file?.size || 0,
        stack: error instanceof Error ? error.stack : undefined
      });
      
      result.failed++;
      result.errors.push(`Import failed: ${errorMessage}`);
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
      // Enhanced profile data mapping
      const profileData = {
        candidate_id: candidateId,
        experience_years: candidateData.experience_years || 0,
        skills: candidateData.skills || candidateData.technical_skills || null,
        education: candidateData.education || null,
        certs: candidateData.certifications || candidateData.certs || null,
        language_skills: candidateData.languages || candidateData.language_skills || null,
        
        // Salary expectations
        salary_expectation_low: candidateData.salary_expectation_low || candidateData.expected_salary_min || null,
        salary_expectation_high: candidateData.salary_expectation_high || candidateData.expected_salary_max || null,
        
        // Career info
        career_level: candidateData.career_level || 'mid_level',
        job_type: candidateData.job_type || 'full_time',
        preferred_location: candidateData.preferred_location || null,
        preferred_industries: candidateData.preferred_industries || null,
        career_objectives: candidateData.career_objectives || null,
        
        // Personal info
        birthday: candidateData.birthday || null,
        marital_status: candidateData.marital_status || null,
        nationality: candidateData.nationality || 'Vietnamese',
        
        // CV summary from extracted text
        cv_summary: extractedText ? extractedText.substring(0, 2000) : null, // Increase to 2000 chars
        
        // Current position
        current_position: candidateData.current_position || null,
        current_company: candidateData.current_company || null,
        
        // Contact preferences
        availability_date: candidateData.availability_date || null,
      };

      const { error } = await supabase
        .from('candidate_profiles')
        .insert(profileData);

      if (error) {
        console.error('Error creating candidate profile:', error);
        throw error;
      }

      console.log(`✅ Created candidate profile for candidate ${candidateId} with ${extractedText?.length || 0} chars of CV text`);
    } catch (error) {
      console.error('Error in createCandidateProfile:', error);
      throw error;
    }
  }

  // Create document record for PDF import (lưu text extracted, KHÔNG lưu PDF gốc)
  static async createDocumentRecord(candidateId: string, fileName: string, filePath: string, extractedText: string) {
    try {
      // Calculate text statistics for metadata
      const wordCount = extractedText.split(/\s+/).filter(w => w.length > 0).length;
      const characterCount = extractedText.length;
      const hasEmail = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(extractedText);
      const hasPhone = /(?:\+84|0)(?:3[2-9]|5[689]|7[06-9]|8[1-689]|9[0-46-9])[0-9]{7}/.test(extractedText);
      
      const documentData = {
        candidate_id: candidateId,
        file_name: fileName,
        file_id: filePath, // Reference to Supabase Storage (for file tracking, not content)
        content: extractedText, // 🎯 ONLY extracted text, NO raw PDF binary
        metadata: {
          // File info
          file_type: 'pdf',
          file_path: filePath,
          original_filename: fileName,
          
          // Processing info
          processing_method: 'supabase_edge_function',
          extraction_engine: 'custom_pdf_parser',
          imported_via: 'web_upload',
          
          // Content statistics
          text_stats: {
            word_count: wordCount,
            character_count: characterCount,
            has_email: hasEmail,
            has_phone: hasPhone,
            text_preview: extractedText.substring(0, 200) // First 200 chars preview
          },
          
          // Processing metadata
          processed_at: new Date().toISOString(),
          content_type: 'extracted_text', // 🎯 Chỉ text, không phải binary
          storage_optimization: 'text_only_no_pdf_binary'
        },
        processing_status: 'completed',
        processing_type: 'cv_text_extraction',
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
      console.log(`📊 Text stats: ${wordCount} words, ${characterCount} chars, email: ${hasEmail}, phone: ${hasPhone}`);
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

  // Create basic candidate from filename (fallback for PDF processing failures)
  private static createBasicCandidateFromFilename(filename: string, filePath: string): ParsedCandidate {
    // Try to extract name from filename
    const nameMatch = filename.replace(/\.(pdf|PDF)$/, '').replace(/[_-]/g, ' ');
    
    return {
      full_name: nameMatch || 'Unknown Name',
      email: `unknown_${Date.now()}@example.com`, // Temporary email to avoid duplicates
      phone: '',
      linkedin_url: null,
      cv_url: filePath,
      source: 'pdf_fallback', // This will be valid after migration
      gender: null
    };
  }

  // Enhanced duplicate checking: email, phone, and document content
  static async checkDuplicates(
    candidateData: ParsedCandidate, 
    fileName: string, 
    extractedText: string | null
  ): Promise<{isDuplicate: boolean, reason?: string}> {
    try {
      // 1. Check email duplicate
      if (candidateData.email && candidateData.email !== `unknown_${Date.now()}@example.com`) {
        const emailExists = await this.checkDuplicateEmail(candidateData.email);
        if (emailExists) {
          return { isDuplicate: true, reason: `Duplicate email: ${candidateData.email}` };
        }
      }

      // 2. Check phone duplicate  
      if (candidateData.phone) {
        const phoneExists = await this.checkDuplicatePhone(candidateData.phone);
        if (phoneExists) {
          return { isDuplicate: true, reason: `Duplicate phone: ${candidateData.phone}` };
        }
      }

      // 3. Check document content similarity (for PDF files)
      if (extractedText && extractedText.length > 50) {
        const contentExists = await this.checkDuplicateContent(extractedText, fileName);
        if (contentExists) {
          return { isDuplicate: true, reason: `Similar document content found for: ${fileName}` };
        }
      }

      return { isDuplicate: false };
    } catch (error) {
      console.error('Error checking duplicates:', error);
      return { isDuplicate: false }; // On error, allow import
    }
  }

  // Check duplicate phone numbers
  static async checkDuplicatePhone(phone: string): Promise<boolean> {
    try {
      const { data, error } = await supabase
        .from('candidates')
        .select('id')
        .eq('phone', phone)
        .limit(1);

      return !error && data && data.length > 0;
    } catch (error) {
      console.error('Error checking phone duplicate:', error);
      return false;
    }
  }

  // Check duplicate document content (basic text similarity)
  static async checkDuplicateContent(extractedText: string, fileName: string): Promise<boolean> {
    try {
      // Get first 500 chars for comparison (basic similarity check)
      const textSample = extractedText.substring(0, 500).trim().toLowerCase();
      
      if (textSample.length < 50) return false; // Too short to compare
      
      const { data, error } = await supabase
        .from('documents')
        .select('content, file_name')
        .not('content', 'is', null)
        .limit(100); // Check recent documents

      if (error || !data) return false;

      // Simple similarity check: if 80% of words match, consider duplicate
      for (const doc of data) {
        if (doc.content && doc.file_name !== fileName) {
          const existingTextSample = doc.content.substring(0, 500).trim().toLowerCase();
          const similarity = this.calculateTextSimilarity(textSample, existingTextSample);
          
          if (similarity > 0.8) {
            console.log(`📄 High content similarity (${Math.round(similarity * 100)}%) with ${doc.file_name}`);
            return true;
          }
        }
      }

      return false;
    } catch (error) {
      console.error('Error checking content duplicate:', error);
      return false;
    }
  }

  // Calculate basic text similarity (Jaccard similarity on words)
  private static calculateTextSimilarity(text1: string, text2: string): number {
    const words1 = new Set(text1.split(/\s+/).filter(w => w.length > 3));
    const words2 = new Set(text2.split(/\s+/).filter(w => w.length > 3));
    
    const intersection = new Set([...words1].filter(w => words2.has(w)));
    const union = new Set([...words1, ...words2]);
    
    return union.size > 0 ? intersection.size / union.size : 0;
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
        const excelContent = await FileProcessingService.exportToExcel(candidateData);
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