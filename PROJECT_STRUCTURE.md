# 📁 PROJECT STRUCTURE - Organized & Clean

## 🏗️ **ROOT DIRECTORY**

```
📦 email-automator-candidate-flow/
├── 📄 README.md                   # Main project documentation
├── 📄 package.json               # Dependencies & scripts
├── 📄 vite.config.ts              # Vite configuration
├── 📄 tailwind.config.ts          # Tailwind CSS configuration
├── 📄 tsconfig.json               # TypeScript configuration
├── 📄 eslint.config.js            # ESLint rules
├── 📄 postcss.config.js           # PostCSS configuration
├── 📄 .env                        # Environment variables (development)
├── 📄 .env.production             # Production environment variables
├── 📄 vercel.json                 # Vercel deployment configuration
└── 📄 api-server.js               # Express API server
```

## 📂 **SOURCE CODE** (`src/`)

```
src/
├── 📂 components/                 # React components
│   ├── 📂 ui/                    # Reusable UI components (shadcn)
│   └── 📂 [feature-components]/   # Feature-specific components
├── 📂 pages/                      # Page components
├── 📂 services/                   # Business logic & API services
├── 📂 hooks/                      # Custom React hooks
├── 📂 types/                      # TypeScript type definitions
├── 📂 utils/                      # Utility functions
├── 📂 constants/                  # App constants
├── 📂 integrations/               # Third-party integrations
│   └── 📂 supabase/              # Supabase client & types
├── 📄 main.tsx                    # App entry point
├── 📄 App.tsx                     # Main App component
└── 📄 index.css                   # Global styles
```

## 📂 **API & SERVER** (`api/`, `server/`)

```
api/                               # API endpoints
├── 📄 email.js                    # Email API endpoint
├── 📄 email-dynamic.js            # Dynamic email handling
├── 📄 email-mock.js               # Mock email for testing
└── 📄 hello.js                    # Health check endpoint

server/                            # Server configurations
├── 📄 email-server.js             # Email server setup
└── 📄 index.js                    # Server entry point
```

## 📂 **DOCUMENTATION** (`docs/`)

```
docs/
├── 📂 development/                # Development-related docs
│   ├── 📄 FINAL_TODO_LIST.md      # Project completion checklist
│   ├── 📄 RLS_FIX_INSTRUCTIONS.md # Database security setup
│   ├── 📄 SECURITY_FIXES_SUMMARY.md # Security improvements log
│   └── 📄 fix-architecture-final.md # Architecture decisions
├── 📂 architecture/               # System architecture docs
├── 📄 API_REFERENCE.md            # API documentation
├── 📄 USER_GUIDE.md               # End-user guide
└── 📄 EMAIL_AUTOMATION_SYSTEM.md  # Email system documentation
```

## 📂 **SCRIPTS** (`scripts/`)

```
scripts/
├── 📂 deployment/                 # Deployment scripts & guides
│   └── 📄 DEPLOYMENT_GUIDE.md    # Production deployment guide
├── 📂 database/                   # Database scripts
│   ├── 📄 fix-rls-secure.sql      # RLS security policies
│   ├── 📄 disable-rls-for-dev.sql # Development RLS bypass
│   └── 📄 fix-rls-policies.sql    # RLS policy fixes
├── 📄 setup-email-config.js       # Email configuration setup
├── 📄 setup-gmail-smtp.js         # Gmail SMTP setup
└── 📄 run-migration.js            # Database migration runner
```

## 📂 **BUILD & DEPLOYMENT**

```
.github/
└── 📂 workflows/                  # GitHub Actions CI/CD
    ├── 📄 deploy.yml              # Supabase deployment
    ├── 📄 deploy-frontend.yml      # Frontend deployment
    └── 📄 deploy-to-production.yml # Production deployment

dist/                              # Production build output
├── 📄 index.html                  # Built HTML
├── 📂 assets/                     # Optimized assets
│   ├── 📂 chunks/                 # Code-split chunks
│   ├── 📂 styles/                 # CSS files
│   └── 📂 vendor/                 # Third-party libraries
└── 📂 public/                     # Static assets
```

## 📂 **DATABASE** (`database/`, `supabase/`)

```
database/
└── 📂 migrations/                 # Database schema migrations

supabase/
├── 📄 config.toml                 # Supabase project configuration
├── 📂 migrations/                 # Database migrations
└── 📂 functions/                  # Edge Functions
```

---

## 🧹 **CLEANED UP FILES**

### ❌ **REMOVED:**
- `tests/` - Test files (not needed in production)
- `check-*.js` - Development check scripts
- `test-*.js` - Testing scripts
- `setup-*.js` - One-time setup scripts (moved to scripts/)
- `debug-runtime.js` - Debug files
- Development SQL files (moved to scripts/database/)

### ✅ **ORGANIZED:**
- Documentation moved to `docs/`
- Database scripts moved to `scripts/database/`
- Deployment guides moved to `scripts/deployment/`
- Clean root directory with only essential files

---

## 🎯 **PRODUCTION READY**

✅ **Clean Structure**: Organized folders & files
✅ **No Test Files**: Production-ready codebase
✅ **Proper Documentation**: Well-documented project
✅ **Deployment Ready**: CI/CD & production configs

**Live Production: https://hrflow.kienthanhtin.com** 🚀