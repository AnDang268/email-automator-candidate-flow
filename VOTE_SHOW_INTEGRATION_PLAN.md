# Vote Show Integration Plan - HR Automation System

## 📋 Current Analysis Status

### HR Automation System (Current)
**Tech Stack:**
- **Frontend:** React + Vite + TypeScript
- **UI:** Shadcn/UI + Radix UI + TailwindCSS
- **Database:** Supabase (PostgreSQL)
- **State Management:** TanStack React Query
- **Authentication:** Supabase Auth
- **Routing:** React Router DOM
- **Form Handling:** React Hook Form + Zod validation
- **PDF Processing:** PDF.js + Tesseract.js (OCR)
- **File Handling:** React Dropzone + PapaParse (CSV) + ExcelJS
- **Deployment:** Vercel (connected)

**Current Features:**
- ✅ Candidate management & CV import
- ✅ Email automation system
- ✅ User management & permissions
- ✅ AI-powered CV processing
- ✅ Batch import/export functionality
- ✅ Real-time dashboard & analytics
- ✅ Document management & storage

**Database Schema:**
- `candidates` - Core candidate information
- `candidate_profiles` - Extended candidate details
- `applications` - Job applications
- `users` - System users with role-based permissions
- `candidate_sources` - Source tracking
- `documents` - File storage metadata
- `email_queue` - Email automation system

## 🎯 Vote Show Integration Strategy

### Phase 1: Repository Access & Analysis
**Status:** ⚠️ BLOCKED - Repository access needed

**Required Actions:**
1. **Verify Vote Show repository URL**
   - Current URL may be incorrect: `https://github.com/AnDang268/vote-master-show`
   - Possible variations to check:
     - `vote-show`
     - `vote-master`
     - `voting-system`
     - Private repository requiring access token

2. **Repository Access Options:**
   ```bash
   # Option 1: Public repository
   git clone https://github.com/AnDang268/[correct-repo-name]
   
   # Option 2: Private repository with token
   git clone https://[token]@github.com/AnDang268/[repo-name]
   
   # Option 3: SSH access
   git clone git@github.com:AnDang268/[repo-name].git
   ```

### Phase 2: Technical Analysis ✅ COMPLETED
**Technology Stack Comparison:**

| Component | HR Automation | Vote Show | Compatibility |
|-----------|---------------|-----------|---------------|
| **Framework** | React 18 + Vite + TS | React 18 + Vite + TS | ✅ Perfect match |
| **UI Library** | Shadcn/UI + Radix UI | Shadcn/UI + Radix UI | ✅ Identical |
| **Styling** | TailwindCSS | TailwindCSS | ✅ Perfect match |
| **Database** | Supabase PostgreSQL | Supabase PostgreSQL | ✅ Same provider |
| **Auth** | Supabase Auth | Supabase Auth | ✅ Same system |
| **State Management** | TanStack Query | TanStack Query | ✅ Identical |
| **Form Handling** | React Hook Form + Zod | React Hook Form + Zod | ✅ Perfect match |
| **Routing** | React Router DOM | React Router DOM | ✅ Same version |
| **Charts** | Recharts | Recharts | ✅ Same library |

**Key Findings:**
- 🎯 **100% Technology Compatibility** - Both systems use identical tech stacks
- 🔄 **Same Supabase Provider** - Can share database and authentication
- 🎨 **Unified UI System** - Components will blend seamlessly
- 📊 **Shared Dependencies** - No version conflicts expected

**Vote Show Features Analysis:**
- ✅ Voting campaigns with acts/performances
- ✅ Judge management with secure links
- ✅ Real-time scoring with 6 criteria system  
- ✅ Public dashboard with results
- ✅ Admin panel for campaign management
- ✅ Detailed scoring with weighted criteria

### Phase 3: Integration Architecture Design ✅ UPDATED

**🎯 MODULAR VOTING MODULE APPROACH**

Clean separation with vote_ prefix and shared auth:

```
hr-automation-with-voting/
├── src/
│   ├── components/
│   │   ├── shared/       # Common components (unchanged)
│   │   ├── hr/           # HR-specific components (unchanged)
│   │   ├── voting/       # NEW: Vote Show components (prefixed)
│   │   │   ├── acts/     # Act management components
│   │   │   ├── judges/   # Judge management components
│   │   │   ├── scoring/  # Scoring components
│   │   │   └── results/  # Results display components
│   │   └── ui/           # Shadcn/UI components (shared)
│   ├── pages/
│   │   ├── Dashboard.tsx # Enhanced with voting stats
│   │   ├── HR/           # HR module pages (unchanged)
│   │   │   ├── Candidates/
│   │   │   ├── Applications/
│   │   │   └── Users/
│   │   └── Voting/       # NEW: Voting module pages
│   │       ├── Acts/     # Act management
│   │       ├── Judges/   # Judge management  
│   │       ├── Scoring/  # Scoring interface
│   │       ├── Public/   # Public voting/results
│   │       └── Dashboard.tsx # Voting-specific dashboard
│   ├── services/
│   │   ├── hr/           # HR services (unchanged)
│   │   └── voting/       # NEW: Voting services
│   │       ├── acts.ts
│   │       ├── judges.ts
│   │       ├── scoring.ts
│   │       └── votes.ts
│   ├── types/
│   │   ├── hr.ts         # HR types (unchanged)
│   │   └── voting.ts     # NEW: Voting types with vote_ prefix
│   └── integrations/
│       └── supabase/
│           ├── client.ts # Shared Supabase client
│           └── types.ts  # Combined database types (vote_ tables added)
```

**🔄 Modular Integration Benefits:**
- ✅ **Zero HR Impact** - Existing HR functionality completely unchanged
- ✅ **Clean Separation** - vote_ prefix prevents any table conflicts
- ✅ **Shared Authentication** - Single login for both modules
- ✅ **Optional Integration** - Voting module can be disabled if needed
- ✅ **Ownership Tracking** - All voting data tied to HR users via created_by

**🎛️ Enhanced Navigation Structure:**
```
Main Dashboard (with voting widget)
├── 📊 Overview (HR metrics + voting summary)
├── 👥 HR Management (unchanged)
│   ├── Candidates
│   ├── Applications  
│   ├── Users
│   └── Analytics
└── 🗳️ Voting System (NEW MODULE)
    ├── 🎭 Acts Management
    ├── 👨‍⚖️ Judges Management
    ├── 📊 Scoring Dashboard  
    ├── 🏆 Results & Analytics
    └── 🔗 Public Links
```

**🔐 Access Control Integration:**
- HR Admins: Full voting system access
- HR Users: View-only access to voting results
- External Judges: Access via secure genlinks (vote_judges.genlink)
- Public: View results only (if enabled)

### Phase 4: Database Integration Planning ✅ UPDATED

**🔄 MODULAR SCHEMA STRATEGY**

**Key Principles:**
- ✅ **NO changes to existing HR tables**
- ✅ **vote_ prefix** for all voting tables to avoid conflicts
- ✅ **Shared Supabase Auth** with ownership via `created_by = auth.uid()`
- ✅ **Minimal differences** from original Vote Show schema
- ✅ **Judge-Profile linking** for HR integration

**Vote Show Tables with vote_ prefix:**
```sql
-- Performance/Act management (original schema + HR integration)
CREATE TABLE vote_acts (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL,
    description text,
    created_by uuid DEFAULT auth.uid(), -- HR integration: ownership
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

-- Judge management (enhanced for HR linking)
CREATE TABLE vote_judges (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL,
    email text,
    phone text,
    title text,
    organization text,
    genlink text UNIQUE, -- Original: Secure judge access links
    notes text,
    profile_id uuid REFERENCES profiles(id), -- HR integration: link to user profiles
    created_by uuid DEFAULT auth.uid(), -- HR integration: ownership
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

-- Secure judge access tokens (original schema)
CREATE TABLE vote_judge_tokens (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    judge_id uuid REFERENCES vote_judges(id),
    token text UNIQUE DEFAULT gen_random_uuid()::text,
    expires_at timestamptz,
    used_at timestamptz,
    created_at timestamptz DEFAULT now()
);

-- Scoring criteria (original + ownership)
CREATE TABLE vote_scoring_criteria (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL,
    description text,
    min_score integer DEFAULT 0,
    max_score integer DEFAULT 20,
    weight numeric DEFAULT 1.0, -- Use numeric instead of number
    display_order integer,
    is_active boolean DEFAULT true,
    created_by uuid DEFAULT auth.uid(), -- HR integration: ownership
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

-- Overall scores (original + audit trail)
CREATE TABLE vote_scores (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    judge_id uuid REFERENCES vote_judges(id),
    act_id uuid REFERENCES vote_acts(id),
    score numeric NOT NULL, -- Total weighted score
    created_by uuid DEFAULT auth.uid(), -- HR integration: audit
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now(),
    UNIQUE(judge_id, act_id)
);

-- Detailed scoring by criteria (original + audit)
CREATE TABLE vote_detailed_scores (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    judge_id uuid REFERENCES vote_judges(id),
    act_id uuid REFERENCES vote_acts(id), 
    criteria_id uuid REFERENCES vote_scoring_criteria(id),
    score numeric NOT NULL,
    notes text,
    created_by uuid DEFAULT auth.uid(), -- HR integration: audit
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now(),
    UNIQUE(judge_id, act_id, criteria_id)
);

-- Public voting (original + audit)
CREATE TABLE vote_votes (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    act_id uuid REFERENCES vote_acts(id),
    value integer DEFAULT 1,
    metadata jsonb,
    created_by uuid DEFAULT auth.uid(), -- HR integration: audit
    created_at timestamptz DEFAULT now()
);

-- Survey responses (original + audit)
CREATE TABLE vote_survey_responses (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    act_id uuid REFERENCES vote_acts(id),
    payload jsonb NOT NULL,
    created_by uuid DEFAULT auth.uid(), -- HR integration: audit
    created_at timestamptz DEFAULT now()
);
```

**🔒 Row Level Security (RLS) Policies:**
```sql
-- Enable RLS on all vote_ tables
ALTER TABLE vote_acts ENABLE ROW LEVEL SECURITY;
ALTER TABLE vote_judges ENABLE ROW LEVEL SECURITY;
ALTER TABLE vote_judge_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE vote_scoring_criteria ENABLE ROW LEVEL SECURITY;
ALTER TABLE vote_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE vote_detailed_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE vote_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE vote_survey_responses ENABLE ROW LEVEL SECURITY;

-- Ownership-based access for acts
CREATE POLICY "Users can manage their own acts" ON vote_acts
    FOR ALL USING (created_by = auth.uid());

-- Admin users can manage all voting data
CREATE POLICY "Admin users can manage all voting data" ON vote_acts
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.role = 'admin'
        )
    );

-- Judges can access their assigned data
CREATE POLICY "Judges can access their data via genlink" ON vote_judges
    FOR SELECT USING (true); -- Public read for genlink access

-- Judges can submit scores for their assignments
CREATE POLICY "Judges can submit scores" ON vote_scores
    FOR INSERT WITH CHECK (
        judge_id IN (
            SELECT id FROM vote_judges 
            WHERE profile_id = auth.uid() OR genlink IS NOT NULL
        )
    );

-- Public can view results (if enabled)
CREATE POLICY "Public can view results" ON vote_acts
    FOR SELECT USING (true);
```

**🔗 Integration Points with HR System:**
- `created_by` tracks HR user ownership
- `vote_judges.profile_id` links judges to HR user profiles  
- Shared Supabase Auth for seamless login
- Role-based access through existing `profiles.role` field

### Phase 5: Implementation Steps ✅ UPDATED

#### Step 1: Prepare Integration Branch ✅
```bash
git checkout -b feature/integrate-vote-show  # Already done
```

#### Step 2: Analysis & Planning ✅ COMPLETED  
- ✅ Access Vote Show repository
- ✅ Analyze code structure & dependencies  
- ✅ Identify compatibility (100% compatible!)
- ✅ Design modular integration architecture
- ✅ Plan vote_ prefixed database schema

#### Step 3: Database Integration (READY TO START)
```bash
# 1. Create Supabase migration file
supabase migration new add_voting_module_with_vote_prefix

# 2. Add vote_ prefixed tables (from Phase 4 schema)
# - vote_acts, vote_judges, vote_scoring_criteria, etc.
# - NO changes to existing HR tables

# 3. Update TypeScript types  
supabase gen types typescript --local > src/integrations/supabase/types.ts

# 4. Test migration locally
supabase db reset # Test clean migration
supabase db push
```

#### Step 4: Voting Module Integration
```bash
# 1. Create voting module structure
mkdir -p src/components/voting/{acts,judges,scoring,results}
mkdir -p src/pages/Voting/{Acts,Judges,Scoring,Public}
mkdir -p src/services/voting

# 2. Copy and adapt Vote Show components
# - Rename table references: acts -> vote_acts, judges -> vote_judges
# - Update API calls to use vote_ prefixed tables
# - Add created_by = auth.uid() to all mutations

# 3. Update routing in App.tsx
# - Add /voting/* routes
# - Preserve all existing HR routes unchanged
```

#### Step 5: Service Layer Integration
- [ ] Copy voting services with vote_ prefix updates
- [ ] Update Supabase queries to use new table names
- [ ] Add ownership filters (created_by = auth.uid())
- [ ] Merge TanStack Query hooks with proper prefixes

#### Step 6: Navigation Integration (Minimal Impact)
- [ ] Add Voting menu item to existing navigation
- [ ] Create voting dashboard widget for main dashboard
- [ ] Add role-based visibility (admin/user access)
- [ ] NO changes to existing HR navigation

#### Step 7: Auth & Permissions Integration
- [ ] Link vote_judges.profile_id to HR profiles
- [ ] Test genlink access for external judges
- [ ] Verify RLS policies work with HR auth
- [ ] Test admin vs user access levels

#### Step 8: Testing & Deployment  
- [ ] Run existing HR test suite (should pass unchanged)
- [ ] Test voting module functionality
- [ ] Verify no interference between HR and voting
- [ ] Update deployment configuration

## 🚀 READY FOR MODULAR IMPLEMENTATION

**✅ Updated Approach Benefits:**
- **Zero Risk** - No existing HR functionality affected
- **Clean Separation** - vote_ prefix prevents conflicts  
- **Shared Auth** - Single login, role-based access
- **Gradual Rollout** - Voting module can be enabled/disabled

**🎯 Next Action:** Create vote_ prefixed database migration

## ✅ All Blockers Resolved!

~~### 1. Repository Access~~ ✅ RESOLVED
- ✅ Successfully accessed Vote Show repository
- ✅ Analyzed complete codebase structure
- ✅ Confirmed 100% technology compatibility

## 📞 Updated Integration Plan - User Requirements Implemented

**✅ Requirements Addressed:**
- 🛡️ **No HR Table Changes** - vote_ prefix ensures complete separation
- 🔐 **Shared Supabase Auth** - created_by = auth.uid() for ownership
- 👨‍⚖️ **Judge-Profile Linking** - vote_judges.profile_id references HR profiles
- 📊 **Minimal Schema Differences** - Original Vote Show structure preserved with HR enhancements

**🎯 Modular Integration Benefits:**
- **Risk-Free** - Existing HR system completely untouched
- **Clean Separation** - vote_ tables isolated from HR tables
- **Seamless Auth** - Single login, shared user roles
- **Easy Rollback** - Voting module can be removed without HR impact

**📋 Implementation Ready:**
1. ✅ **Database Migration** - vote_ prefixed tables with HR integration points
2. ✅ **Component Structure** - Modular voting components with shared UI
3. ✅ **Auth Integration** - Ownership tracking + judge-profile linking  
4. ✅ **Access Control** - Role-based permissions using existing HR roles

## 📈 Final Timeline

**Modular approach - Lower risk:**
- ✅ Analysis & Planning: COMPLETED
- 🔄 Database Migration: 0.5 days (vote_ tables only)
- 🔄 Component Adaptation: 2 days (rename table refs, add auth)
- 🔄 Integration Testing: 1 day  
- 🔄 Deployment: 0.5 days

**Total: 4 days** (reduced risk due to modular approach)

---

**Status:** 🚀 **READY FOR IMPLEMENTATION** - All user requirements incorporated

## 🔗 Database Relations Chi Tiết

**Core Voting Tables:**
```
vote_acts (Tiết mục/Performance)
├── id (PK)
├── name, description
├── created_by → profiles.id (HR Auth)
└── timestamps

vote_judges (Giám khảo) 
├── id (PK)
├── name, email, phone, title, organization
├── genlink (Unique) - Link bảo mật cho giám khảo
├── profile_id → profiles.id (Link với HR users)
├── created_by → profiles.id (HR Auth)  
└── timestamps

vote_scoring_criteria (Tiêu chí chấm điểm)
├── id (PK) 
├── name, description
├── min_score, max_score, weight
├── display_order, is_active
├── created_by → profiles.id (HR Auth)
└── timestamps
```

**Scoring Tables:**
```
vote_scores (Điểm tổng)
├── id (PK)
├── judge_id → vote_judges.id
├── act_id → vote_acts.id  
├── score (numeric) - Tổng điểm weighted
├── created_by → profiles.id (Audit trail)
└── timestamps
└── UNIQUE(judge_id, act_id) - Mỗi giám khảo chỉ chấm 1 lần/tiết mục

vote_detailed_scores (Điểm chi tiết theo tiêu chí)
├── id (PK)
├── judge_id → vote_judges.id
├── act_id → vote_acts.id
├── criteria_id → vote_scoring_criteria.id
├── score (numeric) - Điểm cho tiêu chí cụ thể
├── notes (text) - Ghi chú của giám khảo
├── created_by → profiles.id (Audit trail)
└── timestamps  
└── UNIQUE(judge_id, act_id, criteria_id)
```

**Supporting Tables:**
```
vote_judge_tokens (Token bảo mật)
├── id (PK)
├── judge_id → vote_judges.id
├── token (Unique) - JWT token
├── expires_at, used_at
└── timestamps

vote_votes (Bình chọn công khai - optional)
├── id (PK) 
├── act_id → vote_acts.id
├── value (integer) - Số vote
├── metadata (jsonb) - Thông tin thêm
├── created_by → profiles.id (Nếu đăng nhập)
└── timestamps

vote_survey_responses (Feedback)
├── id (PK)
├── act_id → vote_acts.id  
├── payload (jsonb) - Dữ liệu survey
├── created_by → profiles.id (Audit)
└── timestamps
```

## 📅 Timeline Public Branch

**Phase 1: Database Setup (0.5 ngày - Ngay)**
- Tạo Supabase migration với vote_ tables
- Test RLS policies
- Generate TypeScript types
- **Output:** Database ready for voting module

**Phase 2: Core Components (2 ngày - Ngày 1-2)**
- Copy Vote Show components → src/components/voting/
- Rename table references (acts → vote_acts)  
- Add auth integration (created_by)
- Update routing
- **Output:** Basic voting UI functional

**Phase 3: Integration Testing (1 ngày - Ngày 3)**
- Test HR auth with voting module
- Verify judge genlink access
- Test ownership permissions  
- End-to-end scoring workflow
- **Output:** Fully tested integration

**Phase 4: Deployment (0.5 ngày - Ngày 4)**
- Update Vercel deployment config
- Environment variables
- Production database migration
- **Output:** Live on production

## 🚀 Branch Public Timeline

**Estimated Public Date: 4-5 ngày từ khi bắt đầu**

**Milestones:**
- **Day 1:** ✅ Database migration complete
- **Day 2:** ✅ Basic voting UI working  
- **Day 3:** ✅ Full integration tested
- **Day 4:** 🌐 **PUBLIC RELEASE**

**Factors ảnh hưởng timeline:**
- Supabase migration complexity: Low (chỉ thêm tables)
- Component adaptation: Medium (rename table refs)
- Testing scope: Medium (HR + Voting integration)
- Deployment: Low (same infrastructure)

**Risk mitigation:**
- Feature flags để enable/disable voting module
- Rollback plan nếu có issues
- Separate testing environment

Bạn có muốn bắt đầu Phase 1 (Database setup) ngay không?