# Scripts Directory

Organized database and maintenance scripts for the email automation system.

## 📁 Structure

### `/cleanup/`
Scripts for cleaning up data issues and duplicates:
- `cleanup_n8n_duplicates.sql` - Fix duplicate N8N configurations

### `/database/`
Database maintenance and checking scripts:
- `check_n8n_configs.sql` - Inspect all N8N related configs  
- `manual_n8n_config.sql` - Manual N8N configuration setup
- `test_n8n_config.sql` - Test N8N configuration validity
- `check_app_config.sql` - Check app configuration table
- `verify_app_config.sql` - Verify app config integrity
- `manual-permission-fix.sql` - Fix database permissions

### `/deployment/`  
Deployment and migration scripts

## 🚀 Usage

### Fix Config Duplicates
```sql
-- Run in Supabase SQL Editor
-- File: scripts/cleanup/cleanup_n8n_duplicates.sql
```

### Check System Status
```sql  
-- Run in Supabase SQL Editor
-- File: scripts/database/check_n8n_configs.sql
```

## 📋 Best Practices

1. **Always backup** before running cleanup scripts
2. **Test in development** before production
3. **Review output** after each script execution
4. **Run check scripts** before and after changes