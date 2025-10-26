/**
 * Google Sheets Import Service
 * Import data directly from Google Sheets URL
 */

import { AIConfigService } from './aiConfigService';

export interface SheetData {
  sheetName: string;
  headers: string[];
  rows: string[][];
  totalRows: number;
}

export class GoogleSheetsImportService {
  /**
   * Parse Google Sheets URL to get sheet ID
   */
  static parseSheetUrl(url: string): string | null {
    const regex = /\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/;
    const match = url.match(regex);
    return match ? match[1] : null;
  }

  /**
   * Fetch data from Google Sheets via public CSV export
   */
  static async fetchSheetData(
    sheetId: string,
    tabName?: string
  ): Promise<SheetData> {
    try {
      // Google Sheets public CSV export URL
      const gid = tabName ? `&gid=${tabName}` : '';
      const csvUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv${gid}`;

      const response = await fetch(csvUrl);
      if (!response.ok) {
        throw new Error('Failed to fetch sheet. Make sure it is publicly accessible.');
      }

      const csvText = await response.text();
      const lines = csvText.split('\n').filter(line => line.trim());
      
      if (lines.length === 0) {
        throw new Error('Sheet is empty');
      }

      const headers = this.parseCSVLine(lines[0]);
      const rows = lines.slice(1).map(line => this.parseCSVLine(line));

      return {
        sheetName: tabName || 'Sheet1',
        headers,
        rows,
        totalRows: rows.length
      };
    } catch (error) {
      throw new Error(`Failed to import from Google Sheets: ${error.message}`);
    }
  }

  /**
   * Parse CSV line handling quotes
   */
  private static parseCSVLine(line: string): string[] {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === ',' && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    
    result.push(current.trim());
    return result;
  }

  /**
   * AI-powered smart column mapping
   */
  static async smartMapColumns(
    sheetHeaders: string[],
    targetColumns: { csvHeader: string; dbField: string }[]
  ): Promise<Record<string, string>> {
    // Check if AI provider is available with auto-migration
    let activeProvider = await AIConfigService.getActiveProvider();
    
    // If no active provider, try auto-migration from legacy configs
    if (!activeProvider) {
      try {
        const { LegacyConfigConsolidation } = await import('@/utils/legacyConfigConsolidation');
        const migrationResult = await LegacyConfigConsolidation.autoConsolidateIfNeeded();
        
        if (migrationResult) {
          activeProvider = await AIConfigService.getActiveProvider();
        }
      } catch (migrationError) {
        console.warn('⚠️ Legacy config migration failed:', migrationError);
      }
    }
    
    const aiEnabled = activeProvider && activeProvider.enabled && activeProvider.apiKey;
    
    if (!aiEnabled) {
      // Fallback: Exact match only
      return this.exactMatchColumns(sheetHeaders, targetColumns);
    }

    try {
      const ai = await AIConfigService.getProvider();
      if (!ai) {
        return this.exactMatchColumns(sheetHeaders, targetColumns);
      }

      const prompt = `You are a data mapping expert. Map these CSV headers to database fields.

Sheet Headers (Vietnamese):
${sheetHeaders.map((h, i) => `${i + 1}. "${h}"`).join('\n')}

Target Database Fields:
${targetColumns.map((c, i) => `${i + 1}. "${c.csvHeader}" → ${c.dbField}`).join('\n')}

Return ONLY a JSON object mapping sheet header index to target field index.
Example: {"0": "2", "1": "0"} means sheet header 0 maps to target field 2.

If no good match, use null: {"0": null}

JSON:`;

      const result = await ai.generateContent(prompt);
      const text = result.response.text();
      
      // Extract JSON from response
      const jsonMatch = text.match(/\{[^}]+\}/);
      if (jsonMatch) {
        const mapping = JSON.parse(jsonMatch[0]);
        
        // Convert to header name mapping
        const finalMapping: Record<string, string> = {};
        Object.entries(mapping).forEach(([sheetIdx, targetIdx]) => {
          if (targetIdx !== null) {
            const sheetHeader = sheetHeaders[parseInt(sheetIdx)];
            const targetField = targetColumns[parseInt(targetIdx as string)];
            if (sheetHeader && targetField) {
              finalMapping[sheetHeader] = targetField.dbField;
            }
          }
        });

        return finalMapping;
      }
    } catch (error) {
      console.error('AI mapping failed, falling back to exact match:', error);
    }

    return this.exactMatchColumns(sheetHeaders, targetColumns);
  }

  /**
   * Exact match column mapping (fallback)
   */
  private static exactMatchColumns(
    sheetHeaders: string[],
    targetColumns: { csvHeader: string; dbField: string }[]
  ): Record<string, string> {
    const mapping: Record<string, string> = {};
    
    sheetHeaders.forEach(header => {
      const match = targetColumns.find(
        c => c.csvHeader.toLowerCase() === header.toLowerCase()
      );
      if (match) {
        mapping[header] = match.dbField;
      }
    });

    return mapping;
  }
}
