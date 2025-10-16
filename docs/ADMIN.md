# Admin Guide

**System Administration & Master Data Management**

## System Admin Module

### Access
- URL: `/system-admin`
- Permission: `admin` role required

### Features

**1. Master Data Management**
- Departments (IT, Sales, HR, Accounting...)
- Positions (Developer, Sales, Accountant...)
- Application Statuses (PENDING, INTERVIEW, ACCEPT, REJECT...)
- Email Templates (INTERVIEW_INVITATION, JOB_OFFER...)

**2. User Management**
- Create/Edit users
- Assign roles & permissions
- View audit logs

**3. Company Settings**
- Company info (name, address, logo)
- HR contacts (managers, interviewers)
- Email configuration

**4. Email Template Editor**
- Create/Edit templates
- Test with sample data
- Version history

## Master Data Tables

### positions
```sql
INSERT INTO positions (position_code, position_name, department_id)
VALUES ('DEV_001', 'Software Developer', 1);
```

### departments
```sql
INSERT INTO departments (code, name)
VALUES ('IT', 'Công nghệ thông tin');
```

### company_info
```sql
UPDATE company_info
SET company_name = 'CÔNG TY TNHH KIÊN THÀNH TÍN',
    hr_manager_email = 'nhansu@kienthanhtin.com';
```

## Configuration

### App Config (app_config table)
```typescript
// Get config
const { data } = await supabase
  .from('app_config')
  .select('value')
  .eq('key', 'email_smtp_host')
  .single();

// Update config
await supabase
  .from('app_config')
  .update({ value: 'smtp.gmail.com' })
  .eq('key', 'email_smtp_host');
```

## Related Docs
- [POSITIONS_SYSTEM_KNOWLEDGE.md](POSITIONS_SYSTEM_KNOWLEDGE.md)
- [COMPANY_INFO_KNOWLEDGE.md](COMPANY_INFO_KNOWLEDGE.md)
- [CONFIGURATION_MAPPING_KNOWLEDGE.md](CONFIGURATION_MAPPING_KNOWLEDGE.md)
