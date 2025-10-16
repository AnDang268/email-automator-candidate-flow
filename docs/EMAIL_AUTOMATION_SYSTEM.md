# 🚀 Hệ Thống Email Automation với AI

## Tổng Quan

Hệ thống email automation thông minh tích hợp AI cho phép:
- Gửi email theo template với cấu hình linh hoạt
- Tự động tạo nội dung email từ AI share links
- Chuyển đổi giữa n8n workflow và Supabase direct sending
- Xử lý và tạo document từ ChatGPT/AI links

## 🎯 Tính Năng Chính

### 1. Smart Email Composer
**File**: `src/components/SmartEmailComposer.tsx`

**Chức năng:**
- ✅ Chọn template email có sẵn
- ✅ Tự động điền thông tin từ template variables  
- ✅ AI content generation từ share links
- ✅ Preview email trước khi gửi
- ✅ Lập lịch gửi email
- ✅ Gửi qua n8n hoặc Supabase dựa trên config

**Cách sử dụng:**
```typescript
import SmartEmailComposer from '@/components/SmartEmailComposer';

<SmartEmailComposer 
  initialTemplate="interview_invitation"
  onEmailSent={(result) => console.log('Email sent:', result)}
/>
```

### 2. Email Flow Configuration Service  
**File**: `src/services/emailFlowConfigService.ts`

**Chức năng:**
- ✅ Bật/tắt n8n flow
- ✅ Bật/tắt Supabase email sending
- ✅ Test n8n webhook connectivity
- ✅ Cấu hình AI generation settings
- ✅ Import/Export cấu hình

**API Examples:**
```typescript
// Toggle n8n flow
await emailFlowConfigService.toggleN8nFlow(true);

// Test webhook
await emailFlowConfigService.testN8nWebhook('https://n8n.example.com/webhook');

// Get sending method
const method = await emailFlowConfigService.getSendingMethod();
// Returns: 'n8n' | 'supabase' | 'both' | 'none'
```

### 3. AI Content Generator
**File**: `src/services/aiEmailContentGenerator.ts`

**Chức năng:**
- ✅ Đọc content từ ChatGPT/AI share links
- ✅ Tự động tạo nội dung email phù hợp
- ✅ Hỗ trợ đa ngôn ngữ (VI/EN)
- ✅ Điều chỉnh tone (formal/professional/friendly/casual)
- ✅ Extract thông tin structured data

**Supported Platforms:**
- ChatGPT shared conversations
- Google Docs public links
- Notion public pages
- GitHub Gists
- Pastebin
- HackMD

### 4. ShareLink Document Processor
**File**: `src/components/ShareLinkProcessor.tsx`

**Chức năng:**
- ✅ Xử lý AI share links thành documents
- ✅ Xuất file Markdown, DOCX, PDF
- ✅ Bulk processing nhiều links
- ✅ Preview trước khi download
- ✅ AI enhancement cho content

### 5. Enhanced Email Template Service
**File**: `src/services/enhancedEmailTemplateService.ts`

**Chức năng:**
- ✅ Template variable substitution
- ✅ Dual sending method support
- ✅ Integration với existing templates
- ✅ Template caching và optimization

## 📊 Database Schema

### Tables được tạo:

#### `email_templates_enhanced`
```sql
- id (uuid, primary key)
- name (text) - Tên template
- description (text) - Mô tả
- template_code (text) - Code template
- category (text) - Phân loại
- variables (jsonb) - Template variables
- is_active (boolean)
- usage_count (integer)
- created_by/updated_by (uuid)
```

#### `email_scheduled_queue`  
```sql
- id (uuid, primary key)
- template_id (uuid) - Reference đến template
- recipients (text[]) - Danh sách người nhận
- variables (jsonb) - Dữ liệu để thay thế
- scheduled_at (timestamptz) - Thời gian gửi
- status (text) - pending/processing/sent/failed
- sent_via (text) - n8n/supabase
```

#### `email_flow_config`
```sql
- id (uuid, primary key)  
- use_n8n_flow (boolean) - Bật/tắt n8n
- use_supabase_email (boolean) - Bật/tắt Supabase
- n8n_webhook_url (text) - URL webhook n8n
- ai_settings (jsonb) - Cấu hình AI
- is_active (boolean)
```

#### `email_template_usage_logs`
```sql
- id (uuid, primary key)
- template_id (uuid) - Template được sử dụng
- sent_via (text) - n8n/supabase  
- recipient_count (integer)
- ai_generated (boolean) - Có dùng AI không
- sent_at (timestamptz)
```

## 🔧 Cấu Hình & Setup

### 1. Database Migration
```bash
# Chạy migration để tạo tables
supabase db push
```

### 2. Environment Variables
```env
# AI Configuration
VITE_GEMINI_API_KEY=your_gemini_api_key

# N8n Configuration (optional)
VITE_N8N_WEBHOOK_URL=https://your-n8n-instance.com/webhook
VITE_N8N_API_KEY=your_n8n_api_key
```

### 3. Supabase RLS Policies
Các policies đã được tạo tự động để:
- Users chỉ có thể xem/sửa templates của mình
- Scheduled emails được bảo vệ theo user
- Email logs chỉ admin mới xem được

## 🎨 UI Components Mapping

### SmartEmailComposer Component Structure:
```
📧 Smart Email Composer
├── 📝 Template Selection Tab
│   ├── Template dropdown (maps to: email_templates_enhanced)
│   ├── Template variables form (maps to: template.variables)
│   └── Recipients input (maps to: email_scheduled_queue.recipients)
├── 🤖 AI Generation Tab  
│   ├── Share link input (processed by: aiEmailContentGenerator)
│   ├── AI settings (maps to: email_flow_config.ai_settings)
│   └── Generated content preview
├── ⚙️ Sending Configuration
│   ├── Send method toggle (maps to: email_flow_config.use_n8n_flow/use_supabase_email)
│   ├── N8n webhook test (maps to: email_flow_config.n8n_webhook_url)
│   └── Scheduling options (maps to: email_scheduled_queue.scheduled_at)
└── 📤 Send & Preview
    ├── Email preview modal
    ├── Send immediately button
    └── Schedule send button
```

## 🚀 Cách Sử Dụng

### Bước 1: Cấu hình hệ thống
```typescript
// Set up email flow configuration
const config = {
  useN8nFlow: true,           // Bật n8n workflow
  useSupabaseEmail: false,    // Tắt Supabase direct
  n8nWebhookUrl: 'https://n8n.example.com/webhook',
  enableAIGeneration: true    // Bật AI content generation
};

await emailFlowConfigService.updateConfig(config);
```

### Bước 2: Sử dụng Smart Email Composer
```typescript
// Trong component của bạn
<SmartEmailComposer 
  initialTemplate="interview_invitation"
  initialRecipients={['candidate@example.com']}
  onEmailSent={(result) => {
    console.log('Email sent successfully:', result);
  }}
  config={{
    allowScheduling: true,
    enableAIGeneration: true,
    maxRecipients: 10
  }}
/>
```

### Bước 3: Xử lý AI Share Links
```typescript
// Process ChatGPT shared conversation
const result = await aiEmailContentGenerator.generateFromShareLink(
  'https://chatgpt.com/share/abc123',
  {
    emailType: 'interview_invitation',
    candidateName: 'Nguyễn Văn A',
    position: 'Frontend Developer',
    tone: 'professional',
    language: 'vi'
  }
);

console.log('Generated email content:', result.data);
```

## 📈 Monitoring & Analytics

### Email Usage Statistics
```typescript
// Query usage logs
const stats = await supabase
  .from('email_template_usage_logs')  
  .select(`
    template_id,
    email_templates_enhanced(name),
    sent_via,
    recipient_count,
    ai_generated,
    sent_at
  `)
  .gte('sent_at', '2024-01-01');
```

### N8n Webhook Health Check
```typescript
// Test n8n connectivity
const healthCheck = await emailFlowConfigService.testN8nWebhook(
  'https://n8n.example.com/webhook'
);

console.log('N8n Status:', {
  isHealthy: healthCheck.data.success,
  responseTime: healthCheck.data.responseTime,
  statusCode: healthCheck.data.statusCode
});
```

## 🛠️ Troubleshooting

### Lỗi thường gặp:

**1. N8n webhook không hoạt động:**
```typescript
// Kiểm tra configuration
const config = await emailFlowConfigService.getConfig();
console.log('N8n enabled:', config.data?.useN8nFlow);
console.log('Webhook URL:', config.data?.n8nWebhookUrl);

// Test webhook
const test = await emailFlowConfigService.testN8nWebhook(webhookUrl);
if (!test.data.success) {
  console.error('Webhook error:', test.data.error);
}
```

**2. AI generation fails:**
```typescript  
// Kiểm tra AI settings
const aiSettings = await emailFlowConfigService.getAISettings();
console.log('AI enabled:', aiSettings.data);

// Kiểm tra API key
console.log('Gemini API key configured:', !!import.meta.env.VITE_GEMINI_API_KEY);
```

**3. Template không load:**
```typescript
// Kiểm tra template tồn tại
const templates = await supabase
  .from('email_templates_enhanced')
  .select('*')
  .eq('template_code', templateCode);

console.log('Template found:', templates.data?.length > 0);
```

## 🔄 Integration Flow

```mermaid
graph TD
    A[User Input] --> B[SmartEmailComposer]
    B --> C{Config Check}
    C -->|N8n Enabled| D[N8n Webhook]
    C -->|Supabase Enabled| E[Supabase Email]
    C -->|Both Enabled| F[Dual Send]
    
    B --> G[AI Share Link?]
    G -->|Yes| H[aiEmailContentGenerator]
    H --> I[Process Share Link]
    I --> J[Generate Content]
    
    B --> K[Template Selected?]
    K -->|Yes| L[enhancedEmailTemplateService] 
    L --> M[Load Template]
    M --> N[Variable Substitution]
    
    J --> O[Final Email Content]
    N --> O
    O --> P[Send Email]
    P --> Q[Log Usage]
    Q --> R[email_template_usage_logs]
```

## 📝 Next Steps

1. **UI Enhancement**: Tạo admin panel để manage templates
2. **Analytics Dashboard**: Hiển thị thống kê sử dụng email
3. **Webhook Management**: UI để test và manage n8n webhooks  
4. **Template Builder**: Visual template builder với drag-drop
5. **Bulk Operations**: Import/export templates hàng loạt

---

**📞 Support**: Liên hệ team development để được hỗ trợ kỹ thuật.