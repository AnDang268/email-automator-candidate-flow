# 🔌 API Reference - Email Automation System

## Tổng Quan

Document này mô tả các API endpoints và service methods có sẵn trong hệ thống Email Automation.

## 📧 Enhanced Email Template Service

### **File**: `src/services/enhancedEmailTemplateService.ts`

#### `getAvailableTemplates(): Promise<ServiceResult<EmailTemplate[]>>`

**Mô tả**: Lấy danh sách templates có thể sử dụng

**Response**:
```typescript
{
  success: true,
  data: [
    {
      id: "uuid",
      name: "Interview Invitation",
      description: "Template for interview invitations", 
      templateCode: "interview_invitation",
      category: "interview",
      variables: [
        {
          key: "candidateName",
          label: "Tên ứng viên",
          type: "text",
          required: true
        }
      ],
      usageCount: 15,
      isActive: true
    }
  ]
}
```

#### `sendTemplateEmail(request: TemplateEmailRequest): Promise<ServiceResult<EmailSendResult>>`

**Parameters**:
```typescript
interface TemplateEmailRequest {
  templateCode: string;           // Template identifier
  recipients: string[];           // Array of email addresses  
  variables: Record<string, any>; // Template variable values
  sendingMethod?: 'n8n' | 'supabase' | 'both';
  scheduledAt?: string;           // ISO datetime for scheduling
  priority?: 'low' | 'normal' | 'high';
}
```

**Example**:
```typescript
const result = await enhancedEmailTemplateService.sendTemplateEmail({
  templateCode: 'interview_invitation',
  recipients: ['candidate@example.com'],
  variables: {
    candidateName: 'Nguyễn Văn A',
    position: 'Frontend Developer',
    interviewDate: '2024-08-28T10:00:00Z',
    companyName: 'CÔNG TY TNHH KIÊN THÀNH TÍN'
  },
  sendingMethod: 'both'
});
```

**Response**:
```typescript
{
  success: true,
  data: {
    emailId: "email_uuid",
    sentVia: ["n8n", "supabase"],
    recipientCount: 1,
    scheduledAt: null, // null if sent immediately
    status: "sent",
    sentAt: "2024-08-27T14:30:00Z"
  }
}
```

#### `getTemplateById(templateId: string): Promise<ServiceResult<EmailTemplate>>`

**Mô tả**: Lấy chi tiết template theo ID

#### `createTemplate(template: EmailTemplateInsert): Promise<ServiceResult<EmailTemplate>>`  

**Mô tả**: Tạo template mới

#### `updateTemplate(templateId: string, updates: Partial<EmailTemplateInsert>): Promise<ServiceResult<EmailTemplate>>`

**Mô tả**: Cập nhật template

## 🤖 AI Email Content Generator

### **File**: `src/services/aiEmailContentGenerator.ts`

#### `generateFromShareLink(shareLink: string, context: EmailGenerationContext): Promise<ServiceResult<GeneratedEmailContent>>`

**Parameters**:
```typescript
interface EmailGenerationContext {
  emailType: 'interview_invitation' | 'job_offer' | 'rejection' | 'follow_up' | 'custom';
  candidateName?: string;
  position?: string;
  companyName?: string;
  tone: 'formal' | 'friendly' | 'professional' | 'casual';
  language: 'vi' | 'en';
  additionalContext?: string;
}
```

**Example**:
```typescript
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
```

**Response**:
```typescript
{
  success: true,
  data: {
    subject: "Mời phỏng vấn vị trí Frontend Developer - CÔNG TY TNHH KIÊN THÀNH TÍN",
    content: "Kính chào anh/chị Nguyễn Văn A...",
    htmlContent: "<p>Kính chào anh/chị Nguyễn Văn A...</p>",
    extractedData: {
      candidateSkills: ["React", "TypeScript", "Node.js"],
      experienceYears: 3,
      preferredRole: "Frontend Developer"
    },
    aiProvider: "gemini",
    generatedAt: "2024-08-27T14:30:00Z",
    processingTime: 15000
  }
}
```

#### `generateFromContext(context: EmailGenerationContext): Promise<ServiceResult<GeneratedEmailContent>>`

**Mô tả**: Tạo nội dung email từ context (không cần share link)

#### `enhanceEmailContent(content: string, enhancements: ContentEnhancement): Promise<ServiceResult<EnhancedEmailContent>>`

**Mô tả**: Cải thiện nội dung email có sẵn

## ⚙️ Email Flow Configuration Service

### **File**: `src/services/emailFlowConfigService.ts`

#### `getConfig(): Promise<ServiceResult<EmailFlowConfig>>`

**Mô tả**: Lấy cấu hình hiện tại

**Response**:
```typescript
{
  success: true,
  data: {
    id: "config_uuid",
    useN8nFlow: true,
    n8nWebhookUrl: "https://n8n.example.com/webhook",
    useSupabaseEmail: false,
    enableAIGeneration: true,
    aiProvider: "gemini",
    aiSettings: {
      maxTokens: 2000,
      temperature: 0.7,
      defaultTone: "professional",
      defaultLanguage: "vi"
    },
    maxRecipientsPerEmail: 50,
    allowScheduling: true,
    isActive: true
  }
}
```

#### `updateConfig(updates: Partial<EmailFlowConfigInsert>): Promise<ServiceResult<EmailFlowConfig>>`

**Example**:
```typescript
await emailFlowConfigService.updateConfig({
  useN8nFlow: false,
  useSupabaseEmail: true,
  aiSettings: {
    maxTokens: 3000,
    temperature: 0.8
  }
});
```

#### `toggleN8nFlow(enabled: boolean): Promise<ServiceResult<EmailFlowConfig>>`

**Mô tả**: Bật/tắt n8n flow

#### `toggleSupabaseEmail(enabled: boolean): Promise<ServiceResult<EmailFlowConfig>>`

**Mô tả**: Bật/tắt Supabase email sending

#### `testN8nWebhook(webhookUrl: string): Promise<ServiceResult<N8nWebhookTestResult>>`

**Example**:
```typescript
const testResult = await emailFlowConfigService.testN8nWebhook(
  'https://n8n.example.com/webhook'
);

console.log('Webhook test:', {
  success: testResult.data.success,
  responseTime: testResult.data.responseTime,
  statusCode: testResult.data.statusCode,
  error: testResult.data.error
});
```

#### `getSendingMethod(): Promise<ServiceResult<'n8n' | 'supabase' | 'both' | 'none'>>`

**Mô tả**: Lấy phương thức gửi hiện tại

#### `getComposerConfig(): Promise<ServiceResult<ComposerConfig>>`

**Mô tả**: Lấy cấu hình cho Smart Email Composer

## 📄 ShareLink Parser Service  

### **File**: `src/services/shareLinkParserService.ts`

#### `processShareLink(url: string, options: ProcessingOptions): Promise<ServiceResult<DocumentResult>>`

**Parameters**:
```typescript
interface ProcessingOptions {
  formats: DocumentFormat[];        // ['markdown', 'docx', 'pdf']
  enhanceWithAI?: boolean;         // Use AI to enhance content
  extractStructuredData?: boolean;  // Extract structured data
  onProgress?: (progress: number) => void;
}

enum DocumentFormat {
  MARKDOWN = 'markdown',
  DOCX = 'docx', 
  PDF = 'pdf'
}
```

**Example**:
```typescript
const result = await shareLinkParserService.processShareLink(
  'https://chatgpt.com/share/conversation-id',
  {
    formats: [DocumentFormat.MARKDOWN, DocumentFormat.PDF],
    enhanceWithAI: true,
    onProgress: (progress) => console.log(`Processing: ${progress}%`)
  }
);
```

**Response**:
```typescript
{
  success: true,
  data: {
    platform: 'chatgpt',
    content: {
      title: "AI Discussion on Frontend Development",
      summary: "Conversation about React best practices...",
      keyPoints: ["State management", "Performance optimization"],
      fullContent: "Complete conversation text...",
      structuredData: {
        participantCount: 2,
        messageCount: 15,
        topics: ["React", "TypeScript", "Performance"]
      }
    },
    documents: [
      {
        format: 'markdown',
        filename: 'ai-discussion-frontend-dev.md',
        size: 15420,
        url: 'blob:...',
        blob: Blob
      },
      {
        format: 'pdf', 
        filename: 'ai-discussion-frontend-dev.pdf',
        size: 234567,
        url: 'blob:...',
        blob: Blob
      }
    ],
    metadata: {
      processedAt: "2024-08-27T14:30:00Z",
      processingTime: 25000,
      wordCount: 1500,
      aiEnhanced: true
    }
  }
}
```

#### `detectPlatform(url: string): SupportedPlatform | null`

**Mô tả**: Xác định platform từ URL

#### `validateShareLink(url: string): Promise<ServiceResult<ValidationResult>>`

**Mô tả**: Validate share link trước khi xử lý

## 📊 Supabase Database APIs

### Email Templates Query

```sql
-- Get all active templates
SELECT 
  id, name, description, template_code, category, variables, 
  usage_count, is_active, created_at, updated_at
FROM email_templates_enhanced 
WHERE is_active = true
ORDER BY usage_count DESC;

-- Get template by code
SELECT * FROM email_templates_enhanced 
WHERE template_code = $1 AND is_active = true;

-- Update usage count
UPDATE email_templates_enhanced 
SET usage_count = usage_count + 1 
WHERE id = $1;
```

### Email Queue Management

```sql
-- Add to queue
INSERT INTO email_scheduled_queue (
  template_id, recipients, variables, email_content, 
  scheduled_at, status, created_by
) VALUES ($1, $2, $3, $4, $5, 'pending', $6);

-- Get pending emails
SELECT * FROM email_scheduled_queue 
WHERE status = 'pending' 
AND scheduled_at <= NOW()
ORDER BY created_at ASC;

-- Update email status  
UPDATE email_scheduled_queue 
SET status = $1, processed_at = NOW() 
WHERE id = $2;
```

### Configuration Management

```sql
-- Get active config
SELECT * FROM email_flow_config 
WHERE is_active = true;

-- Update config
UPDATE email_flow_config 
SET use_n8n_flow = $1, use_supabase_email = $2, 
    updated_by = $3, updated_at = NOW()
WHERE is_active = true;
```

### Usage Logging

```sql
-- Log email usage
INSERT INTO email_template_usage_logs (
  template_id, sent_via, recipient_count, ai_generated, 
  sent_at, user_id
) VALUES ($1, $2, $3, $4, NOW(), $5);

-- Get usage statistics
SELECT 
  et.name,
  COUNT(*) as usage_count,
  SUM(etul.recipient_count) as total_recipients,
  AVG(CASE WHEN etul.ai_generated THEN 1 ELSE 0 END) * 100 as ai_usage_percent
FROM email_template_usage_logs etul
JOIN email_templates_enhanced et ON et.id = etul.template_id
WHERE etul.sent_at >= $1 AND etul.sent_at <= $2
GROUP BY et.id, et.name
ORDER BY usage_count DESC;
```

## 🔒 Authentication & Authorization

### Service Method Access Control

Tất cả service methods đều kiểm tra authentication:

```typescript
// Example trong service method
async someMethod() {
  const { user } = await supabase.auth.getUser();
  if (!user) {
    throw new Error('Authentication required');
  }
  
  // Proceed with method logic...
}
```

### RLS Policies

Database có Row Level Security (RLS) policies:

```sql
-- Templates: Users can only access their own or public templates
CREATE POLICY "Users can view own templates" ON email_templates_enhanced
FOR SELECT USING (created_by = auth.uid() OR is_public = true);

-- Queue: Users can only access their own scheduled emails  
CREATE POLICY "Users can manage own queue" ON email_scheduled_queue
FOR ALL USING (created_by = auth.uid());

-- Config: Only admins can modify
CREATE POLICY "Admins can modify config" ON email_flow_config
FOR UPDATE USING (auth.jwt() ->> 'role' = 'admin');
```

## 📈 Rate Limiting & Quotas

### API Limits

- **Email Sending**: 100 emails/hour per user
- **AI Generation**: 20 requests/hour per user  
- **ShareLink Processing**: 10 documents/hour per user

### Implementation

```typescript
// Rate limiting check example
const rateLimitResult = await checkRateLimit(user.id, 'email_sending');
if (!rateLimitResult.allowed) {
  throw new Error(`Rate limit exceeded. Try again in ${rateLimitResult.retryAfter} seconds`);
}
```

## 🚨 Error Handling

### Standard Error Response

```typescript
interface ServiceResult<T> {
  success: boolean;
  data?: T;
  error?: string;
  code?: string;
}

// Error example
{
  success: false,
  error: "Template not found",
  code: "TEMPLATE_NOT_FOUND"
}
```

### Common Error Codes

- `TEMPLATE_NOT_FOUND`: Template không tồn tại
- `VALIDATION_ERROR`: Dữ liệu input không hợp lệ  
- `RATE_LIMIT_EXCEEDED`: Vượt quá giới hạn API
- `AI_SERVICE_UNAVAILABLE`: AI service không available
- `WEBHOOK_TIMEOUT`: N8n webhook timeout
- `EMAIL_DELIVERY_FAILED`: Gửi email thất bại

## 🧪 Testing APIs

### Using Postman/Insomnia

```javascript
// Example test email sending
POST /api/email/send-template
Headers: {
  "Authorization": "Bearer <supabase-jwt-token>",
  "Content-Type": "application/json"
}
Body: {
  "templateCode": "interview_invitation",
  "recipients": ["test@example.com"],
  "variables": {
    "candidateName": "Test User",
    "position": "Developer"
  }
}
```

### Using JavaScript

```typescript
// Initialize Supabase client
import { createClient } from '@supabase/supabase-js';
const supabase = createClient(url, key);

// Test service method
import { enhancedEmailTemplateService } from './services/enhancedEmailTemplateService';

const testEmailSending = async () => {
  try {
    const result = await enhancedEmailTemplateService.sendTemplateEmail({
      templateCode: 'interview_invitation',
      recipients: ['test@example.com'],
      variables: { candidateName: 'Test User' }
    });
    
    console.log('Email sent:', result.success);
  } catch (error) {
    console.error('Error:', error.message);
  }
};
```

---

**📚 Tài Liệu Liên Quan**:
- [System Overview](./EMAIL_AUTOMATION_SYSTEM.md)
- [UI Mapping](./UI_SUPABASE_MAPPING.md)
- [User Guide](./USER_GUIDE.md)