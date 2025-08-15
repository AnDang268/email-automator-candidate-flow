# 🏗️ KTT COMPLETE ENTERPRISE CODEBASE STANDARDS

**Version**: 3.2  
**Last Updated**: January 15, 2025  
**Technology Stack**: Supabase + TypeScript + React + Vite + Node.js + AI + Vercel  
**Target**: Cross-platform Enterprise Solutions  
**Current Project**: Email Automator Candidate Flow System

---

## 📋 TABLE OF CONTENTS

1. [🎯 Architecture Overview](#-architecture-overview)
2. [🔧 Frontend Standards (Next.js + TypeScript)](#-frontend-standards-nextjs--typescript)
3. [⚙️ Backend Standards (Node.js + Supabase)](#️-backend-standards-nodejs--supabase)
4. [🌐 API Design & Conventions](#-api-design--conventions)
5. [🤖 AI Integration Standards](#-ai-integration-standards)
6. [🎨 UI/UX Design System](#-uiux-design-system)
7. [✅ Validation & Error Handling](#-validation--error-handling)
8. [🔐 Security & Authentication](#-security--authentication)
9. [🚀 Performance & Optimization](#-performance--optimization)
10. [🧪 Testing & Quality Assurance](#-testing--quality-assurance)
11. [📦 Deployment & CI/CD](#-deployment--cicd)
12. [📚 Documentation & Code Standards](#-documentation--code-standards)
13. [🔄 Cross-Platform Adaptation](#-cross-platform-adaptation)

---

## 🎯 ARCHITECTURE OVERVIEW

### 🏛️ Enterprise Monorepo Structure
```
ktt-enterprise/
├── apps/
│   ├── web/                    # Next.js Main Application
│   ├── admin/                  # Admin Dashboard (Next.js)
│   ├── api/                    # Standalone API (Node.js/Express)
│   ├── mobile/                 # React Native/Expo
│   └── automation/             # N8N Workflows & Scripts
├── packages/
│   ├── ui/                     # Shared UI Components (React + Tailwind)
│   ├── types/                  # TypeScript Definitions
│   ├── utils/                  # Shared Utilities
│   ├── config/                 # Configuration Management
│   ├── database/               # Supabase Client & Types
│   ├── auth/                   # Authentication Utils
│   ├── validation/             # Zod Schemas
│   ├── ai/                     # AI Integration Layer
│   ├── monitoring/             # Performance & Error Tracking
│   └── testing/                # Test Utilities
├── infrastructure/
│   ├── docker/                 # Docker Configurations
│   ├── k8s/                    # Kubernetes Manifests (if needed)
│   ├── terraform/              # Infrastructure as Code
│   └── monitoring/             # Grafana, Prometheus configs
├── automation/
│   ├── n8n/
│   │   ├── workflows/          # JSON workflow exports
│   │   ├── credentials/        # Encrypted credentials
│   │   ├── webhooks/           # Webhook handlers
│   │   └── custom-nodes/       # Custom N8N nodes
│   ├── scripts/
│   │   ├── data-sync/          # Data synchronization
│   │   ├── backup/             # Automated backups
│   │   ├── deployment/         # Deployment automation
│   │   └── ai-processing/      # AI workflow scripts
│   └── monitoring/             # Health checks & alerts
├── database/
│   ├── supabase/
│   │   ├── migrations/         # SQL migrations
│   │   ├── functions/          # Edge functions
│   │   ├── policies/           # RLS policies
│   │   ├── triggers/           # Database triggers
│   │   └── types/              # Generated TypeScript types
│   └── seeds/                  # Seed data
├── docs/
│   ├── api/                    # API Documentation
│   ├── components/             # Component Documentation
│   ├── workflows/              # Process Documentation
│   └── deployment/             # Deployment Guides
├── tools/
│   ├── eslint-config/          # ESLint Rules
│   ├── prettier-config/        # Code Formatting
│   ├── tsconfig/               # TypeScript Config
│   ├── cli/                    # Custom CLI Tools
│   └── generators/             # Code Generators
├── .github/                    # GitHub Actions & Templates
├── turbo.json                  # Turbo Monorepo Config
├── package.json                # Root Dependencies
└── vercel.json                 # Deployment Config
```

### 🔗 Technology Stack Matrix
| Layer | Primary | Secondary | Purpose |
|-------|---------|-----------|---------|
| **Frontend** | Next.js 14+ (App Router) | React 18, TypeScript | Web Applications |
| **Mobile** | React Native/Expo | TypeScript | Cross-platform Mobile |
| **Backend** | Node.js + Express | TypeScript, Fastify | API Services |
| **Database** | Supabase (PostgreSQL) | Prisma ORM | Data Layer |
| **Authentication** | Supabase Auth | NextAuth.js | Identity Management |
| **Real-time** | Supabase Realtime | WebSocket | Live Updates |
| **File Storage** | Supabase Storage | AWS S3 | Asset Management |
| **AI/ML** | OpenAI GPT, Google Gemini | LangChain, Pinecone | AI Features |
| **Automation** | N8N Workflows | Node.js Scripts | Business Automation |
| **Styling** | Tailwind CSS | shadcn/ui | Design System |
| **State Management** | Zustand | React Query/TanStack | Client State |
| **Forms** | React Hook Form | Zod Validation | Data Input |
| **Testing** | Vitest, Playwright | React Testing Library | Quality Assurance |
| **Deployment** | Vercel | Docker, K8s | Infrastructure |
| **Monitoring** | Sentry | Grafana, DataDog | Observability |
| **CI/CD** | GitHub Actions | Vercel Deploy | Automation |

---

## 🔧 FRONTEND STANDARDS (Next.js + TypeScript)

### 1. Project Structure & File Naming
```typescript
// apps/web/src/app/ (Next.js 14+ App Router)
app/
├── globals.css                     // Global styles
├── layout.tsx                      // Root layout
├── loading.tsx                     // Global loading UI
├── error.tsx                       // Global error UI
├── not-found.tsx                   // 404 page
├── page.tsx                        // Home page
├── (auth)/                         // Route groups
│   ├── login/
│   │   ├── page.tsx                // Login page
│   │   └── loading.tsx             // Login loading
│   └── register/
│       └── page.tsx
├── dashboard/
│   ├── layout.tsx                  // Dashboard layout
│   ├── page.tsx                    // Dashboard home
│   ├── candidates/
│   │   ├── page.tsx                // List view
│   │   ├── loading.tsx             // List loading
│   │   ├── [id]/
│   │   │   ├── page.tsx            // Detail view
│   │   │   ├── edit/
│   │   │   │   └── page.tsx        // Edit form
│   │   │   └── loading.tsx
│   │   └── new/
│   │       └── page.tsx            // Create form
│   └── applications/
│       ├── page.tsx
│       └── [id]/
│           └── page.tsx
├── api/                            // API Routes
│   ├── auth/
│   │   └── route.ts
│   ├── candidates/
│   │   ├── route.ts                // GET, POST /api/candidates
│   │   └── [id]/
│   │       └── route.ts            // GET, PUT, DELETE /api/candidates/[id]
│   ├── ai/
│   │   ├── chat/
│   │   │   └── route.ts            // AI Chat endpoint
│   │   ├── extract/
│   │   │   └── route.ts            // CV extraction
│   │   └── analyze/
│   │       └── route.ts            // Data analysis
│   ├── n8n/
│   │   └── webhook/
│   │       └── route.ts            // N8N webhook handlers
│   └── health/
│       └── route.ts                // Health check
└── components/                     // Shared components
    ├── ui/                         // Base UI components
    ├── forms/                      // Form components
    ├── layouts/                    // Layout components
    └── features/                   // Feature-specific components
```

### 2. Component Architecture & Naming Conventions
```typescript
// packages/ui/src/components/Button/Button.tsx
import React from 'react';
import { cn } from '@repo/utils';
import { VariantProps, cva } from 'class-variance-authority';

// ✅ Button variants using CVA
const buttonVariants = cva(
  'inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none ring-offset-background',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-primary/90',
        destructive: 'bg-destructive text-destructive-foreground hover:bg-destructive/90',
        outline: 'border border-input hover:bg-accent hover:text-accent-foreground',
        secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
        ghost: 'hover:bg-accent hover:text-accent-foreground',
        link: 'underline-offset-4 hover:underline text-primary',
      },
      size: {
        default: 'h-10 py-2 px-4',
        sm: 'h-9 px-3 rounded-md',
        lg: 'h-11 px-8 rounded-md',
        icon: 'h-10 w-10',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

// ✅ TypeScript interface with proper naming
export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
  icon?: React.ReactNode;
}

// ✅ Forward ref pattern for better composition
export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, loading, icon, children, disabled, ...props }, ref) => {
    return (
      <button
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        disabled={disabled || loading}
        {...props}
      >
        {loading && (
          <svg className="mr-2 h-4 w-4 animate-spin" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
        )}
        {icon && !loading && <span className="mr-2">{icon}</span>}
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';

// ✅ Export variants for external use
export { buttonVariants };
```

### 3. State Management with Zustand
```typescript
// packages/utils/src/stores/useAuthStore.ts
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { User } from '@repo/types';

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

interface AuthActions {
  setUser: (user: User | null) => void;
  setToken: (token: string | null) => void;
  login: (user: User, token: string) => void;
  logout: () => void;
  setLoading: (loading: boolean) => void;
}

export const useAuthStore = create<AuthState & AuthActions>()(
  persist(
    (set, get) => ({
      // State
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,

      // Actions
      setUser: (user) => set({ user, isAuthenticated: !!user }),
      setToken: (token) => set({ token }),
      login: (user, token) => set({ user, token, isAuthenticated: true }),
      logout: () => set({ user: null, token: null, isAuthenticated: false }),
      setLoading: (isLoading) => set({ isLoading }),
    }),
    {
      name: 'auth-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ user: state.user, token: state.token, isAuthenticated: state.isAuthenticated }),
    }
  )
);
```

### 4. Form Components with Validation
```typescript
// packages/ui/src/components/Form/FormField.tsx
import React from 'react';
import { useFormContext, Controller } from 'react-hook-form';
import { cn } from '@repo/utils';

export interface FormFieldProps {
  name: string;
  label: string;
  description?: string;
  required?: boolean;
  className?: string;
  children: (field: any) => React.ReactNode;
}

export function FormField({ name, label, description, required, className, children }: FormFieldProps) {
  const { control, formState: { errors } } = useFormContext();
  const error = errors[name];

  return (
    <div className={cn('space-y-2', className)}>
      <label htmlFor={name} className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
        {label}
        {required && <span className="text-destructive ml-1">*</span>}
      </label>
      
      <Controller
        name={name}
        control={control}
        render={({ field }) => children(field)}
      />
      
      {description && (
        <p className="text-sm text-muted-foreground">{description}</p>
      )}
      
      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error.message}
        </p>
      )}
    </div>
  );
}
```

---

## ⚙️ BACKEND STANDARDS (Node.js + Supabase)

### 1. API Route Structure & Patterns
```typescript
// apps/web/src/app/api/candidates/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createSupabaseServer } from '@repo/database/server';
import { validateRequest } from '@repo/auth';
import { CreateCandidateSchema, UpdateCandidateSchema } from '@repo/validation';
import { ApiResponse, PaginationParams } from '@repo/types';
import { withErrorHandler } from '@repo/utils/api';
import { rateLimiter } from '@repo/utils/rate-limit';

// ✅ Request validation schemas
const GetCandidatesQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
  search: z.string().optional(),
  source: z.enum(['direct', 'linkedin', 'referral', 'job_board', 'website']).optional(),
  status: z.enum(['active', 'blacklisted', 'hired', 'inactive']).optional(),
  sortBy: z.enum(['created_at', 'updated_at', 'full_name', 'experience_years']).default('created_at'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

// ✅ GET /api/candidates - List with advanced filtering
export async function GET(request: NextRequest) {
  return withErrorHandler(async () => {
    // Rate limiting
    const rateLimitResult = await rateLimiter.check(request, 100, '1m');
    if (!rateLimitResult.success) {
      return NextResponse.json(
        { error: 'Too many requests', retryAfter: rateLimitResult.retryAfter },
        { status: 429 }
      );
    }

    // Authentication
    const { user } = await validateRequest();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Permission check
    if (!user.permissions.includes('candidates:read') && user.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Parse and validate query parameters
    const { searchParams } = new URL(request.url);
    const queryParams = GetCandidatesQuerySchema.parse({
      page: searchParams.get('page'),
      limit: searchParams.get('limit'),
      search: searchParams.get('search'),
      source: searchParams.get('source'),
      status: searchParams.get('status'),
      sortBy: searchParams.get('sortBy'),
      sortOrder: searchParams.get('sortOrder'),
    });

    const { page, limit, search, source, status, sortBy, sortOrder } = queryParams;
    const offset = (page - 1) * limit;

    const supabase = createSupabaseServer();
    
    // Build query with filters
    let query = supabase
      .from('candidates')
      .select(`
        *,
        applications!inner(
          count,
          position:positions(title)
        )
      `, { count: 'exact' })
      .eq('org_id', user.org_id)
      .is('deleted_at', null);

    // Apply filters
    if (search) {
      query = query.or(
        `full_name.ilike.%${search}%,email.ilike.%${search}%,current_position.ilike.%${search}%`
      );
    }

    if (source) {
      query = query.eq('source', source);
    }

    if (status) {
      query = query.eq('status', status);
    }

    // Apply sorting and pagination
    query = query
      .order(sortBy, { ascending: sortOrder === 'asc' })
      .range(offset, offset + limit - 1);

    const { data: candidates, error, count } = await query;

    if (error) {
      console.error('Supabase error:', error);
      return NextResponse.json({ error: 'Database error' }, { status: 500 });
    }

    const response: ApiResponse<typeof candidates> = {
      data: candidates || [],
      meta: {
        page,
        limit,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / limit),
        hasNext: page * limit < (count || 0),
        hasPrev: page > 1,
      },
      success: true,
    };

    return NextResponse.json(response);
  });
}

// ✅ POST /api/candidates - Create with validation
export async function POST(request: NextRequest) {
  return withErrorHandler(async () => {
    const { user } = await validateRequest();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!user.permissions.includes('candidates:create') && user.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const validatedData = CreateCandidateSchema.parse(body);

    const supabase = createSupabaseServer();
    
    // Check for duplicate email
    const { data: existingCandidate } = await supabase
      .from('candidates')
      .select('id')
      .eq('org_id', user.org_id)
      .eq('email', validatedData.email)
      .is('deleted_at', null)
      .single();

    if (existingCandidate) {
      return NextResponse.json({ error: 'Candidate with this email already exists' }, { status: 409 });
    }

    // Create candidate
    const { data: candidate, error } = await supabase
      .from('candidates')
      .insert({
        ...validatedData,
        org_id: user.org_id,
        created_by: user.id,
      })
      .select()
      .single();

    if (error) {
      console.error('Supabase error:', error);
      return NextResponse.json({ error: 'Failed to create candidate' }, { status: 500 });
    }

    // Trigger automation workflow
    try {
      await fetch(`${process.env.N8N_WEBHOOK_URL}/candidate-created`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'X-API-Key': process.env.N8N_API_KEY || '',
        },
        body: JSON.stringify({ 
          candidateId: candidate.id, 
          orgId: user.org_id,
          createdBy: user.id,
        }),
      });
    } catch (error) {
      console.error('Failed to trigger automation:', error);
      // Don't fail the request if automation fails
    }

    const response: ApiResponse<typeof candidate> = {
      data: candidate,
      success: true,
    };

    return NextResponse.json(response, { status: 201 });
  });
}
```

### 2. Database Service Layer
```typescript
// packages/database/src/services/candidate.service.ts
import { createSupabaseServer } from '../server';
import { Database } from '../types';
import { CreateCandidateData, UpdateCandidateData, CandidateFilters } from '@repo/types';

type CandidateRow = Database['public']['Tables']['candidates']['Row'];
type CandidateInsert = Database['public']['Tables']['candidates']['Insert'];
type CandidateUpdate = Database['public']['Tables']['candidates']['Update'];

export class CandidateService {
  private supabase = createSupabaseServer();

  async findMany(orgId: string, filters: CandidateFilters = {}) {
    const {
      page = 1,
      limit = 20,
      search,
      source,
      status,
      skills,
      sortBy = 'created_at',
      sortOrder = 'desc'
    } = filters;

    const offset = (page - 1) * limit;

    let query = this.supabase
      .from('candidates')
      .select(`
        *,
        applications(
          id,
          status,
          position:positions(title, department)
        )
      `, { count: 'exact' })
      .eq('org_id', orgId)
      .is('deleted_at', null);

    // Apply filters
    if (search) {
      query = query.or(
        `full_name.ilike.%${search}%,email.ilike.%${search}%,current_position.ilike.%${search}%,current_company.ilike.%${search}%`
      );
    }

    if (source) {
      query = query.eq('source', source);
    }

    if (status) {
      query = query.eq('status', status);
    }

    if (skills && skills.length > 0) {
      query = query.overlaps('skills', skills);
    }

    // Sorting and pagination
    query = query
      .order(sortBy, { ascending: sortOrder === 'asc' })
      .range(offset, offset + limit - 1);

    const result = await query;
    
    if (result.error) {
      throw new Error(`Failed to fetch candidates: ${result.error.message}`);
    }

    return {
      data: result.data || [],
      count: result.count || 0,
      page,
      limit,
      totalPages: Math.ceil((result.count || 0) / limit),
    };
  }

  async findById(id: string, orgId: string) {
    const { data, error } = await this.supabase
      .from('candidates')
      .select(`
        *,
        applications(
          id,
          status,
          submitted_at,
          position:positions(title, department)
        ),
        documents(id, file_name, file_url, file_type, uploaded_at)
      `)
      .eq('id', id)
      .eq('org_id', orgId)
      .is('deleted_at', null)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return null; // Not found
      }
      throw new Error(`Failed to fetch candidate: ${error.message}`);
    }

    return data;
  }

  async create(data: CreateCandidateData, orgId: string, createdBy: string) {
    const candidateData: CandidateInsert = {
      ...data,
      org_id: orgId,
      created_by: createdBy,
    };

    const { data: candidate, error } = await this.supabase
      .from('candidates')
      .insert(candidateData)
      .select()
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new Error('Candidate with this email already exists');
      }
      throw new Error(`Failed to create candidate: ${error.message}`);
    }

    return candidate;
  }

  async update(id: string, data: UpdateCandidateData, orgId: string) {
    const updateData: CandidateUpdate = {
      ...data,
      updated_at: new Date().toISOString(),
    };

    const { data: candidate, error } = await this.supabase
      .from('candidates')
      .update(updateData)
      .eq('id', id)
      .eq('org_id', orgId)
      .is('deleted_at', null)
      .select()
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        throw new Error('Candidate not found');
      }
      throw new Error(`Failed to update candidate: ${error.message}`);
    }

    return candidate;
  }

  async delete(id: string, orgId: string) {
    // Soft delete
    const { error } = await this.supabase
      .from('candidates')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', id)
      .eq('org_id', orgId)
      .is('deleted_at', null);

    if (error) {
      throw new Error(`Failed to delete candidate: ${error.message}`);
    }

    return true;
  }

  async search(query: string, orgId: string, limit = 10) {
    const { data, error } = await this.supabase
      .from('candidates')
      .select('id, full_name, email, current_position, current_company, photo_url')
      .eq('org_id', orgId)
      .is('deleted_at', null)
      .or(`full_name.ilike.%${query}%,email.ilike.%${query}%,current_position.ilike.%${query}%`)
      .limit(limit);

    if (error) {
      throw new Error(`Search failed: ${error.message}`);
    }

    return data || [];
  }
}

export const candidateService = new CandidateService();
```

---

## 🤖 AI INTEGRATION STANDARDS

### 1. AI Service Architecture
```typescript
// packages/ai/src/services/openai.service.ts
import OpenAI from 'openai';
import { ChatCompletionMessageParam } from 'openai/resources/chat/completions';

export interface AIResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
  metadata?: Record<string, any>;
}

export class OpenAIService {
  private client: OpenAI;

  constructor() {
    this.client = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
  }

  async chat(
    messages: ChatMessage[],
    options: {
      model?: string;
      temperature?: number;
      maxTokens?: number;
      stream?: boolean;
    } = {}
  ): Promise<AIResponse<string>> {
    try {
      const {
        model = 'gpt-4-turbo-preview',
        temperature = 0.7,
        maxTokens = 1000,
        stream = false,
      } = options;

      const chatMessages: ChatCompletionMessageParam[] = messages.map(msg => ({
        role: msg.role,
        content: msg.content,
      }));

      const completion = await this.client.chat.completions.create({
        model,
        messages: chatMessages,
        temperature,
        max_tokens: maxTokens,
        stream,
      });

      const content = completion.choices[0]?.message?.content || '';
      const usage = completion.usage;

      return {
        success: true,
        data: content,
        usage: usage ? {
          promptTokens: usage.prompt_tokens,
          completionTokens: usage.completion_tokens,
          totalTokens: usage.total_tokens,
        } : undefined,
      };
    } catch (error: any) {
      console.error('OpenAI chat error:', error);
      return {
        success: false,
        error: error.message || 'AI service error',
      };
    }
  }

  async extractCVData(cvText: string): Promise<AIResponse<any>> {
    const systemPrompt = `You are an expert CV/Resume parser. Extract structured data from the provided CV text and return it in JSON format.

Required fields:
- full_name: string
- email: string
- phone: string
- experience_years: number
- current_position: string
- current_company: string
- skills: string[] (array of skills)
- education: object[] (degree, institution, year)
- work_experience: object[] (position, company, duration, description)

Return only valid JSON, no additional text.`;

    const result = await this.chat([
      { role: 'system', content: systemPrompt },
      { role: 'user', content: `Parse this CV:\n\n${cvText}` }
    ], {
      model: 'gpt-4-turbo-preview',
      temperature: 0.1,
      maxTokens: 2000,
    });

    if (!result.success) {
      return result;
    }

    try {
      const parsedData = JSON.parse(result.data!);
      return {
        success: true,
        data: parsedData,
        usage: result.usage,
      };
    } catch (parseError) {
      return {
        success: false,
        error: 'Failed to parse CV data',
      };
    }
  }

  async generateInterviewQuestions(
    position: string,
    candidateProfile: any,
    questionCount = 5
  ): Promise<AIResponse<string[]>> {
    const systemPrompt = `You are an expert HR interviewer. Generate ${questionCount} relevant interview questions for a candidate.

Consider:
- Position requirements
- Candidate's background and experience
- Mix of technical, behavioral, and situational questions
- Progressive difficulty levels

Return as JSON array of strings.`;

    const userPrompt = `Position: ${position}
Candidate Profile: ${JSON.stringify(candidateProfile, null, 2)}`;

    const result = await this.chat([
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ], {
      temperature: 0.8,
      maxTokens: 1000,
    });

    if (!result.success) {
      return result;
    }

    try {
      const questions = JSON.parse(result.data!);
      return {
        success: true,
        data: questions,
        usage: result.usage,
      };
    } catch (parseError) {
      return {
        success: false,
        error: 'Failed to parse interview questions',
      };
    }
  }
}

export const openAIService = new OpenAIService();
```

### 2. AI Integration in API Routes
```typescript
// apps/web/src/app/api/ai/extract-cv/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { openAIService } from '@repo/ai/services/openai.service';
import { validateRequest } from '@repo/auth';
import { withErrorHandler } from '@repo/utils/api';

const ExtractCVSchema = z.object({
  cvText: z.string().min(100, 'CV text must be at least 100 characters'),
  candidateId: z.string().uuid().optional(),
});

export async function POST(request: NextRequest) {
  return withErrorHandler(async () => {
    const { user } = await validateRequest();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { cvText, candidateId } = ExtractCVSchema.parse(body);

    // Extract CV data using AI
    const extractionResult = await openAIService.extractCVData(cvText);
    
    if (!extractionResult.success) {
      return NextResponse.json({
        error: 'Failed to extract CV data',
        details: extractionResult.error,
      }, { status: 500 });
    }

    // Validate and clean extracted data
    const extractedData = extractionResult.data;
    
    // Optional: Update candidate record if candidateId provided
    if (candidateId) {
      const supabase = createSupabaseServer();
      await supabase
        .from('candidates')
        .update({
          full_name: extractedData.full_name || undefined,
          email: extractedData.email || undefined,
          phone: extractedData.phone || undefined,
          experience_years: extractedData.experience_years || undefined,
          current_position: extractedData.current_position || undefined,
          current_company: extractedData.current_company || undefined,
          skills: extractedData.skills || [],
          updated_at: new Date().toISOString(),
        })
        .eq('id', candidateId)
        .eq('org_id', user.org_id);
    }

    return NextResponse.json({
      data: extractedData,
      metadata: {
        tokensUsed: extractionResult.usage?.totalTokens,
        confidence: calculateConfidence(extractedData),
      },
      success: true,
    });
  });
}

function calculateConfidence(data: any): number {
  let score = 0;
  const requiredFields = ['full_name', 'email', 'phone', 'experience_years'];
  
  requiredFields.forEach(field => {
    if (data[field]) score += 25;
  });
  
  return Math.min(score, 100);
}
```

---

## 🎨 UI/UX DESIGN SYSTEM

### 1. Design Tokens & Theme System
```typescript
// packages/config/src/design-tokens.ts
export const designTokens = {
  colors: {
    // Brand Colors
    brand: {
      primary: {
        50: '#fff1f1',
        100: '#ffe1e1',
        200: '#ffc7c7',
        300: '#ffa0a0',
        400: '#ff6b6b',
        500: '#ff3333',
        600: '#ed1515',
        700: '#cc0c0c',
        800: '#a70f0f',
        900: '#8a1414',
        950: '#4c0505',
      },
      secondary: {
        50: '#f8fafc',
        100: '#f1f5f9',
        200: '#e2e8f0',
        300: '#cbd5e1',
        400: '#94a3b8',
        500: '#64748b',
        600: '#475569',
        700: '#334155',
        800: '#1e293b',
        900: '#0f172a',
        950: '#020617',
      },
    },

    // Semantic Colors
    semantic: {
      success: {
        50: '#f0fdf4',
        500: '#22c55e',
        600: '#16a34a',
        700: '#15803d',
      },
      warning: {
        50: '#fffbeb',
        500: '#f59e0b',
        600: '#d97706',
        700: '#b45309',
      },
      error: {
        50: '#fef2f2',
        500: '#ef4444',
        600: '#dc2626',
        700: '#b91c1c',
      },
      info: {
        50: '#eff6ff',
        500: '#3b82f6',
        600: '#2563eb',
        700: '#1d4ed8',
      },
    },
  },

  typography: {
    fontFamily: {
      sans: ['Inter', 'system-ui', 'sans-serif'],
      mono: ['JetBrains Mono', 'Consolas', 'monospace'],
      display: ['Cal Sans', 'Inter', 'system-ui', 'sans-serif'],
    },
    fontSize: {
      xs: ['0.75rem', { lineHeight: '1.4' }],
      sm: ['0.875rem', { lineHeight: '1.4' }],
      base: ['1rem', { lineHeight: '1.5' }],
      lg: ['1.125rem', { lineHeight: '1.5' }],
      xl: ['1.25rem', { lineHeight: '1.4' }],
      '2xl': ['1.5rem', { lineHeight: '1.3' }],
      '3xl': ['1.875rem', { lineHeight: '1.3' }],
      '4xl': ['2.25rem', { lineHeight: '1.2' }],
      '5xl': ['3rem', { lineHeight: '1.1' }],
      '6xl': ['3.75rem', { lineHeight: '1' }],
    },
  },

  spacing: {
    0: '0px',
    1: '0.25rem',   // 4px
    2: '0.5rem',    // 8px
    3: '0.75rem',   // 12px
    4: '1rem',      // 16px
    5: '1.25rem',   // 20px
    6: '1.5rem',    // 24px
    8: '2rem',      // 32px
    10: '2.5rem',   // 40px
    12: '3rem',     // 48px
    16: '4rem',     // 64px
    20: '5rem',     // 80px
    24: '6rem',     // 96px
    32: '8rem',     // 128px
  },

  borderRadius: {
    none: '0px',
    sm: '0.125rem',
    base: '0.25rem',
    md: '0.375rem',
    lg: '0.5rem',
    xl: '0.75rem',
    '2xl': '1rem',
    '3xl': '1.5rem',
    full: '9999px',
  },
} as const;

// Theme configuration
export const lightTheme = {
  background: designTokens.colors.neutral[0],
  foreground: designTokens.colors.neutral[900],
  card: designTokens.colors.neutral[0],
  cardForeground: designTokens.colors.neutral[950],
  primary: designTokens.colors.brand.primary[600],
  primaryForeground: designTokens.colors.neutral[50],
  secondary: designTokens.colors.neutral[100],
  secondaryForeground: designTokens.colors.neutral[900],
  muted: designTokens.colors.neutral[100],
  mutedForeground: designTokens.colors.neutral[500],
  accent: designTokens.colors.neutral[100],
  accentForeground: designTokens.colors.neutral[900],
  destructive: designTokens.colors.semantic.error[500],
  destructiveForeground: designTokens.colors.neutral[50],
  border: designTokens.colors.neutral[200],
  input: designTokens.colors.neutral[200],
  ring: designTokens.colors.brand.primary[600],
} as const;
```

### 2. Advanced Component Patterns
```typescript
// packages/ui/src/components/DataTable/DataTable.tsx
import React from 'react';
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  SortingState,
  ColumnFiltersState,
  VisibilityState,
} from '@tanstack/react-table';
import { cn } from '@repo/utils';
import { Button } from '../Button';
import { Input } from '../Input';
import { 
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '../DropdownMenu';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../Table';
import { ChevronDown, Search, Settings2 } from 'lucide-react';

interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
  searchKey?: string;
  searchPlaceholder?: string;
  onRowClick?: (row: TData) => void;
  className?: string;
  enablePagination?: boolean;
  enableSorting?: boolean;
  enableFiltering?: boolean;
  enableColumnVisibility?: boolean;
}

export function DataTable<TData, TValue>({
  columns,
  data,
  searchKey,
  searchPlaceholder = "Search...",
  onRowClick,
  className,
  enablePagination = true,
  enableSorting = true,
  enableFiltering = true,
  enableColumnVisibility = true,
}: DataTableProps<TData, TValue>) {
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>({});
  const [rowSelection, setRowSelection] = React.useState({});

  const table = useReactTable({
    data,
    columns,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: enablePagination ? getPaginationRowModel() : undefined,
    getSortedRowModel: enableSorting ? getSortedRowModel() : undefined,
    getFilteredRowModel: enableFiltering ? getFilteredRowModel() : undefined,
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    state: {
      sorting,
      columnFilters,
      columnVisibility,
      rowSelection,
    },
  });

  return (
    <div className={cn("space-y-4", className)}>
      {/* Toolbar */}
      <div className="flex items-center justify-between">
        <div className="flex flex-1 items-center space-x-2">
          {searchKey && (
            <div className="relative">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={searchPlaceholder}
                value={(table.getColumn(searchKey)?.getFilterValue() as string) ?? ""}
                onChange={(event) =>
                  table.getColumn(searchKey)?.setFilterValue(event.target.value)
                }
                className="pl-8 max-w-sm"
              />
            </div>
          )}
        </div>
        
        {enableColumnVisibility && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="ml-auto">
                <Settings2 className="mr-2 h-4 w-4" />
                View
                <ChevronDown className="ml-2 h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-[150px]">
              {table
                .getAllColumns()
                .filter((column) => column.getCanHide())
                .map((column) => {
                  return (
                    <DropdownMenuCheckboxItem
                      key={column.id}
                      className="capitalize"
                      checked={column.getIsVisible()}
                      onCheckedChange={(value) => column.toggleVisibility(!!value)}
                    >
                      {column.id}
                    </DropdownMenuCheckboxItem>
                  );
                })}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      {/* Table */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id}>
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() && "selected"}
                  className={onRowClick ? "cursor-pointer hover:bg-muted/50" : undefined}
                  onClick={() => onRowClick?.(row.original)}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext()
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-24 text-center"
                >
                  No results.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {enablePagination && (
        <div className="flex items-center justify-end space-x-2 py-4">
          <div className="flex-1 text-sm text-muted-foreground">
            {table.getFilteredSelectedRowModel().rows.length} of{" "}
            {table.getFilteredRowModel().rows.length} row(s) selected.
          </div>
          <div className="space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
```

---

## ✅ VALIDATION & ERROR HANDLING

### 1. Comprehensive Validation Schemas
```typescript
// packages/validation/src/schemas/candidate.schema.ts
import { z } from 'zod';

// Base validation rules
const emailSchema = z.string()
  .email('Invalid email format')
  .max(255, 'Email too long');

const phoneSchema = z.string()
  .regex(/^[\+]?[1-9][\d]{0,15}$/, 'Invalid phone number format')
  .optional();

// Skills validation
const skillsSchema = z.array(z.string().min(1).max(50))
  .max(20, 'Maximum 20 skills allowed')
  .default([]);

// Enum schemas
export const CandidateSourceSchema = z.enum([
  'direct',
  'linkedin',
  'referral',
  'job_board',
  'website',
  'email',
  'social_media',
  'recruitment_agency',
  'career_fair',
  'internal',
]);

export const CandidateStatusSchema = z.enum([
  'active',
  'blacklisted',
  'hired',
  'inactive',
  'pending_review',
]);

// Main candidate schemas
export const CreateCandidateSchema = z.object({
  // Required fields
  full_name: z.string()
    .min(2, 'Name must be at least 2 characters')
    .max(255, 'Name too long')
    .regex(/^[a-zA-ZÀ-ỹ\s]+$/, 'Name contains invalid characters'),
  
  email: emailSchema,

  // Optional personal info
  phone: phoneSchema,
  date_of_birth: z.string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format (YYYY-MM-DD)')
    .optional()
    .refine((date) => {
      if (!date) return true;
      const birthDate = new Date(date);
      const today = new Date();
      const age = today.getFullYear() - birthDate.getFullYear();
      return age >= 16 && age <= 100;
    }, 'Age must be between 16 and 100'),

  // Professional information
  skills: skillsSchema,
  experience_years: z.number()
    .int('Experience must be a whole number')
    .min(0, 'Experience cannot be negative')
    .max(50, 'Maximum 50 years experience')
    .optional(),
  
  current_position: z.string().max(255).optional(),
  current_company: z.string().max(255).optional(),
  
  // Source and classification
  source: CandidateSourceSchema.default('direct'),
  status: CandidateStatusSchema.default('active'),
  
  // Additional fields
  notes: z.string().max(2000).optional(),
  tags: z.array(z.string().min(1).max(50)).max(20).default([]),
});

export const UpdateCandidateSchema = CreateCandidateSchema.partial().extend({
  id: z.string().uuid('Invalid candidate ID'),
});

// Export types
export type CreateCandidateData = z.infer<typeof CreateCandidateSchema>;
export type UpdateCandidateData = z.infer<typeof UpdateCandidateSchema>;
export type CandidateSource = z.infer<typeof CandidateSourceSchema>;
export type CandidateStatus = z.infer<typeof CandidateStatusSchema>;
```

### 2. Error Handling & Middleware
```typescript
// packages/utils/src/api/error-handler.ts
import { NextRequest, NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { ApiError, ApiResponse } from '@repo/types';

export class AppError extends Error {
  constructor(
    public message: string,
    public statusCode: number = 500,
    public code?: string,
    public details?: any
  ) {
    super(message);
    this.name = this.constructor.name;
  }
}

export function withErrorHandler<T>(
  handler: () => Promise<NextResponse<T>>
): Promise<NextResponse<ApiResponse<T> | ApiError>> {
  return handler().catch((error: Error) => {
    console.error('API Error:', error);

    // Zod validation errors
    if (error instanceof ZodError) {
      return NextResponse.json({
        error: 'Validation error',
        code: 'VALIDATION_ERROR',
        details: error.errors.map(err => ({
          path: err.path.join('.'),
          message: err.message,
          code: err.code,
        })),
        success: false,
      }, { status: 400 });
    }

    // Custom application errors
    if (error instanceof AppError) {
      return NextResponse.json({
        error: error.message,
        code: error.code || 'APP_ERROR',
        details: error.details,
        success: false,
      }, { status: error.statusCode });
    }

    // Generic server error
    return NextResponse.json({
      error: process.env.NODE_ENV === 'production' 
        ? 'Internal server error' 
        : error.message,
      code: 'INTERNAL_ERROR',
      success: false,
    }, { status: 500 });
  });
}
```

---

## 🔐 SECURITY & AUTHENTICATION

### 1. Row Level Security (RLS) Policies
```sql
-- database/supabase/policies/candidates.sql

-- Enable RLS
ALTER TABLE candidates ENABLE ROW LEVEL SECURITY;

-- Service role (for N8N automation)
CREATE POLICY "service_role_all_candidates" ON candidates
FOR ALL USING (
  auth.jwt() ->> 'role' = 'service_role'
);

-- Organization isolation
CREATE POLICY "org_isolation_candidates" ON candidates
FOR ALL USING (
  auth.jwt() ->> 'org_id' = org_id::text
);

-- Role-based access
CREATE POLICY "admin_full_access_candidates" ON candidates
FOR ALL USING (
  auth.jwt() ->> 'role' = 'admin'
);

CREATE POLICY "hr_manager_full_access_candidates" ON candidates
FOR ALL USING (
  auth.jwt() ->> 'role' = 'hr_manager'
);

CREATE POLICY "hr_staff_read_candidates" ON candidates
FOR SELECT USING (
  auth.jwt() ->> 'role' = 'hr_staff'
);

-- Permission-based policies
CREATE OR REPLACE FUNCTION public.has_permission(permission_name TEXT)
RETURNS BOOLEAN AS $$
DECLARE
  user_permissions JSONB;
BEGIN
  SELECT permissions INTO user_permissions
  FROM public.users 
  WHERE id = auth.uid();
  
  RETURN user_permissions ? permission_name OR 
         (SELECT role FROM public.users WHERE id = auth.uid()) = 'admin';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE POLICY "permission_candidates_read" ON candidates
FOR SELECT USING (
  public.has_permission('candidates:read')
);

CREATE POLICY "permission_candidates_create" ON candidates
FOR INSERT WITH CHECK (
  public.has_permission('candidates:create')
);
```

### 2. API Security Implementation
```typescript
// packages/utils/src/security/api-security.ts
import { NextRequest } from 'next/server';
import crypto from 'crypto';

// Input sanitization
export function sanitizeInput(input: string): string {
  return input
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+\s*=/gi, '')
    .trim();
}

// SQL injection prevention
export function validateSqlInput(input: string): boolean {
  const dangerousPatterns = [
    /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|UNION|SCRIPT)\b)/i,
    /(--|\/\*|\*\/|;)/,
    /(\b(OR|AND)\s+\w+\s*(=|<|>|\s))/i,
  ];
  
  return !dangerousPatterns.some(pattern => pattern.test(input));
}

// CSRF token generation and validation
export class CSRFProtection {
  private static secret = process.env.CSRF_SECRET || 'default-secret';

  static generateToken(sessionId: string): string {
    const timestamp = Date.now().toString();
    const hmac = crypto.createHmac('sha256', this.secret);
    hmac.update(`${sessionId}:${timestamp}`);
    const hash = hmac.digest('hex');
    return `${timestamp}:${hash}`;
  }

  static validateToken(token: string, sessionId: string, maxAge = 3600000): boolean {
    try {
      const [timestamp, hash] = token.split(':');
      const tokenAge = Date.now() - parseInt(timestamp);
      
      if (tokenAge > maxAge) return false;

      const hmac = crypto.createHmac('sha256', this.secret);
      hmac.update(`${sessionId}:${timestamp}`);
      const expectedHash = hmac.digest('hex');
      
      return crypto.timingSafeEqual(Buffer.from(hash), Buffer.from(expectedHash));
    } catch {
      return false;
    }
  }
}

// Rate limiting
export class AdvancedRateLimit {
  private static requests = new Map<string, { count: number; resetTime: number }>();

  static async checkLimit(
    identifier: string,
    limit: number,
    windowMs: number
  ): Promise<{ allowed: boolean; remaining: number; resetTime: number }> {
    const now = Date.now();
    const current = this.requests.get(identifier);
    const windowStart = Math.floor(now / windowMs) * windowMs;
    const resetTime = windowStart + windowMs;

    if (!current || current.resetTime <= now) {
      this.requests.set(identifier, { count: 1, resetTime });
      return { allowed: true, remaining: limit - 1, resetTime };
    }

    if (current.count >= limit) {
      return { allowed: false, remaining: 0, resetTime };
    }

    current.count++;
    return { allowed: true, remaining: limit - current.count, resetTime };
  }
}
```

---

## 🚀 PERFORMANCE & OPTIMIZATION

### 1. Database Optimization
```sql
-- database/supabase/optimizations/indexes.sql

-- ============================================================================
-- PERFORMANCE INDEXES FOR HR SYSTEM
-- ============================================================================

-- Candidates table indexes
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_candidates_org_status 
ON candidates (org_id, status) 
WHERE deleted_at IS NULL;

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_candidates_search 
ON candidates USING GIN (
  to_tsvector('english', 
    full_name || ' ' || 
    COALESCE(email, '') || ' ' || 
    COALESCE(current_position, '') || ' ' ||
    COALESCE(current_company, '')
  )
) WHERE deleted_at IS NULL;

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_candidates_skills 
ON candidates USING GIN (skills) 
WHERE deleted_at IS NULL;

-- Applications table indexes
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_applications_candidate_position 
ON applications (candidate_id, position_id) 
WHERE deleted_at IS NULL;

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_applications_status_updated 
ON applications (status, updated_at DESC) 
WHERE deleted_at IS NULL;

-- ============================================================================
-- MATERIALIZED VIEWS FOR ANALYTICS
-- ============================================================================

-- Candidate statistics view
CREATE MATERIALIZED VIEW mv_candidate_stats AS
SELECT 
  org_id,
  COUNT(*) as total_candidates,
  COUNT(*) FILTER (WHERE status = 'active') as active_candidates,
  COUNT(*) FILTER (WHERE status = 'hired') as hired_candidates,
  COUNT(*) FILTER (WHERE created_at >= CURRENT_DATE - INTERVAL '30 days') as new_candidates_30d,
  AVG(experience_years) as avg_experience,
  COUNT(DISTINCT source) as source_diversity,
  DATE_TRUNC('day', CURRENT_TIMESTAMP) as last_updated
FROM candidates 
WHERE deleted_at IS NULL
GROUP BY org_id;

CREATE UNIQUE INDEX ON mv_candidate_stats (org_id);

-- Refresh functions
CREATE OR REPLACE FUNCTION refresh_candidate_stats()
RETURNS void AS $$
BEGIN
  REFRESH MATERIALIZED VIEW CONCURRENTLY mv_candidate_stats;
END;
$$ LANGUAGE plpgsql;

-- Schedule materialized view refreshes
SELECT cron.schedule('refresh-candidate-stats', '0 1 * * *', 'SELECT refresh_candidate_stats()');
```

### 2. Frontend Performance
```typescript
// packages/utils/src/hooks/useVirtualization.ts
import { useMemo, useState, useCallback } from 'react';

export interface VirtualizationOptions {
  itemHeight: number;
  containerHeight: number;
  overscan?: number;
}

export function useVirtualization<T>(
  items: T[],
  options: VirtualizationOptions
) {
  const { itemHeight, containerHeight, overscan = 5 } = options;
  const [scrollTop, setScrollTop] = useState(0);

  const visibleItems = useMemo(() => {
    const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan);
    const endIndex = Math.min(
      items.length - 1,
      Math.ceil((scrollTop + containerHeight) / itemHeight) + overscan
    );

    return {
      startIndex,
      endIndex,
      items: items.slice(startIndex, endIndex + 1).map((item, index) => ({
        item,
        index: startIndex + index,
      })),
    };
  }, [items, scrollTop, itemHeight, containerHeight, overscan]);

  const totalHeight = items.length * itemHeight;

  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    setScrollTop(e.currentTarget.scrollTop);
  }, []);

  return {
    visibleItems: visibleItems.items,
    totalHeight,
    startIndex: visibleItems.startIndex,
    handleScroll,
  };
}

// packages/utils/src/hooks/useDebounce.ts
import { useState, useEffect, useCallback } from 'react';

export function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}

export function useDebouncedCallback<T extends (...args: any[]) => any>(
  callback: T,
  delay: number
): T {
  const [timeoutId, setTimeoutId] = useState<NodeJS.Timeout | null>(null);

  const debouncedCallback = useCallback(
    (...args: Parameters<T>) => {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }

      const newTimeoutId = setTimeout(() => {
        callback(...args);
      }, delay);

      setTimeoutId(newTimeoutId);
    },
    [callback, delay, timeoutId]
  ) as T;

  return debouncedCallback;
}
```

---

## 🧪 TESTING & QUALITY ASSURANCE

### 1. Testing Setup & Configuration
```typescript
// packages/testing/src/setup/test-setup.ts
import { beforeAll, afterEach, afterAll } from 'vitest';
import { cleanup } from '@testing-library/react';
import '@testing-library/jest-dom';

// Mock Next.js router
import { vi } from 'vitest';

vi.mock('next/navigation', () => ({
  useRouter: vi.fn(() => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
  })),
  usePathname: vi.fn(() => '/'),
  useSearchParams: vi.fn(() => new URLSearchParams()),
  useParams: vi.fn(() => ({})),
}));

// Mock Supabase
vi.mock('@repo/database/client', () => ({
  createSupabaseClient: vi.fn(() => ({
    from: vi.fn(() => ({
      select: vi.fn().mockReturnThis(),
      insert: vi.fn().mockReturnThis(),
      update: vi.fn().mockReturnThis(),
      delete: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      range: vi.fn().mockReturnThis(),
      single: vi.fn(),
    })),
    auth: {
      getUser: vi.fn(),
      getSession: vi.fn(),
      signInWithPassword: vi.fn(),
      signUp: vi.fn(),
      signOut: vi.fn(),
    },
  })),
}));

// Cleanup after each test
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
```

### 2. Component Testing
```typescript
// apps/web/src/components/candidates/__tests__/CandidateForm.test.tsx
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { render, createMockCandidate } from '@repo/testing';
import { CandidateForm } from '../CandidateForm';

const mockOnSubmit = vi.fn();
const mockOnCancel = vi.fn();

describe('CandidateForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should render all form fields', () => {
    render(<CandidateForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} />);

    expect(screen.getByLabelText(/full name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/phone/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /save/i })).toBeInTheDocument();
  });

  it('should validate required fields', async () => {
    const user = userEvent.setup();
    render(<CandidateForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} />);

    await user.click(screen.getByRole('button', { name: /save/i }));

    await waitFor(() => {
      expect(screen.getByText(/full name is required/i)).toBeInTheDocument();
      expect(screen.getByText(/email is required/i)).toBeInTheDocument();
    });

    expect(mockOnSubmit).not.toHaveBeenCalled();
  });

  it('should submit form with valid data', async () => {
    const user = userEvent.setup();
    render(<CandidateForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} />);

    await user.type(screen.getByLabelText(/full name/i), 'John Doe');
    await user.type(screen.getByLabelText(/email/i), 'john@example.com');
    await user.type(screen.getByLabelText(/phone/i), '+84901234567');

    await user.click(screen.getByRole('button', { name: /save/i }));

    await waitFor(() => {
      expect(mockOnSubmit).toHaveBeenCalledWith({
        full_name: 'John Doe',
        email: 'john@example.com',
        phone: '+84901234567',
        // ... other fields
      });
    });
  });
});
```

### 3. E2E Testing with Playwright
```typescript
// apps/web/e2e/candidates.spec.ts
import { test, expect } from '@playwright/test';

test.describe('Candidates Management', () => {
  test.beforeEach(async ({ page }) => {
    // Setup test data and login
    await page.goto('/login');
    await page.fill('[data-testid=email]', 'admin@example.com');
    await page.fill('[data-testid=password]', 'password123');
    await page.click('[data-testid=login-button]');
    await page.waitForURL('/dashboard');
  });

  test('should create new candidate with full form validation', async ({ page }) => {
    await page.goto('/dashboard/candidates');
    
    // Navigate to create form
    await page.click('[data-testid=create-candidate-button]');
    await expect(page).toHaveURL('/dashboard/candidates/new');
    
    // Test form validation
    await page.click('[data-testid=save-button]');
    await expect(page.locator('[data-testid=error-full-name]')).toContainText('required');
    
    // Fill form with valid data
    await page.fill('[data-testid=full-name]', 'Jane Smith');
    await page.fill('[data-testid=email]', 'jane.smith@example.com');
    await page.fill('[data-testid=phone]', '+84901234567');
    
    // Submit form
    await page.click('[data-testid=save-button]');
    
    // Verify success
    await expect(page.locator('[data-testid=success-message]')).toContainText('created successfully');
    await expect(page).toHaveURL('/dashboard/candidates');
  });

  test('should handle AI CV extraction', async ({ page }) => {
    await page.goto('/dashboard/candidates/new');
    
    // Test CV extraction feature
    await page.click('[data-testid=ai-extraction-tab]');
    
    const cvText = `John Doe\nSoftware Engineer\nEmail: john.doe@example.com\nPhone: +84901234567`;
    
    await page.fill('[data-testid=cv-text-input]', cvText);
    await page.click('[data-testid=extract-button]');
    
    // Wait for AI processing
    await expect(page.locator('[data-testid=extraction-loading]')).toBeVisible();
    await expect(page.locator('[data-testid=extraction-loading]')).not.toBeVisible();
    
    // Verify extracted data
    await expect(page.locator('[data-testid=extracted-name]')).toContainText('John Doe');
    await expect(page.locator('[data-testid=extracted-email]')).toContainText('john.doe@example.com');
  });
});
```

---

## 📦 DEPLOYMENT & CI/CD

### 1. GitHub Actions Workflow
```yaml
# .github/workflows/ci-cd.yml
name: CI/CD Pipeline

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main, develop]

env:
  NODE_VERSION: '20'
  VERCEL_ORG_ID: ${{ secrets.VERCEL_ORG_ID }}
  VERCEL_PROJECT_ID: ${{ secrets.VERCEL_PROJECT_ID }}

jobs:
  # ============================================================================
  # CODE QUALITY & SECURITY CHECKS
  # ============================================================================
  quality-checks:
    name: Code Quality & Security
    runs-on: ubuntu-latest
    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: 'npm'

      - name: Install dependencies
        run: npm ci

      - name: Type checking
        run: npm run type-check

      - name: Linting
        run: npm run lint

      - name: Code formatting check
        run: npm run format:check

      - name: Security audit
        run: npm audit --audit-level high

  # ============================================================================
  # TESTING
  # ============================================================================
  unit-tests:
    name: Unit Tests
    runs-on: ubuntu-latest
    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: 'npm'

      - name: Install dependencies
        run: npm ci

      - name: Run unit tests
        run: npm run test:unit
        env:
          CI: true

      - name: Upload coverage reports
        uses: codecov/codecov-action@v3
        with:
          file: ./coverage/lcov.info

  e2e-tests:
    name: E2E Tests
    runs-on: ubuntu-latest
    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: 'npm'

      - name: Install dependencies
        run: npm ci

      - name: Install Playwright browsers
        run: npx playwright install --with-deps

      - name: Build application
        run: npm run build

      - name: Run E2E tests
        run: npm run test:e2e
        env:
          BASE_URL: http://localhost:3000

  # ============================================================================
  # DEPLOYMENT
  # ============================================================================
  deploy-production:
    name: Deploy to Production
    runs-on: ubuntu-latest
    needs: [quality-checks, unit-tests, e2e-tests]
    if: github.ref == 'refs/heads/main'
    environment: production
    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: 'npm'

      - name: Install Vercel CLI
        run: npm install --global vercel@latest

      - name: Pull Vercel Environment Information
        run: vercel pull --yes --environment=production --token=${{ secrets.VERCEL_TOKEN }}

      - name: Build Project Artifacts
        run: vercel build --prod --token=${{ secrets.VERCEL_TOKEN }}

      - name: Deploy to Vercel
        run: vercel deploy --prebuilt --prod --token=${{ secrets.VERCEL_TOKEN }}

      - name: Health check
        run: |
          sleep 30
          curl -f https://your-domain.com/api/health || exit 1
```

### 2. Vercel Configuration
```json
// vercel.json
{
  "version": 2,
  "builds": [
    {
      "src": "apps/web/package.json",
      "use": "@vercel/next"
    }
  ],
  "functions": {
    "apps/web/app/api/**/*.ts": {
      "maxDuration": 30
    }
  },
  "env": {
    "NEXT_PUBLIC_SUPABASE_URL": "@supabase_url",
    "NEXT_PUBLIC_SUPABASE_ANON_KEY": "@supabase_anon_key",
    "SUPABASE_SERVICE_ROLE_KEY": "@supabase_service_role_key",
    "N8N_API_URL": "@n8n_api_url",
    "N8N_API_KEY": "@n8n_api_key",
    "N8N_WEBHOOK_URL": "@n8n_webhook_url"
  },
  "headers": [
    {
      "source": "/api/(.*)",
      "headers": [
        {
          "key": "Access-Control-Allow-Origin",
          "value": "*"
        },
        {
          "key": "Access-Control-Allow-Methods",
          "value": "GET, POST, PUT, DELETE, OPTIONS"
        }
      ]
    }
  ]
}
```

---

## 📚 DOCUMENTATION & CODE STANDARDS

### 1. JSDoc Documentation Standards
```typescript
/**
 * @fileoverview Comprehensive JSDoc standards for KTT Enterprise
 * @version 2.0.0
 * @author KTT Development Team
 */

/**
 * Service class for managing candidate operations
 * 
 * Provides CRUD operations and business logic for candidate management
 * including search, filtering, and AI-powered matching capabilities.
 * 
 * @example
 * ```typescript
 * const candidateService = new CandidateService();
 * 
 * // Create a new candidate
 * const candidate = await candidateService.create({
 *   full_name: "Jane Doe",
 *   email: "jane@example.com",
 *   skills: ["Python", "Django"]
 * });
 * ```
 * 
 * @version 2.0.0
 * @since 1.0.0
 */
export class CandidateService {
  /**
   * Creates a new candidate record
   * 
   * @param data - Candidate data to create
   * @param orgId - Organization ID
   * @param createdBy - ID of user creating the candidate
   * 
   * @returns Promise resolving to created candidate
   * 
   * @throws {ValidationError} When input data is invalid
   * @throws {DuplicateError} When candidate email already exists
   * 
   * @example
   * ```typescript
   * try {
   *   const candidate = await candidateService.create({
   *     full_name: "Alice Johnson",
   *     email: "alice@example.com",
   *     skills: ["React", "TypeScript"]
   *   }, "org-123", "user-456");
   * } catch (error) {
   *   if (error instanceof DuplicateError) {
   *     console.error("Email already exists");
   *   }
   * }
   * ```
   */
  async create(
    data: CreateCandidateData,
    orgId: string,
    createdBy: string
  ): Promise<Candidate> {
    // Implementation...
  }
}
```

### 2. Code Style Configuration
```typescript
// .eslintrc.js
module.exports = {
  root: true,
  extends: [
    'next/core-web-vitals',
    '@typescript-eslint/recommended',
    '@typescript-eslint/recommended-requiring-type-checking',
    'prettier',
  ],
  parser: '@typescript-eslint/parser',
  parserOptions: {
    project: true,
    tsconfigRootDir: __dirname,
  },
  plugins: ['@typescript-eslint', 'import', 'jsx-a11y'],
  rules: {
    // TypeScript specific rules
    '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    '@typescript-eslint/no-explicit-any': 'warn',
    '@typescript-eslint/prefer-nullish-coalescing': 'error',
    '@typescript-eslint/prefer-optional-chain': 'error',
    
    // Import rules
    'import/order': [
      'error',
      {
        groups: ['builtin', 'external', 'internal', 'parent', 'sibling', 'index'],
        'newlines-between': 'always',
        alphabetize: { order: 'asc', caseInsensitive: true },
      },
    ],
    
    // React specific rules
    'react/jsx-sort-props': ['error', { callbacksLast: true, shorthandFirst: true }],
    'react/self-closing-comp': ['error', { component: true, html: true }],
  },
};

// .prettierrc.js
module.exports = {
  semi: true,
  trailingComma: 'es5',
  singleQuote: true,
  printWidth: 100,
  tabWidth: 2,
  useTabs: false,
  endOfLine: 'lf',
  arrowParens: 'avoid',
};
```

---

## 🔄 CROSS-PLATFORM ADAPTATION

### 1. Platform Configuration Matrix
```typescript
// packages/config/src/platform-adapters.ts
export interface PlatformConfig {
  name: string;
  database: DatabaseAdapter;
  authentication: AuthAdapter;
  deployment: DeploymentAdapter;
  fileStorage: StorageAdapter;
}

export const PLATFORM_CONFIGS: Record<string, PlatformConfig> = {
  // Current Supabase + Vercel stack
  'supabase-vercel': {
    name: 'Supabase + Vercel + Next.js',
    database: {
      primary: 'Supabase PostgreSQL',
      orm: 'Supabase Client',
      migrations: 'Supabase CLI',
      backup: 'Supabase Backup',
    },
    authentication: {
      provider: 'Supabase Auth',
      jwt: true,
      oauth: ['Google', 'GitHub', 'Apple'],
      rbac: true,
    },
    deployment: {
      platform: 'Vercel',
      containerization: 'N/A',
      cicd: 'GitHub Actions + Vercel',
      monitoring: 'Vercel Analytics + Sentry',
    },
    fileStorage: {
      files: 'Supabase Storage',
      assets: 'Vercel CDN',
      backup: 'Supabase Backup',
    },
  },

  // AWS alternative
  'aws-amplify': {
    name: 'AWS Amplify + RDS + Lambda',
    database: {
      primary: 'AWS RDS PostgreSQL',
      orm: 'Prisma',
      migrations: 'Prisma Migrate',
      backup: 'AWS RDS Backup',
    },
    authentication: {
      provider: 'AWS Cognito',
      jwt: true,
      oauth: ['Google', 'Facebook', 'Amazon'],
      rbac: true,
    },
    deployment: {
      platform: 'AWS Amplify',
      containerization: 'AWS Fargate',
      cicd: 'AWS CodePipeline',
      monitoring: 'CloudWatch + X-Ray',
    },
    fileStorage: {
      files: 'AWS S3',
      assets: 'CloudFront CDN',
      backup: 'S3 Glacier',
    },
  },

  // Self-hosted alternative
  'self-hosted': {
    name: 'Docker + PostgreSQL + Redis',
    database: {
      primary: 'PostgreSQL',
      orm: 'Prisma/TypeORM',
      migrations: 'Prisma/TypeORM',
      backup: 'pg_dump + Scripts',
    },
    authentication: {
      provider: 'NextAuth.js',
      jwt: true,
      oauth: ['Google', 'GitHub', 'Facebook'],
      rbac: true,
    },
    deployment: {
      platform: 'Docker + K8s/Docker Compose',
      containerization: 'Docker',
      cicd: 'GitLab CI/Jenkins',
      monitoring: 'Prometheus + Grafana',
    },
    fileStorage: {
      files: 'MinIO/Local Storage',
      assets: 'Nginx/CloudFlare',
      backup: 'Custom Scripts',
    },
  },
};
```

### 2. Migration Guides
```bash
# Migration from Supabase to AWS
# 1. Export Supabase schema
supabase db dump --schema-only > schema.sql

# 2. Convert to AWS RDS
# packages/database/src/aws-migration/schema-converter.ts
export function convertSupabaseToRDS(supabaseSchema: string): string {
  return supabaseSchema
    .replace(/auth\./g, 'public.')
    .replace(/realtime\./g, 'public.')
    .replace(/CREATE POLICY.*?;/gs, '-- Converted to IAM policy')
    .concat('\n-- AWS RDS optimizations');
}

# 3. Data migration script
npm run migrate:aws
```

---

## 🎯 IMPLEMENTATION ROADMAP

### 📊 Success Metrics & KPIs

**Technical KPIs:**
- 🚀 **Performance**: Page load time < 2s, API response < 100ms
- 🔒 **Security**: Zero critical vulnerabilities, 100% RLS coverage
- 🧪 **Quality**: Test coverage > 80%, TypeScript strict mode
- 📱 **Accessibility**: WCAG 2.1 AA compliance
- 🔄 **Reliability**: 99.9% uptime, zero data loss

**Implementation Phases:**

**Phase 1 (Week 1-2): Foundation**
1. Set up monorepo structure with Turbo
2. Implement core UI components with Tailwind CSS
3. Set up Supabase database with RLS policies
4. Create authentication system with role management

**Phase 2 (Week 3-4): Core Features**
1. Implement candidate management CRUD operations
2. Add AI-powered CV extraction and analysis
3. Set up N8N automation workflows
4. Implement comprehensive validation

**Phase 3 (Week 5-6): Advanced Features**
1. Add real-time updates with Supabase subscriptions
2. Implement advanced search and filtering
3. Set up performance monitoring
4. Add comprehensive testing suite

**Phase 4 (Week 7-8): Production Ready**
1. Complete security audit and hardening
2. Set up CI/CD pipeline with automated deployment
3. Implement monitoring and alerting
4. Complete documentation

### 🔄 Continuous Improvement

**Monthly Reviews:**
- Performance metrics analysis and optimization
- Security vulnerability assessment and patching
- Documentation updates and knowledge sharing
- Testing strategy refinement

**Quarterly Updates:**
- Technology stack evaluation and upgrades
- Design system evolution and component updates
- AI model improvements and feature enhancements
- Cross-platform adaptation and expansion

---

## 🔍 CRITICAL LESSONS LEARNED & ARCHITECTURE INSIGHTS

### ⚠️ Component Integration & Database Mapping Anti-Patterns

**Issue Identified**: Duplicate component implementations with incorrect database schema mapping

**Problem**: During integration of Email Templates functionality, we discovered:
1. **Schema Mismatch**: New component used custom interface (`name`, `type`, `variables`) while existing database used different schema (`template_code`, `subject`, `content`)
2. **Incomplete Implementation**: Basic CRUD UI without actual database integration 
3. **Trend Prop Mismatch**: StatsCard expected `{ value: number; isPositive: boolean }` but received string values
4. **Component Duplication**: Full EmailTemplateManager already existed but was bypassed for incomplete reimplementation

**Root Causes**:
- Lack of schema-first development approach
- Missing component inventory/audit before new development
- Inadequate type checking during integration
- Insufficient database connection validation

### 🛠️ Implemented Solutions & Standards

#### 1. Schema-First Development Protocol
```typescript
// ✅ MANDATORY: Always check existing database schema first
// packages/database/src/validation/schema-checker.ts
export async function validateTableSchema(tableName: string): Promise<SchemaValidation> {
  const { data: columns, error } = await supabase
    .from('information_schema.columns')
    .select('column_name, data_type, is_nullable')
    .eq('table_name', tableName);
  
  if (error?.code === '42P01') {
    return { exists: false, suggestion: 'Create table first or check spelling' };
  }
  
  return {
    exists: true,
    columns: columns || [],
    interfaces: generateTypeScriptInterface(columns || [])
  };
}

// ✅ Component development checklist
const COMPONENT_DEVELOPMENT_CHECKLIST = [
  '1. Check if similar component already exists',
  '2. Validate database schema matches interface',
  '3. Test actual database connection',
  '4. Verify all props match expected types',
  '5. Implement proper error handling for missing tables'
];
```

#### 2. Component Registry & Reuse Standards
```typescript
// packages/config/src/component-registry.ts
export const COMPONENT_REGISTRY = {
  emailTemplates: {
    existing: ['EmailTemplateManager', 'EmailTemplates', 'EmailTemplateHTML'],
    recommended: 'EmailTemplateManager', // Full CRUD with database integration
    deprecated: ['EmailTemplates'], // Display only, no CRUD
    schema: 'email_templates',
    fields: ['id', 'template_code', 'subject', 'content', 'is_active']
  },
  candidates: {
    existing: ['CandidateForm', 'CandidateCard', 'CandidateDetailDialog'],
    schema: 'candidates',
    relatedTables: ['applications', 'documents', 'candidate_profiles']
  }
};

// ✅ Pre-development component audit
export async function auditExistingComponents(feature: string): Promise<ComponentAudit> {
  const registry = COMPONENT_REGISTRY[feature];
  if (!registry) {
    return { recommendation: 'Create new component following standards' };
  }
  
  return {
    existing: registry.existing,
    recommended: registry.recommended,
    schemaValidation: await validateTableSchema(registry.schema),
    recommendation: registry.recommended 
      ? `Use existing ${registry.recommended} component`
      : 'Create new component following standards'
  };
}
```

#### 3. Type Safety & Integration Testing
```typescript
// packages/utils/src/integration/type-validator.ts
export function validateComponentPropsAtRuntime<T>(
  component: string,
  props: unknown,
  expectedSchema: ZodSchema<T>
): ValidationResult<T> {
  
  try {
    const validatedProps = expectedSchema.parse(props);
    return { success: true, data: validatedProps };
  } catch (error) {
    console.error(`❌ Type mismatch in ${component}:`, error);
    return { 
      success: false, 
      error: `Component ${component} received invalid props. Expected: ${expectedSchema._def}` 
    };
  }
}

// ✅ Stats component validation
const StatsCardPropsSchema = z.object({
  title: z.string(),
  value: z.union([z.string(), z.number()]),
  description: z.string().optional(),
  icon: z.any().optional(),
  trend: z.object({
    value: z.number(),
    isPositive: z.boolean()
  }).optional(), // ❌ NOT string like "up"/"down"
  loading: z.boolean().optional()
});
```

#### 4. Database Connection Health Monitoring
```typescript
// packages/database/src/health/connection-validator.ts
export class DatabaseHealthMonitor {
  static async validateTableAccess(tableName: string): Promise<TableHealthStatus> {
    try {
      // Test table existence and permissions
      const { count, error } = await supabase
        .from(tableName)
        .select('*', { count: 'exact', head: true });
      
      if (error?.code === '42P01') {
        return {
          status: 'missing',
          error: `Table ${tableName} does not exist`,
          suggestion: 'Run migration or check table name spelling'
        };
      }
      
      if (error?.code === '42501') {
        return {
          status: 'access_denied',
          error: `No access to table ${tableName}`,
          suggestion: 'Check RLS policies and user permissions'
        };
      }
      
      return {
        status: 'healthy',
        recordCount: count || 0,
        lastChecked: new Date().toISOString()
      };
      
    } catch (error) {
      return {
        status: 'error',
        error: error.message,
        suggestion: 'Check database connection and configuration'
      };
    }
  }
}
```

### 📋 Updated Development Workflow

#### Phase 0: Pre-Development Audit (MANDATORY)
```bash
# 1. Component audit
npm run audit:component --feature=email-templates

# 2. Schema validation  
npm run validate:schema --table=email_templates

# 3. Database health check
npm run health:database --table=email_templates

# 4. Type compatibility check
npm run check:types --component=EmailTemplateManager
```

#### Component Integration Checklist
- [ ] ✅ Existing component audit completed
- [ ] ✅ Database schema validated and matches interface
- [ ] ✅ All props type-checked against actual usage
- [ ] ✅ Database connection tested with real data
- [ ] ✅ Error handling for missing tables implemented
- [ ] ✅ Stats display uses correct data types (number vs string)
- [ ] ✅ Integration tested in development environment

### 🔧 Tool Integration for Prevention

#### ESLint Rules for Database Integration
```json
// .eslintrc.js - Custom rules
{
  "rules": {
    "@typescript-eslint/no-explicit-any": "error",
    "no-hardcoded-table-names": "warn",
    "require-schema-validation": "error",
    "prefer-existing-components": "warn"
  }
}
```

#### Pre-commit Hooks
```bash
# .husky/pre-commit
#!/bin/sh
npm run audit:components
npm run validate:schemas 
npm run typecheck
npm run test:integration
```

### 📊 Quality Metrics Update

**New KPIs Added**:
- **Component Reuse Rate**: > 80% (avoid duplicate implementations)
- **Schema Validation Coverage**: 100% (all database interactions validated)
- **Type Safety Score**: > 95% (minimal `any` usage)
- **Integration Test Coverage**: > 90% (database + UI integration)

### 🎯 Architecture Principles Reinforced

1. **Schema-First Development**: Always validate database schema before UI development
2. **Component Reuse Over Rebuild**: Audit existing solutions before creating new ones
3. **Type Safety Throughout**: No `any` types in production code
4. **Database-UI Integration Testing**: Test actual data flow, not just UI rendering
5. **Graceful Degradation**: Handle missing tables/data without UI crashes

---

## 🎉 CONCLUSION

This comprehensive **KTT Enterprise Codebase Standards** document provides a complete foundation for building scalable, maintainable, and high-quality applications across multiple platforms and technologies. 

The standards are designed to be:
- ✅ **Adaptable** across different technology stacks
- ✅ **Scalable** from startup to enterprise level
- ✅ **Maintainable** with clear code quality standards
- ✅ **Secure** with comprehensive security practices
- ✅ **Performance-optimized** with best practices
- ✅ **Cross-platform** ready for multiple deployment targets

### 📧 Support & Contributions

For questions or contributions to these standards, please contact the KTT Development Team or create an issue in the project repository.

---

## 🆕 2025 CODEBASE UPDATE - CURRENT IMPLEMENTATION

### 📊 Current Project Status (January 2025)

**Email Automator Candidate Flow System** - Production Implementation

### 🏗️ Actual Architecture (Current Project)
```
email-automator-candidate-flow/
├── src/
│   ├── components/              # React Components (shadcn/ui based)
│   │   ├── ui/                 # Base UI components 
│   │   ├── voting/             # Voting system components
│   │   ├── CandidateCard.tsx   # Core candidate component
│   │   ├── EmailTemplateManager.tsx
│   │   └── AIConfigDialog.tsx
│   ├── pages/                  # Page components (React Router)
│   │   ├── Dashboard.tsx       # Main dashboard
│   │   ├── TalentPool.tsx      # Candidate management
│   │   ├── UserManagement.tsx  # User administration
│   │   └── Voting/             # Voting system pages
│   ├── services/               # Business logic layer
│   │   ├── core/               # Base service architecture
│   │   │   ├── BaseService.ts  # Abstract service class
│   │   │   ├── interfaces.ts   # Service contracts
│   │   │   └── ServiceContainer.ts
│   │   ├── candidateService.ts # Candidate operations
│   │   ├── authService.ts      # Authentication
│   │   ├── aiConfigService.ts  # AI configuration
│   │   └── voting/             # Voting system services
│   ├── hooks/                  # Custom React hooks
│   │   ├── useAuth.tsx         # Authentication hook
│   │   ├── usePermissions.tsx  # Authorization hook
│   │   └── use-toast.ts        # Toast notifications
│   ├── types/                  # TypeScript definitions
│   │   ├── database.ts         # Supabase types
│   │   └── voting.ts           # Voting system types
│   ├── utils/                  # Utility functions
│   │   ├── validationUtils.ts  # Data validation
│   │   ├── logger.ts           # Logging utility
│   │   └── errorHandler.ts     # Error handling
│   └── styles/
│       └── design-system.css   # Design tokens & variables
├── supabase/                   # Database & edge functions
│   ├── migrations/             # SQL schema migrations
│   └── functions/              # Edge functions
└── docs/                       # Project documentation
```

### 🔧 Current Tech Stack (Implemented)
- **Frontend**: React 18 + TypeScript + Vite
- **UI Framework**: Tailwind CSS + shadcn/ui + Radix UI  
- **Backend**: Supabase (PostgreSQL + Edge Functions)
- **Authentication**: Supabase Auth with RLS
- **State Management**: React Query + Context API
- **Forms**: React Hook Form + Zod validation
- **Testing**: Vitest + Testing Library
- **AI Integration**: OpenAI GPT + Google Gemini APIs
- **File Processing**: PDF.js + Tesseract.js (OCR)
- **Deployment**: Vercel

### 🎯 Service Layer Implementation
```typescript
// Current BaseService Pattern (Implemented)
export abstract class BaseService {
  protected serviceName: string;
  
  constructor(serviceName: string) {
    this.serviceName = serviceName;
    logger.debug(`${serviceName} service initialized`);
  }

  protected async execute<T>(
    operation: () => Promise<T>,
    operationName: string,
    context?: Record<string, unknown>
  ): Promise<ServiceResult<T>> {
    // Standardized error handling, logging, metrics
  }
}

// Example Implementation
export class CandidateService extends BaseService {
  constructor() {
    super('CandidateService');
  }

  async getById(id: string): Promise<ServiceResult<Candidate>> {
    return this.execute(
      async () => {
        const { data, error } = await supabase
          .from('candidates')
          .select('*')
          .eq('id', id)
          .single();
        
        if (error) throw error;
        return data;
      },
      'getById',
      { candidateId: id }
    );
  }
}
```

### 🎨 Design System Implementation (Current)
```css
/* design-system.css - Current Implementation */
:root {
  /* Spacing Scale */
  --spacing-xs: 0.25rem;
  --spacing-sm: 0.5rem;
  --spacing-md: 1rem;
  --spacing-lg: 1.5rem;
  --spacing-xl: 2rem;
  --spacing-2xl: 3rem;

  /* Colors - Brand */
  --primary: 210 40% 50%;
  --primary-hover: 210 40% 45%;
  --secondary: 210 10% 96%;
  --accent: 142 71% 45%;

  /* Colors - Status */
  --success: 142 71% 45%;
  --warning: 38 92% 50%;
  --error: 0 72% 51%;
  --info: 210 40% 50%;
}

/* Enhanced Tab System */
.enhanced-tab-trigger {
  /* Glassmorphism + Animation effects */
  background: linear-gradient(135deg, hsl(var(--primary)), hsl(var(--primary-hover)));
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
}
```

### 🔒 Security Implementation (Current)
- **Authentication**: Supabase Auth with JWT tokens
- **Authorization**: Row Level Security (RLS) policies
- **Data Validation**: Zod schemas on client + server
- **Input Sanitization**: DOMPurify for HTML content
- **API Security**: Edge function authentication
- **File Upload**: Secure file validation and processing

### 🚀 Performance Optimizations (Implemented)
- **Code Splitting**: React.lazy() for pages
- **Bundle Optimization**: Vite with tree shaking
- **Caching**: React Query for server state
- **Image Optimization**: Lazy loading + WebP format
- **Database**: Optimized queries with indexes
- **CDN**: Vercel Edge Network

### 📊 Code Quality Metrics (Current Standards)
- **TypeScript Coverage**: 95%+ strict mode
- **Test Coverage**: 80%+ unit tests
- **Linting**: ESLint + Prettier enforced
- **Bundle Size**: < 500KB main bundle
- **Lighthouse Score**: 90+ performance
- **Accessibility**: WCAG 2.1 AA compliance

### 🔄 Recent Code Improvements (January 2025)
- ✅ **Test Function Cleanup**: Removed all test/debug functions from production code
- ✅ **Service Layer Standardization**: Implemented BaseService pattern across all services
- ✅ **Error Handling**: Unified error handling with user-friendly messages
- ✅ **Type Safety**: Enhanced TypeScript strict mode compliance
- ✅ **Component Optimization**: Removed unused components and consolidated logic
- ✅ **Security Hardening**: Removed test endpoints and debug functionality

### 🏆 Best Practices Currently Enforced
1. **No Test Code in Production**: All test functions removed from main codebase
2. **Service Pattern Consistency**: All services extend BaseService
3. **Type-First Development**: Strict TypeScript configuration
4. **Component Composition**: Reusable UI components with consistent props
5. **Error Boundaries**: React error boundaries for graceful failure handling
6. **Performance Monitoring**: Built-in logging and metrics collection

---

**Document Version**: 3.2  
**Last Updated**: January 15, 2025  
**Next Review**: April 15, 2025  
**Maintained By**: KTT Enterprise Development Team

### 🔄 Change Log

**v3.2 (Jan 15, 2025)**
- **MAJOR UPDATE**: Added complete current project analysis section
- Updated tech stack to reflect actual implementation (React + Vite instead of Next.js)
- Added current service layer architecture documentation
- Documented implemented design system with actual CSS variables
- Added security implementation details from current project
- Added performance optimization evidence from current implementation
- Added recent code quality improvements and cleanup
- Updated best practices based on current project standards

**v3.1 (Aug 15, 2025)**
- Added "Critical Lessons Learned" section based on Email Templates integration experience
- Introduced Schema-First Development Protocol
- Added Component Registry & Reuse Standards
- Enhanced Type Safety validation patterns
- Added Database Health Monitoring tools
- Updated Development Workflow with mandatory pre-development audit
- Added new Quality Metrics for component reuse and integration testing
- Reinforced Architecture Principles for better integration practices