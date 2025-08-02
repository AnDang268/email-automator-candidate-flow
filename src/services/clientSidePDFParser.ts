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
          const uint8Array = new Uint8Array(arrayBuffer);
          let text = '';
          
          // Enhanced PDF text extraction with multiple approaches
          
          // Approach 1: Look for text streams in PDF
          const textDecoder = new TextDecoder('utf-8', { fatal: false });
          const pdfContent = textDecoder.decode(uint8Array);
          
          // Extract text from stream objects
          const streamMatches = pdfContent.match(/stream\s*\n([\s\S]*?)\nendstream/g);
          if (streamMatches) {
            streamMatches.forEach(stream => {
              const streamContent = stream.replace(/^stream\s*\n/, '').replace(/\nendstream$/, '');
              // Try to extract readable text
              const readableText = streamContent.match(/[a-zA-ZÀ-ỹ0-9@.\-\s]{3,}/g);
              if (readableText) {
                text += readableText.join(' ') + ' ';
              }
            });
          }
          
          // Approach 2: Look for text objects with improved patterns
          for (let i = 0; i < uint8Array.length - 10; i++) {
            // Pattern 1: Text in parentheses
            if (uint8Array[i] === 0x28) { // "("
              let j = i + 1;
              let extractedString = '';
              while (j < uint8Array.length && uint8Array[j] !== 0x29 && j - i < 200) { // until ")" or max length
                if (uint8Array[j] >= 32 && uint8Array[j] <= 126) { // printable ASCII
                  extractedString += String.fromCharCode(uint8Array[j]);
                } else if (uint8Array[j] >= 192 && uint8Array[j] <= 255) { // Extended ASCII (Vietnamese)
                  extractedString += String.fromCharCode(uint8Array[j]);
                }
                j++;
              }
              if (extractedString.length > 2 && extractedString.match(/[a-zA-ZÀ-ỹ]/)) {
                text += extractedString + ' ';
              }
            }
            
            // Pattern 2: Look for email patterns directly in bytes
            if (uint8Array[i] === 0x40) { // "@" symbol
              let start = Math.max(0, i - 30);
              let end = Math.min(uint8Array.length, i + 30);
              let emailChunk = '';
              for (let k = start; k < end; k++) {
                if (uint8Array[k] >= 32 && uint8Array[k] <= 126) {
                  emailChunk += String.fromCharCode(uint8Array[k]);
                }
              }
              text += emailChunk + ' ';
            }
          }
          
          // Approach 3: Decode and extract Vietnamese text patterns
          const vietnameseText = pdfContent.match(/[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ\s]+/g);
          if (vietnameseText) {
            text += vietnameseText.join(' ') + ' ';
          }
          
          // Clean up the extracted text
          text = text.replace(/\s+/g, ' ')
                    .replace(/[^\w\sÀ-ỹ@.\-+()]/g, ' ')
                    .trim();
          
          // If still not enough text, try binary search for patterns
          if (text.length < 100) {
            const binaryString = Array.from(uint8Array)
              .map(byte => String.fromCharCode(byte))
              .join('');
            
            // Extract email patterns
            const emailMatches = binaryString.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g);
            if (emailMatches) {
              text += emailMatches.join(' ') + ' ';
            }
            
            // Extract phone patterns
            const phoneMatches = binaryString.match(/0[0-9]{8,10}/g);
            if (phoneMatches) {
              text += phoneMatches.join(' ') + ' ';
            }
            
            // Extract name patterns
            const nameMatches = binaryString.match(/[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]*){1,4}/g);
            if (nameMatches) {
              text += nameMatches.join(' ') + ' ';
            }
          }
          
          console.log(`📄 PDF extraction result: ${text.length} characters extracted`);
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
    console.log(`🔍 Extracting info from text (${text.length} chars):`, text.substring(0, 200));
    
    // Enhanced email extraction with multiple patterns
    const emailPatterns = [
      /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
      /(?:Email|E-mail|Mail)[:\s]*([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/gi,
      /Contact[:\s]*([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/gi
    ];
    
    let email = '';
    for (const pattern of emailPatterns) {
      const matches = text.match(pattern);
      if (matches) {
        email = matches[0].includes('@') ? matches[0] : matches[1] || matches[0];
        break;
      }
    }
    
    // Enhanced phone extraction (Vietnamese + international formats)
    const phonePatterns = [
      /(?:\+84|84|0)[0-9]{8,10}/g,
      /(?:Phone|Tel|Mobile|Điện thoại|SĐT)[:\s]*([+]?[0-9]{8,15})/gi,
      /(?:Contact|Liên hệ)[:\s]*([+]?[0-9]{8,15})/gi,
      /[0-9]{8,12}/g // Simple number pattern
    ];
    
    let phone = '';
    for (const pattern of phonePatterns) {
      const matches = text.match(pattern);
      if (matches) {
        // Get the longest phone number found
        const phoneMatch = matches.reduce((longest, current) => 
          current.length > longest.length ? current : longest, '');
        if (phoneMatch.length >= 8) {
          phone = phoneMatch.replace(/[^\d+]/g, '');
          if (phone.length >= 8) break;
        }
      }
    }
    
    // Enhanced name extraction with multiple approaches
    let full_name = '';
    
    // Pattern 1: Look for name field labels
    const labeledNamePatterns = [
      /(?:Name|Tên|Họ tên|Full name|Họ và tên|Candidate)[:\s]*([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zA-ZÀ-ỹ\s]{3,50})/gi,
      /([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]*){1,4})/g
    ];
    
    for (const pattern of labeledNamePatterns) {
      const matches = text.match(pattern);
      if (matches) {
        for (const match of matches) {
          const cleanMatch = match.replace(/^(Name|Tên|Họ tên|Full name|Họ và tên|Candidate)[:\s]*/i, '').trim();
          if (cleanMatch.length > 3 && cleanMatch.split(' ').length >= 2) {
            full_name = cleanMatch;
            break;
          }
        }
        if (full_name) break;
      }
    }
    
    // Pattern 2: Extract from filename if no name found in text
    if (!full_name) {
      const filenameName = fileName
        .replace(/\.(pdf|PDF)$/, '')
        .replace(/[_-]/g, ' ')
        .replace(/\b\w/g, l => l.toUpperCase())
        .trim();
      
      // Clean up common filename patterns
      full_name = filenameName
        .replace(/^[0-9]+\.?\s*/, '') // Remove leading numbers
        .replace(/\s+AC$/, '') // Remove AC suffix
        .replace(/\s+CV$/, '') // Remove CV suffix
        .trim() || 'Unknown Name';
    }
    
    console.log(`✅ Extracted basic info:`, { full_name, email, phone });
    
    // If no email found, try to construct from name
    if (!email && full_name && full_name !== 'Unknown Name') {
      const nameParts = full_name.toLowerCase().split(' ');
      if (nameParts.length >= 2) {
        // Create potential email from name
        const potentialEmail = `${nameParts[nameParts.length-1]}.${nameParts[0]}@email.com`;
        console.log(`📧 Generated fallback email: ${potentialEmail}`);
      }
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
   * Validate extracted data quality (Less strict validation)
   */
  static validateExtractedData(data: ExtractedCVData): { isValid: boolean; issues: string[] } {
    const issues: string[] = [];
    const warnings: string[] = [];
    
    // Check name (required)
    if (!data.full_name || data.full_name === 'Unknown Name' || data.full_name.length < 3) {
      issues.push('Could not extract candidate name');
    }
    
    // Check contact info (at least one required: email OR phone)
    const hasEmail = data.email && data.email.includes('@') && data.email.length > 5;
    const hasPhone = data.phone && data.phone.length >= 8;
    
    if (!hasEmail && !hasPhone) {
      issues.push('Could not extract valid email or phone number');
    } else {
      if (!hasEmail) warnings.push('No email found');
      if (!hasPhone) warnings.push('No phone number found');
    }
    
    // Check extracted text (warning only)
    if (!data.extractedText || data.extractedText.length < 20) {
      warnings.push('Extracted text is very short');
    }
    
    // Less strict validation - accept if we have name + (email OR phone)
    const isValid = (
      data.full_name && 
      data.full_name !== 'Unknown Name' && 
      data.full_name.length >= 3 &&
      (hasEmail || hasPhone)
    );
    
    console.log(`🔍 Validation result:`, {
      isValid,
      hasName: !!data.full_name && data.full_name !== 'Unknown Name',
      hasEmail,
      hasPhone,
      issues,
      warnings
    });
    
    return {
      isValid,
      issues: [...issues, ...warnings.map(w => `Warning: ${w}`)]
    };
  }
} 