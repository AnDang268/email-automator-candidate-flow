/**
 * Utility to fix corrupted candidate names from Vietnamese CV extraction
 */

import { supabase } from '@/lib/supabase';
import { VietnameseCVExtractor } from '@/services/vietnameseCVExtractor';

interface CandidateToFix {
  id: string;
  full_name: string;
  created_at: string;
}

export class CandidateNameFixer {
  /**
   * Find candidates with corrupted names
   */
  static async findCorruptedCandidates(): Promise<CandidateToFix[]> {
    try {
      const { data: candidates, error } = await supabase
        .from('candidates')
        .select('id, full_name, created_at')
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;

      const corruptedCandidates = candidates?.filter(candidate => {
        const name = candidate.full_name;
        return (
          name && (
            name.includes('Âò') || // Detected pattern from logs
            name.includes('Àò') ||
            name.length < 5 ||
            name.includes('ò') ||
            name.includes('Ã') ||
            name.includes('Ì') ||
            /^[^a-zA-Z\u00C0-\u024F\u1E00-\u1EFF\u1EA0-\u1EF9]{2}/.test(name) // Starts with 2+ non-letters
          )
        );
      }) || [];

      console.log(`🔍 Found ${corruptedCandidates.length} candidates with corrupted names`);
      
      return corruptedCandidates;
    } catch (error) {
      console.error('Error finding corrupted candidates:', error);
      return [];
    }
  }

  /**
   * Fix a specific candidate's name based on document metadata
   */
  static async fixCandidateName(candidateId: string): Promise<boolean> {
    try {
      // Get candidate and their documents
      const { data: candidate, error: candidateError } = await supabase
        .from('candidates')
        .select('*')
        .eq('id', candidateId)
        .single();

      if (candidateError) throw candidateError;

      const { data: documents, error: docsError } = await supabase
        .from('documents')
        .select('*')
        .eq('candidate_id', candidateId)
        .order('created_at', { ascending: false })
        .limit(1);

      if (docsError) throw docsError;

      if (!documents || documents.length === 0) {
        console.log(`No documents found for candidate ${candidateId}`);
        return false;
      }

      const document = documents[0];
      const fileName = document.file_name || document.original_name;

      if (!fileName) {
        console.log(`No filename found for candidate ${candidateId}`);
        return false;
      }

      console.log(`🔧 Attempting to fix candidate ${candidateId} using filename: "${fileName}"`);

      // Extract name from filename
      const extractedName = this.extractNameFromFilename(fileName);
      
      if (!extractedName || extractedName.length < 5) {
        console.log(`❌ Could not extract valid name from filename: "${fileName}"`);
        return false;
      }

      // Update candidate name
      const { error: updateError } = await supabase
        .from('candidates')
        .update({ 
          full_name: extractedName,
          updated_at: new Date().toISOString()
        })
        .eq('id', candidateId);

      if (updateError) throw updateError;

      console.log(`✅ Successfully updated candidate ${candidateId}: "${candidate.full_name}" → "${extractedName}"`);
      return true;

    } catch (error) {
      console.error(`Error fixing candidate ${candidateId}:`, error);
      return false;
    }
  }

  /**
   * Extract name from filename using simplified logic
   */
  private static extractNameFromFilename(fileName: string): string {
    if (!fileName) return "";
    
    console.log(`📂 Extracting name from: "${fileName}"`);
    
    // Handle "BUI THI KHANH DIEM - ATOP.pdf" format
    if (fileName.match(/^[A-Z\s]+ - [A-Z]{2,10}\.pdf$/i)) {
      const beforeSuffix = fileName.split(' - ')[0];
      if (beforeSuffix.length >= 6 && beforeSuffix.split(' ').length >= 2) {
        return beforeSuffix
          .split(' ')
          .map(part => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
          .join(' ');
      }
    }

    // Handle "DO_TRUC_PHUONG_AC.pdf" format
    if (fileName.match(/^[A-Z]+(_[A-Z]+){1,4}\.pdf$/i)) {
      const nameWithoutExtension = fileName.replace(/\.pdf$/i, '');
      let nameParts = nameWithoutExtension.split('_');

      // Remove short suffix if present
      if (nameParts.length === 4 && nameParts[3].length <= 2) {
        nameParts = nameParts.slice(0, 3);
      }

      if (nameParts.length >= 2 && nameParts.length <= 5) {
        return nameParts
          .map(part => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
          .join(' ');
      }
    }

    // Clean and extract from general filename
    const cleanName = fileName
      .replace(/\.(pdf|doc|docx|txt)$/i, '')
      .replace(/^(cv|resume|curriculum|vitae)[\s_-]*/i, '')
      .replace(/[\s_-]+/g, ' ')
      .trim();

    // Basic name pattern
    const nameMatch = cleanName.match(/([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+){1,4})/);
    
    if (nameMatch && nameMatch[1].length >= 6) {
      return nameMatch[1];
    }

    return "";
  }

  /**
   * Batch fix all corrupted candidates
   */
  static async fixAllCorruptedCandidates(): Promise<{ fixed: number; failed: number }> {
    const corruptedCandidates = await this.findCorruptedCandidates();
    
    let fixed = 0;
    let failed = 0;

    console.log(`🚀 Starting batch fix for ${corruptedCandidates.length} corrupted candidates...`);

    for (const candidate of corruptedCandidates) {
      console.log(`\n🔧 Processing: ${candidate.full_name} (ID: ${candidate.id})`);
      
      const success = await this.fixCandidateName(candidate.id);
      
      if (success) {
        fixed++;
      } else {
        failed++;
      }

      // Small delay to avoid overwhelming the database
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    console.log(`\n✅ Batch fix completed: ${fixed} fixed, ${failed} failed`);
    
    return { fixed, failed };
  }
}

// Quick test function
export async function testNameExtraction() {
  const testFiles = [
    "BUI THI KHANH DIEM - ATOP.pdf",
    "DO_TRUC_PHUONG_AC.pdf", 
    "NGUYEN_VAN_NAM.pdf",
    "Resume_TRAN_THI_LAN.pdf"
  ];

  console.log("🧪 Testing name extraction:");
  
  for (const fileName of testFiles) {
    const extracted = CandidateNameFixer['extractNameFromFilename'](fileName);
    console.log(`📁 "${fileName}" → "${extracted}"`);
  }
}