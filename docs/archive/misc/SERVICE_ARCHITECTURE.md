# 🏗️ Service Layer Architecture - Email Automator Candidate Flow

## 🎯 Overview

The service layer provides a structured approach to business logic, data access, and external integrations. It follows the **Service Layer Pattern** with consistent error handling, logging, and result formatting.

## 🏛️ Architecture Principles

### Core Principles
1. **Single Responsibility** - Each service handles one domain
2. **Consistent Interface** - Standardized result format
3. **Error Handling** - Comprehensive error management
4. **Logging** - Detailed operation tracking
5. **Type Safety** - Full TypeScript support

### Service Hierarchy

```
BaseService (Abstract)
├── CandidateService
├── AuthService  
├── EmailConfigService
├── DashboardStatsService
├── Voting Services/
│   ├── VoteActService
│   ├── VoteJudgeService
│   ├── VoteScoringService
│   └── VoteEmailService
├── Import Services/
│   ├── BatchImportService
│   ├── EnhancedImportService
│   └── FileProcessingService
└── Utility Services/
    ├── AIConfigService
    ├── GeminiAIService
    └── OCRService
```

## 🔧 BaseService Architecture

### Core Implementation

```typescript
/**
 * Abstract base class providing common functionality for all services
 */
export abstract class BaseService {
  protected serviceName: string;

  constructor(serviceName: string) {
    this.serviceName = serviceName;
    logger.debug(`${serviceName} service initialized`);
  }

  /**
   * Execute operation with standardized error handling and logging
   */
  protected async execute<T>(
    operation: () => Promise<T>,
    operationName: string,
    context?: Record<string, unknown>
  ): Promise<ServiceResult<T>> {
    const startTime = Date.now();
    
    try {
      logger.debug(`${operationName} started`, this.serviceName, { context });

      const result = await operation();
      const duration = Date.now() - startTime;
      
      logger.debug(`${operationName} completed`, this.serviceName, { duration });

      return {
        success: true,
        data: result,
        metadata: { duration, timestamp: new Date().toISOString() }
      };

    } catch (error) {
      const duration = Date.now() - startTime;
      
      logger.error(`${operationName} failed`, this.serviceName, {
        error: error instanceof Error ? error.message : String(error),
        duration,
        context
      });

      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
        metadata: { duration, timestamp: new Date().toISOString() }
      };
    }
  }
}
```

### ServiceResult Interface

```typescript
interface ServiceResult<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  metadata?: {
    duration: number;
    timestamp: string;
    [key: string]: unknown;
  };
}
```

## 📊 Service Categories

### 1. Core Domain Services

#### CandidateService
**Purpose**: Manages candidate lifecycle and operations

```typescript
export class CandidateService extends BaseService {
  constructor() {
    super('CandidateService');
  }

  async getAll(filters?: CandidateFilters): Promise<ServiceResult<Candidate[]>> {
    return this.execute(
      async () => {
        // Database query with filtering
        const query = supabase
          .from('candidates')
          .select('*, applications!inner(*)')
          .eq('deleted', false);

        if (filters?.status) {
          query.eq('applications.status', filters.status);
        }

        const { data, error } = await query;
        if (error) throw error;
        
        return data;
      },
      'getAll',
      { filters }
    );
  }

  async create(candidate: CreateCandidateDto): Promise<ServiceResult<Candidate>> {
    return this.execute(
      async () => {
        // Validation
        this.validateCandidate(candidate);
        
        // Check for duplicates
        await this.checkDuplicateEmail(candidate.email);
        
        // Create candidate
        const { data, error } = await supabase
          .from('candidates')
          .insert(candidate)
          .select()
          .single();

        if (error) throw error;
        return data;
      },
      'create',
      { candidateEmail: candidate.email }
    );
  }

  private validateCandidate(candidate: CreateCandidateDto): void {
    if (!candidate.email || !candidate.fullName) {
      throw new Error('Email and full name are required');
    }
  }

  private async checkDuplicateEmail(email: string): Promise<void> {
    const { data } = await supabase
      .from('candidates')
      .select('id')
      .eq('email', email)
      .eq('deleted', false)
      .single();

    if (data) {
      throw new Error('Candidate with this email already exists');
    }
  }
}
```

### 2. Authentication Services

#### AuthService
**Purpose**: User authentication and session management

```typescript
export class AuthService extends BaseService {
  constructor() {
    super('AuthService');
  }

  async signIn(email: string, password: string): Promise<ServiceResult<User>> {
    return this.execute(
      async () => {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password
        });

        if (error) throw error;
        return data.user;
      },
      'signIn',
      { email }
    );
  }

  async getCurrentUser(): Promise<ServiceResult<User | null>> {
    return this.execute(
      async () => {
        const { data: { user }, error } = await supabase.auth.getUser();
        if (error) throw error;
        return user;
      },
      'getCurrentUser'
    );
  }
}
```

### 3. Voting System Services

#### VoteActService
**Purpose**: Manages voting acts and categories

```typescript
export class VoteActService extends BaseService {
  constructor() {
    super('VoteActService');
  }

  async createAct(act: CreateVoteActDto): Promise<ServiceResult<VoteAct>> {
    return this.execute(
      async () => {
        // Validate voting period
        await this.validateVotingPeriod();
        
        const { data, error } = await supabase
          .from('vote_acts')
          .insert(act)
          .select()
          .single();

        if (error) throw error;
        return data;
      },
      'createAct',
      { actName: act.act_name }
    );
  }

  private async validateVotingPeriod(): Promise<void> {
    const { data: settings } = await supabase
      .from('vote_settings')
      .select('voting_start_time, voting_end_time')
      .single();

    const now = new Date();
    const startTime = new Date(settings?.voting_start_time);
    const endTime = new Date(settings?.voting_end_time);

    if (now < startTime || now > endTime) {
      throw new Error('Voting period is not active');
    }
  }
}
```

### 4. Import and Processing Services

#### BatchImportService
**Purpose**: Handles bulk candidate imports

```typescript
export class BatchImportService extends BaseService {
  constructor() {
    super('BatchImportService');
  }

  async importFromCSV(file: File): Promise<ServiceResult<ImportResult>> {
    return this.execute(
      async () => {
        // Parse CSV
        const candidates = await this.parseCSVFile(file);
        
        // Validate data
        const validationResult = await this.validateCandidates(candidates);
        
        // Process valid candidates
        const importResult = await this.processCandidates(validationResult.valid);
        
        return {
          total: candidates.length,
          imported: importResult.success.length,
          failed: importResult.failed.length,
          errors: [...validationResult.errors, ...importResult.errors]
        };
      },
      'importFromCSV',
      { fileName: file.name, fileSize: file.size }
    );
  }

  private async parseCSVFile(file: File): Promise<CandidateCSVRow[]> {
    return new Promise((resolve, reject) => {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => resolve(results.data),
        error: (error) => reject(error)
      });
    });
  }
}
```

### 5. AI and Processing Services

#### GeminiAIService
**Purpose**: AI-powered text processing and analysis

```typescript
export class GeminiAIService extends BaseService {
  constructor() {
    super('GeminiAIService');
  }

  async extractCVData(text: string): Promise<ServiceResult<CVData>> {
    return this.execute(
      async () => {
        const prompt = this.buildExtractionPrompt(text);
        
        const result = await this.callGeminiAPI({
          model: 'gemini-pro',
          prompt,
          temperature: 0.1
        });

        return this.parseCVResponse(result);
      },
      'extractCVData',
      { textLength: text.length }
    );
  }

  private buildExtractionPrompt(text: string): string {
    return `
      Extract structured data from this CV text:
      
      ${text}
      
      Return JSON format:
      {
        "fullName": "",
        "email": "",
        "phone": "",
        "skills": [],
        "experience": "",
        "education": ""
      }
    `;
  }
}
```

## 🔄 Service Integration Patterns

### Service Container Pattern

```typescript
export class ServiceContainer {
  private static instance: ServiceContainer;
  private services: Map<string, BaseService> = new Map();

  static getInstance(): ServiceContainer {
    if (!ServiceContainer.instance) {
      ServiceContainer.instance = new ServiceContainer();
    }
    return ServiceContainer.instance;
  }

  register<T extends BaseService>(key: string, service: T): void {
    this.services.set(key, service);
  }

  get<T extends BaseService>(key: string): T {
    const service = this.services.get(key);
    if (!service) {
      throw new Error(`Service ${key} not found`);
    }
    return service as T;
  }
}

// Usage
const container = ServiceContainer.getInstance();
container.register('candidateService', new CandidateService());
container.register('authService', new AuthService());

// In components
const candidateService = container.get<CandidateService>('candidateService');
```

### React Hook Integration

```typescript
// Custom hook for service integration
export function useCandidateService() {
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const executeWithToast = async <T,>(
    operation: () => Promise<ServiceResult<T>>,
    successMessage?: string
  ): Promise<T | null> => {
    setIsLoading(true);
    
    try {
      const result = await operation();
      
      if (!result.success) {
        toast({
          title: "Error",
          description: result.error,
          variant: "destructive"
        });
        return null;
      }

      if (successMessage) {
        toast({ title: successMessage });
      }

      return result.data!;
      
    } catch (error) {
      toast({
        title: "Unexpected Error",
        description: "Please try again later",
        variant: "destructive"
      });
      return null;
      
    } finally {
      setIsLoading(false);
    }
  };

  return {
    candidateService,
    isLoading,
    executeWithToast
  };
}

// Component usage
function CandidateForm() {
  const { candidateService, isLoading, executeWithToast } = useCandidateService();

  const handleSubmit = async (data: CreateCandidateDto) => {
    const candidate = await executeWithToast(
      () => candidateService.create(data),
      "Candidate created successfully"
    );

    if (candidate) {
      // Handle success
      onSuccess?.(candidate);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      {/* Form content */}
      <Button type="submit" disabled={isLoading}>
        {isLoading ? 'Creating...' : 'Create Candidate'}
      </Button>
    </form>
  );
}
```

## 📊 Error Handling Strategy

### Error Types

```typescript
export enum ErrorType {
  VALIDATION = 'VALIDATION',
  DATABASE = 'DATABASE', 
  NETWORK = 'NETWORK',
  AUTHORIZATION = 'AUTHORIZATION',
  BUSINESS_LOGIC = 'BUSINESS_LOGIC',
  EXTERNAL_SERVICE = 'EXTERNAL_SERVICE'
}

export class ServiceError extends Error {
  constructor(
    public type: ErrorType,
    message: string,
    public context?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'ServiceError';
  }
}
```

### Error Handler Utility

```typescript
export class ErrorHandler {
  static handle(error: unknown, context?: Record<string, unknown>): ServiceError {
    if (error instanceof ServiceError) {
      return error;
    }

    if (error instanceof Error) {
      // Map common error patterns
      if (error.message.includes('duplicate')) {
        return new ServiceError(ErrorType.VALIDATION, error.message, context);
      }
      
      if (error.message.includes('network')) {
        return new ServiceError(ErrorType.NETWORK, error.message, context);
      }

      return new ServiceError(ErrorType.DATABASE, error.message, context);
    }

    return new ServiceError(
      ErrorType.BUSINESS_LOGIC, 
      'An unexpected error occurred', 
      context
    );
  }
}
```

## 📈 Performance Monitoring

### Service Metrics

```typescript
export class ServiceMetrics {
  private static metrics: Map<string, OperationMetric[]> = new Map();

  static recordOperation(
    serviceName: string,
    operationName: string,
    duration: number,
    success: boolean
  ): void {
    const key = `${serviceName}.${operationName}`;
    const existing = this.metrics.get(key) || [];
    
    existing.push({
      timestamp: Date.now(),
      duration,
      success
    });

    // Keep only last 100 operations
    if (existing.length > 100) {
      existing.splice(0, existing.length - 100);
    }

    this.metrics.set(key, existing);
  }

  static getAverageResponseTime(serviceName: string, operationName: string): number {
    const key = `${serviceName}.${operationName}`;
    const operations = this.metrics.get(key) || [];
    
    if (operations.length === 0) return 0;
    
    const total = operations.reduce((sum, op) => sum + op.duration, 0);
    return total / operations.length;
  }

  static getSuccessRate(serviceName: string, operationName: string): number {
    const key = `${serviceName}.${operationName}`;
    const operations = this.metrics.get(key) || [];
    
    if (operations.length === 0) return 1;
    
    const successful = operations.filter(op => op.success).length;
    return successful / operations.length;
  }
}
```

## 🧪 Testing Services

### Service Testing Pattern

```typescript
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { candidateService } from '@/services/candidateService';

// Mock Supabase
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          single: vi.fn()
        }))
      })),
      insert: vi.fn(() => ({
        select: vi.fn(() => ({
          single: vi.fn()
        }))
      }))
    }))
  }
}));

describe('CandidateService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('create', () => {
    it('should create candidate successfully', async () => {
      // Arrange
      const candidateData = {
        fullName: 'John Doe',
        email: 'john@example.com'
      };

      const mockResult = { id: '1', ...candidateData };
      
      supabase.from().insert().select().single.mockResolvedValue({
        data: mockResult,
        error: null
      });

      // Act
      const result = await candidateService.create(candidateData);

      // Assert
      expect(result.success).toBe(true);
      expect(result.data).toEqual(mockResult);
    });

    it('should handle validation errors', async () => {
      // Arrange
      const invalidData = { fullName: 'John Doe' }; // Missing email

      // Act
      const result = await candidateService.create(invalidData);

      // Assert
      expect(result.success).toBe(false);
      expect(result.error).toContain('Email and full name are required');
    });
  });
});
```

## 🔧 Service Configuration

### Service Registry

```typescript
// services/index.ts
export const serviceRegistry = {
  // Core services
  candidate: candidateService,
  auth: authService,
  emailConfig: emailConfigService,
  dashboardStats: dashboardStatsService,
  
  // Voting services
  voteAct: voteActService,
  voteJudge: voteJudgeService,
  voteScoring: voteScoringService,
  voteEmail: voteEmailService,
  
  // Import services
  batchImport: batchImportService,
  enhancedImport: enhancedImportService,
  fileProcessing: fileProcessingService,
  
  // AI services
  geminiAI: geminiAIService,
  ocr: ocrService,
  aiConfig: aiConfigService
};

export type ServiceRegistry = typeof serviceRegistry;
export type ServiceKey = keyof ServiceRegistry;
```

---

**📝 Last Updated**: August 27, 2025  
**📋 Status**: Complete  
**🎯 Purpose**: Provide structured, maintainable, and testable business logic layer