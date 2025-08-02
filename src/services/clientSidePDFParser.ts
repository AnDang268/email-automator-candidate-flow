import { supabase } from "@/integrations/supabase/client";

export interface ExtractedCVData {
  full_name: string;
  email: string;
  phone: string;
  address?: string;
  linkedin_url?: string;
  gender?: string;
  skills?: string;
  experience?: string;
  education?: string;
  extractedText: string;
}



/**
 * Client-side PDF text extraction service
 * Used as fallback when Edge Function fails
 * Pure regex-based extraction (No AI)
 */
export class ClientSidePDFParser {
  
  /**
   * Extract text from PDF file with proper Vietnamese Unicode support
   */
  static async extractTextFromPDF(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = async (e) => {
        try {
          const arrayBuffer = e.target?.result as ArrayBuffer;
          const uint8Array = new Uint8Array(arrayBuffer);
          
          console.log(`📄 Processing PDF buffer: ${uint8Array.length} bytes`);
          
          let text = '';
          
          // Convert buffer to string with proper encoding handling
          const decoder = new TextDecoder('utf-8', { fatal: false });
          let pdfString = '';
          
          try {
            // Try UTF-8 first
            pdfString = decoder.decode(uint8Array);
          } catch {
            // Fallback to manual byte-to-char conversion
            pdfString = Array.from(uint8Array)
              .map(byte => String.fromCharCode(byte))
              .join('');
          }
          
          console.log(`📝 PDF string length: ${pdfString.length}`);
          
          // Method 1: Extract text from PDF streams with Vietnamese support
          const streamPattern = /stream\s*(.*?)\s*endstream/gs;
          const streamMatches = pdfString.match(streamPattern);
          
          if (streamMatches) {
            console.log(`🔍 Found ${streamMatches.length} streams`);
            
            for (const stream of streamMatches) {
              const streamContent = stream.replace(/^stream\s*/, '').replace(/\s*endstream$/, '');
              
              // Try to decode stream content
              try {
                // Look for Vietnamese text patterns in streams
                const vietnameseTextPattern = /[A-Za-zÀ-ỹ\s\d@._-]{3,}/g;
                const vietnameseMatches = streamContent.match(vietnameseTextPattern);
                
                if (vietnameseMatches) {
                  const cleanText = vietnameseMatches
                    .filter(match => match.length > 2)
                    .join(' ')
                    .replace(/\s+/g, ' ')
                    .trim();
                  
                  if (cleanText.length > text.length) {
                    text = cleanText;
                  }
                }
              } catch (error) {
                console.warn('Stream decode error:', error);
              }
            }
          }
          
          // Method 2: Look for text between BT/ET operators with Vietnamese support
          const textObjectPattern = /BT\s+(.*?)\s+ET/gs;
          const textMatches = pdfString.match(textObjectPattern);
          
          if (textMatches) {
            console.log(`🔍 Found ${textMatches.length} text objects`);
            
            const textContent = textMatches
              .map(match => {
                // Extract text from PDF text objects
                const content = match.replace(/^BT\s+/, '').replace(/\s+ET$/, '');
                
                // Look for Vietnamese text in parentheses or after Tj commands
                const textCommands = content.match(/\((.*?)\)|\/[A-Za-z]+\s+(\d+)\s+Tf\s+(.*?)(?=\/|\s|$)/g);
                
                if (textCommands) {
                  return textCommands
                    .map(cmd => {
                      // Extract text from parentheses
                      const parenMatch = cmd.match(/\((.*?)\)/);
                      if (parenMatch) {
                        return this.decodeVietnamescPDFText(parenMatch[1]);
                      }
                      return '';
                    })
                    .filter(t => t.length > 0)
                    .join(' ');
                }
                return '';
              })
              .filter(content => content.length > 0)
              .join(' ')
              .replace(/\s+/g, ' ')
              .trim();
            
            if (textContent.length > text.length) {
              text = textContent;
            }
          }
          
          // Method 3: Direct Vietnamese text extraction with comprehensive patterns
          const directVietnamesePattern = /[\u0041-\u005A\u0061-\u007A\u00C0-\u024F\u1E00-\u1EFF\s\d@._-]{5,}/g;
          const directMatches = pdfString.match(directVietnamesePattern);
          
          if (directMatches) {
            console.log(`🔍 Found ${directMatches.length} direct Vietnamese text matches`);
            
            const directText = directMatches
              .filter(match => {
                // Filter out binary junk and keep meaningful Vietnamese text
                return match.length > 4 && 
                       /[A-Za-zÀ-ỹ]/.test(match) && 
                       !match.includes('\\') &&
                       !match.includes('?') &&
                       !/^\d+$/.test(match.trim());
              })
              .join(' ')
              .replace(/\s+/g, ' ')
              .trim();
            
            if (directText.length > text.length) {
              text = directText;
            }
          }
          
          // Method 4: Fallback - extract all readable characters with Vietnamese support
          if (text.length < 50) {
            console.log('📄 Using fallback extraction method');
            
            const fallbackText = pdfString
              .replace(/[^\u0020-\u007E\u00C0-\u024F\u1E00-\u1EFF]/g, ' ') // Keep ASCII + Vietnamese
              .replace(/\s+/g, ' ')
              .split(' ')
              .filter(word => word.length > 1 && /[A-Za-zÀ-ỹ]/.test(word))
              .join(' ')
              .trim();
            
            if (fallbackText.length > text.length) {
              text = fallbackText;
            }
          }
          
          console.log(`✅ Extracted text length: ${text.length} characters`);
          console.log(`📝 Text preview: ${text.substring(0, 200)}...`);
          
          if (text.length < 20) {
            throw new Error('Could not extract meaningful Vietnamese text from PDF');
          }
          
          resolve(text);
          
        } catch (error) {
          console.error('PDF text extraction failed:', error);
          reject(error);
        }
      };
      
      reader.onerror = () => {
        reject(new Error('Failed to read PDF file'));
      };
      
      reader.readAsArrayBuffer(file);
    });
  }

  /**
   * Decode Vietnamese PDF text with proper character handling
   */
  static decodeVietnamescPDFText(encodedText: string): string {
    try {
      // Handle common PDF text encoding issues for Vietnamese
      let decoded = encodedText
        .replace(/\\(\d{3})/g, (match, octal) => {
          // Convert octal codes to characters
          const charCode = parseInt(octal, 8);
          return String.fromCharCode(charCode);
        })
        .replace(/\\u([0-9A-Fa-f]{4})/g, (match, hex) => {
          // Convert Unicode escape sequences
          const charCode = parseInt(hex, 16);
          return String.fromCharCode(charCode);
        })
        .replace(/\\n/g, ' ')
        .replace(/\\r/g, ' ')
        .replace(/\\t/g, ' ')
        .replace(/\\/g, '\\')
        .replace(/'/g, "'")
        .replace(/"/g, '"');
      
      // Clean up extra spaces
      decoded = decoded.replace(/\s+/g, ' ').trim();
      
      return decoded;
    } catch (error) {
      console.warn('Vietnamese text decode error:', error);
      return encodedText;
    }
  }
  
  /**
   * Enhanced contact extraction
   */
  static extractEnhancedContact(text: string): {
    email: string;
    phone: string;
    address: string;
    linkedin_url: string;
  } {
    // Enhanced email patterns - more conservative to avoid false matches
    const emailPatterns = [
      // Direct email pattern - strict validation
      /\b[a-zA-Z0-9](?:[a-zA-Z0-9._-]*[a-zA-Z0-9])?@[a-zA-Z0-9](?:[a-zA-Z0-9.-]*[a-zA-Z0-9])?\.(?:[a-zA-Z]{2,})\b/g,
      // Labeled email pattern  
      /(?:Email|E-mail|Gmail|Mail|email)[:\s]*([a-zA-Z0-9](?:[a-zA-Z0-9._-]*[a-zA-Z0-9])?@[a-zA-Z0-9](?:[a-zA-Z0-9.-]*[a-zA-Z0-9])?\.(?:[a-zA-Z]{2,}))/gi
    ];
    
    let email = '';
    for (const pattern of emailPatterns) {
      const matches = text.match(pattern);
      if (matches) {
        for (const match of matches) {
          const cleanEmail = match.replace(/^(Email|E-mail|Gmail|Mail|email)[:\s]*/i, '').trim();
          // Validate email format more strictly
          if (cleanEmail.includes('@') && cleanEmail.includes('.') && 
              cleanEmail.length > 5 && cleanEmail.length < 50 &&
              !cleanEmail.includes(' ') && 
              /^[a-zA-Z0-9](?:[a-zA-Z0-9._-]*[a-zA-Z0-9])?@[a-zA-Z0-9](?:[a-zA-Z0-9.-]*[a-zA-Z0-9])?\.(?:[a-zA-Z]{2,})$/.test(cleanEmail)) {
            email = cleanEmail;
            break;
          }
        }
        if (email) break;
      }
    }
    
    // Enhanced phone patterns - more conservative
    const phonePatterns = [
      // Vietnamese phone patterns
      /(?:\+84|84)?[\s\-\.]?0[1-9]\d{8,9}\b/g,
      /0[1-9]\d{8,9}\b/g,
      // Labeled phone pattern
      /(?:Phone|Tel|Mobile|SĐT|Điện thoại|phone)[:\s]*(\+?[0-9][\d\s\-\(\)\.]{7,14})/gi
    ];
    
    let phone = '';
    for (const pattern of phonePatterns) {
      const matches = text.match(pattern);
      if (matches) {
        for (const match of matches) {
          const cleanPhone = match.replace(/^(Phone|Tel|Mobile|SĐT|Điện thoại|phone)[:\s]*/i, '')
                                 .replace(/[^\d+]/g, ''); // Keep only digits and +
          // Validate phone number
          if (cleanPhone.length >= 9 && cleanPhone.length <= 15 && 
              (cleanPhone.startsWith('0') || cleanPhone.startsWith('+84') || cleanPhone.startsWith('84'))) {
            phone = cleanPhone;
            break;
          }
        }
        if (phone) break;
      }
    }
    
    // Enhanced address extraction - more specific
    const addressPatterns = [
      /(?:Address|Địa chỉ|Nơi ở|Chỗ ở)[:\s]*([^,\n]{15,100})/gi,
      /(?:Tỉnh|Thành phố|TP|Quận|Huyện|Phường|Xã)\s+[A-Za-zÀ-ỹ\s,]+/gi
    ];
    
    let address = '';
    for (const pattern of addressPatterns) {
      const match = text.match(pattern);
      if (match && match[0]) {
        address = match[0].replace(/^(Address|Địa chỉ|Nơi ở|Chỗ ở)[:\s]*/i, '').trim();
        if (address.length > 10) break; // Only accept meaningful addresses
      }
    }
    
    // LinkedIn extraction - more conservative
    const linkedinPatterns = [
      /(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/([a-zA-Z0-9\-]+)/gi,
      /(?:LinkedIn|linkedin)[:\s]*([a-zA-Z0-9\-]+)/gi
    ];
    
    let linkedin_url = '';
    for (const pattern of linkedinPatterns) {
      const match = text.match(pattern);
      if (match && match[0]) {
        const linkedinMatch = match[0];
        if (linkedinMatch.includes('linkedin.com')) {
          linkedin_url = linkedinMatch;
        } else {
          const username = linkedinMatch.replace(/^(LinkedIn|linkedin)[:\s]*/i, '').trim();
          if (username.length > 2 && username.length < 50) {
            linkedin_url = `https://linkedin.com/in/${username}`;
          }
        }
        break;
      }
    }
    
    return { email, phone, address, linkedin_url };
  }
  
  /**
   * Enhanced name extraction with multiple strategies for Vietnamese names
   */
  static extractEnhancedName(text: string, fileName: string): string {
    let full_name = '';
    
    // Strategy 1: Look for labeled names first (most reliable)  
    const labeledNamePatterns = [
      /(?:Họ tên|Tên|Name|Full name|Candidate|CANDIDATE|Họ và tên)[:\s]*([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zA-ZÀ-ỹ\s]{3,40})/gi
    ];
    
    for (const pattern of labeledNamePatterns) {
      const matches = text.match(pattern);
      if (matches) {
        for (const match of matches) {
          const cleanMatch = match.replace(/^(Họ tên|Tên|Name|Full name|Candidate|CANDIDATE|Họ và tên)[:\s]*/i, '').trim();
          // Validate Vietnamese name: should have at least 2 words, reasonable length, no numbers/special chars
          if (cleanMatch.length > 3 && cleanMatch.length < 50 && 
              cleanMatch.split(' ').length >= 2 && 
              !/[\d@#$%^&*()_+=\[\]{};':"\\|,.<>?/]/.test(cleanMatch) &&
              cleanMatch.split(' ').every(word => word.length > 0)) {
            full_name = this.formatVietnameseName(cleanMatch);
            break;
          }
        }
        if (full_name) break;
      }
    }
    
    // Strategy 2: Look for Vietnamese name at beginning of document
    if (!full_name) {
      const lines = text.split('\n').slice(0, 5); // Check first 5 lines only
      for (const line of lines) {
        const cleanLine = line.trim();
        // Look for Vietnamese names - broader pattern
        const nameMatch = cleanLine.match(/^([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zA-ZÀ-ỹ]+(?:\s[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zA-ZÀ-ỹ]*){1,4})/);
        if (nameMatch && nameMatch[1]) {
          const candidate = nameMatch[1];
          if (candidate.length > 3 && candidate.length < 50 && 
              candidate.split(' ').length >= 2 &&
              !/[\d@#$%^&*()_+=\[\]{};':"\\|,.<>?/]/.test(candidate)) {
            full_name = this.formatVietnameseName(candidate);
            break;
          }
        }
      }
    }
    
    // Strategy 3: Extract from filename if no name found
    if (!full_name) {
      full_name = this.extractNameFromFilename(fileName);
    }
    
    return full_name || 'Unknown Name';
  }

  /**
   * Format Vietnamese name properly
   */
  static formatVietnameseName(name: string): string {
    return name.split(' ')
      .map(word => {
        if (word.length === 0) return '';
        return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
      })
      .filter(word => word.length > 0)
      .join(' ');
  }

  /**
   * Extract name from filename with Vietnamese support
   */
  static extractNameFromFilename(fileName: string): string {
    return fileName
      .replace(/\.(pdf|PDF)$/, '')
      .replace(/[_-]/g, ' ')
      .replace(/^[0-9]+\.?\s*/, '') // Remove leading numbers
      .replace(/\s+(AC|CV|Resume)$/i, '') // Remove suffixes
      .split(' ')
      .map(word => {
        if (word.length === 0) return '';
        return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
      })
      .filter(word => word.length > 0)
      .join(' ')
      .trim() || 'Unknown Name';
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
   * Process PDF file and extract candidate data (Pure regex - No AI)
   */
  static async processPDFFile(file: File): Promise<ExtractedCVData> {
    try {
      console.log(`🔍 Client-side PDF processing (regex-based): ${file.name}`);
      
      // Extract text from PDF
      const extractedText = await this.extractTextFromPDF(file);
      
      if (!extractedText || extractedText.length < 30) {
        throw new Error('Could not extract meaningful text from PDF');
      }

      console.log(`📄 Text extracted: ${extractedText.length} characters`);
      
      // Use regex extraction only
      const candidateInfo = this.extractCandidateInfo(extractedText, file.name);
      
      console.log(`✅ Regex extraction completed:`, {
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