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

      if (error) {
        console.error("Database error fetching candidate sources:", error);
        // Try to initialize sources if table doesn't exist or is empty
        await this.initializeSourcesIfNeeded();
        // Retry once
        const { data: retrySources, error: retryError } = await supabase
          .from("candidate_sources")
          .select("*")
          .eq("is_active", true)
          .order("sort_order");
        
        if (retryError) throw retryError;
        this.sources = retrySources || [];
      } else {
        this.sources = sources || [];
      }

      // If no sources found, initialize them
      if (this.sources.length === 0) {
        await this.initializeSourcesIfNeeded();
        // Fetch again after initialization
        const { data: newSources } = await supabase
          .from("candidate_sources")
          .select("*")
          .eq("is_active", true)
          .order("sort_order");
        this.sources = newSources || [];
      }

      this.lastFetch = now;
      return this.sources;
      
    } catch (error) {
      console.error("Critical error with candidate sources:", error);
      
      // Only use minimal fallback as last resort
      return this.getMinimalFallback();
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
    
    // Return sources commonly used for imports (updated to match new codes)
    const importSources = sources.filter(source =>
      ['CV_UPLOAD', 'ENHANCED_IMPORT', 'AI_IMPORT', 'WEBSITE', 'LINKEDIN'].includes(source.code)
    );
    
    return importSources.length > 0 ? importSources : sources.slice(0, 3);
  }

  static async getDefaultImportSource(): Promise<string> {
    const importSources = await this.getSourcesForImport();
    
    // Prefer ENHANCED_IMPORT for AI imports, fallback to CV_UPLOAD, then AI_IMPORT
    const preferredOrder = ['ENHANCED_IMPORT', 'CV_UPLOAD', 'AI_IMPORT', 'WEBSITE'];
    
    for (const preferred of preferredOrder) {
      const found = importSources.find(source => source.code === preferred);
      if (found) return found.code;
    }
    
    return importSources[0]?.code || "OTHER";
  }

  /**
   * 🔧 INITIALIZE SOURCES IF NEEDED
   */
  private static async initializeSourcesIfNeeded(): Promise<void> {
    try {
      // Dynamic import to avoid circular dependency
      const { CandidateSourceInitializer } = await import('./candidateSourceInitializer');
      await CandidateSourceInitializer.initializeCandidateSources();
      console.log('✅ Candidate sources initialized automatically');
    } catch (error) {
      console.error('Failed to auto-initialize candidate sources:', error);
    }
  }

  /**
   * 🆘 MINIMAL FALLBACK
   * Only used as absolute last resort
   */
  private static getMinimalFallback(): CandidateSource[] {
    console.warn('⚠️ Using minimal fallback sources - database may be unavailable');
    return [
      { id: 999, code: "OTHER", label: "Khác", is_active: true, sort_order: 1 },
      { id: 998, code: "CV_UPLOAD", label: "Upload CV", is_active: true, sort_order: 2 },
    ];
  }

  // Clear cache (useful for testing or when sources are updated)
  static clearCache(): void {
    this.sources = null;
    this.lastFetch = 0;
  }
}

export default CandidateSourceService;