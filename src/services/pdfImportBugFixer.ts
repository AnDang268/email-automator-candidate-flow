/**
 * PDF Import Bug Fix
 * 
 * This script addresses the common issues with PDF import:
 * 1. Extracting PDF metadata instead of actual candidate information
 * 2. Incorrect name extraction from corrupted PDFs
 * 3. Missing or incorrect contact information
 * 4. Unicode/encoding issues with Vietnamese text
 */

import { VietnameseCVExtractor } from '../services/vietnameseCVExtractor';
import { PDFImportFixService } from '../services/pdfImportFix';
import { supabase } from '../lib/supabase';

export interface PDFImportFixResult {
  success: boolean;
  correctedInfo?: {
    original: any;
    corrected: any;
  };
  errors?: string[];
}

export class PDFImportBugFixer {
  
  /**
   * Enhanced PDF text cleaning specifically for Vietnamese CVs
   */
  static cleanCorruptedPDFText(text: string): string {
    console.log(`🔧 Cleaning corrupted PDF text (${text.length} chars)`);
    
    // Step 1: Remove common PDF metadata patterns
    let cleaned = text
      // Remove PDF filters and encoding artifacts
      .replace(/Filter\s+[A-Za-z]+decode/gi, '')
      .replace(/BaseFont\s+[A-Za-z]+MT/gi, '')
      .replace(/Encoding\s+WinAnsiEncoding/gi, '')
      .replace(/Type\s+Font\s+Subtype\s+TrueType/gi, '')
      .replace(/FontDescriptor\s+\d+\s+\d+\s+R/gi, '')
      // Remove PDF object references
      .replace(/\d+\s+\d+\s+obj/gi, '')
      .replace(/endobj/gi, '')
      .replace(/stream\s+endstream/gi, '')
      // Remove font names that are mistaken for candidate names
      .replace(/ArialMT|TimesRoman|Helvetica|Calibri/gi, '')
      // Remove technical PDF strings
      .replace(/TI[A-Z0-9]+/g, '')
      .replace(/[A-Z]{2,}[0-9]+[A-Z]*/g, '');
    
    // Step 2: Extract only meaningful text segments
    const meaningfulSegments = cleaned
      .split(/\s+/)
      .filter(word => {
        // Keep Vietnamese words, names, emails, phones
        return /^[a-zA-ZàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ@.\-\+\(\)\/0-9]{2,}$/.test(word) &&
               !/(Filter|BaseFont|Encoding|Type|Font|obj|endobj|stream)/i.test(word);
      })
      .join(' ');
    
    console.log(`✅ Cleaned: ${text.length} → ${meaningfulSegments.length} chars`);
    return meaningfulSegments;
  }

  /**
   * Enhanced name extraction with better validation
   */
  static extractCandidateNameRobust(text: string, fileName?: string): string {
    console.log(`👤 Robust name extraction starting...`);
    
    // Clean the text first
    const cleanText = this.cleanCorruptedPDFText(text);
    
    // Method 1: Look for name patterns at the beginning of CV
    const lines = cleanText.split('\n').map(line => line.trim()).filter(line => line.length > 0);
    
    // Vietnamese name patterns
    const vietnameseNamePatterns = [
      /^([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+\s+){1,3}[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+$/,
      /Họ và tên[:\s]*([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ\s]+)/i,
      /Tên[:\s]*([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ\s]+)/i,
      /Name[:\s]*([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)/i
    ];
    
    // Try first few lines for name (most CVs start with name)
    for (const line of lines.slice(0, 5)) {
      for (const pattern of vietnameseNamePatterns) {
        const match = line.match(pattern);
        if (match) {
          const extractedName = match[1] || match[0];
          if (this.isValidCandidateName(extractedName)) {
            console.log(`✅ Found name via pattern: "${extractedName}"`);
            return this.formatName(extractedName);
          }
        }
      }
    }
    
    // Method 2: Extract from filename if text extraction fails
    if (fileName) {
      const fileBaseName = fileName.replace(/\.(pdf|PDF)$/, '').replace(/[_-]/g, ' ');
      if (this.isValidCandidateName(fileBaseName)) {
        console.log(`✅ Using filename as name: "${fileBaseName}"`);
        return this.formatName(fileBaseName);
      }
    }
    
    console.warn(`❌ Could not extract valid candidate name`);
    return "Unknown Candidate";
  }

  /**
   * Validate if a string is actually a candidate name
   */
  static isValidCandidateName(name: string): boolean {
    if (!name || name.length < 2) return false;
    
    const cleanName = name.trim();
    
    // Reject PDF metadata
    const pdfKeywords = ['Filter', 'BaseFont', 'ArialMT', 'Encoding', 'Type', 'Font', 'obj', 'endobj'];
    if (pdfKeywords.some(keyword => cleanName.includes(keyword))) return false;
    
    // Reject technical strings
    if (/^[A-Z]{3,}[0-9]/.test(cleanName)) return false;
    
    // Must contain at least one letter
    if (!/[a-zA-ZàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ]/.test(cleanName)) return false;
    
    // Should look like a name (2-4 words, reasonable length)
    const words = cleanName.split(/\s+/).filter(w => w.length > 0);
    if (words.length < 1 || words.length > 4) return false;
    
    return true;
  }

  /**
   * Format name properly
   */
  static formatName(name: string): string {
    return name
      .split(/\s+/)
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ')
      .trim();
  }

  /**
   * Enhanced email extraction
   */
  static extractEmailRobust(text: string): string {
    const emailPattern = /\b[a-zA-Z0-9](?:[a-zA-Z0-9._-]*[a-zA-Z0-9])?@[a-zA-Z0-9](?:[a-zA-Z0-9.-]*[a-zA-Z0-9])?\.(?:[a-zA-Z]{2,})\b/gi;
    const emails = text.match(emailPattern) || [];
    
    // Filter out obviously fake emails
    const validEmails = emails.filter(email => 
      !email.includes('candidate.local') && 
      !email.includes('example.com') &&
      !email.includes('test.com')
    );
    
    return validEmails[0] || '';
  }

  /**
   * Enhanced phone extraction for Vietnamese formats
   */
  static extractPhoneRobust(text: string): string {
    const phonePatterns = [
      /(\+84|84|0)[\s\-\.]*[0-9][\s\-\.]*[0-9][\s\-\.]*[0-9][\s\-\.]*[0-9][\s\-\.]*[0-9][\s\-\.]*[0-9][\s\-\.]*[0-9][\s\-\.]*[0-9][\s\-\.]*[0-9]/g,
      /0[0-9]{9,10}/g,
      /\+84[0-9]{9,10}/g,
      /84[0-9]{9,10}/g
    ];
    
    for (const pattern of phonePatterns) {
      const matches = text.match(pattern);
      if (matches && matches.length > 0) {
        // Clean and format the phone number
        const phone = matches[0].replace(/[\s\-\.]/g, '');
        if (phone.length >= 10 && phone.length <= 12) {
          return phone;
        }
      }
    }
    
    return '';
  }

  /**
   * Main fix method - processes uploaded PDF and corrects extraction
   */
  static async fixPDFImport(file: File): Promise<PDFImportFixResult> {
    try {
      console.log(`🔧 Fixing PDF import for: ${file.name}`);
      
      // Step 1: Extract text using the existing service
      const extractionResult = await PDFImportFixService.validateAndExtractPDFContent(file, false);
      
      if (!extractionResult.isValid) {
        return {
          success: false,
          errors: extractionResult.errors
        };
      }
      
      const originalText = extractionResult.sanitizedText;
      
      // Step 2: Apply our enhanced extraction
      const cleanedText = this.cleanCorruptedPDFText(originalText);
      const correctedName = this.extractCandidateNameRobust(cleanedText, file.name);
      const correctedEmail = this.extractEmailRobust(cleanedText);
      const correctedPhone = this.extractPhoneRobust(cleanedText);
      
      // Step 3: Compare with original extraction
      const originalData = extractionResult.extractedData;
      
      const correctedInfo = {
        original: {
          name: originalData?.full_name || 'Unknown',
          email: originalData?.email || '',
          phone: originalData?.phone || ''
        },
        corrected: {
          name: correctedName,
          email: correctedEmail,
          phone: correctedPhone
        }
      };
      
      console.log(`✅ PDF import fix completed:`, correctedInfo);
      
      return {
        success: true,
        correctedInfo
      };
      
    } catch (error) {
      console.error(`❌ PDF import fix failed:`, error);
      return {
        success: false,
        errors: [error instanceof Error ? error.message : 'Unknown error']
      };
    }
  }

  /**
   * Batch fix existing candidates with corrupted data
   */
  static async fixExistingCandidates(): Promise<void> {
    console.log(`🔧 Starting batch fix for existing candidates...`);
    
    try {
      // Find candidates with potential PDF metadata names
      const { data: candidates, error } = await supabase
        .from('candidates')
        .select('id, full_name, email, phone')
        .or('full_name.like.%Filter%,full_name.like.%BaseFont%,full_name.like.%ArialMT%,full_name.like.%TI%')
        .limit(100);
      
      if (error) throw error;
      
      console.log(`Found ${candidates?.length || 0} candidates with potential PDF metadata names`);
      
      for (const candidate of candidates || []) {
        if (this.isValidCandidateName(candidate.full_name)) {
          continue; // Skip if name is already valid
        }
        
        console.log(`🔧 Fixing candidate ${candidate.id}: "${candidate.full_name}"`);
        
        // You would implement the fix logic here based on your specific needs
        // This might involve re-processing their original CV file if stored
        
        // For now, just mark these candidates for manual review
        const { error: updateError } = await supabase
          .from('candidates')
          .update({
            full_name: `[NEEDS_REVIEW] ${candidate.full_name}`
          })
          .eq('id', candidate.id);
        
        if (updateError) {
          console.error(`❌ Failed to update candidate ${candidate.id}:`, updateError);
        } else {
          console.log(`✅ Marked candidate ${candidate.id} for review`);
        }
      }
      
    } catch (error) {
      console.error(`❌ Batch fix failed:`, error);
    }
  }
}