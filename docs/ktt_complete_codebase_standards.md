# 🏗️ KTT COMPLETE ENTERPRISE CODEBASE STANDARDS

**Version**: 3.0  
**Last Updated**: August 14, 2025  
**Technology Stack**: Supabase + TypeScript + Next.js + Node.js + N8N + AI + Vercel  
**Target**: Cross-platform Enterprise Solutions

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

### 3. Form Components with Validation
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

// packages/ui/src/components/Form/FormInput.tsx
import React from 'react';
import { Input } from '../Input';
import { FormField } from './FormField';

export interface FormInputProps {
  name: string;
  label: string;
  type?: 'text' | 'email' | 'password' | 'number' | 'tel' | 'url';
  placeholder?: string;
  description?: string;
  required?: boolean;
  className?: string;
}

export function FormInput({ name, label, type = 'text', placeholder, description, required, className }: FormInputProps) {
  return (
    <FormField name={name} label={label} description={description} required={required} className={className}>
      {(field) => (
        <Input
          {...field}
          type={type}
          placeholder={placeholder}
          aria-describedby={description ? `${name}-description` : undefined}
        />
      )}
    </FormField>
  );
}
```

### 4. Advanced Hooks & State Management
```typescript
// packages/utils/src/hooks/useLocalStorage.ts
import { useState, useEffect } from 'react';

export function useLocalStorage<T>(key: string, initialValue: T) {
  // ✅ State to store our value with SSR safety
  const [storedValue, setStoredValue] = useState<T>(() => {
    if (typeof window === 'undefined') {
      return initialValue;
    }
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      console.error(`Error reading localStorage key "${key}":`, error);
      return initialValue;
    }
  });

  // ✅ Return a wrapped version of useState's setter function that persists the new value to localStorage
  const setValue = (value: T | ((val: T) => T)) => {
    try {
      const valueToStore = value instanceof Function ? value(storedValue) : value;
      setStoredValue(valueToStore);
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(key, JSON.stringify(valueToStore));
      }
    } catch (error) {
      console.error(`Error setting localStorage key "${key}":`, error);
    }
  };

  return [storedValue, setValue] as const;
}

// packages/utils/src/hooks/useDebounce.ts
import { useState, useEffect } from 'react';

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

// packages/utils/src/hooks/useInfiniteScroll.ts
import { useState, useEffect, useCallback } from 'react';

export interface UseInfiniteScrollProps {
  hasMore: boolean;
  loading: boolean;
  onLoadMore: () => void;
  threshold?: number;
}

export function useInfiniteScroll({ hasMore, loading, onLoadMore, threshold = 100 }: UseInfiniteScrollProps) {
  const [isFetching, setIsFetching] = useState(false);

  const handleScroll = useCallback(() => {
    const scrollTop = document.documentElement.scrollTop;
    const scrollHeight = document.documentElement.scrollHeight;
    const clientHeight = document.documentElement.clientHeight;

    if (scrollTop + clientHeight >= scrollHeight - threshold && hasMore && !loading && !isFetching) {
      setIsFetching(true);
    }
  }, [hasMore, loading, isFetching, threshold]);

  useEffect(() => {
    if (!isFetching) return;
    
    onLoadMore();
    setIsFetching(false);
  }, [isFetching, onLoadMore]);

  useEffect(() => {
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [handleScroll]);

  return { isFetching };
}
```

### 5. State Management with Zustand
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

// packages/utils/src/stores/useUIStore.ts
import { create } from 'zustand';

interface UIState {
  sidebarOpen: boolean;
  theme: 'light' | 'dark' | 'system';
  language: string;
  notifications: Notification[];
}

interface UIActions {
  setSidebarOpen: (open: boolean) => void;
  toggleSidebar: () => void;
  setTheme: (theme: 'light' | 'dark' | 'system') => void;
  setLanguage: (language: string) => void;
  addNotification: (notification: Omit<Notification, 'id'>) => void;
  removeNotification: (id: string) => void;
  clearNotifications: () => void;
}

interface Notification {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message?: string;
  duration?: number;
}

export const useUIStore = create<UIState & UIActions>()((set, get) => ({
  // State
  sidebarOpen: true,
  theme: 'system',
  language: 'vi',
  notifications: [],

  // Actions
  setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  setTheme: (theme) => set({ theme }),
  setLanguage: (language) => set({ language }),
  
  addNotification: (notification) => {
    const id = Math.random().toString(36).substring(7);
    const newNotification = { ...notification, id };
    set((state) => ({ notifications: [...state.notifications, newNotification] }));
    
    // Auto remove notification after duration
    if (notification.duration !== 0) {
      setTimeout(() => {
        get().removeNotification(id);
      }, notification.duration || 5000);
    }
  },
  
  removeNotification: (id) => set((state) => ({ 
    notifications: state.notifications.filter(n => n.id !== id) 
  })),
  
  clearNotifications: () => set({ notifications: [] }),
}));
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

### 2. Database Layer & Service Pattern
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

  async getStatistics(orgId: string) {
    const { data, error } = await this.supabase
      .rpc('get_candidate_statistics', { org_id: orgId });

    if (error) {
      throw new Error(`Failed to get statistics: ${error.message}`);
    }

    return data;
  }
}

export const candidateService = new CandidateService();
```

### 3. Advanced Error Handling & Middleware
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

    // Supabase/Database errors
    if (error.message.includes('duplicate key value')) {
      return NextResponse.json({
        error: 'Resource already exists',
        code: 'DUPLICATE_RESOURCE',
        success: false,
      }, { status: 409 });
    }

    if (error.message.includes('violates foreign key constraint')) {
      return NextResponse.json({
        error: 'Invalid reference',
        code: 'INVALID_REFERENCE',
        success: false,
      }, { status: 400 });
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

// packages/utils/src/api/rate-limiter.ts
import { NextRequest } from 'next/server';

interface RateLimitResult {
  success: boolean;
  remaining?: number;
  retryAfter?: number;
}

class RateLimiter {
  private requests = new Map<string, { count: number; timestamp: number }>();

  async check(request: NextRequest, limit: number, window: string): Promise<RateLimitResult> {
    const key = this.getKey(request);
    const windowMs = this.parseWindow(window);
    const now = Date.now();

    const current = this.requests.get(key);
    
    if (!current || now - current.timestamp > windowMs) {
      this.requests.set(key, { count: 1, timestamp: now });
      return { success: true, remaining: limit - 1 };
    }

    if (current.count >= limit) {
      const retryAfter = Math.ceil((windowMs - (now - current.timestamp)) / 1000);
      return { success: false, retryAfter };
    }

    current.count++;
    return { success: true, remaining: limit - current.count };
  }

  private getKey(request: NextRequest): string {
    // Use IP address or user ID for rate limiting
    const forwarded = request.headers.get('x-forwarded-for');
    const ip = forwarded ? forwarded.split(',')[0] : 'unknown';
    return ip;
  }

  private parseWindow(window: string): number {
    const unit = window.slice(-1);
    const value = parseInt(window.slice(0, -1));
    
    switch (unit) {
      case 's': return value * 1000;
      case 'm': return value * 60 * 1000;
      case 'h': return value * 60 * 60 * 1000;
      default: return 60 * 1000; // Default to 1 minute
    }
  }
}

export const rateLimiter = new RateLimiter();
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

  async analyzeApplicationFit(
    applicationData: any,
    jobRequirements: any
  ): Promise<AIResponse<{ score: number; analysis: string; recommendations: string[] }>> {
    const systemPrompt = `You are an AI recruitment analyst. Analyze how well a candidate fits a job position.

Provide:
1. Fit score (0-100)
2. Detailed analysis explaining the score
3. Recommendations for next steps

Return as JSON with: { score: number, analysis: string, recommendations: string[] }`;

    const userPrompt = `Application Data: ${JSON.stringify(applicationData, null, 2)}
Job Requirements: ${JSON.stringify(jobRequirements, null, 2)}`;

    const result = await this.chat([
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ], {
      temperature: 0.3,
      maxTokens: 1500,
    });

    if (!result.success) {
      return result;
    }

    try {
      const analysis = JSON.parse(result.data!);
      return {
        success: true,
        data: analysis,
        usage: result.usage,
      };
    } catch (parseError) {
      return {
        success: false,
        error: 'Failed to parse analysis',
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

    // Log AI usage for monitoring
    await logAIUsage({
      userId: user.id,
      orgId: user.org_id,
      service: 'openai',
      operation: 'cv_extraction',
      tokensUsed: extractionResult.usage?.totalTokens || 0,
      success: true,
    });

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

// apps/web/src/app/api/ai/chat/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { openAIService } from '@repo/ai/services/openai.service';
import { validateRequest } from '@repo/auth';

export async function POST(request: NextRequest) {
  return withErrorHandler(async () => {
    const { user } = await validateRequest();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { messages, context } = await request.json();
    
    // Add system context based on user's role and org
    const systemMessage = {
      role: 'system' as const,
      content: `You are an AI assistant for KTT HR system. 
User: ${user.full_name} (${user.role})
Organization: ${user.organization?.name}
Context: ${context || 'General HR assistance'}

Provide helpful, professional responses related to HR, recruitment, and candidate management.`,
    };

    const chatResult = await openAIService.chat([systemMessage, ...messages], {
      temperature: 0.7,
      maxTokens: 1000,
    });

    if (!chatResult.success) {
      return NextResponse.json({
        error: 'Chat service unavailable',
        details: chatResult.error,
      }, { status: 500 });
    }

    // Stream response for better UX
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(encoder.encode(chatResult.data!));
        controller.close();
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/plain',
        'X-Tokens-Used': chatResult.usage?.totalTokens?.toString() || '0',
      },
    });
  });
}

// Helper functions
async function logAIUsage(data: {
  userId: string;
  orgId: string;
  service: string;
  operation: string;
  tokensUsed: number;
  success: boolean;
}) {
  try {
    const supabase = createSupabaseServer();
    await supabase.from('ai_usage_logs').insert({
      user_id: data.userId,
      org_id: data.orgId,
      service: data.service,
      operation: data.operation,
      tokens_used: data.tokensUsed,
      success: data.success,
      created_at: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Failed to log AI usage:', error);
  }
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

### 3. AI-Powered Components
```typescript
// packages/ui/src/components/AI/CVExtractor.tsx
import React, { useState } from 'react';
import { Button } from '../Button';
import { Input } from '../Input';
import { Textarea } from '../Textarea';
import { Card, CardContent, CardHeader, CardTitle } from '../Card';
import { Badge } from '../Badge';
import { Loader2, Upload, Sparkles } from 'lucide-react';

export interface CVExtractorProps {
  onExtracted: (data: any) => void;
  disabled?: boolean;
}

export function CVExtractor({ onExtracted, disabled }: CVExtractorProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [cvText, setCvText] = useState('');
  const [extractedData, setExtractedData] = useState<any>(null);
  const [confidence, setConfidence] = useState<number>(0);

  const handleExtract = async () => {
    if (!cvText.trim()) return;

    setIsLoading(true);
    try {
      const response = await fetch('/api/ai/extract-cv', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cvText }),
      });

      const result = await response.json();
      
      if (result.success) {
        setExtractedData(result.data);
        setConfidence(result.metadata?.confidence || 0);
        onExtracted(result.data);
      } else {
        throw new Error(result.error);
      }
    } catch (error) {
      console.error('CV extraction failed:', error);
      // Handle error with toast notification
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Simple text extraction - in production, use proper PDF parser
    const text = await file.text();
    setCvText(text);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            AI CV Extractor
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">
              Upload CV File
            </label>
            <Input
              type="file"
              accept=".txt,.pdf,.doc,.docx"
              onChange={handleFileUpload}
              disabled={disabled || isLoading}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              Or paste CV text
            </label>
            <Textarea
              value={cvText}
              onChange={(e) => setCvText(e.target.value)}
              placeholder="Paste CV content here..."
              rows={8}
              disabled={disabled || isLoading}
            />
          </div>

          <Button
            onClick={handleExtract}
            disabled={!cvText.trim() || disabled || isLoading}
            className="w-full"
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Extracting...
              </>
            ) : (
              <>
                <Sparkles className="mr-2 h-4 w-4" />
                Extract CV Data
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {extractedData && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              Extracted Data
              <Badge variant={confidence > 80 ? 'default' : confidence > 60 ? 'secondary' : 'destructive'}>
                {confidence}% confidence
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium">Full Name</label>
                <p className="text-sm text-muted-foreground">{extractedData.full_name || 'Not found'}</p>
              </div>
              <div>
                <label className="text-sm font-medium">Email</label>
                <p className="text-sm text-muted-foreground">{extractedData.email || 'Not found'}</p>
              </div>
              <div>
                <label className="text-sm font-medium">Phone</label>
                <p className="text-sm text-muted-foreground">{extractedData.phone || 'Not found'}</p>
              </div>
              <div>
                <label className="text-sm font-medium">Experience</label>
                <p className="text-sm text-muted-foreground">{extractedData.experience_years || 0} years</p>
              </div>
              <div className="md:col-span-2">
                <label className="text-sm font-medium">Skills</label>
                <div className="flex flex-wrap gap-1 mt-1">
                  {extractedData.skills?.map((skill: string, index: number) => (
                    <Badge key={index} variant="outline" className="text-xs">
                      {skill}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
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

    // Neutral Colors
    neutral: {
      0: '#ffffff',
      50: '#fafafa',
      100: '#f5f5f5',
      200: '#e5e5e5',
      300: '#d4d4d4',
      400: '#a3a3a3',
      500: '#737373',
      600: '#525252',
      700: '#404040',
      800: '#262626',
      900: '#171717',
      950: '#0a0a0a',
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
    fontWeight: {
      normal: '400',
      medium: '500',
      semibold: '600',
      bold: '700',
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

  shadows: {
    sm: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
    base: '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
    md: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
    lg: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
    xl: '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)',
    '2xl': '0 25px 50px -12px rgb(0 0 0 / 0.25)',
  },

  animation: {
    duration: {
      fast: '150ms',
      normal: '300ms',
      slow: '500ms',
    },
    easing: {
      ease: 'cubic-bezier(0.4, 0, 0.2, 1)',
      easeIn: 'cubic-bezier(0.4, 0, 1, 1)',
      easeOut: 'cubic-bezier(0, 0, 0.2, 1)',
      easeInOut: 'cubic-bezier(0.4, 0, 0.2, 1)',
    },
  },
} as const;

// Theme configuration
export const lightTheme = {
  background: designTokens.colors.neutral[0],
  foreground: designTokens.colors.neutral[900],
  card: designTokens.colors.neutral[0],
  cardForeground: designTokens.colors.neutral[950],
  popover: designTokens.colors.neutral[0],
  popoverForeground: designTokens.colors.neutral[950],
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

export const darkTheme = {
  background: designTokens.colors.neutral[950],
  foreground: designTokens.colors.neutral[50],
  card: designTokens.colors.neutral[950],
  cardForeground: designTokens.colors.neutral[50],
  popover: designTokens.colors.neutral[950],
  popoverForeground: designTokens.colors.neutral[50],
  primary: designTokens.colors.brand.primary[500],
  primaryForeground: designTokens.colors.neutral[900],
  secondary: designTokens.colors.neutral[800],
  secondaryForeground: designTokens.colors.neutral[50],
  muted: designTokens.colors.neutral[800],
  mutedForeground: designTokens.colors.neutral[400],
  accent: designTokens.colors.neutral[800],
  accentForeground: designTokens.colors.neutral[50],
  destructive: designTokens.colors.semantic.error[500],
  destructiveForeground: designTokens.colors.neutral[50],
  border: designTokens.colors.neutral[800],
  input: designTokens.colors.neutral[800],
  ring: designTokens.colors.brand.primary[500],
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

### 3. Accessibility & Internationalization
```typescript
// packages/utils/src/hooks/useAccessibility.ts
import { useEffect } from 'react';

export function useAccessibility() {
  useEffect(() => {
    // Focus management
    const handleTabKey = (e: KeyboardEvent) => {
      if (e.key === 'Tab') {
        document.body.classList.add('keyboard-navigation');
      }
    };

    const handleMouseDown = () => {
      document.body.classList.remove('keyboard-navigation');
    };

    document.addEventListener('keydown', handleTabKey);
    document.addEventListener('mousedown', handleMouseDown);

    return () => {
      document.removeEventListener('keydown', handleTabKey);
      document.removeEventListener('mousedown', handleMouseDown);
    };
  }, []);
}

// Skip link component
export function SkipToContent() {
  return (
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-primary focus:text-primary-foreground focus:rounded-md"
    >
      Skip to main content
    </a>
  );
}

// packages/utils/src/hooks/useI18n.ts
import { useCallback } from 'react';
import { useUIStore } from '../stores/useUIStore';

interface TranslationKey {
  [key: string]: string | TranslationKey;
}

const translations: Record<string, TranslationKey> = {
  en: {
    common: {
      save: 'Save',
      cancel: 'Cancel',
      delete: 'Delete',
      edit: 'Edit',
      create: 'Create',
      search: 'Search',
      loading: 'Loading...',
      error: 'An error occurred',
      success: 'Success',
    },
    candidates: {
      title: 'Candidates',
      create: 'Create Candidate',
      edit: 'Edit Candidate',
      delete: 'Delete Candidate',
      search: 'Search candidates...',
      fields: {
        fullName: 'Full Name',
        email: 'Email Address',
        phone: 'Phone Number',
        source: 'Source',
        status: 'Status',
      },
    },
  },
  vi: {
    common: {
      save: 'Lưu',
      cancel: 'Hủy',
      delete: 'Xóa',
      edit: 'Sửa',
      create: 'Tạo mới',
      search: 'Tìm kiếm',
      loading: 'Đang tải...',
      error: 'Đã xảy ra lỗi',
      success: 'Thành công',
    },
    candidates: {
      title: 'Ứng viên',
      create: 'Tạo ứng viên',
      edit: 'Sửa ứng viên',
      delete: 'Xóa ứng viên',
      search: 'Tìm kiếm ứng viên...',
      fields: {
        fullName: 'Họ và tên',
        email: 'Địa chỉ email',
        phone: 'Số điện thoại',
        source: 'Nguồn',
        status: 'Trạng thái',
      },
    },
  },
};

export function useI18n() {
  const { language } = useUIStore();

  const t = useCallback((key: string, defaultValue?: string): string => {
    const keys = key.split('.');
    let value: any = translations[language] || translations.en;

    for (const k of keys) {
      value = value?.[k];
      if (value === undefined) break;
    }

    return typeof value === 'string' ? value : defaultValue || key;
  }, [language]);

  const changeLanguage = useUIStore((state) => state.setLanguage);

  return { t, language, changeLanguage };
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

const urlSchema = z.string()
  .url('Invalid URL format')
  .optional()
  .or(z.literal(''));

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

export const GenderSchema = z.enum(['male', 'female', 'other', 'prefer_not_to_say']).optional();

// Education schema
export const EducationSchema = z.object({
  degree: z.string().min(1, 'Degree is required').max(100),
  institution: z.string().min(1, 'Institution is required').max(200),
  field_of_study: z.string().max(100).optional(),
  start_year: z.number().int().min(1950).max(new Date().getFullYear()),
  end_year: z.number().int().min(1950).max(new Date().getFullYear() + 10).optional(),
  gpa: z.number().min(0).max(4).optional(),
  honors: z.string().max(100).optional(),
}).refine((data) => {
  if (data.end_year && data.start_year) {
    return data.end_year >= data.start_year;
  }
  return true;
}, {
  message: 'End year must be after start year',
  path: ['end_year'],
});

// Work experience schema
export const WorkExperienceSchema = z.object({
  position: z.string().min(1, 'Position is required').max(200),
  company: z.string().min(1, 'Company is required').max(200),
  location: z.string().max(200).optional(),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format (YYYY-MM-DD)'),
  end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format (YYYY-MM-DD)').optional(),
  is_current: z.boolean().default(false),
  description: z.string().max(2000).optional(),
  achievements: z.array(z.string().max(500)).max(10).default([]),
}).refine((data) => {
  if (data.end_date && !data.is_current) {
    return new Date(data.end_date) >= new Date(data.start_date);
  }
  return true;
}, {
  message: 'End date must be after start date',
  path: ['end_date'],
});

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

  gender: GenderSchema,
  
  // Contact information
  address: z.string().max(500).optional(),
  city: z.string().max(100).optional(),
  country: z.string().max(100).default('Vietnam'),
  
  // Professional links
  linkedin_url: urlSchema,
  github_url: urlSchema,
  portfolio_url: urlSchema,
  
  // Files
  cv_url: urlSchema,
  photo_url: urlSchema,
  
  // Source and classification
  source: CandidateSourceSchema.default('direct'),
  status: CandidateStatusSchema.default('active'),
  
  // Professional information
  skills: skillsSchema,
  experience_years: z.number()
    .int('Experience must be a whole number')
    .min(0, 'Experience cannot be negative')
    .max(50, 'Maximum 50 years experience')
    .optional(),
  
  current_position: z.string().max(255).optional(),
  current_company: z.string().max(255).optional(),
  
  // Salary expectations
  expected_salary: z.number()
    .positive('Salary must be positive')
    .max(10000000000, 'Salary too high') // 10 billion VND
    .optional(),
  
  available_from: z.string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format (YYYY-MM-DD)')
    .optional(),
  
  // Education and experience
  education: z.array(EducationSchema).max(10).default([]),
  work_experience: z.array(WorkExperienceSchema).max(20).default([]),
  
  // Additional fields
  notes: z.string().max(2000).optional(),
  tags: z.array(z.string().min(1).max(50)).max(20).default([]),
  
  // Rating
  rating: z.number()
    .int('Rating must be a whole number')
    .min(1, 'Minimum rating is 1')
    .max(5, 'Maximum rating is 5')
    .optional(),
});

export const UpdateCandidateSchema = CreateCandidateSchema.partial().extend({
  id: z.string().uuid('Invalid candidate ID'),
});

// Search and filter schemas
export const CandidateFiltersSchema = z.object({
  search: z.string().max(255).optional(),
  source: CandidateSourceSchema.optional(),
  status: CandidateStatusSchema.optional(),
  skills: z.array(z.string()).optional(),
  experience_min: z.number().int().min(0).optional(),
  experience_max: z.number().int().min(0).optional(),
  city: z.string().max(100).optional(),
  available_from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  rating_min: z.number().int().min(1).max(5).optional(),
  rating_max: z.number().int().min(1).max(5).optional(),
  created_after: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  created_before: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
}).refine((data) => {
  if (data.experience_min && data.experience_max) {
    return data.experience_max >= data.experience_min;
  }
  return true;
}, {
  message: 'Maximum experience must be greater than minimum',
  path: ['experience_max'],
}).refine((data) => {
  if (data.rating_min && data.rating_max) {
    return data.rating_max >= data.rating_min;
  }
  return true;
}, {
  message: 'Maximum rating must be greater than minimum',
  path: ['rating_max'],
});

// Export types
export type CreateCandidateData = z.infer<typeof CreateCandidateSchema>;
export type UpdateCandidateData = z.infer<typeof UpdateCandidateSchema>;
export type CandidateFilters = z.infer<typeof CandidateFiltersSchema>;
export type CandidateSource = z.infer<typeof CandidateSourceSchema>;
export type CandidateStatus = z.infer<typeof CandidateStatusSchema>;
export type Education = z.infer<typeof EducationSchema>;
export type WorkExperience = z.infer<typeof WorkExperienceSchema>;
```

### 2. Form Validation Hooks
```typescript
// packages/utils/src/hooks/useFormValidation.ts
import { useState, useEffect } from 'react';
import { ZodSchema, ZodError } from 'zod';

export interface ValidationError {
  field: string;
  message: string;
  code: string;
}

export interface UseFormValidationOptions<T> {
  schema: ZodSchema<T>;
  onSubmit: (data: T) => Promise<void> | void;
  validateOnChange?: boolean;
  validateOnBlur?: boolean;
  transform?: (data: any) => any;
}

export function useFormValidation<T>({
  schema,
  onSubmit,
  validateOnChange = false,
  validateOnBlur = true,
  transform,
}: UseFormValidationOptions<T>) {
  const [data, setData] = useState<Partial<T>>({});
  const [errors, setErrors] = useState<ValidationError[]>([]);
  const [isValidating, setIsValidating] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [touchedFields, setTouchedFields] = useState<Set<string>>(new Set());

  // Validate specific field
  const validateField = (fieldName: string, value: any) => {
    try {
      const fieldSchema = schema.shape?.[fieldName];
      if (fieldSchema) {
        fieldSchema.parse(value);
        // Remove errors for this field
        setErrors(prev => prev.filter(error => error.field !== fieldName));
      }
    } catch (error) {
      if (error instanceof ZodError) {
        const fieldErrors = error.errors.map(err => ({
          field: fieldName,
          message: err.message,
          code: err.code,
        }));
        setErrors(prev => [
          ...prev.filter(error => error.field !== fieldName),
          ...fieldErrors,
        ]);
      }
    }
  };

  // Validate all data
  const validateAll = async (): Promise<boolean> => {
    setIsValidating(true);
    try {
      const transformedData = transform ? transform(data) : data;
      schema.parse(transformedData);
      setErrors([]);
      return true;
    } catch (error) {
      if (error instanceof ZodError) {
        const validationErrors = error.errors.map(err => ({
          field: err.path.join('.'),
          message: err.message,
          code: err.code,
        }));
        setErrors(validationErrors);
      }
      return false;
    } finally {
      setIsValidating(false);
    }
  };

  // Set field value
  const setValue = (fieldName: string, value: any) => {
    setData(prev => ({ ...prev, [fieldName]: value }));
    
    if (validateOnChange && touchedFields.has(fieldName)) {
      validateField(fieldName, value);
    }
  };

  // Handle field blur
  const onBlur = (fieldName: string) => {
    setTouchedFields(prev => new Set(prev).add(fieldName));
    
    if (validateOnBlur) {
      validateField(fieldName, data[fieldName as keyof T]);
    }
  };

  // Handle form submission
  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    
    setIsSubmitting(true);
    const isValid = await validateAll();
    
    if (isValid) {
      try {
        const transformedData = transform ? transform(data) : data;
        await onSubmit(transformedData as T);
      } catch (error) {
        console.error('Submit error:', error);
      }
    }
    
    setIsSubmitting(false);
  };

  // Get error for specific field
  const getFieldError = (fieldName: string): string | undefined => {
    return errors.find(error => error.field === fieldName)?.message;
  };

  // Check if field has error
  const hasFieldError = (fieldName: string): boolean => {
    return errors.some(error => error.field === fieldName);
  };

  // Reset form
  const reset = () => {
    setData({});
    setErrors([]);
    setTouchedFields(new Set());
  };

  return {
    data,
    errors,
    isValidating,
    isSubmitting,
    touchedFields,
    setValue,
    onBlur,
    handleSubmit,
    validateAll,
    validateField,
    getFieldError,
    hasFieldError,
    reset,
    isValid: errors.length === 0,
  };
}
```

### 3. Error Boundary & Monitoring
```typescript
// packages/utils/