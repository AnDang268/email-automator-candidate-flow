import * as ExcelJS from "exceljs";
import Papa from "papaparse";
import { CandidateFormData } from "@/types/database";
import { appConfigService } from "./appConfigService";
import { sanitizeFilename } from "@/utils/fileNameUtils";
// File type utilities imported by specific methods as needed

export interface ParsedCandidate {
  full_name: string;
  email: string;
  phone?: string;
  linkedin_url?: string;
  cv_url?: string;
  source?: string;
  gender?: string;
  status?: string;
  position?: string;
}

// Raw data types for parsing
type RawRowData = Record<string, string | undefined>;

export class FileProcessingService {
  // Convert gender labels to database codes
  private static convertGenderToCode(gender: string): string {
    if (!gender) return "";

    const lowerGender = gender.toLowerCase().trim();
    const genderMap: Record<string, string> = {
      // Vietnamese labels to codes
      nam: "male",
      nữ: "female",
      khác: "other",
      // English labels to codes
      male: "male",
      female: "female",
      other: "other",
      // Alternative spellings
      nu: "female",
      "nam giới": "male",
      "nữ giới": "female",
    };

    return genderMap[lowerGender] || gender; // Return original if not found
  }

  // Parse CSV file
  static parseCSV(file: File): Promise<ParsedCandidate[]> {
    return new Promise((resolve, reject) => {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => {
          try {
            // Enhanced CSV validation and parsing
            const rawCandidates = results.data as RawRowData[];
            const candidates: ParsedCandidate[] = [];
            const errors: string[] = [];

            rawCandidates.forEach((row: RawRowData, index: number) => {
              const rowNumber = index + 2; // +2 because index starts at 0 and we have header

              // Extract data with multiple column name variations
              const parsedCandidate = {
                full_name: (
                  row.full_name ||
                  row["Full Name"] ||
                  row.name ||
                  ""
                ).trim(),
                email: (row.email || row.Email || "").trim(),
                phone: (
                  row.phone ||
                  row.Phone ||
                  row["Phone Number"] ||
                  ""
                ).trim(),
                linkedin_url: (
                  row.linkedin_url ||
                  row["LinkedIn URL"] ||
                  row.linkedin ||
                  ""
                ).trim(),
                cv_url: (row.cv_url || row["CV URL"] || "").trim(),
                source: (row.source || row.Source || "CV_UPLOAD").trim(),
                gender: this.convertGenderToCode(
                  row.gender || row.Gender || "",
                ),
                status: (row.status || row.Status || "").trim(),
                position: (row.position || row.Position || "").trim(),
              };

              // Validate required fields
              if (!parsedCandidate.full_name) {
                errors.push(`Dòng ${rowNumber}: Thiếu tên ứng viên`);
                return;
              }

              if (!parsedCandidate.email) {
                errors.push(
                  `Dòng ${rowNumber}: Thiếu email cho ứng viên ${parsedCandidate.full_name}`,
                );
                return;
              }

              // Basic email format validation
              const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
              if (!emailRegex.test(parsedCandidate.email)) {
                errors.push(
                  `Dòng ${rowNumber}: Email không hợp lệ cho ${parsedCandidate.full_name}: ${parsedCandidate.email}`,
                );
                return;
              }

              candidates.push(parsedCandidate);
            });

            // If there are validation errors, include them in the result
            if (errors.length > 0) {
              console.warn("CSV validation errors:", errors);
              // Still return valid candidates, but log the errors
            }
            resolve(candidates);
          } catch (error) {
            reject(new Error("Error parsing CSV: " + error));
          }
        },
        error: (error) => {
          reject(new Error("CSV parsing error: " + error.message));
        },
      });
    });
  }

  // Parse Excel file using ExcelJS (secure replacement for XLSX)
  static async parseExcel(file: File): Promise<ParsedCandidate[]> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const buffer = e.target?.result as ArrayBuffer;
          const workbook = new ExcelJS.Workbook();

          // Read the Excel file
          await workbook.xlsx.load(buffer);

          // Get the first worksheet
          const worksheet = workbook.worksheets[0];
          if (!worksheet) {
            throw new Error("No worksheet found in Excel file");
          }

          const candidates: ParsedCandidate[] = [];
          const headers: string[] = [];

          // Get headers from first row
          const firstRow = worksheet.getRow(1);
          firstRow.eachCell((cell, colNumber) => {
            headers[colNumber - 1] = cell.text.toLowerCase();
          });

          // Process data rows (starting from row 2)
          worksheet.eachRow((row, rowNumber) => {
            if (rowNumber === 1) return; // Skip header row

            const rowData: RawRowData = {};
            row.eachCell((cell, colNumber) => {
              const header = headers[colNumber - 1];
              if (header) {
                rowData[header] = cell.text;
              }
            });

            // Map to candidate format
            const candidate: ParsedCandidate = {
              full_name:
                rowData.full_name || rowData["full name"] || rowData.name || "",
              email: rowData.email || "",
              phone: rowData.phone || rowData["phone number"] || "",
              linkedin_url:
                rowData.linkedin_url ||
                rowData["linkedin url"] ||
                rowData.linkedin ||
                "",
              cv_url: rowData.cv_url || rowData["cv url"] || "",
              source: rowData.source || "CV_UPLOAD",
              gender: this.convertGenderToCode(rowData.gender || ""),
              status: rowData.status || "",
              position: rowData.position || "",
            };

            // Only add if has required fields
            if (candidate.full_name && candidate.email) {
              candidates.push(candidate);
            }
          });

          resolve(candidates);
        } catch (error) {
          reject(new Error("Error parsing Excel: " + error));
        }
      };
      reader.onerror = () => reject(new Error("Error reading Excel file"));
      reader.readAsArrayBuffer(file);
    });
  }

  // Parse JSON file
  static async parseJSON(file: File): Promise<ParsedCandidate[]> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const jsonData = JSON.parse(e.target?.result as string);
          const dataArray = Array.isArray(jsonData) ? jsonData : [jsonData];

          const candidates = dataArray
            .map((row: RawRowData) => ({
              full_name: row.full_name || row.fullName || row.name || "",
              email: row.email || "",
              phone: row.phone || row.phoneNumber || "",
              linkedin_url:
                row.linkedin_url || row.linkedinUrl || row.linkedin || "",
              cv_url: row.cv_url || row.cvUrl || "",
              source: row.source || "CV_UPLOAD", // Valid source from candidate_sources
              gender: this.convertGenderToCode(row.gender || ""),
            }))
            .filter(
              (candidate: ParsedCandidate) =>
                candidate.full_name && candidate.email,
            );

          resolve(candidates);
        } catch (error) {
          reject(new Error("Error parsing JSON: " + error));
        }
      };
      reader.onerror = () => reject(new Error("Error reading JSON file"));
      reader.readAsText(file);
    });
  }

  // Export candidates to CSV
  static exportToCSV(candidates: CandidateFormData[]): string {
    const headers = [
      "full_name",
      "email",
      "phone",
      "linkedin_url",
      "cv_url",
      "source",
      "gender",
    ];

    const csvContent = Papa.unparse({
      fields: headers,
      data: candidates.map((candidate) => [
        candidate.full_name,
        candidate.email,
        candidate.phone || "",
        candidate.linkedin_url || "",
        candidate.cv_url || "",
        candidate.source || "",
        candidate.gender || "",
      ]),
    });

    return csvContent;
  }

  // Export candidates to Excel using ExcelJS (secure replacement for XLSX)
  static async exportToExcel(
    candidates: CandidateFormData[],
  ): Promise<ArrayBuffer> {
    const workbook = new ExcelJS.Workbook();
    // Use configurable worksheet name
    let worksheetName = "Candidates"; // Default fallback
    try {
      const config = await appConfigService.getExcelConfig();
      if (config.success && config.data["excel.default_sheet_name"]) {
        worksheetName = config.data["excel.default_sheet_name"];
      }
    } catch (error) {
      console.warn("Failed to load Excel config for worksheet name:", error);
    }

    const worksheet = workbook.addWorksheet(worksheetName);

    // Define headers
    const headers = [
      "full_name",
      "email",
      "phone",
      "linkedin_url",
      "cv_url",
      "source",
      "gender",
    ];

    // Add header row
    worksheet.addRow(headers);

    // Add data rows
    candidates.forEach((candidate) => {
      worksheet.addRow([
        candidate.full_name,
        candidate.email,
        candidate.phone || "",
        candidate.linkedin_url || "",
        candidate.cv_url || "",
        candidate.source || "",
        candidate.gender || "",
      ]);
    });

    // Style the header row
    const headerRow = worksheet.getRow(1);
    headerRow.font = { bold: true };
    headerRow.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFE0E0E0" },
    };

    // Auto-size columns using database configuration
    try {
      const config = await appConfigService.getExcelConfig();
      const autoSizeColumns = config.success
        ? (config.data["excel.auto_size_columns"] ?? true)
        : true;
      const maxColumnWidth = config.success
        ? (config.data["excel.max_column_width"] ?? 50)
        : 50;

      if (autoSizeColumns) {
        worksheet.columns.forEach((column) => {
          let maxLength = 0;
          column.eachCell({ includeEmpty: false }, (cell) => {
            const columnLength = cell.value ? cell.value.toString().length : 10;
            if (columnLength > maxLength) {
              maxLength = columnLength;
            }
          });
          column.width =
            maxLength < 10 ? 10 : Math.min(maxLength + 2, maxColumnWidth);
        });
      }
    } catch (error) {
      console.warn("Failed to load Excel config, using defaults:", error);
      // Fallback to default behavior
      worksheet.columns.forEach((column) => {
        let maxLength = 0;
        column.eachCell({ includeEmpty: false }, (cell) => {
          const columnLength = cell.value ? cell.value.toString().length : 10;
          if (columnLength > maxLength) {
            maxLength = columnLength;
          }
        });
        column.width = maxLength < 10 ? 10 : maxLength + 2;
      });
    }

    // Generate buffer
    const buffer = await workbook.xlsx.writeBuffer();
    return buffer as ArrayBuffer;
  }

  // Export candidates to JSON
  static exportToJSON(candidates: CandidateFormData[]): string {
    return JSON.stringify(candidates, null, 2);
  }

  // Download file helper
  static downloadFile(
    content: string | ArrayBuffer,
    filename: string,
    mimeType: string,
  ) {
    // Sanitize filename to prevent XSS
    const sanitizedFilename = sanitizeFilename(filename);

    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = sanitizedFilename;
    link.style.display = "none"; // Hide the link element
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  // Validate file type
  // ⭐ ENHANCED: Validate file with expanded type support
  static validateFile(file: File): { valid: boolean; error?: string } {
    const allowedTypes = [
      // Structured data
      "text/csv",
      "application/vnd.ms-excel",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "application/json",

      // Documents
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/msword",

      // Images
      "image/jpeg",
      "image/png",
      "image/tiff",
      "image/bmp",
      "image/webp",
    ];

    const allowedExtensions = [
      // Structured data
      ".csv",
      ".xlsx",
      ".xls",
      ".json",
      // Documents
      ".pdf",
      ".docx",
      ".doc",
      // Images
      ".jpg",
      ".jpeg",
      ".png",
      ".tiff",
      ".tif",
      ".bmp",
      ".webp",
    ];

    const fileExtension = file.name
      .toLowerCase()
      .substring(file.name.lastIndexOf("."));

    if (
      !allowedTypes.includes(file.type) &&
      !allowedExtensions.includes(fileExtension)
    ) {
      return {
        valid: false,
        error:
          "File type not supported. Please upload CSV, Excel, JSON, PDF, Word, or Image files.",
      };
    }

    if (file.size > 10 * 1024 * 1024) {
      // 10MB limit
      return {
        valid: false,
        error: "File size too large. Maximum size is 10MB.",
      };
    }

    // Additional validation for specific file types
    if (
      [".jpg", ".jpeg", ".png", ".tiff", ".tif", ".bmp", ".webp"].includes(
        fileExtension,
      )
    ) {
      // Validate image files
      if (file.size < 1024) {
        // Less than 1KB is suspicious for images
        return {
          valid: false,
          error: `Image file ${file.name} appears to be corrupted (too small). Please check the file.`,
        };
      }
    }

    if ([".docx", ".doc"].includes(fileExtension)) {
      // Validate Word documents
      if (file.size < 1024) {
        // Less than 1KB is suspicious for Word docs
        return {
          valid: false,
          error: `Word document ${file.name} appears to be corrupted (too small). Please check the file.`,
        };
      }
    }

    return { valid: true };
  }
}
