# 📝 Code Conventions - Email Automator Candidate Flow

## 🎯 Overview

This document outlines the coding standards and conventions used in the Email Automator Candidate Flow project. Following these conventions ensures consistency, maintainability, and readability across the codebase.

## 🏗️ Project Structure

### Directory Organization

```
src/
├── components/          # Reusable React components
│   ├── ui/             # shadcn/ui base components
│   ├── voting/         # Voting system components
│   └── *.tsx           # Feature-specific components
├── pages/              # Route-level components
│   ├── Voting/         # Voting system pages
│   └── *.tsx           # Main application pages
├── services/           # Business logic & API calls
│   ├── core/           # Base service architecture
│   ├── voting/         # Voting system services
│   ├── refactored/     # Refactored services
│   └── *.ts            # Feature services
├── hooks/              # Custom React hooks
├── types/              # TypeScript type definitions
├── utils/              # Utility functions
├── integrations/       # External service integrations
└── styles/             # Global styles
```

## 📦 Naming Conventions

### Files and Directories

- **Components**: `PascalCase.tsx` (e.g., `CandidateCard.tsx`)
- **Pages**: `PascalCase.tsx` (e.g., `Dashboard.tsx`)
- **Services**: `camelCase.ts` (e.g., `candidateService.ts`)
- **Utilities**: `camelCase.ts` (e.g., `errorHandler.ts`)
- **Types**: `camelCase.ts` (e.g., `database.ts`)
- **Hooks**: `camelCase.tsx` (e.g., `useAuth.tsx`)
- **Directories**: `lowercase` or `kebab-case`

### Variables and Functions

```typescript
// Variables: camelCase
const candidateData = { ... };
const isLoading = false;

// Functions: camelCase
function getCandidateById(id: string) { ... }
const handleSubmit = () => { ... };

// Constants: SCREAMING_SNAKE_CASE
const API_BASE_URL = 'https://api.example.com';
const MAX_RETRY_ATTEMPTS = 3;

// Types/Interfaces: PascalCase
interface CandidateProfile { ... }
type DatabaseResult<T> = { ... };

// Enums: PascalCase
enum ApplicationStatus {
  PENDING = 'PENDING',
  INTERVIEW = 'INTERVIEW',
  ACCEPTED = 'ACCEPTED',
  REJECTED = 'REJECTED'
}
```

## 🔧 TypeScript Standards

### Type Definitions

```typescript
// Use interfaces for object shapes
interface Candidate {
  id: string;
  email: string;
  fullName: string;
  phone?: string;
}

// Use type aliases for unions, functions, etc.
type Status = 'pending' | 'interview' | 'accepted' | 'rejected';
type EventHandler = (event: Event) => void;

// Generic types with descriptive names
interface ServiceResult<TData = unknown> {
  success: boolean;
  data?: TData;
  error?: string;
}
```

### Import/Export Patterns

```typescript
// Named exports preferred for utilities and services
export const candidateService = { ... };
export function validateEmail(email: string): boolean { ... }

// Default exports for components and pages
export default function CandidateCard({ ... }) { ... }

// Import grouping order:
// 1. External libraries
import React from 'react';
import { supabase } from '@supabase/supabase-js';

// 2. Internal modules
import { Button } from '@/components/ui/button';
import { candidateService } from '@/services/candidateService';

// 3. Relative imports
import './styles.css';
```

## ⚛️ React Component Standards

### Component Structure

```typescript
// Component with proper typing
interface CandidateCardProps {
  candidate: Candidate;
  onEdit?: (id: string) => void;
  onDelete?: (id: string) => void;
  className?: string;
}

export default function CandidateCard({ 
  candidate, 
  onEdit, 
  onDelete, 
  className 
}: CandidateCardProps) {
  // Hooks at the top
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  
  // Event handlers
  const handleEdit = () => {
    onEdit?.(candidate.id);
  };
  
  const handleDelete = async () => {
    setIsLoading(true);
    try {
      await candidateService.delete(candidate.id);
      onDelete?.(candidate.id);
      toast({ title: "Candidate deleted successfully" });
    } catch (error) {
      toast({ 
        title: "Error", 
        description: "Failed to delete candidate",
        variant: "destructive" 
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  // Render
  return (
    <Card className={cn("p-4", className)}>
      {/* Component JSX */}
    </Card>
  );
}
```

### Custom Hooks

```typescript
// Custom hook naming: use + descriptive name
export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  
  // Hook implementation
  
  return { user, isLoading, signIn, signOut };
}

// Custom hook with parameters
export function useCandidates(filters?: CandidateFilters) {
  // Implementation
  return { candidates, isLoading, error, refetch };
}
```

## 🔧 Service Layer Standards

### Base Service Pattern

```typescript
// Extend BaseService for consistent behavior
export class CandidateService extends BaseService {
  constructor() {
    super('CandidateService');
  }
  
  async getAll(filters?: CandidateFilters): Promise<ServiceResult<Candidate[]>> {
    return this.execute(
      async () => {
        const { data, error } = await supabase
          .from('candidates')
          .select('*')
          .eq('deleted', false);
          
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
        
        // Database operation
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
}

// Export singleton instance
export const candidateService = new CandidateService();
```

### Error Handling

```typescript
// Use standardized error handling
try {
  const result = await candidateService.create(candidateData);
  
  if (!result.success) {
    toast({
      title: "Error",
      description: result.error || "Operation failed",
      variant: "destructive"
    });
    return;
  }
  
  // Handle success
  toast({ title: "Candidate created successfully" });
  
} catch (error) {
  console.error('Unexpected error:', error);
  toast({
    title: "Unexpected Error",
    description: "Please try again later",
    variant: "destructive"
  });
}
```

## 🎨 UI/UX Standards

### Component Composition

```typescript
// Use composition over inheritance
function CandidateForm({ mode = 'create', candidate, onSubmit }: CandidateFormProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{mode === 'create' ? 'New Candidate' : 'Edit Candidate'}</CardTitle>
      </CardHeader>
      
      <CardContent>
        <Form {...form}>
          <FormField name="fullName" render={({ field }) => (
            <FormItem>
              <FormLabel>Full Name</FormLabel>
              <FormControl>
                <Input placeholder="Enter full name" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )} />
          
          {/* More fields */}
        </Form>
      </CardContent>
      
      <CardFooter>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? 'Saving...' : 'Save'}
        </Button>
      </CardFooter>
    </Card>
  );
}
```

### Styling Conventions

```typescript
// Use Tailwind classes with cn utility
import { cn } from '@/lib/utils';

function Component({ className, variant = 'default' }: ComponentProps) {
  return (
    <div 
      className={cn(
        // Base styles
        "flex items-center justify-center p-4 rounded-lg",
        // Variant styles
        variant === 'primary' && "bg-blue-500 text-white",
        variant === 'secondary' && "bg-gray-200 text-gray-800",
        // Custom className
        className
      )}
    >
      Content
    </div>
  );
}
```

## 🗄️ Database Conventions

### Query Patterns

```typescript
// Use consistent query patterns
const getCandidates = async (filters: CandidateFilters = {}) => {
  let query = supabase
    .from('candidates')
    .select(`
      *,
      applications!inner (
        id,
        status,
        position,
        department
      )
    `)
    .eq('deleted', false);
    
  // Apply filters conditionally
  if (filters.status) {
    query = query.eq('applications.status', filters.status);
  }
  
  if (filters.department) {
    query = query.eq('applications.department', filters.department);
  }
  
  if (filters.search) {
    query = query.or(`full_name.ilike.%${filters.search}%,email.ilike.%${filters.search}%`);
  }
  
  const { data, error } = await query;
  
  if (error) throw error;
  return data;
};
```

### Type Safety with Database

```typescript
// Use generated types from Supabase
import type { Database } from '@/types/database';

type Candidate = Database['public']['Tables']['candidates']['Row'];
type CreateCandidateDto = Database['public']['Tables']['candidates']['Insert'];
type UpdateCandidateDto = Database['public']['Tables']['candidates']['Update'];
```

## 📝 Documentation Standards

### Code Comments

```typescript
/**
 * Creates a new candidate and associated application
 * 
 * @param candidateData - The candidate information
 * @param applicationData - The application details
 * @returns Promise<ServiceResult<Candidate>>
 * 
 * @example
 * ```typescript
 * const result = await candidateService.createWithApplication({
 *   fullName: "John Doe",
 *   email: "john@example.com"
 * }, {
 *   position: "Developer",
 *   department: "Engineering"
 * });
 * ```
 */
async createWithApplication(
  candidateData: CreateCandidateDto,
  applicationData: CreateApplicationDto
): Promise<ServiceResult<Candidate>> {
  // Implementation
}

// Inline comments for complex logic
const calculateSimilarityScore = (candidate1: Candidate, candidate2: Candidate): number => {
  // Jaccard similarity for name comparison
  const nameTokens1 = candidate1.fullName.toLowerCase().split(' ');
  const nameTokens2 = candidate2.fullName.toLowerCase().split(' ');
  
  const intersection = nameTokens1.filter(token => nameTokens2.includes(token));
  const union = [...new Set([...nameTokens1, ...nameTokens2])];
  
  return intersection.length / union.length;
};
```

## 🧪 Testing Conventions

### Component Testing

```typescript
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { vi } from 'vitest';
import CandidateCard from './CandidateCard';

const mockCandidate = {
  id: '1',
  fullName: 'John Doe',
  email: 'john@example.com',
  phone: '123-456-7890'
};

describe('CandidateCard', () => {
  it('renders candidate information correctly', () => {
    render(<CandidateCard candidate={mockCandidate} />);
    
    expect(screen.getByText('John Doe')).toBeInTheDocument();
    expect(screen.getByText('john@example.com')).toBeInTheDocument();
    expect(screen.getByText('123-456-7890')).toBeInTheDocument();
  });
  
  it('calls onEdit when edit button is clicked', async () => {
    const onEdit = vi.fn();
    render(<CandidateCard candidate={mockCandidate} onEdit={onEdit} />);
    
    fireEvent.click(screen.getByRole('button', { name: /edit/i }));
    
    await waitFor(() => {
      expect(onEdit).toHaveBeenCalledWith('1');
    });
  });
});
```

## 🔧 ESLint and TypeScript Configuration

### ESLint Rules

Our ESLint configuration enforces:
- TypeScript recommended rules
- React hooks rules
- No unused variables (disabled for flexibility)
- Consistent code formatting

### TypeScript Configuration

```json
{
  "compilerOptions": {
    "baseUrl": ".",
    "paths": {
      "@/*": ["./src/*"]
    },
    "noImplicitAny": true,
    "noUnusedParameters": true,
    "skipLibCheck": true,
    "allowJs": true,
    "noUnusedLocals": true,
    "strictNullChecks": true
  }
}
```

## 📊 Performance Guidelines

### React Performance

```typescript
// Use memo for expensive components
const CandidateList = memo(function CandidateList({ candidates, onEdit }: CandidateListProps) {
  return (
    <div>
      {candidates.map(candidate => (
        <CandidateCard 
          key={candidate.id} 
          candidate={candidate} 
          onEdit={onEdit}
        />
      ))}
    </div>
  );
});

// Use callback for event handlers to prevent re-renders
const Dashboard = () => {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  
  const handleEdit = useCallback((id: string) => {
    // Edit logic
  }, []);
  
  const handleDelete = useCallback((id: string) => {
    setCandidates(prev => prev.filter(c => c.id !== id));
  }, []);
  
  return <CandidateList candidates={candidates} onEdit={handleEdit} onDelete={handleDelete} />;
};
```

### Database Performance

```typescript
// Use selective queries
const getCandidatesSummary = async () => {
  const { data } = await supabase
    .from('candidates')
    .select('id, full_name, email, created_at') // Only needed fields
    .eq('deleted', false)
    .order('created_at', { ascending: false })
    .limit(50); // Paginate large results
    
  return data;
};

// Use indexes for frequently queried fields
// CREATE INDEX idx_candidates_email ON candidates(email);
// CREATE INDEX idx_applications_status ON applications(status);
```

---

**📝 Last Updated**: August 27, 2025  
**📋 Status**: Complete  
**🎯 Purpose**: Ensure consistent, maintainable, and scalable code across the project