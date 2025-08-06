import { supabase } from "@/integrations/supabase/client";

export interface CandidateSource {
  id: number;
  code: string;
  label: string;
  description?: string;
  is_active: boolean;
  sort_order: number;
}

class CandidateSourceService {
  private static sources: CandidateSource[] | null = null;
  private static lastFetch: number = 0;
  private static readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

  static async getAllSources(): Promise<CandidateSource[]> {
    const now = Date.now();
    
    // Return cached sources if still valid
    if (this.sources && (now - this.lastFetch) < this.CACHE_DURATION) {
      return this.sources;
    }

    try {
      const { data: sources, error } = await supabase
        .from("candidate_sources")
        .select("*")
        .eq("is_active", true)
        .order("sort_order");

      if (error) throw error;

      this.sources = sources || [];
      this.lastFetch = now;
      
      return this.sources;
    } catch (error) {
      console.error("Error fetching candidate sources:", error);
      
      // Return fallback sources if database fetch fails
      return this.getFallbackSources();
    }
  }

  static async getActiveSources(): Promise<CandidateSource[]> {
    const sources = await this.getAllSources();
    return sources.filter(source => source.is_active);
  }

  static async getSourceByCode(code: string): Promise<CandidateSource | null> {
    const sources = await this.getAllSources();
    return sources.find(source => source.code === code) || null;
  }

  static async getValidSourceCode(inputCode?: string, fallbackCode: string = "OTHER"): Promise<string> {
    if (!inputCode) return fallbackCode;
    
    const sources = await this.getAllSources();
    const validSource = sources.find(source => 
      source.code.toLowerCase() === inputCode.toLowerCase()
    );
    
    return validSource ? validSource.code : fallbackCode;
  }

  static async getSourcesForImport(): Promise<CandidateSource[]> {
    const sources = await this.getAllSources();
    
    // Return sources commonly used for imports
    const importSources = sources.filter(source =>
      ['cv_upload', 'enhanced_import', 'import', 'pdf_fallback', 'ai_import'].includes(source.code)
    );
    
    return importSources.length > 0 ? importSources : sources.slice(0, 3);
  }

  static async getDefaultImportSource(): Promise<string> {
    const importSources = await this.getSourcesForImport();
    
    // Prefer enhanced_import for AI imports, fallback to cv_upload, then first available
    const preferredOrder = ['enhanced_import', 'cv_upload', 'ai_import', 'import'];
    
    for (const preferred of preferredOrder) {
      const found = importSources.find(source => source.code === preferred);
      if (found) return found.code;
    }
    
    return importSources[0]?.code || "OTHER";
  }

  private static getFallbackSources(): CandidateSource[] {
    return [
      { id: 1, code: "WEBSITE", label: "Website", is_active: true, sort_order: 1 },
      { id: 2, code: "LINKEDIN", label: "LinkedIn", is_active: true, sort_order: 2 },
      { id: 3, code: "REFERRAL", label: "Referral", is_active: true, sort_order: 3 },
      { id: 4, code: "OTHER", label: "Other", is_active: true, sort_order: 4 },
      { id: 5, code: "cv_upload", label: "CV Upload", is_active: true, sort_order: 5 },
      { id: 6, code: "enhanced_import", label: "Enhanced AI Import", is_active: true, sort_order: 6 },
    ];
  }

  // Clear cache (useful for testing or when sources are updated)
  static clearCache(): void {
    this.sources = null;
    this.lastFetch = 0;
  }
}

export default CandidateSourceService;