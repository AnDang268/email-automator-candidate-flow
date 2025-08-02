import * as XLSX from 'xlsx';
import Papa from 'papaparse';
import { CandidateFormData } from '@/types/database';

export interface ParsedCandidate {
  full_name: string;
  email: string;
  phone?: string;
  linkedin_url?: string;
  cv_url?: string;
  source?: string;
  gender?: string;
}

export class FileProcessingService {
  // Parse CSV file
  static parseCSV(file: File): Promise<ParsedCandidate[]> {
    return new Promise((resolve, reject) => {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => {
          try {
            const candidates = results.data.map((row: any) => ({
              full_name: row.full_name || row['Full Name'] || row.name || '',
              email: row.email || row.Email || '',
              phone: row.phone || row.Phone || row['Phone Number'] || '',
              linkedin_url: row.linkedin_url || row['LinkedIn URL'] || row.linkedin || '',
              cv_url: row.cv_url || row['CV URL'] || '',
              source: row.source || row.Source || 'import', // Valid source from candidate_sources
              gender: row.gender || row.Gender || '',
            })).filter((candidate: ParsedCandidate) => 
              candidate.full_name && candidate.email
            );
            resolve(candidates);
          } catch (error) {
            reject(new Error('Error parsing CSV: ' + error));
          }
        },
        error: (error) => {
          reject(new Error('CSV parsing error: ' + error.message));
        }
      });
    });
  }

  // Parse Excel file
  static async parseExcel(file: File): Promise<ParsedCandidate[]> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = new Uint8Array(e.target?.result as ArrayBuffer);
          const workbook = XLSX.read(data, { type: 'array' });
          const sheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[sheetName];
          const jsonData = XLSX.utils.sheet_to_json(worksheet);

          const candidates = jsonData.map((row: any) => ({
            full_name: row.full_name || row['Full Name'] || row.name || '',
            email: row.email || row.Email || '',
            phone: row.phone || row.Phone || row['Phone Number'] || '',
            linkedin_url: row.linkedin_url || row['LinkedIn URL'] || row.linkedin || '',
            cv_url: row.cv_url || row['CV URL'] || '',
            source: row.source || row.Source || 'import', // Valid source from candidate_sources
            gender: row.gender || row.Gender || '',
          })).filter((candidate: ParsedCandidate) => 
            candidate.full_name && candidate.email
          );

          resolve(candidates);
        } catch (error) {
          reject(new Error('Error parsing Excel: ' + error));
        }
      };
      reader.onerror = () => reject(new Error('Error reading Excel file'));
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

          const candidates = dataArray.map((row: any) => ({
            full_name: row.full_name || row.fullName || row.name || '',
            email: row.email || '',
            phone: row.phone || row.phoneNumber || '',
            linkedin_url: row.linkedin_url || row.linkedinUrl || row.linkedin || '',
            cv_url: row.cv_url || row.cvUrl || '',
            source: row.source || 'import', // Valid source from candidate_sources
            gender: row.gender || '',
          })).filter((candidate: ParsedCandidate) => 
            candidate.full_name && candidate.email
          );

          resolve(candidates);
        } catch (error) {
          reject(new Error('Error parsing JSON: ' + error));
        }
      };
      reader.onerror = () => reject(new Error('Error reading JSON file'));
      reader.readAsText(file);
    });
  }

  // Export candidates to CSV
  static exportToCSV(candidates: CandidateFormData[]): string {
    const headers = [
      'full_name',
      'email', 
      'phone',
      'linkedin_url',
      'cv_url',
      'source',
      'gender'
    ];

    const csvContent = Papa.unparse({
      fields: headers,
      data: candidates.map(candidate => [
        candidate.full_name,
        candidate.email,
        candidate.phone || '',
        candidate.linkedin_url || '',
        candidate.cv_url || '',
        candidate.source || '',
        candidate.gender || ''
      ])
    });

    return csvContent;
  }

  // Export candidates to Excel
  static exportToExcel(candidates: CandidateFormData[]): ArrayBuffer {
    const worksheet = XLSX.utils.json_to_sheet(candidates);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Candidates');
    
    return XLSX.write(workbook, { type: 'array', bookType: 'xlsx' });
  }

  // Export candidates to JSON
  static exportToJSON(candidates: CandidateFormData[]): string {
    return JSON.stringify(candidates, null, 2);
  }

  // Download file helper
  static downloadFile(content: string | ArrayBuffer, filename: string, mimeType: string) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  // Validate file type
  static validateFile(file: File): { valid: boolean; error?: string } {
    const allowedTypes = [
      'text/csv',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/json',
      'application/pdf'
    ];

    const allowedExtensions = ['.csv', '.xlsx', '.xls', '.json', '.pdf'];
    const fileExtension = file.name.toLowerCase().substring(file.name.lastIndexOf('.'));

    if (!allowedTypes.includes(file.type) && !allowedExtensions.includes(fileExtension)) {
      return {
        valid: false,
        error: 'File type not supported. Please upload CSV, Excel, JSON, or PDF files.'
      };
    }

    if (file.size > 10 * 1024 * 1024) { // 10MB limit
      return {
        valid: false,
        error: 'File size too large. Maximum size is 10MB.'
      };
    }

    return { valid: true };
  }
}