import { Candidate } from "@/types/database";

export interface CVCategory {
  position: string;
  level:
    | "entry_level"
    | "junior"
    | "mid_level"
    | "senior"
    | "manager"
    | "director"
    | "executive";
  department: string;
  skills: string[];
  confidence: number; // 0-1
  reasoning: string[];
}

export interface CategorizationResult {
  primary: CVCategory;
  alternatives: CVCategory[];
  keywords_found: string[];
  experience_indicators: string[];
}

export class AutoCategorizationService {
  // Position keywords mapping
  private static readonly POSITION_KEYWORDS = {
    "Frontend Developer": [
      "frontend",
      "front-end",
      "react",
      "vue",
      "angular",
      "javascript",
      "typescript",
      "html",
      "css",
      "ui",
      "ux",
    ],
    "Backend Developer": [
      "backend",
      "back-end",
      "node.js",
      "nodejs",
      "python",
      "java",
      "php",
      "api",
      "server",
      "database",
    ],
    "Fullstack Developer": [
      "fullstack",
      "full-stack",
      "full stack",
      "both frontend and backend",
      "mean",
      "mern",
    ],
    "DevOps Engineer": [
      "devops",
      "aws",
      "docker",
      "kubernetes",
      "jenkins",
      "ci/cd",
      "terraform",
      "ansible",
    ],
    "Mobile Developer": [
      "mobile",
      "android",
      "ios",
      "react native",
      "flutter",
      "swift",
      "kotlin",
    ],
    "Data Scientist": [
      "data science",
      "machine learning",
      "python",
      "r",
      "tensorflow",
      "pytorch",
      "pandas",
    ],
    "Data Analyst": [
      "data analyst",
      "excel",
      "sql",
      "power bi",
      "tableau",
      "statistics",
    ],
    "QA Engineer": [
      "qa",
      "quality assurance",
      "testing",
      "automation testing",
      "selenium",
      "cypress",
    ],
    "Product Manager": [
      "product manager",
      "product management",
      "roadmap",
      "agile",
      "scrum",
    ],
    "Project Manager": [
      "project manager",
      "pmp",
      "project management",
      "planning",
      "coordination",
    ],
    "UI/UX Designer": [
      "ui/ux",
      "user interface",
      "user experience",
      "figma",
      "adobe",
      "design",
    ],
    "System Administrator": [
      "system admin",
      "linux",
      "windows server",
      "network",
      "infrastructure",
    ],
    "Business Analyst": [
      "business analyst",
      "requirements",
      "analysis",
      "documentation",
    ],
    "Marketing Specialist": [
      "marketing",
      "digital marketing",
      "seo",
      "sem",
      "social media",
    ],
    "Sales Executive": [
      "sales",
      "business development",
      "customer",
      "revenue",
      "target",
    ],
    "HR Specialist": [
      "human resources",
      "hr",
      "recruitment",
      "talent acquisition",
      "employee",
    ],
    Accountant: ["accounting", "bookkeeping", "financial", "tax", "audit"],
  };

  // Level indicators
  private static readonly LEVEL_INDICATORS = {
    entry_level: [
      "intern",
      "fresher",
      "graduate",
      "entry level",
      "0-1 year",
      "beginner",
    ],
    junior: ["junior", "1-2 year", "1-3 year", "associate"],
    mid_level: [
      "mid-level",
      "intermediate",
      "3-5 year",
      "2-5 year",
      "developer",
    ],
    senior: ["senior", "5+ year", "5-8 year", "lead", "specialist"],
    manager: [
      "manager",
      "team lead",
      "supervisor",
      "head of",
      "department head",
    ],
    director: ["director", "vp", "vice president", "general manager"],
    executive: ["ceo", "cto", "cfo", "chief", "executive", "president"],
  };

  // Department mapping
  private static readonly DEPARTMENT_MAP = {
    Engineering: [
      "Frontend Developer",
      "Backend Developer",
      "Fullstack Developer",
      "DevOps Engineer",
      "Mobile Developer",
      "QA Engineer",
      "System Administrator",
    ],
    "Data & Analytics": ["Data Scientist", "Data Analyst"],
    "Product & Design": ["Product Manager", "UI/UX Designer"],
    Operations: ["Project Manager", "Business Analyst"],
    "Marketing & Sales": ["Marketing Specialist", "Sales Executive"],
    "Human Resources": ["HR Specialist"],
    Finance: ["Accountant"],
  };

  /**
   * Categorize CV based on extracted text and candidate data
   */
  static async categorizeCV(
    extractedText: string,
    candidateData: Candidate,
  ): Promise<CategorizationResult> {
    try {
      console.log("🎯 Starting CV auto-categorization...");

      const text = extractedText.toLowerCase();
      const name = candidateData.full_name?.toLowerCase() || "";

      // 1. Find position matches
      const positionMatches = this.findPositionMatches(text, name);

      // 2. Determine experience level
      const level = this.determineExperienceLevel(text, candidateData);

      // 3. Find keywords and experience indicators
      const keywordsFound = this.extractRelevantKeywords(text);
      const experienceIndicators = this.extractExperienceIndicators(text);

      // 4. Create category results
      const categories = positionMatches.map((match) => {
        const department = this.getDepartmentForPosition(match.position);
        return {
          position: match.position,
          level,
          department,
          skills: match.skills,
          confidence: match.confidence,
          reasoning: match.reasoning,
        } as CVCategory;
      });

      // 5. Sort by confidence and return result
      categories.sort((a, b) => b.confidence - a.confidence);

      const result: CategorizationResult = {
        primary: categories[0] || this.getDefaultCategory(level),
        alternatives: categories.slice(1, 3), // Top 2 alternatives
        keywords_found: keywordsFound,
        experience_indicators: experienceIndicators,
      };

      console.log(
        `🎯 Categorization completed: ${result.primary.position} (${result.primary.level}) - ${Math.round(result.primary.confidence * 100)}%`,
      );
      return result;
    } catch (error) {
      console.error("❌ Error in CV categorization:", error);
      return {
        primary: this.getDefaultCategory("mid_level"),
        alternatives: [],
        keywords_found: [],
        experience_indicators: [],
      };
    }
  }

  /**
   * Find position matches based on keywords
   */
  private static findPositionMatches(
    text: string,
    _name: string, // Marked as unused parameter
  ): Array<{
    position: string;
    skills: string[];
    confidence: number;
    reasoning: string[];
  }> {
    const matches: Array<{
      position: string;
      skills: string[];
      confidence: number;
      reasoning: string[];
    }> = [];

    for (const [position, keywords] of Object.entries(this.POSITION_KEYWORDS)) {
      let score = 0;
      const foundSkills: string[] = [];
      const reasoning: string[] = [];

      // Check keywords in text
      for (const keyword of keywords) {
        const regex = new RegExp(
          `\\b${keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`,
          "gi",
        );
        const keywordMatches = (text.match(regex) || []).length;

        if (keywordMatches > 0) {
          foundSkills.push(keyword);
          score += keywordMatches * this.getKeywordWeight(keyword);
          reasoning.push(`Found "${keyword}" ${keywordMatches} time(s)`);
        }
      }

      // Bonus for position in name/title
      const positionInText = text.includes(position.toLowerCase());
      if (positionInText) {
        score += 10;
        reasoning.push(`Position title found in text`);
      }

      // Calculate confidence (normalize score)
      const maxPossibleScore = keywords.length * 3; // Max 3 points per keyword
      const confidence = Math.min(score / maxPossibleScore, 1.0);

      if (confidence > 0.1) {
        // Only include if some relevance
        matches.push({
          position,
          skills: foundSkills,
          confidence,
          reasoning,
        });
      }
    }

    return matches;
  }

  /**
   * Determine experience level from text and data
   */
  private static determineExperienceLevel(
    text: string,
    candidateData: Candidate | { experience_years?: number },
  ): CVCategory["level"] {
    // Check explicit experience years from candidate data
    if ("experience_years" in candidateData && candidateData.experience_years) {
      const years = parseInt(String(candidateData.experience_years));
      if (years <= 1) return "entry_level";
      if (years <= 3) return "junior";
      if (years <= 5) return "mid_level";
      if (years <= 8) return "senior";
      if (years <= 12) return "manager";
      return "director";
    }

    // Check level indicators in text
    const levelScores: Record<string, number> = {};

    for (const [level, indicators] of Object.entries(this.LEVEL_INDICATORS)) {
      let score = 0;
      for (const indicator of indicators) {
        const regex = new RegExp(
          `\\b${indicator.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`,
          "gi",
        );
        score += (text.match(regex) || []).length;
      }
      levelScores[level] = score;
    }

    // Find highest scoring level
    const topLevel = Object.entries(levelScores)
      .filter(([_, score]) => score > 0)
      .sort(([_a, scoreA], [_b, scoreB]) => scoreB - scoreA)[0];

    return (topLevel?.[0] as CVCategory["level"]) || "mid_level";
  }

  /**
   * Extract relevant keywords from text
   */
  private static extractRelevantKeywords(text: string): string[] {
    const keywords: string[] = [];

    // Technical skills keywords
    const techKeywords = [
      "javascript",
      "python",
      "java",
      "react",
      "vue",
      "angular",
      "node.js",
      "spring boot",
      "mysql",
      "postgresql",
      "mongodb",
      "redis",
      "aws",
      "azure",
      "docker",
      "kubernetes",
      "git",
      "agile",
      "scrum",
      "ci/cd",
      "rest api",
      "graphql",
      "microservices",
    ];

    for (const keyword of techKeywords) {
      if (text.includes(keyword.toLowerCase())) {
        keywords.push(keyword);
      }
    }

    return keywords.slice(0, 10); // Limit to top 10
  }

  /**
   * Extract experience indicators
   */
  private static extractExperienceIndicators(text: string): string[] {
    const indicators: string[] = [];

    // Company patterns
    const companyPattern =
      /(?:worked at|employed by|experience at)\s+([a-zA-Z0-9\s&.,]+)/gi;
    let match;
    while ((match = companyPattern.exec(text)) !== null) {
      indicators.push(`Experience at ${match[1].trim()}`);
    }

    // Duration patterns
    const durationPattern =
      /(\d+)\s*(year|month)s?\s*(?:of\s*)?(?:experience|exp)/gi;
    while ((match = durationPattern.exec(text)) !== null) {
      indicators.push(`${match[1]} ${match[2]}(s) of experience`);
    }

    return indicators.slice(0, 5); // Limit to top 5
  }

  /**
   * Get keyword weight for scoring
   */
  private static getKeywordWeight(keyword: string): number {
    // Core technical skills get higher weight
    const highWeight = [
      "react",
      "vue",
      "angular",
      "python",
      "java",
      "node.js",
      "aws",
    ];
    const mediumWeight = ["javascript", "typescript", "css", "html", "sql"];

    if (highWeight.includes(keyword.toLowerCase())) return 3;
    if (mediumWeight.includes(keyword.toLowerCase())) return 2;
    return 1;
  }

  /**
   * Get department for position
   */
  private static getDepartmentForPosition(position: string): string {
    for (const [department, positions] of Object.entries(this.DEPARTMENT_MAP)) {
      if (positions.includes(position)) {
        return department;
      }
    }
    return "General";
  }

  /**
   * Get default category when no match found
   */
  private static getDefaultCategory(level: CVCategory["level"]): CVCategory {
    return {
      position: "General",
      level,
      department: "General",
      skills: [],
      confidence: 0.1,
      reasoning: ["Default category - insufficient data for classification"],
    };
  }

  /**
   * Update candidate profile with categorization results
   */
  static async applyCategorization(
    candidateId: string,
    categorization: CategorizationResult,
  ): Promise<void> {
    try {
      const { supabase } = await import("@/integrations/supabase/client");

      const updateData = {
        // Auto-detected position and level
        suggested_position: categorization.primary.position,
        career_level: categorization.primary.level,
        preferred_industries: categorization.primary.department,

        // Skills from categorization
        skills: categorization.keywords_found.join(", "),

        // Metadata
        auto_categorization: {
          primary: categorization.primary,
          alternatives: categorization.alternatives,
          keywords: categorization.keywords_found,
          experience_indicators: categorization.experience_indicators,
          categorized_at: new Date().toISOString(),
          confidence: categorization.primary.confidence,
        },
      };

      const { error } = await supabase
        .from("candidate_profiles")
        .update(updateData)
        .eq("candidate_id", candidateId);

      if (error) {
        console.error("Error applying categorization:", error);
        throw error;
      }

      console.log(
        `✅ Applied categorization for candidate ${candidateId}: ${categorization.primary.position} (${Math.round(categorization.primary.confidence * 100)}%)`,
      );
    } catch (error) {
      console.error("Error in applyCategorization:", error);
      throw error;
    }
  }
}
