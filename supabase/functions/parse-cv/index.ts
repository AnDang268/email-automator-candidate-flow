import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface ParsedCandidate {
  full_name: string;
  email: string;
  phone: string;
  linkedin_url?: string;
  cv_url: string;
  source: string;
  gender?: string;
}

const handler = async (req: Request): Promise<Response> => {
  console.log("📝 CV Parser function started");

  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { filePath } = await req.json();

    if (!filePath) {
      return new Response(
        JSON.stringify({
          error: "Missing filePath parameter",
          candidates: [],
          extractedText: "",
        }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 400,
        },
      );
    }

    console.log(`Processing CV file: ${filePath}`);

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Download the file from storage
    const { data: fileData, error: downloadError } = await supabase.storage
      .from("candidate-files")
      .download(filePath);

    if (downloadError) {
      console.error("Download error:", downloadError);
      return new Response(
        JSON.stringify({
          error: `Failed to download file: ${downloadError.message}`,
          candidates: [],
          extractedText: "",
        }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 400,
        },
      );
    }

    console.log("File downloaded successfully, size:", fileData.size);

    // Extract text from PDF
    const arrayBuffer = await fileData.arrayBuffer();
    const extractedText = await extractTextFromPDF(arrayBuffer);

    console.log("Extracted text length:", extractedText.length);

    // Parse candidate information
    const candidate = await parseTextForCandidateInfo(extractedText, filePath);

    if (!candidate) {
      return new Response(
        JSON.stringify({
          error: "Could not extract candidate information",
          candidates: [],
          extractedText,
        }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 400,
        },
      );
    }

    // Return successful result
    return new Response(
      JSON.stringify({
        candidates: [candidate],
        extractedText,
        success: true,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      },
    );
  } catch (error) {
    console.error("Handler error:", error);

    return new Response(
      JSON.stringify({
        error: `Processing failed: ${error.message}`,
        candidates: [],
        extractedText: "",
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      },
    );
  }
};

async function extractTextFromPDF(arrayBuffer: ArrayBuffer): Promise<string> {
  try {
    console.log(
      `📄 Starting PDF text extraction, size: ${arrayBuffer.byteLength} bytes`,
    );

    // Convert ArrayBuffer to Uint8Array for processing
    const pdfData = new Uint8Array(arrayBuffer);

    // Convert to string for text extraction (safe approach)
    let pdfString = "";
    const chunkSize = 1024 * 1024; // 1MB chunks to avoid memory issues

    for (let i = 0; i < pdfData.length; i += chunkSize) {
      const chunk = pdfData.slice(i, i + chunkSize);
      const chunkString = Array.from(chunk)
        .map((byte) => String.fromCharCode(byte))
        .join("");
      pdfString += chunkString;
    }

    console.log(`📄 PDF String length: ${pdfString.length} characters`);

    let text = "";

    // Method 1: Look for text objects in PDF (BT...ET blocks)
    try {
      const textObjectRegex = /BT\s+([^E]*?)\s+ET/gs;
      const matches = pdfString.match(textObjectRegex) || [];

      console.log(`📄 Found ${matches.length} text objects`);

      for (const match of matches) {
        const textContent = match;

        // Look for text commands like Tj, TJ, '
        const textCommands = /\(([^)]*)\)\s*(?:Tj|'|TJ)/g;
        let textMatch;

        while ((textMatch = textCommands.exec(textContent)) !== null) {
          let extractedText = textMatch[1];

          if (extractedText && extractedText.length > 0) {
            // Clean up extracted text - fix Unicode escapes safely
            try {
              // Enhanced Unicode handling - convert instead of removing
              extractedText = extractedText
                .replace(/\\n/g, " ")
                .replace(/\\r/g, " ")
                .replace(/\\t/g, " ")
                .replace(/\\040/g, " ") // Octal space
                .replace(/\\\(/g, "(")
                .replace(/\\\)/g, ")")
                .replace(/\\\\/g, "\\")
                // Convert Unicode escape sequences instead of removing them
                .replace(/\\u([0-9a-fA-F]{4})/g, (match, hex) => {
                  try {
                    return String.fromCharCode(parseInt(hex, 16));
                  } catch {
                    return " ";
                  }
                })
                // Convert hex sequences
                .replace(/\\x([0-9a-fA-F]{2})/g, (match, hex) => {
                  try {
                    return String.fromCharCode(parseInt(hex, 16));
                  } catch {
                    return " ";
                  }
                })
                // Remove remaining octal sequences
                .replace(/\\[0-9]{3}/g, " ")
                .trim();

              if (extractedText.length > 1) {
                text += extractedText + " ";
              }
            } catch (escapeError) {
              console.warn(
                "Error processing text escape sequences:",
                escapeError,
              );
              // Skip problematic text
              continue;
            }
          }
        }
      }
    } catch (regexError) {
      console.warn("Error with text object extraction:", regexError);
    }

    // Method 2: If no text objects found, try alternative extraction
    if (!text.trim() || text.length < 50) {
      console.log("📄 Trying alternative text extraction methods");

      try {
        // Look for stream content
        const streamRegex = /stream\s+(.*?)\s+endstream/gs;
        const streamMatches = pdfString.match(streamRegex) || [];

        for (const streamMatch of streamMatches) {
          const streamContent = streamMatch
            .replace(/^stream\s+/, "")
            .replace(/\s+endstream$/, "");

          // Extract readable text from stream
          const readableText =
            streamContent.match(/[a-zA-Z0-9@._\-\s,]{5,}/g) || [];
          text += readableText.join(" ") + " ";
        }
      } catch (streamError) {
        console.warn("Error with stream extraction:", streamError);
      }

      // Method 3: Fallback - extract any readable sequences
      if (!text.trim() || text.length < 50) {
        try {
          const readableTextRegex = /[a-zA-Z0-9@._\-\s,]{10,}/g;
          const readableMatches = pdfString.match(readableTextRegex) || [];
          text += readableMatches.slice(0, 100).join(" "); // Limit to first 100 matches
        } catch (fallbackError) {
          console.warn("Error with fallback extraction:", fallbackError);
        }
      }
    }

    // Clean up extracted text
    text = text
      .replace(/\s+/g, " ") // Normalize whitespace
      .replace(/[\x00-\x1F\x7F-\x9F]/g, " ") // Remove control characters
      .replace(/[^\x20-\x7E\u00A0-\uFFFF]/g, " ") // Keep printable ASCII and Unicode
      .trim();

    // Normalize Unicode characters to prevent serialization issues
    try {
      text = text.normalize('NFC');
    } catch (normError) {
      console.warn("Unicode normalization failed:", normError);
    }

    console.log(`📄 PDF text extraction result: ${text.length} characters`);
    console.log(`📝 First 200 chars: ${text.substring(0, 200)}`);

    // Check if this might be an image-based PDF
    const isImageBased = isImageBasedPDF(text);
    
    if (isImageBased) {
      console.warn("🖼️ Image-based PDF detected - OCR processing recommended");
      const imageBasedNotice = `[IMAGE-BASED PDF DETECTED]

This PDF appears to contain images rather than extractable text. 
For best results with image-based CVs:

1. The client-side OCR processor will automatically attempt text extraction
2. Consider providing a text-based PDF version
3. Manual data entry may be required for some fields

Extracted content: ${text}`;
      
      return imageBasedNotice;
    }

    if (text.length < 10) {
      console.warn(
        "Very little text extracted, PDF might be image-based or corrupted",
      );
      return "Unable to extract sufficient text from PDF - may be image-based";
    }

    return text;
  } catch (error) {
    console.error("❌ Error extracting text from PDF:", error);
    return "PDF text extraction failed";
  }
}

/**
 * Check if PDF appears to be image-based
 */
function isImageBasedPDF(extractedText: string): boolean {
  const cleanText = extractedText.trim();
  
  if (cleanText.length < 50) {
    return true;
  }

  // Check for high ratio of non-text characters
  const nonTextChars = cleanText.match(/[^\w\s@._-]/g) || [];
  const textChars = cleanText.match(/[\w\s]/g) || [];
  const nonTextRatio = nonTextChars.length / (textChars.length + nonTextChars.length);

  if (nonTextRatio > 0.3) {
    return true;
  }

  // Check for meaningful words
  const words = cleanText.split(/\s+/).filter(word => word.length > 2);
  const meaningfulWords = words.filter(word => /^[a-zA-Zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+$/.test(word));
  
  return meaningfulWords.length < 5;
}

async function parseTextForCandidateInfo(
  text: string,
  filePath: string,
): Promise<ParsedCandidate | null> {
  try {
    console.log("🔍 Parsing candidate info from text");

    // Enhanced email regex - more comprehensive
    const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/gi;
    const emails = text.match(emailRegex) || [];

    // Enhanced phone regex (Vietnam format)
    const phoneRegex =
      /(?:\+84|84|0)(?:\s*[-.]?\s*)?(?:3[2-9]|5[689]|7[06-9]|8[1-689]|9[0-46-9])(?:\s*[-.]?\s*)?[0-9]{3}(?:\s*[-.]?\s*)?[0-9]{4}/g;
    const phones = text.match(phoneRegex) || [];

    // LinkedIn URL regex
    const linkedinRegex =
      /(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[a-zA-Z0-9-]+/gi;
    const linkedinUrls = text.match(linkedinRegex) || [];

    // Enhanced name extraction
    const nameRegex = /\b[A-Z][a-z]{2,}(?:\s+[A-Z][a-z]{2,}){1,3}\b/g;
    const potentialNames = text.match(nameRegex) || [];

    console.log("🔍 Extraction results:", {
      emails: emails.length,
      phones: phones.length,
      linkedinUrls: linkedinUrls.length,
      potentialNames: potentialNames.length,
    });

    // Generate fallback email if no email found
    let email = "";
    if (emails.length > 0 && emails[0]) {
      email = emails[0].toLowerCase().trim();
    } else {
      console.log("⚠️ No email found, generating fallback");
      // Generate from filename
      const fileName = filePath.split("/").pop() || filePath;
      const baseName = fileName.replace(/\.[^/.]+$/, ""); // Remove extension
      const cleanName = baseName.replace(/[^a-zA-Z0-9]/g, ".").toLowerCase();
      email = `${cleanName}.${Date.now()}@candidate.local`;
    }

    // Try to find the best name match (exclude common words)
    const excludeWords = [
      "Experience",
      "Education",
      "Skills",
      "Work",
      "Project",
      "Company",
      "Address",
      "Phone",
      "Email",
      "Profile",
      "Summary",
      "Objective",
      "Career",
      "Professional",
      "Personal",
      "Contact",
      "Information",
      "CV",
      "Resume",
      "Curriculum",
      "Vitae",
      "Name",
      "Full",
      "Mr",
      "Ms",
      "Mrs",
    ];

    let fullName = "Unknown Name";

    if (potentialNames.length > 0) {
      // Filter out excluded words and find the best candidate
      const validNames = potentialNames.filter(
        (name) =>
          !excludeWords.some((word) =>
            name.toLowerCase().includes(word.toLowerCase()),
          ) &&
          name.split(" ").length >= 2 && // At least 2 words
          name.split(" ").length <= 4 && // At most 4 words
          name.length >= 6 && // Minimum length
          name.length <= 50, // Maximum length
      );

      if (validNames.length > 0) {
        // Use the first valid name found
        fullName = validNames[0]?.trim() || "Unknown Name";
      } else if (potentialNames.length > 0) {
        // Fallback to first potential name if no valid ones
        fullName = potentialNames[0]?.trim() || "Unknown Name";
      }
    }

    // If still no good name, try to extract from filename
    if (fullName === "Unknown Name") {
      const fileName = filePath.split("/").pop() || filePath;
      const baseName = fileName.replace(/\.[^/.]+$/, ""); // Remove extension
      const nameParts = baseName.split(/[_\-\s]+/).filter(
        (part) =>
          part.length > 1 &&
          !/^\d+$/.test(part) && // Not just numbers
          !/^(cv|resume|curriculum|vitae)$/i.test(part), // Not common CV words
      );

      if (nameParts.length >= 2) {
        fullName = nameParts
          .slice(0, 3) // Take first 3 parts max
          .map(
            (part) =>
              part.charAt(0).toUpperCase() + part.slice(1).toLowerCase(),
          )
          .join(" ");
      }
    }

    // Clean phone number
    let phone = "";
    if (phones.length > 0 && phones[0]) {
      phone = phones[0]
        .replace(/\D/g, "") // Remove non-digits
        .replace(/^84/, "0") // Convert +84 to 0
        .replace(/^840/, "0"); // Convert 840 to 0

      // Ensure it's a valid Vietnamese phone format
      if (phone.length === 10 && phone.startsWith("0")) {
        // Valid format
      } else if (phone.length === 9 && !phone.startsWith("0")) {
        phone = "0" + phone; // Add leading 0
      } else {
        console.log("⚠️ Invalid phone format, clearing");
        phone = "";
      }
    }

    const candidate: ParsedCandidate = {
      full_name: fullName,
      email: email,
      phone: phone,
      linkedin_url: linkedinUrls.length > 0 ? linkedinUrls[0] || undefined : undefined,
      cv_url: filePath,
      source: "CV_UPLOAD",
    };

    console.log("✅ Parsed candidate:", candidate);

    return candidate;
  } catch (error) {
    console.error("❌ Error parsing candidate info:", error);
    return null;
  }
}

serve(handler);
