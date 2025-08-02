import { supabase } from "@/integrations/supabase/client";

export interface ExtractedCVData {
  full_name: string;
  email: string;
  phone: string;
  address?: string;
  skills?: string;
  experience?: string;
  education?: string;
  extractedText: string;
}

/**
 * Client-side PDF text extraction service
 * Used as fallback when Edge Function fails
 */
export class ClientSidePDFParser {
  
  /**
   * Extract text from PDF file using browser APIs
   */
  static async extractTextFromPDF(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = async (e) => {
        try {
          const arrayBuffer = e.target?.result as ArrayBuffer;
          
          // Try to use PDF.js if available (you'd need to add pdf.js library)
          // For now, we'll try a basic approach
          
          // Convert to text (this is a simplified approach)
          // In production, you'd want to use pdf.js or similar library
          const uint8Array = new Uint8Array(arrayBuffer);
          let text = '';
          
          // Basic PDF text extraction (very limited)
          // Look for text between specific PDF markers
          for (let i = 0; i < uint8Array.length - 10; i++) {
            // Look for text objects in PDF
            if (uint8Array[i] === 0x28 && uint8Array[i-1] === 0x20) { // "(" preceded by space
              let j = i + 1;
              let extractedString = '';
              while (j < uint8Array.length && uint8Array[j] !== 0x29) { // until ")"
                if (uint8Array[j] >= 32 && uint8Array[j] <= 126) { // printable ASCII
                  extractedString += String.fromCharCode(uint8Array[j]);
                }
                j++;
              }
              if (extractedString.length > 2) {
                text += extractedString + ' ';
              }
            }
          }
          
          // Clean up the extracted text
          text = text.replace(/\s+/g, ' ').trim();
          
          if (text.length < 50) {
            // Fallback: Try to extract any readable text
            const decoder = new TextDecoder('utf-8', { fatal: false });
            const fullText = decoder.decode(uint8Array);
            
            // Extract readable parts
            const readableMatches = fullText.match(/[a-zA-Z0-9\s@.-]{10,}/g);
            if (readableMatches) {
              text = readableMatches.join(' ').replace(/\s+/g, ' ').trim();
            }
          }
          
          resolve(text);
          
        } catch (error) {
          console.error('Error extracting PDF text:', error);
          reject(new Error('Failed to extract text from PDF'));
        }
      };
      
      reader.onerror = () => reject(new Error('Failed to read PDF file'));
      reader.readAsArrayBuffer(file);
    });
  }
  
  /**
   * Extract candidate information from text
   */
  static extractCandidateInfo(text: string, fileName: string): ExtractedCVData {
    // Email extraction
    const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
    const emails = text.match(emailRegex);
    const email = emails?.[0] || '';
    
    // Phone extraction (Vietnamese format)
    const phoneRegex = /(?:0|\+84)[0-9]{8,10}/g;
    const phones = text.match(phoneRegex);
    const phone = phones?.[0] || '';
    
    // Name extraction (try different patterns)
    let full_name = '';
    
    // Try to extract name from common CV patterns
    const namePatterns = [
      /(?:Name|Tên|Họ tên|Full name|Họ và tên)[:\s]*([A-Z][a-zA-Z\s]{3,50})/i,
      /^([A-Z][a-z]+ [A-Z][a-z]+(?:\s[A-Z][a-z]+)*)/m, // First line name pattern
      /([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]*){1,3})/
    ];
    
    for (const pattern of namePatterns) {
      const match = text.match(pattern);
      if (match && match[1]) {
        full_name = match[1].trim();
        break;
      }
    }
    
    // Fallback: extract from filename
    if (!full_name) {
      full_name = fileName
        .replace(/\.(pdf|PDF)$/, '')
        .replace(/[_-]/g, ' ')
        .replace(/\b\w/g, l => l.toUpperCase()) || 'Unknown Name';
    }
    
    // Address extraction
    const addressRegex = /(?:Address|Địa chỉ|Nơi ở)[:\s]*([^,\n]{10,100})/i;
    const addressMatch = text.match(addressRegex);
    const address = addressMatch?.[1]?.trim() || '';
    
    // Skills extraction
    const skillsRegex = /(?:Skills|Kỹ năng|Technical Skills)[:\s]*([^.]{20,200})/i;
    const skillsMatch = text.match(skillsRegex);
    const skills = skillsMatch?.[1]?.trim() || '';
    
    // Experience extraction
    const experienceRegex = /(?:Experience|Kinh nghiệm|Work Experience)[:\s]*([^.]{20,300})/i;
    const experienceMatch = text.match(experienceRegex);
    const experience = experienceMatch?.[1]?.trim() || '';
    
    // Education extraction
    const educationRegex = /(?:Education|Học vấn|University|Đại học)[:\s]*([^.]{10,200})/i;
    const educationMatch = text.match(educationRegex);
    const education = educationMatch?.[1]?.trim() || '';
    
    return {
      full_name,
      email,
      phone,
      address,
      skills,
      experience,
      education,
      extractedText: text
    };
  }
  
  /**
   * Process PDF file and extract candidate data
   */
  static async processPDFFile(file: File): Promise<ExtractedCVData> {
    try {
      console.log(`🔍 Client-side PDF processing: ${file.name}`);
      
      // Extract text from PDF
      const extractedText = await this.extractTextFromPDF(file);
      
      if (!extractedText || extractedText.length < 20) {
        throw new Error('Could not extract meaningful text from PDF');
      }
      
      // Extract candidate information
      const candidateInfo = this.extractCandidateInfo(extractedText, file.name);
      
      console.log(`✅ Extracted info:`, {
        name: candidateInfo.full_name,
        email: candidateInfo.email,
        phone: candidateInfo.phone,
        textLength: candidateInfo.extractedText.length
      });
      
      return candidateInfo;
      
    } catch (error) {
      console.error('Client-side PDF processing failed:', error);
      throw error;
    }
  }
  
  /**
   * Validate extracted data quality
   */
  static validateExtractedData(data: ExtractedCVData): { isValid: boolean; issues: string[] } {
    const issues: string[] = [];
    
    if (!data.full_name || data.full_name === 'Unknown Name') {
      issues.push('Could not extract candidate name');
    }
    
    if (!data.email || !data.email.includes('@')) {
      issues.push('Could not extract valid email');
    }
    
    if (!data.phone || data.phone.length < 8) {
      issues.push('Could not extract valid phone number');
    }
    
    if (!data.extractedText || data.extractedText.length < 50) {
      issues.push('Extracted text is too short');
    }
    
    return {
      isValid: issues.length === 0,
      issues
    };
  }
} 