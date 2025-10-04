# Security Documentation

**Security Policies & RLS**

## Row Level Security (RLS)
- RLS enabled on all tables
- Authenticated users only

## Authentication
- Supabase Auth with JWT
- Auto-refresh tokens

## Data Protection
- Passwords encrypted
- PII protected by RLS
- Audit logs enabled

## Security Checklist
- ✅ RLS on all tables
- ✅ Environment vars secured
- ✅ SQL injection prevention
- ✅ HTTPS only
