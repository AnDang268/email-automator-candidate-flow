import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.52.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Max-Age': '86400',
};

interface ParseRequest {
  filePath: string;
}

interface ParsedCandidate {
  full_name: string;
  email: string;
  phone?: string;
  linkedin_url?: string;
  cv_url?: string;
  source?: string;
  gender?: string;
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { filePath }: ParseRequest = await req.json();

    console.log('Processing CV file:', filePath);

    // Download the PDF file from storage
    const { data: fileData, error: downloadError } = await supabase.storage
      .from('candidate-files')
      .download(filePath);

    if (downloadError) {
      console.error('Download error:', downloadError);
      return new Response(
        JSON.stringify({ 
          error: `Failed to download file: ${downloadError.message}`,
          candidates: [],
          extractedText: ''
        }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 400
        }
      );
    }

    // Convert PDF to text
    const arrayBuffer = await fileData.arrayBuffer();
    const extractedText = await extractTextFromPDF(arrayBuffer);

    console.log('Extracted text length:', extractedText.length);

    if (!extractedText || extractedText.length < 10) {
      return new Response(
        JSON.stringify({ 
          error: 'Could not extract meaningful text from PDF',
          candidates: [],
          extractedText: extractedText || ''
        }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 400
        }
      );
    }

    // Parse text for candidate information
    const candidate = await parseTextForCandidateInfo(extractedText, filePath);

    if (!candidate) {
      return new Response(
        JSON.stringify({ 
          error: 'Could not extract candidate information from CV',
          candidates: [],
          extractedText
        }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 400
        }
      );
    }

    // Return successful result
    return new Response(
      JSON.stringify({
        candidates: [candidate],
        extractedText,
        success: true
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200
      }
    );

  } catch (error) {
    console.error('Handler error:', error);
    
    return new Response(
      JSON.stringify({ 
        error: `Processing failed: ${error.message}`,
        candidates: [],
        extractedText: ''
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500
      }
    );
  }
};

async function extractTextFromPDF(arrayBuffer: ArrayBuffer): Promise<string> {
  try {
    // Convert ArrayBuffer to Uint8Array for processing
    const pdfData = new Uint8Array(arrayBuffer);
    
    // Convert to string for text extraction
    const pdfString = String.fromCharCode.apply(null, Array.from(pdfData));
    
    let text = '';
    
    // Look for text objects in PDF (basic extraction)
    const textObjectRegex = /BT\s+([^E]*?)\s+ET/g;
    let match;
    
    while ((match = textObjectRegex.exec(pdfString)) !== null) {
      const textContent = match[1];
      
      if (textContent) {
        // Look for text commands like Tj, TJ, '
        const textCommands = /\(([^)]*)\)\s*(?:Tj|')/g;
        let textMatch;
        
        while ((textMatch = textCommands.exec(textContent)) !== null) {
          let extractedText = textMatch[1];
          
          // Clean up extracted text
          extractedText = extractedText
            .replace(/\\n/g, ' ')
            .replace(/\\r/g, ' ')
            .replace(/\\t/g, ' ')
            .replace(/\\(/g, '(')
            .replace(/\\)/g, ')')
            .replace(/\\\\/g, '\\');
            
          text += extractedText + ' ';
        }
      }
    }
    
    // If no text objects found, try alternative extraction
    if (!text.trim()) {
      // Look for readable text patterns in the PDF
      const readableTextRegex = /[a-zA-Z0-9@._\-\s]{10,}/g;
      const readableMatches = pdfString.match(readableTextRegex);
      
      if (readableMatches) {
        // Filter out PDF structure noise
        text = readableMatches
          .filter(match => {
            // Exclude PDF structural elements
            return !match.includes('obj') && 
                   !match.includes('endobj') && 
                   !match.includes('stream') &&
                   !match.includes('endstream') &&
                   !match.includes('xref') &&
                   match.length > 5;
          })
          .join(' ');
      }
    }
    
    // Clean up extracted text
    text = text
      .replace(/\s+/g, ' ')  // Normalize whitespace
      .replace(/[^\x20-\x7E\n\r]/g, ' ')  // Remove non-printable chars except newlines
      .trim();
    
    console.log(`📄 PDF text extraction result: ${text.length} characters`);
    console.log(`📝 First 200 chars: ${text.substring(0, 200)}`);
    
    return text || 'Unable to extract text from PDF';
    
  } catch (error) {
    console.error('❌ Error extracting text from PDF:', error);
    return 'PDF text extraction failed';
  }
}

async function parseTextForCandidateInfo(text: string, filePath: string): Promise<ParsedCandidate | null> {
  try {
    // Email regex
    const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
    const emails = text.match(emailRegex);
    
    // Phone regex (Vietnam format)
    const phoneRegex = /(?:\+84|0)(?:3[2-9]|5[689]|7[06-9]|8[1-689]|9[0-46-9])[0-9]{7}/g;
    const phones = text.match(phoneRegex);
    
    // LinkedIn URL regex
    const linkedinRegex = /(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[a-zA-Z0-9-]+/g;
    const linkedinUrls = text.match(linkedinRegex);
    
    // Name extraction (basic - look for capitalized words that might be names)
    const nameRegex = /\b[A-Z][a-z]+ [A-Z][a-z]+(?:\s[A-Z][a-z]+)*/g;
    const potentialNames = text.match(nameRegex);
    
    if (!emails || emails.length === 0) {
      console.log('No email found in CV text');
      return null;
    }

    // Use the first email found
    const email = emails[0];
    
    // Try to find the best name match (exclude common words)
    const excludeWords = ['Experience', 'Education', 'Skills', 'Work', 'University', 'Company', 'Address', 'Email', 'Phone'];
    const filteredNames = potentialNames?.filter(name => 
      !excludeWords.some(word => name.includes(word))
    );
    
    const full_name = filteredNames?.[0] || 'Unknown Name';

    const candidate: ParsedCandidate = {
      full_name,
      email,
      phone: phones?.[0] || '',
      linkedin_url: linkedinUrls?.[0] || '',
      cv_url: filePath,
      source: 'cv_upload',
    };

    console.log('Parsed candidate:', candidate);
    return candidate;

  } catch (error) {
    console.error('Error parsing candidate info:', error);
    return null;
  }
}

serve(handler);
