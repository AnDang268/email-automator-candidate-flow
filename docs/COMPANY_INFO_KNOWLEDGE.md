# 🏢 COMPANY INFORMATION KNOWLEDGE BASE

**Updated:** 2025-09-19
**Purpose:** Standardized company information for all templates and signatures

## 📍 **OFFICIAL COMPANY ADDRESSES:**

### **Địa chỉ chính:**
```
30 Đường số 5, Phường Bình Phú, TP.HCM
```

### **Địa chỉ chi nhánh:**
```
66 An Dương Vương, Phường An Lạc, TP.HCM
```

## 🏢 **COMPANY DETAILS:**

### **Tên công ty:**
- **Tên ngắn:** CÔNG TY TNHH KIÊN THÀNH TÍN
- **Tên đầy đủ:** CÔNG TY TRÁCH NHIỆM HỮU HẠN KIÊN THÀNH TÍN

### **Thông tin liên hệ:**
- **MST:** 0311814107
- **Điện thoại:** (028) 3751 9135
- **Email:** nhansu@kienthanhtin.com
- **Website:** kienthanhtin.com

### **Logo:**
- **URL:** `/574c0b7c-dfa8-4ad0-9b8f-866cde134d3e.png`

## 📧 **EMAIL SIGNATURE TEMPLATE:**

### **HTML Signature:**
```html
<table style="font-family: Arial, sans-serif; font-size: 14px; color: #000;">
  <tr>
    <td style="padding-right: 20px; vertical-align: top;">
      <img src="/574c0b7c-dfa8-4ad0-9b8f-866cde134d3e.png"
           alt="CÔNG TY TNHH KIÊN THÀNH TÍN"
           style="max-width: 100px; height: auto;">
    </td>
    <td style="vertical-align: top;">
      <div style="margin-bottom: 5px;"><strong>{{senderName}}</strong></div>
      <div style="margin-bottom: 3px;">{{senderTitle}}</div>
      <div style="margin-bottom: 3px;"><strong>CÔNG TY TNHH KIÊN THÀNH TÍN</strong></div>
      <div style="margin-bottom: 3px;">Địa chỉ: 30 Đường số 5, Phường Bình Phú, TP.HCM</div>
      <div style="margin-bottom: 3px;">Chi nhánh: 66 An Dương Vương, Phường An Lạc, TP.HCM</div>
      <div style="margin-bottom: 3px;">MST: 0311814107</div>
      <div style="margin-bottom: 3px;">ĐT: (028) 3751 9135{{extension ? ' - ' + extension : ''}}</div>
      <div style="margin-bottom: 3px;">Email: {{senderEmail}}</div>
      <div>Website: kienthanhtin.com</div>
    </td>
  </tr>
</table>
```

### **Text Signature:**
```
{{senderName}}
{{senderTitle}}
CÔNG TY TNHH KIÊN THÀNH TÍN
Địa chỉ: 30 Đường số 5, Phường Bình Phú, TP.HCM
Chi nhánh: 66 An Dương Vương, Phường An Lạc, TP.HCM
MST: 0311814107
ĐT: (028) 3751 9135{{extension ? ' - ' + extension : ''}}
Email: {{senderEmail}}
Website: kienthanhtin.com
```

## 🔧 **USAGE IN CODE:**

### **Database Defaults:**
```sql
company_name TEXT DEFAULT 'CÔNG TY TNHH KIÊN THÀNH TÍN'
company_full_name TEXT DEFAULT 'CÔNG TY TRÁCH NHIỆM HỮU HẠN KIÊN THÀNH TÍN'
company_address TEXT DEFAULT '30 Đường số 5, Phường Bình Phú, TP.HCM'
company_branch_address TEXT DEFAULT '66 An Dương Vương, Phường An Lạc, TP.HCM'
company_tax_code TEXT DEFAULT '0311814107'
company_phone TEXT DEFAULT '(028) 3751 9135'
company_email TEXT DEFAULT 'nhansu@kienthanhtin.com'
company_website TEXT DEFAULT 'kienthanhtin.com'
company_logo_url TEXT DEFAULT '/574c0b7c-dfa8-4ad0-9b8f-866cde134d3e.png'
```

### **TypeScript Constants:**
```typescript
export const COMPANY_INFO = {
  name: 'CÔNG TY TNHH KIÊN THÀNH TÍN',
  fullName: 'CÔNG TY TRÁCH NHIỆM HỮU HẠN KIÊN THÀNH TÍN',
  address: '30 Đường số 5, Phường Bình Phú, TP.HCM',
  branchAddress: '66 An Dương Vương, Phường An Lạc, TP.HCM',
  taxCode: '0311814107',
  phone: '(028) 3751 9135',
  email: 'nhansu@kienthanhtin.com',
  website: 'kienthanhtin.com',
  logoUrl: '/574c0b7c-dfa8-4ad0-9b8f-866cde134d3e.png'
};
```

## 📋 **USAGE LOCATIONS:**

### **Files to update when addresses change:**
1. `supabase/migrations/20250919140000_add_company_signature_fields.sql`
2. `src/services/emailVariablesService.ts`
3. `src/services/interviewersService.ts`
4. Email templates in database
5. Any other hardcoded addresses in components

### **Database Tables with company info:**
- `company_contacts` (default values)
- `positions` (default values)
- `email_templates` (in template content)

## ⚠️ **IMPORTANT NOTES:**

1. **Always use these standardized addresses** in all systems
2. **Update this knowledge base** when addresses change
3. **Run database migrations** to update defaults
4. **Check all email templates** for hardcoded addresses
5. **Verify signature generation** uses correct addresses

---

## 📞 **CONTACTS FOR ADDRESS UPDATES:**

When addresses need to be changed:
1. Update this knowledge base first
2. Create new migration with address updates
3. Update all services and constants
4. Test email generation
5. Verify signatures display correctly