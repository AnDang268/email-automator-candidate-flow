# 🗄️ Database Setup Guide

## 🎯 Overview

This guide helps you set up the database for new features like ShareLink processing, batch operations, and System Admin functionality.

## ⚠️ Current Status

**New Features Requiring Database:**
- ✅ **Working**: Single ShareLink processing, document generation
- ❌ **Requires DB**: Processing history, batch processing, knowledge files
- ❌ **Requires DB**: System Admin monitoring, user statistics

## 🚀 Quick Setup (Development)

### 1. Start Supabase Local Development
```bash
# Install Supabase CLI if not installed
npm install -g @supabase/cli

# Start local Supabase instance
npx supabase start

# Apply database migrations
npx supabase db push
```

### 2. Verify Tables Created
```bash
# Check if new tables exist
npx supabase db list

# Expected tables:
# - sharelink_documents
# - sharelink_cache  
# - sharelink_batch_jobs
# - knowledge_files
```

### 3. Test Connection
Navigate to:
- **ShareLink Processor**: `http://localhost:8080/email/sharelink`
- **System Admin**: `http://localhost:8080/system-admin`

Database features should now work without errors.

## 🛠️ Production Setup

### 1. Supabase Cloud Project
1. Create new project at [supabase.com](https://supabase.com)
2. Get your project URL and anon key
3. Update environment variables:

```env
VITE_SUPABASE_URL=your-project-url
VITE_SUPABASE_ANON_KEY=your-anon-key
```

### 2. Run Migrations
```bash
# Link to your Supabase project
npx supabase link --project-ref your-project-ref

# Push migrations to production
npx supabase db push
```

### 3. Verify RLS Policies
All tables have Row Level Security enabled:
- Users can only access their own data
- Shared cache for optimization
- Admin-only access for system features

## 📊 Database Schema

### Core Tables

#### `sharelink_documents`
Stores individual ShareLink processing results
```sql
- id: UUID (Primary Key)
- user_id: UUID (Foreign Key to auth.users)
- source_url: TEXT (Original share link)
- source_platform: TEXT (chatgpt, google_docs, etc.)
- title: TEXT
- content_summary: TEXT
- word_count: INTEGER
- generated_formats: TEXT[] (markdown, pdf, docx)
- file_urls: JSONB (download URLs)
- metadata: JSONB (processing details)
```

#### `sharelink_batch_jobs`
Tracks batch processing jobs
```sql
- id: UUID (Primary Key)
- user_id: UUID (Foreign Key)
- job_title: TEXT
- urls: TEXT[] (Array of URLs to process)
- total_urls: INTEGER
- processed_urls: INTEGER
- successful_urls: INTEGER
- status: TEXT (pending, processing, completed, failed)
```

#### `knowledge_files`
Generated knowledge files for Custom GPT
```sql
- id: UUID (Primary Key)
- user_id: UUID (Foreign Key)
- title: TEXT
- file_url: TEXT (Download URL)
- total_pages: INTEGER
- total_words: INTEGER
- export_format: TEXT (custom_gpt, openai_assistant)
```

## 🔧 Troubleshooting

### Common Issues

#### 1. "Đã xảy ra lỗi" on SystemAdmin
**Cause**: Database tables not created  
**Solution**: Run `npx supabase db push`

#### 2. ShareLink Features Not Working
**Cause**: Supabase not running or connection failed  
**Solution**: 
```bash
npx supabase status
npx supabase start
```

#### 3. "relation does not exist" Errors
**Cause**: Migrations not applied  
**Solution**:
```bash
# Check migration status
npx supabase migration list

# Apply pending migrations
npx supabase db push
```

### Development Debugging
```bash
# Check Supabase logs
npx supabase logs

# Reset database (WARNING: loses data)
npx supabase db reset

# Restart everything
npx supabase stop
npx supabase start
```

## 🎨 Graceful Degradation

The application is designed to work even without database:

### ✅ Core Features (Always Work)
- Single ShareLink processing
- Document generation
- AI content extraction
- Direct downloads

### 🔄 Database Features (Enhanced Experience)
- Processing history
- Batch processing multiple links
- Knowledge file management
- Usage statistics
- System monitoring

### 🛡️ Fallback UI
When database is unavailable:
- Clear messaging about missing features
- Core functionality continues working
- Setup instructions displayed
- No broken user experience

## 🚀 Feature Roadmap

### Phase 1: Database Core ✅
- ShareLink document storage
- Basic batch processing
- User data isolation

### Phase 2: Advanced Features 🚧
- Knowledge file management
- Custom GPT integration
- Performance analytics

### Phase 3: Enterprise 📋
- Multi-tenant support
- Advanced security
- Audit logging

## 📚 Related Documentation

- [System Admin Module](./SYSTEM_ADMIN_MODULE.md)
- [ShareLink Reader Module](./SHARELINK_READER_MODULE.md)
- [Service Architecture](./SERVICE_ARCHITECTURE.md)
- [Code Conventions](./CODE_CONVENTIONS.md)