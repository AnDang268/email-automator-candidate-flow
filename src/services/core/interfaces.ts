/**
 * 📋 SERVICE INTERFACES - CONTRACT DEFINITIONS
 *
 * Service contracts defining the public API for all services
 */

import type { Database } from "@/integrations/supabase/types";

// Common types
export type CandidateRow = Database["public"]["Tables"]["candidates"]["Row"];
export type ApplicationRow =
  Database["public"]["Tables"]["applications"]["Row"];
export type CandidateInsert =
  Database["public"]["Tables"]["candidates"]["Insert"];
export type CandidateUpdate =
  Database["public"]["Tables"]["candidates"]["Update"];

export interface ServiceResult<T> {
  success: boolean;
  data?: T;
  error?: string;
  metadata?: Record<string, unknown>;
}

export interface PaginationParams {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

export interface FilterParams {
  search?: string;
  status?: string;
  department?: string;
  dateFrom?: string;
  dateTo?: string;
}

// Core Service Interfaces

export interface ICandidateService {
  // Read operations
  getById(id: string): Promise<ServiceResult<CandidateRow>>;
  getAll(
    params?: PaginationParams & FilterParams,
  ): Promise<ServiceResult<CandidateRow[]>>;
  search(query: string): Promise<ServiceResult<CandidateRow[]>>;

  // Write operations
  create(data: CandidateInsert): Promise<ServiceResult<CandidateRow>>;
  update(
    id: string,
    data: CandidateUpdate,
  ): Promise<ServiceResult<CandidateRow>>;
  delete(id: string): Promise<ServiceResult<void>>;

  // Bulk operations
  createBatch(data: CandidateInsert[]): Promise<ServiceResult<CandidateRow[]>>;
  updateBatch(
    updates: Array<{ id: string; data: CandidateUpdate }>,
  ): Promise<ServiceResult<CandidateRow[]>>;
}

export interface IAuthService {
  // Authentication
  signIn(
    email: string,
    password: string,
  ): Promise<ServiceResult<{ user: unknown; session: unknown }>>;
  signOut(): Promise<ServiceResult<void>>;
  getCurrentUser(): Promise<ServiceResult<unknown>>;

  // User management
  createUser(data: {
    email: string;
    password: string;
    fullName: string;
  }): Promise<ServiceResult<unknown>>;
  updateProfile(data: Record<string, unknown>): Promise<ServiceResult<unknown>>;
  changePassword(newPassword: string): Promise<ServiceResult<void>>;
}

export interface IEmailService {
  // Template management
  getTemplates(): Promise<ServiceResult<unknown[]>>;
  createTemplate(data: unknown): Promise<ServiceResult<unknown>>;
  updateTemplate(id: string, data: unknown): Promise<ServiceResult<unknown>>;

  // Email operations
  sendEmail(
    to: string,
    templateId: string,
    variables: Record<string, unknown>,
  ): Promise<ServiceResult<void>>;
  sendBulkEmail(
    recipients: string[],
    templateId: string,
    variables: Record<string, unknown>,
  ): Promise<ServiceResult<void>>;
  getEmailStatus(id: string): Promise<ServiceResult<unknown>>;
}

export interface IImportService {
  // File import
  importFromCSV(
    file: File,
  ): Promise<ServiceResult<{ imported: number; errors: string[] }>>;
  importFromExcel(
    file: File,
  ): Promise<ServiceResult<{ imported: number; errors: string[] }>>;
  importFromPDF(
    file: File,
  ): Promise<ServiceResult<{ extracted: unknown; confidence: number }>>;

  // Validation
  validateImportData(
    data: unknown[],
  ): Promise<ServiceResult<{ valid: unknown[]; invalid: unknown[] }>>;
  previewImport(
    file: File,
  ): Promise<ServiceResult<{ preview: unknown[]; totalRows: number }>>;
}

export interface IExportService {
  // Export operations
  exportToCSV(
    data: unknown[],
    options?: { filename?: string },
  ): Promise<ServiceResult<Blob>>;
  exportToExcel(
    data: unknown[],
    options?: { filename?: string; sheetName?: string },
  ): Promise<ServiceResult<Blob>>;
  exportToPDF(data: unknown[], template?: string): Promise<ServiceResult<Blob>>;

  // Report generation
  generateReport(
    type: string,
    filters?: FilterParams,
  ): Promise<ServiceResult<Blob>>;
}

export interface IPDFService {
  // Text extraction
  extractText(
    file: File,
  ): Promise<ServiceResult<{ text: string; confidence: number }>>;
  extractStructuredData(
    file: File,
  ): Promise<
    ServiceResult<{ data: Record<string, unknown>; confidence: number }>
  >;

  // Language detection
  detectLanguage(
    text: string,
  ): Promise<ServiceResult<{ language: string; confidence: number }>>;

  // CV parsing
  parseCV(file: File): Promise<
    ServiceResult<{
      personalInfo: Record<string, unknown>;
      experience: unknown[];
      education: unknown[];
      skills: string[];
    }>
  >;
}

export interface IAIService {
  // AI operations
  generateContent(
    prompt: string,
    context?: Record<string, unknown>,
  ): Promise<ServiceResult<string>>;
  extractInformation(
    text: string,
    schema: Record<string, unknown>,
  ): Promise<ServiceResult<Record<string, unknown>>>;
  translateText(
    text: string,
    targetLanguage: string,
  ): Promise<ServiceResult<string>>;

  // Configuration
  updateConfig(config: Record<string, unknown>): Promise<ServiceResult<void>>;
}

// Voting System Interfaces

export interface IVoteService {
  // Vote management
  createVote(data: unknown): Promise<ServiceResult<unknown>>;
  updateVote(id: string, data: unknown): Promise<ServiceResult<unknown>>;
  deleteVote(id: string): Promise<ServiceResult<void>>;

  // Voting operations
  castVote(
    voteId: string,
    candidateId: string,
    score: number,
  ): Promise<ServiceResult<void>>;
  getVoteResults(voteId: string): Promise<ServiceResult<unknown>>;
}

export interface IVoteScoringService {
  // Scoring operations
  calculateScores(voteId: string): Promise<ServiceResult<unknown[]>>;
  generateRankings(voteId: string): Promise<ServiceResult<unknown[]>>;
  exportResults(
    voteId: string,
    format: "csv" | "excel" | "pdf",
  ): Promise<ServiceResult<Blob>>;
}

// Cache Service Interface
export interface ICacheService {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T, ttl?: number): Promise<void>;
  delete(key: string): Promise<void>;
  clear(): Promise<void>;
  has(key: string): Promise<boolean>;
}

// Event Service Interface
export interface IEventService {
  emit(eventName: string, data: unknown): void;
  on(eventName: string, handler: (data: unknown) => void): void;
  off(eventName: string, handler: (data: unknown) => void): void;
  once(eventName: string, handler: (data: unknown) => void): void;
}

// Validation Service Interface
export interface IValidationService {
  validateEmail(email: string): boolean;
  validatePhone(phone: string): boolean;
  validateRequired(
    value: unknown,
    fieldName: string,
  ): { valid: boolean; error?: string };
  validateSchema(
    data: unknown,
    schema: unknown,
  ): { valid: boolean; errors: string[] };
}
