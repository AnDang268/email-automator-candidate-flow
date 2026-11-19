import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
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

  if (req.method !== "POST") {
    return jsonResponse(
      { error: "Method not allowed", candidates: [], extractedText: "" },
      405,
    );
  }

  const authorization = req.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) {
    return jsonResponse(
      { error: "Unauthorized", candidates: [], extractedText: "" },
      401,
    );
  }

  try {
    const { filePath } = await req.json();

    if (
      typeof filePath !== "string" ||
      !filePath.trim() ||
      filePath.length > 1024 ||
      filePath.includes("..") ||
      filePath.includes("\\") ||
      filePath.startsWith("/")
    ) {
      return jsonResponse(
        { error: "Invalid filePath parameter", candidates: [], extractedText: "" },
        400,
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error("Supabase service configuration is missing");
    }
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const accessToken = authorization.slice("Bearer ".length).trim();
    const { data: authData, error: authError } =
      await supabase.auth.getUser(accessToken);
    if (authError || !authData.user) {
      return jsonResponse(
        { error: "Unauthorized", candidates: [], extractedText: "" },
        401,
      );
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role, role_code, is_active")
      .eq("id", authData.user.id)
      .maybeSingle();
    if (profileError) throw profileError;

    const authorizedRoles = ["admin", "super_admin", "hr_admin", "hr_staff"];
    if (
      !profile ||
      profile.is_active === false ||
      (!authorizedRoles.includes(profile.role) &&
        !authorizedRoles.includes(profile.role_code) &&
        profile.role_code !== "super_admin")
    ) {
      return jsonResponse(
        { error: "Forbidden", candidates: [], extractedText: "" },
        403,
      );
    }

    // Download the file from storage
    const { data: fileData, error: downloadError } = await supabase.storage
      .from("candidate-files")
      .download(filePath);

    if (downloadError) {
      console.error("CV download failed");
      return jsonResponse(
        { error: "Failed to download CV", candidates: [], extractedText: "" },
        400,
      );
    }

    if (fileData.size > 20 * 1024 * 1024) {
      return jsonResponse(
        { error: "CV file exceeds the 20 MB limit", candidates: [], extractedText: "" },
        413,
      );
    }

    // Extract text from PDF
    const arrayBuffer = await fileData.arrayBuffer();
    const extractedText = await extractTextFromPDF(arrayBuffer);

    console.log("Extracted text length:", extractedText.length);

    // Parse candidate information
    const candidate = await parseTextForCandidateInfo(extractedText, filePath);

    if (!candidate) {
      return jsonResponse(
        {
          error: "Could not extract candidate information",
          candidates: [],
          extractedText,
        },
        400,
      );
    }

    // CRITICAL: Additional validation to reject garbage candidates
    if (isGarbageName(candidate.full_name)) {
      console.warn("Rejecting CV with an invalid extracted name");
      return jsonResponse(
        {
          error: `Extracted name appears to be PDF metadata: "${candidate.full_name}". Please use enhanced extraction mode for better results.`,
          candidates: [],
          extractedText,
        },
        400,
      );
    }

    // Return successful result
    return jsonResponse(
      {
        candidates: [candidate],
        extractedText,
        success: true,
      },
      200,
    );
  } catch (error) {
    console.error(
      "CV processing failed:",
      error instanceof Error ? error.message : "Unknown error",
    );
    return jsonResponse(
      { error: "Processing failed", candidates: [], extractedText: "" },
      500,
    );
  }
};

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function extractTextFromPDF(arrayBuffer: ArrayBuffer): Promise<string> {
  try {
    console.log(
      `📄 Starting PDF text extraction, size: ${arrayBuffer.byteLength} bytes`,
    );

    // Convert ArrayBuffer to Uint8Array for processing
    const pdfData = new Uint8Array(arrayBuffer);

    // Enhanced text extraction with multiple encoding approaches
    let extractedText = "";

    // Method 1: UTF-8 with TextDecoder (more robust)
    try {
      const decoder = new TextDecoder("utf-8", { fatal: false });
      const pdfString = decoder.decode(pdfData);
      console.log(`📄 UTF-8 PDF String length: ${pdfString.length} characters`);

      extractedText = await extractTextFromPDFString(pdfString);

      if (extractedText.length > 50) {
        console.log("✅ UTF-8 extraction successful");
      }
    } catch (utf8Error) {
      console.warn("UTF-8 extraction failed:", utf8Error.message);
    }

    // Method 2: Fallback to manual byte-to-string conversion
    if (!extractedText || extractedText.length < 50) {
      console.log("🔄 Trying manual byte conversion...");
      try {
        let pdfString = "";
        const chunkSize = 1024 * 1024; // 1MB chunks to avoid memory issues

        for (let i = 0; i < pdfData.length; i += chunkSize) {
          const chunk = pdfData.slice(i, i + chunkSize);
          const chunkString = Array.from(chunk)
            .map((byte) => String.fromCharCode(byte))
            .join("");
          pdfString += chunkString;
        }

        const manualExtraction = await extractTextFromPDFString(pdfString);
        if (manualExtraction.length > extractedText.length) {
          extractedText = manualExtraction;
          console.log("✅ Manual extraction improved result");
        }
      } catch (manualError) {
        console.warn("Manual extraction failed:", manualError.message);
      }
    }

    // Enhanced text cleaning with Vietnamese support
    extractedText = cleanPDFArtifacts(extractedText);

    // CRITICAL: Enhanced validation to reject garbled PDF metadata
    const textQuality = assessTextQuality(extractedText);
    console.log(`📊 Text quality assessment:`, textQuality);

    // Reject if text is primarily PDF metadata/garbled content
    if (textQuality.isPrimarylyGarbled) {
      console.warn(
        "❌ Text appears to be primarily PDF metadata or garbled content",
      );
      const metadataNotice = `[PDF METADATA DETECTED]

The extracted text appears to contain primarily PDF technical metadata rather than readable content.
This may indicate:
- Font metadata extraction instead of actual text
- Complex PDF structure requiring enhanced processing
- Corrupted encoding or unusual PDF format

For better results, please:
1. Use the client-side enhanced extraction mode
2. Ensure the PDF contains readable text (not just images)
3. Try a different PDF if this persists

Raw extraction sample: ${extractedText.substring(0, 100)}...`;

      return metadataNotice;
    }

    // Final validation and normalization
    if (extractedText.length > 0) {
      // Normalize Unicode characters to prevent serialization issues
      try {
        extractedText = extractedText.normalize("NFC");
      } catch (normError) {
        console.warn("Unicode normalization failed:", normError);
      }
    }

    console.log(
      `📄 PDF text extraction result: ${extractedText.length} characters`,
    );

    // Check if this might be an image-based PDF with more sophisticated detection
    const isImageBased = isImageBasedPDF(extractedText);

    if (isImageBased) {
      console.warn("🖼️ Image-based PDF detected - OCR processing recommended");
      const imageBasedNotice = `[IMAGE-BASED PDF DETECTED]

This PDF appears to contain images rather than extractable text. 
For best results with image-based CVs:

1. The client-side OCR processor will automatically attempt text extraction
2. Consider providing a text-based PDF version
3. Manual data entry may be required for some fields

Extracted content: ${extractedText}`;

      return imageBasedNotice;
    }

    // More lenient threshold for Vietnamese CVs which might have special formatting
    if (extractedText.length < 50) {
      console.warn(
        "❌ Very little text extracted, PDF might be image-based, corrupted, or use unsupported encoding",
      );

      // Don't fail completely - return what we have with a notice
      const warningText = `[LOW TEXT EXTRACTION]

Only ${extractedText.length} characters extracted. This may indicate:
- Image-based PDF requiring OCR
- Corrupted file
- Unsupported text encoding
- Complex PDF structure

Extracted content: ${extractedText}

Consider using OCR processing for better results.`;

      return warningText;
    }

    return extractedText;
  } catch (error) {
    console.error("❌ Error extracting text from PDF:", error);
    return "PDF text extraction failed";
  }
}

/**
 * Enhanced text extraction from PDF string with multiple strategies
 */
async function extractTextFromPDFString(pdfString: string): Promise<string> {
  let text = "";

  // Strategy 1: Extract via string literals
  try {
    const stringLiterals = extractViaStringLiterals(pdfString);
    if (stringLiterals.length > text.length) {
      text = stringLiterals;
      console.log(`✅ String literals extraction: ${text.length} chars`);
    }
  } catch (error) {
    console.warn("String literals extraction failed:", error.message);
  }

  // Strategy 2: Extract via Tj operators
  try {
    const tjOperators = extractViaTjOperators(pdfString);
    if (tjOperators.length > text.length) {
      text = tjOperators;
      console.log(`✅ Tj operators extraction: ${text.length} chars`);
    }
  } catch (error) {
    console.warn("Tj operators extraction failed:", error.message);
  }

  // Strategy 3: Extract via BT operators (enhanced)
  try {
    const btOperators = extractViaBTOperators(pdfString);
    if (btOperators.length > text.length) {
      text = btOperators;
      console.log(`✅ BT operators extraction: ${text.length} chars`);
    }
  } catch (error) {
    console.warn("BT operators extraction failed:", error.message);
  }

  // Strategy 4: Extract via stream content
  try {
    const streamContent = extractViaStreamContent(pdfString);
    if (streamContent.length > text.length) {
      text = streamContent;
      console.log(`✅ Stream content extraction: ${text.length} chars`);
    }
  } catch (error) {
    console.warn("Stream content extraction failed:", error.message);
  }

  // Strategy 5: Fallback pattern extraction
  if (!text || text.length < 50) {
    try {
      const fallbackText = extractViaFallbackPattern(pdfString);
      if (fallbackText.length > text.length) {
        text = fallbackText;
        console.log(`✅ Fallback extraction: ${text.length} chars`);
      }
    } catch (error) {
      console.warn("Fallback extraction failed:", error.message);
    }
  }

  return text;
}

/**
 * Extract text via string literals in parentheses
 */
function extractViaStringLiterals(pdfString: string): string {
  const stringMatches = pdfString.match(/\(([^)]+)\)/g) || [];
  return stringMatches
    .map((match) => {
      const content = match.slice(1, -1);
      return decodeVietnamesePDFText(content);
    })
    .join(" ")
    .trim();
}

/**
 * Extract text via Tj operators
 */
function extractViaTjOperators(pdfString: string): string {
  const tjMatches = pdfString.match(/\[\(([^)]+)\)\] TJ/g) || [];
  return tjMatches
    .map((match) => {
      const content = match.match(/\(([^)]+)\)/)?.[1] || "";
      return decodeVietnamesePDFText(content);
    })
    .join(" ")
    .trim();
}

/**
 * Enhanced BT operators extraction with proper text command handling
 */
function extractViaBTOperators(pdfString: string): string {
  const btMatches = pdfString.match(/BT\s+([^E]*?)\s+ET/gs) || [];

  let extractedText = "";

  for (const match of btMatches) {
    const textContent = match;

    // Look for text commands like Tj, TJ, '
    const textCommands = /\(([^)]*)\)\s*(?:Tj|'|TJ)/g;
    let textMatch;

    while ((textMatch = textCommands.exec(textContent)) !== null) {
      const content = textMatch[1];

      if (content && content.length > 0) {
        try {
          const decodedContent = decodeVietnamesePDFText(content);
          if (decodedContent.length > 1) {
            extractedText += decodedContent + " ";
          }
        } catch (decodeError) {
          console.warn("Error decoding text content:", decodeError);
          continue;
        }
      }
    }
  }

  return extractedText.trim();
}

/**
 * Extract text via stream content
 */
function extractViaStreamContent(pdfString: string): string {
  const streamMatches = pdfString.match(/stream\s+(.*?)\s+endstream/gs) || [];
  return streamMatches
    .map((match) => {
      const content = match
        .replace(/^stream\s+/, "")
        .replace(/\s+endstream$/, "");
      const strings = content.match(/\(([^)]+)\)/g) || [];
      return strings
        .map((s) => decodeVietnamesePDFText(s.slice(1, -1)))
        .join(" ");
    })
    .join(" ")
    .trim();
}

/**
 * Fallback pattern extraction for readable text
 */
function extractViaFallbackPattern(pdfString: string): string {
  // Extract any readable text patterns with Vietnamese support
  const patterns = [
    /(?:\d+\.?\d*\s+){2,}(\w+(?:\s+\w+)*)/g,
    /([A-Za-z\u00C0-\u024F\u1E00-\u1EFF\u1EA0-\u1EF9]{2,}(?:\s+[A-Za-z\u00C0-\u024F\u1E00-\u1EFF\u1EA0-\u1EF9]{2,})*)/g,
  ];

  let text = "";
  patterns.forEach((pattern) => {
    const matches = pdfString.match(pattern) || [];
    text += matches.slice(0, 100).join(" ") + " "; // Limit to first 100 matches
  });

  return text.trim();
}

/**
 * Decode Vietnamese PDF text with proper character handling
 */
function decodeVietnamesePDFText(encodedText: string): string {
  try {
    // Handle common PDF text encoding issues for Vietnamese
    let decoded = encodedText
      .replace(/\\(\d{3})/g, (match, octal) => {
        // Convert octal codes to characters
        try {
          const charCode = parseInt(octal, 8);
          return String.fromCharCode(charCode);
        } catch {
          return " ";
        }
      })
      .replace(/\\u([0-9A-Fa-f]{4})/g, (match, hex) => {
        // Convert Unicode escape sequences
        try {
          const charCode = parseInt(hex, 16);
          return String.fromCharCode(charCode);
        } catch {
          return " ";
        }
      })
      .replace(/\\x([0-9A-Fa-f]{2})/g, (match, hex) => {
        // Convert hex escape sequences
        try {
          const charCode = parseInt(hex, 16);
          return String.fromCharCode(charCode);
        } catch {
          return " ";
        }
      })
      .replace(/\\n/g, " ")
      .replace(/\\r/g, " ")
      .replace(/\\t/g, " ")
      .replace(/\\040/g, " ") // Octal space
      .replace(/\\\(/g, "(")
      .replace(/\\\)/g, ")")
      .replace(/\\\\/g, "\\")
      .replace(/\\'/g, "'")
      .replace(/\\"/g, '"');

    // Clean up extra spaces and normalize Unicode
    decoded = decoded.replace(/\s+/g, " ").trim();

    // Normalize Unicode to prevent JSON serialization issues
    try {
      decoded = decoded.normalize("NFC");
    } catch (normError) {
      console.warn("Unicode normalization failed:", normError);
    }

    return decoded;
  } catch (error) {
    console.warn("Text decoding failed:", error);
    return encodedText.replace(/[^\u0020-\u007E\u00A0-\uFFFF]/g, " ").trim();
  }
}

/**
 * Clean PDF artifacts and garbage characters with Vietnamese support
 */
function cleanPDFArtifacts(text: string): string {
  try {
    // Remove common PDF artifacts and binary data
    const cleaned = text
      // Remove excessive Unicode symbols and decorative characters
      .replace(/[\u2190-\u21FF\u2600-\u26FF\u2700-\u27BF]/g, " ")
      // Remove font-related metadata patterns
      .replace(
        /\b(?:arial|times|calibri|courier|helvetica|verdana|tahoma)[\w\s]*(?:bold|italic|regular|normal|flags?)\b/gi,
        " ",
      )
      // Remove PDF technical strings
      .replace(
        /\b(?:PDF|%%EOF|stream|endstream|obj|endobj|xref|trailer|startxref|Type|Catalog|Pages|Font|Encoding)\b/gi,
        " ",
      )
      // Remove excessive symbols and repeated characters
      .replace(/[^\w\s\u00C0-\u017F\u1EA0-\u1EF9@._-]{3,}/g, " ")
      // Remove sequences of repeated characters
      .replace(/(.)\1{3,}/g, " ")
      // Clean up multiple spaces
      .replace(/\s+/g, " ")
      // Remove control characters but keep Vietnamese characters (using character codes)
      // eslint-disable-next-line no-control-regex
      .replace(new RegExp("[\\u0000-\\u001f\\u007f-\\u009f]", "gu"), " ")
      .trim();

    console.log(`🧹 Cleaned text: ${text.length} → ${cleaned.length} chars`);
    return cleaned;
  } catch (error) {
    console.warn("Text cleaning failed:", error);
    return text.replace(/\s+/g, " ").trim();
  }
}

async function parseTextForCandidateInfo(
  text: string,
  filePath: string,
): Promise<ParsedCandidate | null> {
  try {
    console.log("🔍 Parsing candidate info from text");

    // Clean text from PDF artifacts first
    const cleanedText = cleanPDFArtifacts(text);
    console.log(`🧹 After cleaning: ${cleanedText.length} chars`);

    // Enhanced email extraction with strict validation
    const emailRegex =
      /\b[a-zA-Z0-9](?:[a-zA-Z0-9._-]*[a-zA-Z0-9])?@[a-zA-Z0-9](?:[a-zA-Z0-9.-]*[a-zA-Z0-9])?\.(?:[a-zA-Z]{2,})\b/gi;
    const emails = cleanedText.match(emailRegex) || [];

    // Enhanced phone regex for both Vietnamese and international formats
    const phoneRegex =
      /(?:\+?84[\s\-.]?)?0?[1-9]\d[\s\-.]{0,2}\d{2}[\s\-.]{0,2}\d{3}[\s\-.]{0,2}\d{3}|(?:\+?1[\s\-.]?)?[2-9]\d{2}[\s\-.]{0,2}\d{3}[\s\-.]{0,2}\d{4}/g;
    const phones = cleanedText.match(phoneRegex) || [];

    // LinkedIn URL regex
    const linkedinRegex =
      /(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[a-zA-Z0-9-]+/gi;
    const linkedinUrls = cleanedText.match(linkedinRegex) || [];

    // Enhanced Vietnamese name extraction with strict validation
    let fullName = extractVietnameseNameStrict(cleanedText);

    console.log("🔍 Extraction results:", {
      emails: emails.length,
      phones: phones.length,
      linkedinUrls: linkedinUrls.length,
    });

    // Validate and clean email
    let email = "";
    if (emails.length > 0) {
      for (const foundEmail of emails) {
        if (isValidEmail(foundEmail)) {
          email = foundEmail.toLowerCase().trim();
          break;
        }
      }
    }

    // Generate fallback email if no valid email found
    if (!email) {
      console.log("⚠️ No email found, generating fallback");
      const fileName = filePath.split("/").pop() || filePath;
      const baseName = fileName.replace(/\.[^/.]+$/, ""); // Remove extension
      const cleanName = baseName.replace(/[^a-zA-Z0-9]/g, ".").toLowerCase();
      email = `${cleanName}.${Date.now()}@candidate.local`;
    }

    // Validate and clean phone number
    let phone = "";
    if (phones.length > 0) {
      for (const foundPhone of phones) {
        const cleanPhone = foundPhone.replace(/[^\d+]/g, "");
        if (isValidPhone(cleanPhone)) {
          // Format phone number appropriately
          if (cleanPhone.startsWith("+84") || cleanPhone.startsWith("84")) {
            phone = cleanPhone.replace(/^(\+?84)/, "0"); // Convert +84/84 to 0
          } else if (cleanPhone.startsWith("0")) {
            phone = cleanPhone; // Keep Vietnamese format
          } else {
            phone = cleanPhone; // Keep international format as-is
          }
          break;
        }
      }
    }

    // If still no good name, try to extract from filename as LAST RESORT
    if (!fullName || fullName === "Unknown Name") {
      console.warn(
        "⚠️ No name found in PDF content, trying filename extraction as fallback",
      );
      const filenameExtracted = extractNameFromFilename(filePath);
      if (filenameExtracted !== "Unknown Name") {
        fullName = filenameExtracted;
        console.log("Using filename-based name");
      }
    }

    // Final validation - ensure we have a reasonable name
    if (!fullName || isGarbageName(fullName)) {
      // Last resort: if we have email, try to extract name from email
      if (email && email !== "" && !email.includes("@candidate.local")) {
        const emailUsername = email.split("@")[0];
        const emailBasedName = emailUsername
          .replace(/[._-]/g, " ")
          .split(" ")
          .map(
            (word) =>
              word.charAt(0).toUpperCase() + word.slice(1).toLowerCase(),
          )
          .join(" ");

        if (
          emailBasedName.length > 2 &&
          emailBasedName.split(" ").length >= 2
        ) {
          fullName = emailBasedName;
          console.log("Using email-based name");
        } else {
          fullName = "Unknown Name";
          console.warn(
            "⚠️ Could not extract valid name from any source, using fallback",
          );
        }
      } else {
        fullName = "Unknown Name";
        console.warn("⚠️ Could not extract valid name, using fallback");
      }
    }

    const candidate: ParsedCandidate = {
      full_name: fullName,
      email: email,
      phone: phone,
      linkedin_url:
        linkedinUrls.length > 0 ? linkedinUrls[0] || undefined : undefined,
      cv_url: filePath,
      source: "cv_upload", // Using known valid source for Supabase function
    };

    return candidate;
  } catch (error) {
    console.error(
      "Candidate parsing failed:",
      error instanceof Error ? error.name : "Unknown error",
    );
    return null;
  }
}

/**
 * Extract Vietnamese and English names with enhanced validation
 */
function extractVietnameseNameStrict(text: string): string {
  // Strategy 1: Look for labeled names (both Vietnamese and English)
  const labelPatterns = [
    // Vietnamese patterns
    /(?:Họ\s+tên|Tên|Họ\s+và\s+tên)[:\s]*([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zA-Zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ\s]{5,40})/gi,
    // English patterns
    /(?:Full\s+name|Name|Candidate|CANDIDATE)[:\s]*([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+){1,4})/gi,
    // Generic patterns for both languages
    /^([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][A-Za-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][A-Za-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+)+)$/gm,
  ];

  for (const pattern of labelPatterns) {
    const matches = text.match(pattern);
    if (matches) {
      for (const match of matches) {
        const cleanMatch = match
          .replace(
            /^(Họ\s+tên|Tên|Full\s+name|Name|Candidate|CANDIDATE|Họ\s+và\s+tên)[:\s]*/i,
            "",
          )
          .trim();

        if (isStrictVietnameseName(cleanMatch)) {
          return formatVietnameseName(cleanMatch);
        }
      }
    }
  }

  // Strategy 2: Look at document start (first 5 lines only)
  const lines = text.split("\n").slice(0, 5);
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.length < 6 || trimmed.length > 50) continue;

    // Enhanced pattern for both Vietnamese and English names
    const nameMatch = trimmed.match(
      /^([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][A-Za-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ\s]{5,40})$/,
    );
    if (nameMatch && isStrictName(nameMatch[1])) {
      return formatVietnameseName(nameMatch[1]);
    }
  }

  console.log("❌ No valid Vietnamese name found in text");
  return "";
}

/**
 * Enhanced name validation for both Vietnamese and English names
 */
function isStrictName(name: string): boolean {
  const trimmed = name.trim();

  if (!trimmed || trimmed.length < 4 || trimmed.length > 50) {
    return false;
  }

  const words = trimmed.split(/\s+/);

  // Must have at least 2 words (names typically have family + given names)
  if (words.length < 2 || words.length > 6) {
    return false;
  }

  // Check if it's garbage/technical term
  if (isGarbageName(trimmed)) {
    return false;
  }

  // Enhanced validation for both Vietnamese and English names
  const vietnameseTest =
    /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(
      trimmed,
    );
  const englishTest = /^[A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)+$/.test(trimmed);
  const mixedTest =
    /^[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][A-Za-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ\s]+$/.test(
      trimmed,
    );

  return vietnameseTest || englishTest || mixedTest;
}

/**
 * Legacy function name kept for compatibility
 */
function isStrictVietnameseName(name: string): boolean {
  return isStrictName(name);
}

/**
 * Check if a name is garbage/PDF metadata
 */
function isGarbageName(name: string): boolean {
  if (!name || name.length < 2) return true;

  const trimmed = name.trim();

  // Check for obvious PDF metadata patterns
  const garbagePatterns = [
    /^[a-zA-Z0-9]{2,6}$/, // Short alphanumeric like "miMGy", "xAqD"
    /^(Arial|Times|Calibri|Helvetica|bold|italic|MT|SCBO|flags?).*$/i, // Font names
    /^(PDF|stream|obj|Type|Font|Encoding).*$/i, // PDF technical terms
    /^\d+$/, // Pure numbers
    /^[^a-zA-Z\u00C0-\u024F\u1E00-\u1EFF\u1EA0-\u1EF9]*$/, // No letters
    /^.{1,2}$/, // Too short
    /^.{50,}$/, // Too long
  ];

  for (const pattern of garbagePatterns) {
    if (pattern.test(trimmed)) {
      console.warn("Detected a garbage candidate-name pattern");
      return true;
    }
  }

  // Check for mixed-case alphanumeric garbage like "TINj4"
  const words = trimmed.split(/\s+/);
  if (words.length === 1) {
    const word = words[0];
    const hasUpperCase = /[A-Z]/.test(word);
    const hasLowerCase = /[a-z]/.test(word);
    const hasNumbers = /\d/.test(word);

    if (hasUpperCase && hasLowerCase && hasNumbers && word.length <= 8) {
      console.warn("Detected an alphanumeric garbage candidate-name pattern");
      return true;
    }
  }

  return false;
}

/**
 * Format Vietnamese name properly
 */
function formatVietnameseName(name: string): string {
  return name
    .split(" ")
    .map((word) => {
      if (word.length === 0) return "";
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .filter((word) => word.length > 0)
    .join(" ");
}

/**
 * Extract name from filename with Vietnamese support
 */
function extractNameFromFilename(filePath: string): string {
  const fileName = filePath.split("/").pop() || filePath;
  const baseName = fileName.replace(/\.[^/.]+$/, ""); // Remove extension
  const nameParts = baseName.split(/[_\-\s]+/).filter(
    (part) =>
      part.length > 1 &&
      !/^\d+$/.test(part) && // Not just numbers
      !/^(cv|resume|curriculum|vitae)$/i.test(part), // Not common CV words
  );

  if (nameParts.length >= 2) {
    const candidateName = nameParts
      .slice(0, 3) // Take first 3 parts max
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
      .join(" ");

    if (isStrictVietnameseName(candidateName)) {
      return candidateName;
    }
  }

  return "Unknown Name";
}

/**
 * Validate email format strictly
 */
function isValidEmail(email: string): boolean {
  const trimmed = email.trim().toLowerCase();

  if (!trimmed || trimmed.length < 5 || trimmed.length > 100) {
    return false;
  }

  // Must contain @ and .
  if (!trimmed.includes("@") || !trimmed.includes(".")) {
    return false;
  }

  // No spaces allowed
  if (trimmed.includes(" ")) {
    return false;
  }

  // Basic format validation
  const emailPattern =
    /^[a-zA-Z0-9](?:[a-zA-Z0-9._-]*[a-zA-Z0-9])?@[a-zA-Z0-9](?:[a-zA-Z0-9.-]*[a-zA-Z0-9])?\.(?:[a-zA-Z]{2,})$/;
  return emailPattern.test(trimmed);
}

/**
 * Validate phone number for both Vietnamese and international formats
 */
function isValidPhone(phone: string): boolean {
  const cleaned = phone.replace(/[^\d+]/g, "");

  if (!cleaned || cleaned.length < 8 || cleaned.length > 15) {
    return false;
  }

  // Vietnamese phone patterns
  const vietnamesePatterns = [
    /^0[1-9]\d{8,9}$/, // 0xxxxxxxxx format
    /^\+84[1-9]\d{8,9}$/, // +84xxxxxxxxx format
    /^84[1-9]\d{8,9}$/, // 84xxxxxxxxx format
  ];

  // International phone patterns
  const internationalPatterns = [
    /^\+1[0-9]{10}$/, // US/Canada: +1xxxxxxxxxx
    /^1[0-9]{10}$/, // US/Canada: 1xxxxxxxxxx
    /^\+[1-9]\d{7,14}$/, // General international: +countrycode + 7-14 digits
    /^[1-9]\d{7,12}$/, // General format: 8-13 digits
  ];

  // Test Vietnamese patterns first
  for (const pattern of vietnamesePatterns) {
    if (pattern.test(cleaned)) {
      return true;
    }
  }

  // Test international patterns
  for (const pattern of internationalPatterns) {
    if (pattern.test(cleaned)) {
      return true;
    }
  }

  return false;
}

/**
 * Legacy function name kept for compatibility
 */
function isValidVietnamesePhone(phone: string): boolean {
  return isValidPhone(phone);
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
  const nonTextRatio =
    nonTextChars.length / (textChars.length + nonTextChars.length);

  if (nonTextRatio > 0.3) {
    return true;
  }

  // Check for meaningful words
  const words = cleanText.split(/\s+/).filter((word) => word.length > 2);
  const meaningfulWords = words.filter((word) =>
    /^[a-zA-Zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+$/.test(
      word,
    ),
  );

  return meaningfulWords.length < 5;
}

/**
 * Assess text quality to detect PDF metadata/garbled content
 */
function assessTextQuality(text: string): {
  isPrimarylyGarbled: boolean;
  confidence: number;
  garbageRatio: number;
  hasValidWords: boolean;
} {
  if (!text || text.length < 10) {
    return {
      isPrimarylyGarbled: true,
      confidence: 0,
      garbageRatio: 1,
      hasValidWords: false,
    };
  }

  const words = text.trim().split(/\s+/);
  let garbageWordCount = 0;
  let validWordCount = 0;

  for (const word of words) {
    if (word.length < 1) continue;

    // Check for garbled patterns like "miMGy", "xAqD", "TINj4"
    const isGarbage =
      // Mixed case alphanumeric garbage
      (/^[a-zA-Z0-9]{2,}$/.test(word) &&
        /[A-Z]/.test(word) &&
        /[a-z]/.test(word) &&
        word.length >= 3 &&
        word.length <= 10) ||
      // Font metadata patterns
      /^(Arial|Times|Calibri|Helvetica|bold|italic|MT|SCBO|flags?)\w*$/i.test(
        word,
      ) ||
      // PDF technical terms
      /^(PDF|stream|endstream|obj|endobj|Type|Catalog|Pages|Font|Encoding|%%EOF)$/i.test(
        word,
      ) ||
      // Excessive numbers or symbols
      (/^\d+$/.test(word) && word.length > 6) ||
      // Pure symbol sequences
      (/^[^\w\s]+$/.test(word) && word.length > 2);

    if (isGarbage) {
      garbageWordCount++;
    } else if (
      // Valid Vietnamese or English words
      /^[a-zA-Z\u00C0-\u024F\u1E00-\u1EFF\u1EA0-\u1EF9]{2,}$/.test(word) ||
      // Valid numbers (dates, phones)
      (/^\d{1,4}$/.test(word) && word.length <= 4) ||
      // Email-like patterns
      /@/.test(word)
    ) {
      validWordCount++;
    }
  }

  const garbageRatio = words.length > 0 ? garbageWordCount / words.length : 1;
  const hasValidWords = validWordCount > 0;

  // Consider text garbled if >40% garbage words or no valid words
  const isPrimarylyGarbled =
    garbageRatio > 0.4 || (!hasValidWords && words.length > 5);

  // Calculate confidence (inverse of garbage ratio)
  const confidence = Math.max(0, 1 - garbageRatio);

  console.log(
    `📊 Text quality: ${words.length} words, ${garbageWordCount} garbage, ${validWordCount} valid`,
  );

  return {
    isPrimarylyGarbled,
    confidence,
    garbageRatio,
    hasValidWords,
  };
}

serve(handler);
