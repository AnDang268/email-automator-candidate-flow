/**
 * Enhanced PDF Text Extraction Service
 *
 * This service provides robust PDF text extraction for both Vietnamese and English CVs.
 * It handles complex PDF encoding, filters out metadata, and extracts clean readable text.
 */

import LanguageDetectionService from "./languageDetectionService";
import { Buffer } from "buffer";
// PDFParseExtractor removed - not compatible with browser environment

export interface PDFExtractionResult {
  text: string;
  confidence: number;
  method: string;
  metadata: {
    totalCharacters: number;
    vietnameseCharacters: number;
    cleanedCharacters: number;
    extractionMethods: string[];
  };
}

export class EnhancedPDFTextExtractor {
  /**
   * Main extraction method that tries multiple approaches to get clean text
   */
  static async extractCleanText(file: File): Promise<PDFExtractionResult> {
    console.log(`🚀 Enhanced PDF text extraction starting for: ${file.name}`);

    const arrayBuffer = await file.arrayBuffer();
    const uint8Array = new Uint8Array(arrayBuffer);

    // Try multiple extraction methods in order of reliability
    // Priority: unpdf (browser-compatible) → manual parsing → string literals → unicode mapping
    const extractionMethods = [
      () => this.extractViaUnpdf(file), // NEW: Browser-compatible PDF parser
      // () => this.extractViaPDFParse(file), // DISABLED: Browser compatibility issues
      () => this.extractViaTextObjects(uint8Array),
      () => this.extractViaContentStreams(uint8Array),
      () => this.extractViaStringLiterals(uint8Array),
      // () => this.extractViaPDFJS(file), // DISABLED: pdfjs-dist import issues
      () => this.extractViaUnicodeMapping(uint8Array),
      () => this.extractViaFallbackPattern(uint8Array),
    ];

    let bestResult: PDFExtractionResult | null = null;

    for (const [index, method] of extractionMethods.entries()) {
      try {
        console.log(`🔍 Trying extraction method ${index + 1}...`);
        const result = await method();

        if (result) {
          const isQualityGood = this.isTextQualityGood(result.text);
          console.log(
            `📊 Method ${index + 1} results: quality=${isQualityGood}, confidence=${result.confidence.toFixed(2)}, length=${result.text.length}`,
          );

          if (isQualityGood) {
            console.log(`✅ Method ${index + 1} produced good quality text`);
            console.log(`📝 Sample: "${result.text.substring(0, 100)}..."`);

            // Calculate alpha ratio to detect template/garbage text
            const alphaRatio =
              (result.text.match(/[a-zA-ZÀ-ỹĐđ]/g) || []).length /
              result.text.length;
            console.log(`🔤 Alpha ratio: ${alphaRatio.toFixed(2)}`);

            // Check for template keywords that indicate garbage text
            const templateKeywords = [
              "Resume",
              "Professional",
              "College",
              "Template",
              "Elegant",
              "Modern",
              "Creative",
              "Download",
            ];
            const templateKeywordCount = templateKeywords.filter((k) =>
              result.text.includes(k),
            ).length;
            const hasMultipleTemplateKeywords = templateKeywordCount >= 3;

            if (hasMultipleTemplateKeywords) {
              console.log(
                `⚠️ Method ${index + 1} contains ${templateKeywordCount} template keywords, likely garbage - REJECTING`,
              );
              continue; // Skip this method entirely
            }

            // Calculate weighted score: HEAVILY favor substantial content
            // For large content differences (like 47K vs 41 chars), content length is king
            const lengthScore =
              Math.log10(Math.max(result.text.length, 1)) / 10; // Logarithmic length score
            const massiveContentBonus = result.text.length > 10000 ? 5.0 : 0; // Huge bonus for substantial content
            const substantialContentBonus = result.text.length > 1000 ? 2.0 : 0; // Good bonus for decent content

            // Penalize low alpha ratio (template/garbage text)
            const alphaRatioPenalty = alphaRatio < 0.7 ? -3.0 : 0; // Heavy penalty for template text

            // Bonus for Vietnamese name/content detection (indicates real CV vs template)
            const vietnameseNamePattern =
              /[ÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ]{2,}/i;
            const vietnamesePhonePattern = /(0|\+84)[1-9][0-9]{8,9}/;
            const vietnameseEmailPattern =
              /@(gmail|yahoo|outlook|hotmail)\.com/;
            const hasVietnameseName = vietnameseNamePattern.test(
              result.text.substring(0, 500),
            ); // Check first 500 chars
            const hasVietnamesePhone = vietnamesePhonePattern.test(
              result.text.substring(0, 500),
            );
            const hasVietnameseEmail = vietnameseEmailPattern.test(
              result.text.substring(0, 500),
            );
            const vietnameseContentBonus =
              (hasVietnameseName ? 1.0 : 0) +
              (hasVietnamesePhone ? 0.5 : 0) +
              (hasVietnameseEmail ? 0.5 : 0);

            const weightedScore =
              result.confidence +
              lengthScore +
              massiveContentBonus +
              substantialContentBonus +
              alphaRatioPenalty +
              vietnameseContentBonus;

            const currentBestScore = bestResult
              ? (() => {
                  const bestAlphaRatio =
                    (bestResult.text.match(/[a-zA-ZÀ-ỹĐđ]/g) || []).length /
                    bestResult.text.length;
                  const bestAlphaRatioPenalty = bestAlphaRatio < 0.7 ? -3.0 : 0;
                  const bestVietnameseNamePattern =
                    /[ÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ]{2,}/i;
                  const bestVietnamesePhonePattern = /(0|\+84)[1-9][0-9]{8,9}/;
                  const bestVietnameseEmailPattern =
                    /@(gmail|yahoo|outlook|hotmail)\.com/;
                  const bestHasVietnameseName = bestVietnameseNamePattern.test(
                    bestResult.text.substring(0, 500),
                  );
                  const bestHasVietnamesePhone =
                    bestVietnamesePhonePattern.test(
                      bestResult.text.substring(0, 500),
                    );
                  const bestHasVietnameseEmail =
                    bestVietnameseEmailPattern.test(
                      bestResult.text.substring(0, 500),
                    );
                  const bestVietnameseContentBonus =
                    (bestHasVietnameseName ? 1.0 : 0) +
                    (bestHasVietnamesePhone ? 0.5 : 0) +
                    (bestHasVietnameseEmail ? 0.5 : 0);
                  return (
                    bestResult.confidence +
                    Math.log10(Math.max(bestResult.text.length, 1)) / 10 +
                    (bestResult.text.length > 10000 ? 5.0 : 0) +
                    (bestResult.text.length > 1000 ? 2.0 : 0) +
                    bestAlphaRatioPenalty +
                    bestVietnameseContentBonus
                  );
                })()
              : 0;

            console.log(
              `⚖️ Scoring: Method ${index + 1} weighted=${weightedScore.toFixed(2)} (penalty=${alphaRatioPenalty}, VN bonus=${vietnameseContentBonus.toFixed(1)}) vs current best=${currentBestScore.toFixed(2)}`,
            );

            if (!bestResult || weightedScore > currentBestScore) {
              console.log(
                `🎯 New best result: Method ${index + 1} (confidence: ${result.confidence.toFixed(2)}, length: ${result.text.length}, weighted: ${weightedScore.toFixed(2)})`,
              );
              bestResult = result;
            }

            // Only break early for extremely high confidence AND good quality text
            if (
              result.confidence > 0.95 &&
              result.text.length > 1000 &&
              alphaRatio > 0.7 &&
              !hasMultipleTemplateKeywords
            ) {
              console.log(
                `🎯 Extremely high confidence result found (${result.confidence}) with good alpha ratio (${alphaRatio.toFixed(2)}), using it`,
              );
              break;
            }
          } else {
            console.log(
              `❌ Method ${index + 1} failed quality check: text too short, low alphanumeric ratio, or metadata`,
            );
          }
        }
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        console.warn(`⚠️ Method ${index + 1} failed:`, errorMsg);
      }
    }

    if (!bestResult) {
      console.warn(
        "⚠️ All extraction methods failed to produce valid text - this may be an image-based PDF",
      );
      console.log("🔄 Returning empty result to allow OCR fallback processing");

      // Return empty result instead of throwing - allows OCR to process image-based PDFs
      return {
        text: "",
        confidence: 0,
        method: "no-text-found (image-based PDF)",
        metadata: {
          totalCharacters: 0,
          vietnameseCharacters: 0,
          cleanedCharacters: 0,
          extractionMethods: ["all-text-methods-failed"],
        },
      };
    }

    console.log(`✅ Best extraction result:`, {
      method: bestResult.method,
      confidence: bestResult.confidence,
      textLength: bestResult.text.length,
      vietnameseChars: bestResult.metadata.vietnameseCharacters,
    });

    return bestResult;
  }

  /**
   * Method 1: Extract text from PDF text objects (BT...ET blocks)
   */
  private static async extractViaTextObjects(
    uint8Array: Uint8Array,
  ): Promise<PDFExtractionResult> {
    const pdfString = this.convertToString(uint8Array);

    // Find all text objects between BT and ET
    const textObjectRegex = /BT\s+(.*?)\s+ET/gs;
    const textObjects = pdfString.match(textObjectRegex) || [];

    console.log(`📄 Found ${textObjects.length} text objects`);

    let extractedText = "";
    const cleanTexts: string[] = [];

    for (const textObject of textObjects) {
      // Extract text positioning and content
      const textCommands = this.parseTextCommands(textObject);

      for (const command of textCommands) {
        if (command.type === "text" && command.content) {
          const cleanText = this.cleanPDFText(command.content);
          if (
            cleanText &&
            cleanText.length > 1 &&
            !this.isMetadata(cleanText)
          ) {
            cleanTexts.push(cleanText);
          }
        }
      }
    }

    // Sort by Y position if available, then concatenate
    extractedText = cleanTexts.join(" ").trim();

    // Clean up extra spaces and normalize
    extractedText = extractedText
      .replace(/\s+/g, " ")
      .replace(
        /([.!?])\s*([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ])/g,
        "$1 $2",
      )
      .trim();

    const baseConfidence = this.calculateConfidence(extractedText);
    const confidence = LanguageDetectionService.getLanguageOptimizedConfidence(
      extractedText,
      baseConfidence,
    );

    return {
      text: extractedText,
      confidence,
      method: "Text Objects (BT/ET)",
      metadata: {
        totalCharacters: extractedText.length,
        vietnameseCharacters: (
          extractedText.match(
            /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/g,
          ) || []
        ).length,
        cleanedCharacters: cleanTexts.length,
        extractionMethods: ["BT/ET text objects"],
      },
    };
  }

  /**
   * Method 2: Extract from content streams
   */
  private static async extractViaContentStreams(
    uint8Array: Uint8Array,
  ): Promise<PDFExtractionResult> {
    const pdfString = this.convertToString(uint8Array);

    // Find content streams
    const streamRegex = /stream\s+(.*?)\s+endstream/gs;
    const streams = pdfString.match(streamRegex) || [];

    console.log(`📄 Found ${streams.length} content streams`);

    let extractedText = "";
    const cleanTexts: string[] = [];

    for (const stream of streams) {
      const content = stream
        .replace(/^stream\s+/, "")
        .replace(/\s+endstream$/, "");

      // Look for text showing commands
      const textCommands = [
        ...content.matchAll(/\[\s*\(\s*([^)]+)\s*\)\s*\]\s*TJ/g),
        ...content.matchAll(/\(\s*([^)]+)\s*\)\s*Tj/g),
        ...content.matchAll(/\(\s*([^)]+)\s*\)\s*'/g),
      ];

      for (const match of textCommands) {
        const rawText = match[1];
        if (rawText) {
          const cleanText = this.cleanPDFText(rawText);
          if (
            cleanText &&
            cleanText.length > 1 &&
            !this.isMetadata(cleanText)
          ) {
            cleanTexts.push(cleanText);
          }
        }
      }
    }

    extractedText = cleanTexts.join(" ").trim();
    extractedText = extractedText.replace(/\s+/g, " ").trim();

    const baseConfidence = this.calculateConfidence(extractedText);
    const confidence = LanguageDetectionService.getLanguageOptimizedConfidence(
      extractedText,
      baseConfidence,
    );

    return {
      text: extractedText,
      confidence,
      method: "Content Streams",
      metadata: {
        totalCharacters: extractedText.length,
        vietnameseCharacters: (
          extractedText.match(
            /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/g,
          ) || []
        ).length,
        cleanedCharacters: cleanTexts.length,
        extractionMethods: ["Content streams"],
      },
    };
  }

  /**
   * Method 3: Extract via string literals (simple approach)
   */
  private static async extractViaStringLiterals(
    uint8Array: Uint8Array,
  ): Promise<PDFExtractionResult> {
    const pdfString = this.convertToString(uint8Array);

    // Find all string literals in parentheses
    const stringLiterals = pdfString.match(/\(\s*([^)]+)\s*\)/g) || [];

    console.log(`📄 Found ${stringLiterals.length} string literals`);

    const cleanTexts: string[] = [];

    for (const literal of stringLiterals) {
      const content = literal.slice(1, -1); // Remove parentheses
      const cleanText = this.cleanPDFText(content);

      if (cleanText && cleanText.length > 1 && !this.isMetadata(cleanText)) {
        cleanTexts.push(cleanText);
      }
    }

    const extractedText = cleanTexts.join(" ").replace(/\s+/g, " ").trim();

    const baseConfidence = this.calculateConfidence(extractedText);
    const confidence = LanguageDetectionService.getLanguageOptimizedConfidence(
      extractedText,
      baseConfidence,
    );

    return {
      text: extractedText,
      confidence,
      method: "String Literals",
      metadata: {
        totalCharacters: extractedText.length,
        vietnameseCharacters: (
          extractedText.match(
            /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/g,
          ) || []
        ).length,
        cleanedCharacters: cleanTexts.length,
        extractionMethods: ["String literals"],
      },
    };
  }

  /**
   * Method 4: Unicode mapping approach
   */
  private static async extractViaUnicodeMapping(
    uint8Array: Uint8Array,
  ): Promise<PDFExtractionResult> {
    // Try different text decoders
    const decoders = [
      { name: "UTF-8", decoder: new TextDecoder("utf-8", { fatal: false }) },
      { name: "UTF-16", decoder: new TextDecoder("utf-16", { fatal: false }) },
      {
        name: "Latin1",
        decoder: new TextDecoder("iso-8859-1", { fatal: false }),
      },
      {
        name: "Windows-1252",
        decoder: new TextDecoder("windows-1252", { fatal: false }),
      },
    ];

    let bestText = "";
    let bestConfidence = 0;
    let bestMethod = "";

    for (const { name, decoder } of decoders) {
      try {
        const decodedString = decoder.decode(uint8Array);

        // Extract text using string literals
        const textMatches = decodedString.match(/\(\s*([^)]+)\s*\)/g) || [];
        const cleanTexts: string[] = [];

        for (const match of textMatches) {
          const content = match.slice(1, -1);
          const cleanText = this.cleanPDFText(content);

          if (
            cleanText &&
            cleanText.length > 1 &&
            !this.isMetadata(cleanText)
          ) {
            cleanTexts.push(cleanText);
          }
        }

        const extractedText = cleanTexts.join(" ").replace(/\s+/g, " ").trim();
        const baseConfidence = this.calculateConfidence(extractedText);
        const confidence =
          LanguageDetectionService.getLanguageOptimizedConfidence(
            extractedText,
            baseConfidence,
          );

        if (confidence > bestConfidence) {
          bestText = extractedText;
          bestConfidence = confidence;
          bestMethod = name;
        }

        console.log(
          `📄 ${name} extraction: ${extractedText.length} chars, confidence: ${confidence}`,
        );
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        console.warn(`⚠️ ${name} decoding failed:`, errorMsg);
      }
    }

    return {
      text: bestText,
      confidence: bestConfidence,
      method: `Unicode Mapping (${bestMethod})`,
      metadata: {
        totalCharacters: bestText.length,
        vietnameseCharacters: (
          bestText.match(
            /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/g,
          ) || []
        ).length,
        cleanedCharacters: bestText.split(" ").length,
        extractionMethods: [`Unicode ${bestMethod}`],
      },
    };
  }

  /**
   * Method 5: Fallback pattern matching
   */
  private static async extractViaFallbackPattern(
    uint8Array: Uint8Array,
  ): Promise<PDFExtractionResult> {
    const pdfString = this.convertToString(uint8Array);

    // Look for Vietnamese name patterns
    const namePatterns = [
      /[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+)+/g,
      /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
      /(?:\+84|0)[1-9]\d{8,9}/g,
    ];

    const extractedTexts: string[] = [];

    for (const pattern of namePatterns) {
      const matches = pdfString.match(pattern) || [];
      for (const match of matches) {
        const cleanText = this.cleanPDFText(match);
        if (cleanText && !this.isMetadata(cleanText)) {
          extractedTexts.push(cleanText);
        }
      }
    }

    const extractedText = extractedTexts.join(" ").replace(/\s+/g, " ").trim();

    const baseConfidence = this.calculateConfidence(extractedText);
    const confidence = LanguageDetectionService.getLanguageOptimizedConfidence(
      extractedText,
      baseConfidence,
    );

    return {
      text: extractedText,
      confidence,
      method: "Fallback Patterns",
      metadata: {
        totalCharacters: extractedText.length,
        vietnameseCharacters: (
          extractedText.match(
            /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/g,
          ) || []
        ).length,
        cleanedCharacters: extractedTexts.length,
        extractionMethods: ["Pattern matching"],
      },
    };
  }

  /**
   * Method 1: Extract via unpdf - browser-compatible PDF parser
   * Works across all JavaScript runtimes without Node.js dependencies
   */
  private static async extractViaUnpdf(
    file: File,
  ): Promise<PDFExtractionResult> {
    console.log(`📦 Attempting unpdf extraction for: ${file.name}`);

    try {
      // Dynamic import unpdf for browser compatibility
      const unpdfModule = await import("unpdf");
      const { extractText } = unpdfModule;

      const arrayBuffer = await file.arrayBuffer();
      console.log(`📦 unpdf: Processing ${arrayBuffer.byteLength} bytes...`);

      // Extract text using unpdf
      const result = await extractText(arrayBuffer);
      const extractedText = Array.isArray(result.text)
        ? result.text.join("\n")
        : result.text;

      console.log(
        `📦 unpdf: Extracted ${extractedText.length} characters from ${result.totalPages || 1} pages`,
      );

      // Clean and validate extracted text
      const cleanedText = this.cleanPDFText(extractedText);

      return {
        text: cleanedText,
        confidence: 0.9, // unpdf is highly reliable for browser environment
        method: "unpdf",
        metadata: {
          totalCharacters: extractedText.length,
          vietnameseCharacters: this.countVietnameseInText(extractedText),
          cleanedCharacters: cleanedText.length,
          extractionMethods: ["unpdf"],
        },
      };
    } catch (error) {
      console.warn(`📦 unpdf failed:`, error);
      throw new Error(
        `unpdf extraction failed: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    }
  }

  /**
   * Method 2: Extract via pdf-parse library (highest priority)
   * Uses the same pdf-parse library as n8n workflow for consistent results
   * This is the most reliable method - now works in browser with polyfills
   */
  private static async extractViaPDFParse(
    file: File,
  ): Promise<PDFExtractionResult> {
    console.log(`📦 Attempting pdf-parse extraction for: ${file.name}`);

    try {
      // Dynamic import pdf-parse - Vite will handle Node.js polyfills
      const pdfParseModule = await import("pdf-parse");
      const pdfParse = pdfParseModule.default || pdfParseModule;

      // Convert File to Buffer for pdf-parse
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      console.log(`📦 pdf-parse: Processing ${buffer.length} bytes...`);

      // Extract using pdf-parse (same method as n8n)
      const data = await pdfParse(buffer, {
        // Options for better text extraction
        max: 0, // Extract all pages
        version: "v1.10.100", // Use latest version
      });

      console.log(
        `📦 pdf-parse: Extracted ${data.text.length} characters from ${data.numpages} pages`,
      );

      const cleanedText = this.cleanPDFText(data.text);

      return {
        text: cleanedText,
        confidence: 0.95, // pdf-parse is very reliable
        method: "pdf-parse",
        metadata: {
          totalCharacters: data.text.length,
          vietnameseCharacters: this.countVietnameseInText(data.text),
          cleanedCharacters: cleanedText.length,
          extractionMethods: ["pdf-parse"],
        },
      };
    } catch (error) {
      console.warn(`📦 pdf-parse failed:`, error);
      throw new Error(
        `pdf-parse extraction failed: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    }
  }

  /**
   * Method 4: Extract via PDF.js library (robust fallback)
   * This method uses the official PDF.js library for reliable extraction
   */
  private static async extractViaPDFJS(
    file: File,
  ): Promise<PDFExtractionResult> {
    console.log(`📚 Attempting PDF.js extraction for: ${file.name}`);

    try {
      // Dynamically import pdfjs-dist to avoid bundle size issues
      const pdfjsLib = await import("pdfjs-dist");

      // Configure worker - Updated to version 5.4.296 to match package.json
      if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@5.4.296/build/pdf.worker.min.mjs?v=${Date.now()}`;
        console.log(`📚 PDF.js worker configured from CDN v5.4.296`);
      }

      const arrayBuffer = await file.arrayBuffer();
      const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
      const pdfDocument = await loadingTask.promise;

      console.log(`📚 PDF.js loaded document: ${pdfDocument.numPages} pages`);

      let fullText = "";

      // Extract text from all pages
      for (let pageNum = 1; pageNum <= pdfDocument.numPages; pageNum++) {
        const page = await pdfDocument.getPage(pageNum);
        const textContent = await page.getTextContent();

        // Combine text items with proper spacing
        const pageText = textContent.items
          .map((item: unknown) => {
            const typedItem = item as { str?: string };
            return typedItem.str || "";
          })
          .join(" ");

        fullText += pageText + "\n";
      }

      // Clean up the extracted text
      fullText = fullText
        .replace(/\s+/g, " ") // Normalize whitespace
        .replace(
          /([.!?])\s*([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ])/g,
          "$1 $2",
        ) // Fix sentence spacing
        .trim();

      const baseConfidence = this.calculateConfidence(fullText);
      const confidence =
        LanguageDetectionService.getLanguageOptimizedConfidence(
          fullText,
          baseConfidence,
        );

      console.log(
        `✅ PDF.js extraction completed: ${fullText.length} chars, confidence=${confidence.toFixed(2)}`,
      );

      return {
        text: fullText,
        confidence: Math.max(confidence, 0.75), // PDF.js is reliable, boost confidence
        method: "PDF.js Library",
        metadata: {
          totalCharacters: fullText.length,
          vietnameseCharacters: (
            fullText.match(
              /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/g,
            ) || []
          ).length,
          cleanedCharacters: fullText.split(" ").filter((w) => w.length > 0)
            .length,
          extractionMethods: ["PDF.js library"],
        },
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      console.error(`❌ PDF.js extraction failed:`, errorMessage);
      throw new Error(`PDF.js extraction failed: ${errorMessage}`);
    }
  }

  /**
   * Convert uint8Array to string using best available method
   */
  private static convertToString(uint8Array: Uint8Array): string {
    try {
      // Try UTF-8 first
      const decoder = new TextDecoder("utf-8", { fatal: false });
      return decoder.decode(uint8Array);
    } catch {
      // Fallback to manual conversion
      return Array.from(uint8Array)
        .map((byte) => String.fromCharCode(byte))
        .join("");
    }
  }

  /**
   * Parse text commands from PDF text object
   */
  private static parseTextCommands(
    textObject: string,
  ): Array<{ type: string; content?: string; x?: number; y?: number }> {
    const commands: Array<{
      type: string;
      content?: string;
      x?: number;
      y?: number;
    }> = [];

    // Text positioning commands
    const tdMatches = textObject.matchAll(
      /(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+Td/g,
    );
    for (const match of tdMatches) {
      commands.push({
        type: "position",
        x: parseFloat(match[1]),
        y: parseFloat(match[2]),
      });
    }

    // Text showing commands
    const textMatches = [
      ...textObject.matchAll(/\(\s*([^)]+)\s*\)\s*Tj/g),
      ...textObject.matchAll(/\[\s*\(\s*([^)]+)\s*\)\s*\]\s*TJ/g),
      ...textObject.matchAll(/\(\s*([^)]+)\s*\)\s*'/g),
    ];

    for (const match of textMatches) {
      commands.push({
        type: "text",
        content: match[1],
      });
    }

    return commands;
  }

  /**
   * Clean PDF text from encoding artifacts
   */
  private static cleanPDFText(text: string): string {
    if (!text) return "";

    return (
      text
        // Remove PDF escape sequences
        .replace(/\\(\d{3})/g, (_match, octal) => {
          const charCode = parseInt(octal, 8);
          return charCode >= 32 && charCode <= 126
            ? String.fromCharCode(charCode)
            : " ";
        })
        .replace(/\\u([0-9A-Fa-f]{4})/g, (_match, hex) => {
          const charCode = parseInt(hex, 16);
          return String.fromCharCode(charCode);
        })
        .replace(/\\n/g, " ")
        .replace(/\\r/g, " ")
        .replace(/\\t/g, " ")
        .replace(/\\\\/g, "\\")
        .replace(/\\'/g, "'")
        .replace(/\\"/g, '"')
        // Remove control characters except spaces
        // eslint-disable-next-line no-control-regex
        .replace(new RegExp("[\\u0000-\\u001f\\u007f]", "g"), " ")
        // Normalize spaces
        .replace(/\s+/g, " ")
        .trim()
    );
  }

  /**
   * Count Vietnamese characters in text
   */
  private static countVietnameseInText(text: string): number {
    if (!text) return 0;
    const vietnameseChars = text.match(
      /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/gi,
    );
    return vietnameseChars ? vietnameseChars.length : 0;
  }

  /**
   * Check if text is metadata/font information
   */
  private static isMetadata(text: string): boolean {
    const lowerText = text.toLowerCase();

    const metadataTerms = [
      "arial",
      "times",
      "calibri",
      "courier",
      "helvetica",
      "verdana",
      "tahoma",
      "font",
      "bold",
      "italic",
      "regular",
      "normal",
      "flags",
      "mt",
      "pdf",
      "document",
      "page",
      "header",
      "footer",
      "title",
      "content",
      "stream",
      "endstream",
      "obj",
      "endobj",
      "xref",
      "trailer",
      "startxref",
      "type",
      "catalog",
      "pages",
      "procset",
      "font",
      "xobject",
      "colorspace",
      "pattern",
      "shading",
      "extgstate",
      "properties",
    ];

    // Check if entire text is a metadata term
    if (metadataTerms.includes(lowerText)) {
      return true;
    }

    // Check if text contains primarily metadata terms
    const words = lowerText.split(/\s+/);
    const metadataWords = words.filter((word) =>
      metadataTerms.some((term) => word.includes(term)),
    );

    const metadataRatio =
      words.length > 0 ? metadataWords.length / words.length : 0;
    if (metadataRatio > 0.5) {
      return true;
    }

    // ENHANCED: Check for garbled patterns like "miMGy xAqD Ub KS b2gX2 TINj4"
    // These are characteristic of corrupted PDF font encoding
    const hasGarbagePattern = words.some((word) => {
      // Look for mixed case patterns that don't make sense
      return (
        word.length > 2 &&
        /[a-z]+[A-Z]+/.test(word) && // Contains lowercase followed by uppercase
        !/[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/.test(
          word,
        ) && // No Vietnamese chars
        word.length <= 8
      ); // Short garbled words
    });

    // Check for excessive short random-looking words
    const shortWeirdWords = words.filter(
      (word) =>
        word.length <= 4 &&
        /^[a-zA-Z0-9]+$/.test(word) &&
        ![
          "the",
          "and",
          "for",
          "are",
          "but",
          "not",
          "you",
          "all",
          "can",
          "had",
          "her",
          "was",
          "one",
          "our",
          "out",
          "day",
          "get",
          "has",
          "him",
          "his",
          "how",
          "its",
          "may",
          "new",
          "now",
          "old",
          "see",
          "two",
          "who",
          "boy",
          "did",
          "man",
          "men",
          "put",
          "say",
          "she",
          "too",
          "use",
        ].includes(word.toLowerCase()),
    ).length;

    const shortWeirdRatio =
      words.length > 0 ? shortWeirdWords / words.length : 0;

    return hasGarbagePattern || shortWeirdRatio > 0.4;
  }

  /**
   * Calculate confidence score for extracted text
   */
  private static calculateConfidence(text: string): number {
    if (!text || text.length < 3) return 0; // Lower minimum from 10 to 3

    let confidence = 0.4; // Increased base score from 0.3 to 0.4

    // Enhanced bonus for Vietnamese characters
    const vietnameseChars = (
      text.match(
        /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/g,
      ) || []
    ).length;
    if (vietnameseChars > 0) {
      // More generous Vietnamese character bonus
      confidence += Math.min((vietnameseChars / text.length) * 3, 0.4); // Increased multiplier and cap
    }

    // Bonus for English text patterns (support international CVs)
    const englishWords = text.match(/\b[A-Za-z]{3,}\b/g) || [];
    const commonEnglishWords = [
      "experience",
      "education",
      "skills",
      "project",
      "university",
      "college",
      "developer",
      "engineer",
      "manager",
      "technical",
      "programming",
      "language",
      "database",
      "framework",
    ];
    const englishMatches = englishWords.filter((word) =>
      commonEnglishWords.includes(word.toLowerCase()),
    ).length;

    if (englishMatches > 0) {
      confidence += Math.min(englishMatches * 0.08, 0.3); // Increased bonus from 0.05 to 0.08
    }

    // Enhanced bonus for email patterns
    if (/@.*\./.test(text)) {
      confidence += 0.25; // Increased from 0.2
    }

    // Enhanced bonus for phone patterns (international)
    if (
      /(?:\+84|0)[1-9]\d{8,9}/.test(text) ||
      /\d{2,3}[-\s]?\d{2,3}[-\s]?\d{3,4}/.test(text)
    ) {
      confidence += 0.25; // Increased from 0.2
    }

    // Enhanced bonus for proper name patterns (both Vietnamese and English)
    const namePattern =
      /[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+(?:\s+[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+)+/;
    if (namePattern.test(text)) {
      confidence += 0.25; // Increased from 0.2
    }

    // Bonus for having any meaningful content
    if (text.length > 10) {
      confidence += 0.1;
    }

    // Reduced penalty for metadata terms (too harsh)
    const metadataTerms = ["arial", "font", "bold", "italic", "flags", "mt"];
    let metadataPenalty = 0;
    for (const term of metadataTerms) {
      if (text.toLowerCase().includes(term)) {
        metadataPenalty += 0.1; // Reduced from 0.3
      }
    }
    confidence -= Math.min(metadataPenalty, 0.2); // Cap penalty at 0.2

    // ENHANCED: Heavy penalty for garbled patterns
    const words = text.split(/\s+/);
    const garbageWords = words.filter(
      (word) =>
        word.length > 2 &&
        word.length <= 8 &&
        /[a-z]+[A-Z]+/.test(word) && // Mixed case garbage like "miMGy"
        !/[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/.test(
          word,
        ),
    ).length;

    const garbageRatio = words.length > 0 ? garbageWords / words.length : 0;
    if (garbageRatio > 0.2) {
      confidence -= 0.6; // Heavy penalty for garbled text
    }

    // Penalty for excessive short weird words
    const shortWeirdWords = words.filter(
      (word) =>
        word.length <= 4 &&
        /^[a-zA-Z0-9]+$/.test(word) &&
        ![
          "the",
          "and",
          "for",
          "are",
          "but",
          "not",
          "you",
          "all",
          "can",
          "had",
          "her",
          "was",
          "one",
          "our",
          "out",
          "day",
          "get",
          "has",
          "him",
          "his",
          "how",
          "its",
          "may",
          "new",
          "now",
          "old",
          "see",
          "two",
          "who",
          "boy",
          "did",
          "man",
          "men",
          "put",
          "say",
          "she",
          "too",
          "use",
        ].includes(word.toLowerCase()),
    ).length;

    const shortWeirdRatio =
      words.length > 0 ? shortWeirdWords / words.length : 0;
    if (shortWeirdRatio > 0.3) {
      confidence -= 0.4; // Penalty for too many short random words
    }

    // Bonus for length (more content is usually better)
    if (text.length > 100) {
      confidence += Math.min((text.length - 100) / 1000, 0.2);
    }

    return Math.max(0, Math.min(1, confidence));
  }

  /**
   * Check if extracted text quality is good enough
   */
  private static isTextQualityGood(text: string): boolean {
    if (!text || text.length < 20) {
      console.log(
        `🔍 Quality check failed: text too short (${text?.length || 0} chars)`,
      );
      return false;
    }

    // Check for reasonable character distribution
    const alphaNumeric = (
      text.match(
        /[a-zA-Z0-9àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/g,
      ) || []
    ).length;
    const totalChars = text.length;
    const alphaRatio = alphaNumeric / totalChars;

    console.log(
      `🔍 Quality metrics: length=${totalChars}, alphaNumeric=${alphaNumeric}, ratio=${alphaRatio.toFixed(3)}`,
    );

    // At least 50% should be alphanumeric, but allow exceptions for substantial content
    if (alphaRatio < 0.5) {
      // For substantial content (>10K chars), be more lenient with ratio
      if (totalChars > 10000 && alphaRatio >= 0.3) {
        console.log(
          `🔍 Quality check: allowing substantial content with lower ratio (${alphaRatio.toFixed(3)}, ${totalChars} chars)`,
        );
      } else {
        console.log(
          `🔍 Quality check failed: low alphanumeric ratio (${alphaRatio.toFixed(3)} < 0.5)`,
        );
        return false;
      }
    }

    // Should not be primarily metadata
    const isMetadataText = this.isMetadata(text);
    if (isMetadataText) {
      console.log(`🔍 Quality check failed: text identified as metadata`);
      return false;
    }

    // Should have some reasonable structure (spaces between words)
    const words = text.split(/\s+/).filter((word) => word.length > 0);
    if (words.length < 3) {
      console.log(
        `🔍 Quality check failed: too few words (${words.length} < 3)`,
      );
      return false;
    }

    console.log(
      `✅ Quality check passed: ${totalChars} chars, ${alphaRatio.toFixed(3)} alpha ratio, ${words.length} words`,
    );
    return true;
  }
}
