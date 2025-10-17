# 🚀 Production Deployment Guide

This guide provides step-by-step instructions for deploying the HR Management System to production with real data from the database.

## 📋 Pre-Deployment Checklist

### 🗂️ Demo Data Removal
- [x] **AIFeaturesDemo page removed** - No longer accessible via `/ai-demo` route
- [x] **ShareLinkDemo page removed** - Demo components eliminated  
- [x] **Mock data files removed** - `src/config/mockData.ts` deleted
- [x] **Badge components cleaned** - All sidebar badges removed for production
- [x] **Console.log statements** - Using production-ready logger utility

### 🗄️ Database Configuration
- [x] **Real data sources** - All components fetch from Supabase database
- [x] **Test data cleanup** - Migration available to remove demo/test records
- [x] **RLS enabled** - Row Level Security properly configured
- [x] **Migrations ready** - All database migrations tested and ready

### 🔧 Environment Configuration
- [x] **Environment variables** - Production template created
- [x] **Security credentials** - Template for secure configuration
- [x] **Logging configured** - Production logging utility implemented
- [x] **Debug features** - Automatically disabled in production

## 🏭 Production Environment Setup

### 1. Environment Variables

Copy the production template and configure your values:

```bash
cp .env.production.template .env
```

**Required Configuration:**
```bash
# Supabase (REQUIRED)
VITE_SUPABASE_URL="https://your-project-ref.supabase.co"
VITE_SUPABASE_ANON_KEY="your-supabase-anon-key"
VITE_SUPABASE_PROJECT_ID="your-project-ref"

# Application Settings
NODE_ENV="production"
VITE_APP_TITLE="HR Management System"
VITE_COMPANY_NAME="Your Company Name"

# Security
VITE_ENABLE_DEBUG="false"
VITE_ENABLE_ANALYTICS="true"
```

**Optional Services:**
```bash
# AI Features (Optional)
VITE_GEMINI_API_KEY="your-gemini-api-key"

# Email Automation (Optional)
VITE_N8N_WEBHOOK_URL="https://your-n8n-instance.com/webhook"
VITE_SENDGRID_API_KEY="your-sendgrid-api-key"

# Google Sheets Integration (Optional)
VITE_GOOGLE_SHEETS_API_KEY="your-google-sheets-api-key"
```

### 2. Database Setup

#### Apply Migrations
```bash
# If using Supabase CLI
npx supabase db push

# Or apply migrations manually via Supabase Dashboard
```

#### Clean Test Data
Run the cleanup migration to remove any demo/test data:
```sql
-- This migration removes test candidates and applications
-- File: supabase/migrations/20250819040000_remove_test_data_and_check_real_data.sql
```

#### Verify Data Access
```sql
-- Test data access with this debug function
SELECT * FROM public.debug_candidates_access();
```

### 3. Security Configuration

#### Supabase RLS Policies
Ensure these are enabled:
- ✅ Row Level Security enabled on all tables
- ✅ User authentication policies configured
- ✅ Admin access controls in place
- ✅ Role-based permissions active

#### Environment Security
- 🔒 Never commit `.env` files to version control
- 🔒 Use secure environment variable management
- 🔒 Regularly rotate API keys and credentials
- 🔒 Monitor for exposed credentials

## 🚀 Deployment Options

### Option 1: Vercel (Recommended)

1. **Connect Repository**
   ```bash
   # Install Vercel CLI
   npm i -g vercel
   
   # Deploy
   vercel
   ```

2. **Environment Variables**
   - Add all environment variables in Vercel Dashboard
   - Set `NODE_ENV=production`
   - Configure build settings

3. **Build Settings**
   ```json
   {
     "buildCommand": "npm run build",
     "outputDirectory": "dist",
     "installCommand": "npm install"
   }
   ```

### Option 2: Netlify

1. **Site Configuration**
   ```toml
   # netlify.toml
   [build]
     publish = "dist"
     command = "npm run build"
   
   [build.environment]
     NODE_ENV = "production"
   ```

2. **Environment Variables**
   - Configure in Netlify Dashboard under Site Settings > Environment Variables

### Option 3: Self-Hosted

1. **Server Setup**
   ```bash
   # Install dependencies
   npm ci --only=production
   
   # Build application
   npm run build
   
   # Serve with nginx or apache
   ```

2. **Nginx Configuration**
   ```nginx
   server {
       listen 80;
       server_name your-domain.com;
       root /path/to/dist;
       
       location / {
           try_files $uri $uri/ /index.html;
       }
   }
   ```

## 📊 Master Data Management

The system is now configured to use real data from your database. Here's how to manage master data:

### 1. Initial Data Import
- Use the **Asset Management** module to import equipment data
- Use the **Contract Management** to import service contracts  
- Use the **Network Infrastructure** to import network device data
- Import candidate data through the **Candidates** section

### 2. Data Sources
- **Candidates**: Direct database input via forms
- **Assets**: Google Sheets integration or manual input
- **Contracts**: Manual input with automated tracking
- **Network**: Google Sheets sync for ISP and device management

### 3. Real-time Synchronization
- Google Sheets integration pulls data automatically
- Database triggers update related records
- Email automation works with real candidate data
- Voting system uses actual candidate records

## 🔍 Post-Deployment Verification

### 1. Functionality Tests
- [ ] **User Authentication**: Login/logout works
- [ ] **Candidate Management**: CRUD operations functional
- [ ] **Asset Management**: Real data loading
- [ ] **Contract Management**: Database integration working
- [ ] **Email Automation**: Templates and sending functional
- [ ] **Voting System**: Real candidates appear
- [ ] **Permissions**: Role-based access working

### 2. Performance Tests
- [ ] **Page Load Times**: < 3 seconds initial load
- [ ] **Database Queries**: Optimized and indexed
- [ ] **Large Data Sets**: Performance with 1000+ records
- [ ] **Mobile Responsiveness**: All features work on mobile

### 3. Security Tests
- [ ] **RLS Verification**: Users see only authorized data
- [ ] **API Endpoints**: Proper authentication required
- [ ] **File Uploads**: Secure and validated
- [ ] **XSS Protection**: Input validation working

## 🔧 Maintenance & Monitoring

### 1. Database Monitoring
```sql
-- Monitor database performance
SELECT schemaname, tablename, n_tup_ins, n_tup_upd, n_tup_del 
FROM pg_stat_user_tables;

-- Check table sizes
SELECT schemaname, tablename, pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) 
FROM pg_tables WHERE schemaname = 'public';
```

### 2. Application Monitoring
- Monitor API response times
- Track user engagement metrics  
- Monitor error rates and logs
- Set up automated backups

### 3. Regular Maintenance
- **Weekly**: Review error logs
- **Monthly**: Database performance review
- **Quarterly**: Security audit and credential rotation
- **Annually**: Full system backup and disaster recovery test

## 🆘 Troubleshooting

### Common Issues

#### Database Connection Errors
```typescript
// Check Supabase configuration
import { supabase } from '@/integrations/supabase/client';
console.log('Supabase URL:', supabase.supabaseUrl);
```

#### Missing Data
```sql
-- Check if RLS is blocking data access
SELECT * FROM public.debug_candidates_access();
```

#### Build Failures
```bash
# Clear cache and rebuild
rm -rf node_modules dist
npm install
npm run build
```

### Support Resources
- 📧 Contact system administrator
- 📖 Check application logs
- 🔍 Use database debug functions
- 💬 Review error messages in browser console

---

## ✅ Production Ready

Your HR Management System is now ready for production deployment with:

- ✅ **Real database integration** - No more demo data
- ✅ **Secure configuration** - Production-ready security
- ✅ **Performance optimized** - Fast loading and responsive
- ✅ **Scalable architecture** - Ready for growth
- ✅ **Comprehensive logging** - Production monitoring
- ✅ **Role-based access** - Secure user management

**Next Steps:**
1. Configure your production environment variables
2. Deploy to your chosen platform
3. Import your real master data
4. Train users on the system
5. Set up monitoring and backups

Good luck with your production deployment! 🚀