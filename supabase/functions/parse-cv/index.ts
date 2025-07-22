import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.52.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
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
      throw new Error(`Failed to download file: ${downloadError.message}`);
    }

    // Convert PDF to text (simplified extraction)
    // In a real implementation, you might use a PDF parsing library
    const arrayBuffer = await fileData.arrayBuffer();
    const text = await extractTextFromPDF(arrayBuffer);

    // Parse candidate information from extracted text
    const candidate = await parseTextForCandidateInfo(text, filePath);

    return new Response(
      JSON.stringify({ 
        success: true, 
        candidates: candidate ? [candidate] : [],
        extractedText: text.substring(0, 500) // First 500 chars for debugging
      }),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          ...corsHeaders,
        },
      }
    );

  } catch (error: any) {
    console.error('Error parsing CV:', error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message,
        candidates: []
      }),
      {
        status: 500,
        headers: { 
          'Content-Type': 'application/json',
          ...corsHeaders 
        },
      }
    );
  }
};

async function extractTextFromPDF(arrayBuffer: ArrayBuffer): Promise<string> {
  // This is a simplified PDF text extraction
  // In production, you'd use a proper PDF parsing library like pdf-parse
  // For now, we'll return a placeholder that simulates extracted text
  
  try {
    // Convert ArrayBuffer to Uint8Array
    const uint8Array = new Uint8Array(arrayBuffer);
    
    // Simple text extraction (this is very basic and won't work for all PDFs)
    const decoder = new TextDecoder('utf-8');
    let text = decoder.decode(uint8Array);
    
    // Remove binary content and keep only readable text
    text = text.replace(/[^\x20-\x7E\n\r]/g, ' ');
    text = text.replace(/\s+/g, ' ');
    
    return text;
  } catch (error) {
    console.error('Error extracting text from PDF:', error);
    // Return empty string if extraction fails
    return '';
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
    
    // Name extraction (this is very basic - in production you'd use NLP)
    // Look for capitalized words that might be names
    const nameRegex = /\b[A-Z][a-z]+ [A-Z][a-z]+(?:\s[A-Z][a-z]+)*/g;
    const potentialNames = text.match(nameRegex);
    
    if (!emails || emails.length === 0) {
      console.log('No email found in CV text');
      return null;
    }

    // Use the first email found
    const email = emails[0];
    
    // Try to find the best name match (exclude common words)
    const excludeWords = ['Experience', 'Education', 'Skills', 'Work', 'University', 'Company'];
    const filteredNames = potentialNames?.filter(name => 
      !excludeWords.some(word => name.includes(word))
    );
    
    const full_name = filteredNames?.[0] || 'Unknown Name';

    const candidate: ParsedCandidate = {
      full_name,
      email,
      phone: phones?.[0] || '',
      linkedin_url: linkedinUrls?.[0] || '',
      cv_url: `https://gfsokdunlgahmjdarwaf.supabase.co/storage/v1/object/public/candidate-files/${filePath}`,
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
