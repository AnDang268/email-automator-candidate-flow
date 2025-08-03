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
          filePath = await this.uploadFile(file);
          const pdfResult = await this.processPDFCV(filePath);
          candidates = pdfResult.candidates || [];
          extractedText = pdfResult.extractedText || null;
          if (!candidates || candidates.length === 0) {
            // If Edge Function fails, try client-side PDF processing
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
              const basicCandidate = {
                full_name: file.name,
                email: `candidate.${Date.now()}@candidate.local`,
                phone: '',
                linkedin_url: null,
                cv_url: filePath,
                source: 'file_import_fallback',
                gender: null
              };
              console.log('👤 Basic candidate fallback:', basicCandidate);
              
              candidates = [basicCandidate];
              extractedText = `PDF file: ${file.name} (both server and client extraction failed)`;
              result.errors.push(`PDF processing failed for ${file.name}: ${clientError.message} (created basic record)`);
            }
          } else {
            console.log('✅ Edge Function extraction successful, skipping client-side processing');
          }
          break;
        }
        default:
          throw new Error('Unsupported file format');
      }

      for (const candidateData of candidates) {
        try {
          // 1. Always insert document first
          let docCandidateId = null;
          if (candidateData.email) {
            // Try to find existing candidate by email or phone
            const { data: existingCandidates, error: findError } = await supabase
              .from('candidates')
              .select('id, email, phone')
              .or(`email.eq.${candidateData.email},phone.eq.${candidateData.phone}`);
            if (findError) throw findError;
            if (existingCandidates && existingCandidates.length > 0) {
              // Check for both match
              const bothMatch = existingCandidates.find(c => c.email === candidateData.email && c.phone === candidateData.phone);
              if (bothMatch) {
                // Insert document only, skip candidate/profile
                await this.createDocumentRecord(bothMatch.id, file.name, filePath || '', extractedText || '');
                result.duplicates++;
                result.errors.push(`Duplicate candidate (email & phone): ${candidateData.email}, ${candidateData.phone}`);
                continue;
              }
              // Only one matches: insert new profile for existing candidate
              const existing = existingCandidates[0];
              docCandidateId = existing.id;
              await this.createDocumentRecord(existing.id, file.name, filePath || '', extractedText || '');
              await this.createCandidateProfile(existing.id, candidateData as ParsedCandidate, extractedText);
              result.success++;
              continue;
            }
          }
          // No match: insert new candidate, then document, then profile
          const newCandidate = await CandidateService.createCandidate({
            full_name: candidateData.full_name,
            email: candidateData.email,
            phone: candidateData.phone || null,
            linkedin_url: candidateData.linkedin_url || null,
            cv_url: filePath,
            source: candidateData.source || 'import',
            gender: candidateData.gender || null
          });
          docCandidateId = newCandidate.id;
          await this.createDocumentRecord(newCandidate.id, file.name, filePath || '', extractedText || '');
          await this.createCandidateProfile(newCandidate.id, candidateData as ParsedCandidate, extractedText);
          result.success++;
        } catch (error) {
          result.failed++;
          const errorMessage = error instanceof Error ? error.message : String(error);
          const candidateName = candidateData?.full_name || 'Unknown candidate';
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
  static async createCandidateProfile(candidateId: string, candidateData: ParsedCandidate, extractedText: string | null) {
    try {
      const profileData = {
        candidate_id: candidateId,
        // Only fields from ParsedCandidate are available, so set others to null/default
        experience_years: null,
        skills: null,
        education: null,
        certs: null,
        language_skills: null,
        salary_expectation_low: null,
        salary_expectation_high: null,
        career_level: null,
        job_type: null,
        preferred_location: null,
        preferred_industries: null,
        career_objectives: null,
        birthday: null,
        marital_status: null,
        nationality: 'Vietnamese',
        cv_summary: extractedText ? extractedText.substring(0, 2000) : null,
        current_position: null,
        current_company: null,
        availability_date: null,
      };
      const { error } = await supabase
        .from('candidate_profiles')
        .insert(profileData);
      if (error) {
        console.error('Error creating candidate profile:', error);
        throw error;
      }
      console.log(`✅ Created candidate profile for ${candidateId}`);
    } catch (error) {
      console.error('Error in createCandidateProfile:', error);
      throw error;
    }
  }

  // Create document record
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
        content: extractedText, // ONLY extracted text, NO raw PDF binary
        metadata: {
          file_type: 'pdf',
          file_path: filePath,
          original_filename: fileName,
          processing_method: 'supabase_edge_function',
          extraction_engine: 'custom_pdf_parser',
          imported_via: 'web_upload',
          text_stats: {
            word_count: wordCount,
            character_count: characterCount,
            has_email: hasEmail,
            has_phone: hasPhone,
            text_preview: extractedText.substring(0, 200)
          },
          processed_at: new Date().toISOString(),
          content_type: 'extracted_text',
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

  // Create basic candidate from filename (for fallback)
  static createBasicCandidateFromFilename(fileName: string, filePath: string | null): ParsedCandidate {
    const baseName = fileName.substring(0, fileName.lastIndexOf('.')) || fileName;
    const nameParts = baseName.split('_').map(part => part.trim()).filter(part => part.length > 0);
    
    let fullName = 'Unknown Name';
    let email = `candidate.${Date.now()}@candidate.local`;
    let phone = '';
    const source = 'file_import_fallback';
    let gender = null;
    
    if (nameParts.length > 0) {
      fullName = nameParts.join(' ');
    }
    if (nameParts.length > 1) {
      email = `${nameParts[0].toLowerCase()}.${nameParts[1].toLowerCase()}@candidate.local`;
    }
    if (nameParts.length > 2) {
      phone = nameParts.slice(2).join('').replace(/[^\d]/g, '').substring(0, 10);
    }
    if (nameParts.length > 3) {
      gender = nameParts[3].toLowerCase() === 'm' ? 'male' : nameParts[3].toLowerCase() === 'f' ? 'female' : null;
    }
    
    return {
      full_name: fullName,
      email,
      phone,
      linkedin_url: null,
      cv_url: filePath,
      source,
      gender
    };
  }
}