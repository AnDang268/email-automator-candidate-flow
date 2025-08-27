# 🗺️ UI Components ↔ Supabase Database Mapping

## Tổng Quan Mapping

Tài liệu này mô tả chi tiết cách các UI components tương tác với Supabase database trong hệ thống email automation.

## 📧 SmartEmailComposer Component

### **File**: `src/components/SmartEmailComposer.tsx`

### **UI Elements → Supabase Mapping:**

#### 1. Template Selection Dropdown
```typescript
// UI Component
<Select value={selectedTemplate} onValueChange={setSelectedTemplate}>
  {availableTemplates.map(template => (
    <SelectItem value={template.code}>{template.name}</SelectItem>
  ))}
</Select>
```

**Supabase Query:**
```sql
-- Table: email_templates_enhanced
SELECT 
  template_code as code,
  name,
  description,
  variables,
  category
FROM email_templates_enhanced 
WHERE is_active = true
ORDER BY usage_count DESC;
```

**Service Method:**
```typescript
// enhancedEmailTemplateService.ts
async getAvailableTemplates() {
  const { data } = await supabase
    .from('email_templates_enhanced')
    .select('template_code, name, description, variables, category')
    .eq('is_active', true)
    .order('usage_count', { ascending: false });
  return data;
}
```

#### 2. Template Variables Form
```typescript
// UI State
const [templateVariables, setTemplateVariables] = useState({
  candidateName: '',
  position: '',
  interviewDate: '',
  companyName: 'CÔNG TY TNHH KIÊN THÀNH TÍN'
});

// Dynamic form generation
{template.variables?.map(variable => (
  <Input 
    key={variable.key}
    value={templateVariables[variable.key] || ''}
    onChange={(e) => setTemplateVariables(prev => ({
      ...prev,
      [variable.key]: e.target.value
    }))}
    required={variable.required}
  />
))}
```

**Supabase Data Structure:**
```sql
-- Table: email_templates_enhanced.variables (JSONB)
{
  "variables": [
    {
      "key": "candidateName",
      "label": "Tên ứng viên", 
      "type": "text",
      "required": true,
      "placeholder": "Nhập tên ứng viên..."
    },
    {
      "key": "position",
      "label": "Vị trí ứng tuyển",
      "type": "text", 
      "required": true
    },
    {
      "key": "interviewDate",
      "label": "Ngày phỏng vấn",
      "type": "datetime",
      "required": true
    }
  ]
}
```

#### 3. Recipients Input
```typescript
// UI Component
<div className="space-y-2">
  <Input 
    value={recipientInput}
    onChange={(e) => setRecipientInput(e.target.value)}
    placeholder="email@example.com"
  />
  <Button onClick={addRecipient}>Thêm</Button>
  
  {recipients.map(email => (
    <Badge key={email}>
      {email}
      <Button onClick={() => removeRecipient(email)}>×</Button>
    </Badge>
  ))}
</div>
```

**Supabase Mapping:**
```sql
-- Table: email_scheduled_queue.recipients (TEXT[])
-- Stored as array of email strings
INSERT INTO email_scheduled_queue (recipients, ...) 
VALUES (ARRAY['user1@example.com', 'user2@example.com'], ...);
```

#### 4. AI Share Links Input
```typescript
// UI State
const [aiShareLinks, setAiShareLinks] = useState([]);

// UI Component  
<Input 
  placeholder="https://chatgpt.com/share/..." 
  onKeyPress={(e) => {
    if (e.key === 'Enter') {
      addAiShareLink(e.target.value);
    }
  }}
/>

{aiShareLinks.map(link => (
  <div key={link} className="flex items-center gap-2">
    <Badge variant="outline">{getPlatformName(link)}</Badge>
    <span className="text-sm truncate">{link}</span>
    <Button size="sm" onClick={() => removeAiShareLink(link)}>×</Button>
  </div>
))}
```

**Supabase Integration:**
```typescript
// AI content generation doesn't directly map to DB
// Instead, it processes links and generates content that gets saved to:

// 1. Generated content goes to email_scheduled_queue.email_content
// 2. AI usage is tracked in email_template_usage_logs.ai_generated = true
// 3. Processing results stored in template variables

const generatedContent = await aiEmailContentGenerator.generateFromShareLink(link, context);
// Result stored in email_scheduled_queue or sent immediately
```

#### 5. Sending Configuration Toggle
```typescript
// UI Component
<div className="space-y-4">
  <div className="flex items-center justify-between">
    <Label>Gửi qua N8n Flow</Label>
    <Switch 
      checked={config?.useN8nFlow}
      onCheckedChange={async (checked) => {
        await emailFlowConfigService.toggleN8nFlow(checked);
      }}
    />
  </div>
  
  <div className="flex items-center justify-between">
    <Label>Gửi qua Supabase Email</Label>
    <Switch 
      checked={config?.useSupabaseEmail}
      onCheckedChange={async (checked) => {
        await emailFlowConfigService.toggleSupabaseEmail(checked);
      }}
    />
  </div>
</div>
```

**Supabase Mapping:**
```sql
-- Table: email_flow_config
UPDATE email_flow_config 
SET 
  use_n8n_flow = $1,
  use_supabase_email = $2,
  updated_by = $3,
  updated_at = NOW()
WHERE is_active = true;
```

**Real-time UI Update:**
```typescript
// Service automatically updates UI state
const configResult = await emailFlowConfigService.getConfig();
setConfig(configResult.data);
```

#### 6. Email Scheduling
```typescript  
// UI Components
<Switch 
  checked={isScheduled}
  onCheckedChange={setIsScheduled}
/>

{isScheduled && (
  <div className="grid grid-cols-2 gap-4">
    <Input 
      type="date"
      value={scheduledDate}
      onChange={(e) => setScheduledDate(e.target.value)}
    />
    <Input 
      type="time" 
      value={scheduledTime}
      onChange={(e) => setScheduledTime(e.target.value)}
    />
  </div>
)}
```

**Supabase Mapping:**
```sql
-- Table: email_scheduled_queue
INSERT INTO email_scheduled_queue (
  template_id,
  recipients,
  variables,
  email_content,
  scheduled_at,  -- <- Mapped from scheduledDate + scheduledTime
  status,        -- 'pending' for scheduled emails
  created_by
) VALUES (...);
```

**Processing Logic:**
```typescript
const scheduledDateTime = new Date(`${scheduledDate}T${scheduledTime}`);

if (isScheduled) {
  // Save to queue for later processing
  await supabase.from('email_scheduled_queue').insert({
    scheduled_at: scheduledDateTime.toISOString(),
    status: 'pending'
  });
} else {
  // Send immediately 
  await sendEmailNow();
}
```

## 🔧 EmailFlowConfigService UI Integration

### Configuration Panel UI:
```typescript
// Hypothetical admin panel component
function EmailConfigPanel() {
  const [config, setConfig] = useState(null);
  
  useEffect(() => {
    loadConfig();
  }, []);
  
  const loadConfig = async () => {
    const result = await emailFlowConfigService.getConfig();
    setConfig(result.data);
  };
```

**UI Form Fields → Supabase Fields:**

| UI Field | Supabase Column | Type | Description |
|----------|-----------------|------|-------------|
| N8n Enabled Toggle | `use_n8n_flow` | boolean | Bật/tắt n8n workflow |
| Webhook URL Input | `n8n_webhook_url` | text | URL webhook n8n |
| API Key Input | `n8n_api_key` | text | API key để auth |
| Supabase Email Toggle | `use_supabase_email` | boolean | Bật/tắt direct sending |
| AI Provider Select | `ai_provider` | text | 'gemini', 'openai', 'claude' |
| Max Tokens Slider | `ai_settings.maxTokens` | jsonb | Number trong AI settings |
| Temperature Slider | `ai_settings.temperature` | jsonb | Float 0-1 |
| Default Tone Select | `ai_settings.defaultTone` | jsonb | 'formal', 'professional'... |
| Default Language | `ai_settings.defaultLanguage` | jsonb | 'vi', 'en' |
| Max Recipients Input | `max_recipients_per_email` | integer | Giới hạn số người nhận |

### Webhook Testing UI:
```typescript
// UI Component
<div className="space-y-4">
  <Input 
    placeholder="https://n8n.example.com/webhook"
    value={webhookUrl}
    onChange={(e) => setWebhookUrl(e.target.value)}
  />
  
  <Button 
    onClick={testWebhook}
    disabled={isTesting}
  >
    {isTesting ? 'Testing...' : 'Test Webhook'}
  </Button>
  
  {testResult && (
    <Alert variant={testResult.success ? 'default' : 'destructive'}>
      <AlertDescription>
        Status: {testResult.statusCode} | 
        Response Time: {testResult.responseTime}ms
        {testResult.error && ` | Error: ${testResult.error}`}
      </AlertDescription>
    </Alert>
  )}
</div>
```

**Supabase Integration:**
```typescript
const testWebhook = async () => {
  setIsTesting(true);
  
  // Call service method
  const result = await emailFlowConfigService.testN8nWebhook(webhookUrl);
  setTestResult(result.data);
  
  // Optionally log test results
  await supabase.from('webhook_test_logs').insert({
    webhook_url: webhookUrl,
    success: result.data.success,
    response_time: result.data.responseTime,
    status_code: result.data.statusCode,
    tested_at: new Date().toISOString(),
    tested_by: user.id
  });
  
  setIsTesting(false);
};
```

## 📄 ShareLinkProcessor Component

### **File**: `src/components/ShareLinkProcessor.tsx`

#### URL Input → Processing:
```typescript
// UI Input
<Input 
  type="url"
  placeholder="Paste your share link here..."
  value={url}
  onChange={(e) => setUrl(e.target.value)}
/>

// Format Selection
{supportedFormats.map(format => (
  <Checkbox
    checked={selectedFormats.includes(format)}
    onCheckedChange={(checked) => {
      if (checked) {
        setSelectedFormats([...selectedFormats, format]);
      } else {
        setSelectedFormats(selectedFormats.filter(f => f !== format));
      }
    }}
  />
))}
```

**Processing Flow:**
```typescript
// 1. Validate URL and detect platform
const platform = detectPlatform(url); // ChatGPT, Google Docs, etc.

// 2. Process share link  
const result = await shareLinkParserService.processShareLink(url, {
  formats: selectedFormats,
  onProgress: (progress) => setProgress(progress)
});

// 3. Generate documents
const documents = result.data.documents; // Array of GeneratedDocument

// 4. Optional: Save processing history to Supabase
await supabase.from('sharelink_processing_logs').insert({
  url: url,
  platform: platform,
  formats: selectedFormats,
  success: result.success,
  processed_at: new Date().toISOString(),
  user_id: user.id
});
```

## 📊 Analytics & Monitoring UI

### Email Usage Statistics Dashboard:
```typescript
function EmailAnalyticsDashboard() {
  const [stats, setStats] = useState(null);
  
  useEffect(() => {
    loadStats();
  }, []);
  
  const loadStats = async () => {
    // Query usage logs with joins
    const { data } = await supabase
      .from('email_template_usage_logs')
      .select(`
        *,
        email_templates_enhanced (
          name,
          category
        )
      `)
      .gte('sent_at', startDate)
      .lte('sent_at', endDate);
    
    setStats(processStatsData(data));
  };
```

**UI Charts → Supabase Queries:**

#### 1. Template Usage Chart
```sql
-- Query for template usage pie chart
SELECT 
  et.name as template_name,
  COUNT(etul.id) as usage_count,
  SUM(etul.recipient_count) as total_recipients
FROM email_template_usage_logs etul
JOIN email_templates_enhanced et ON et.id = etul.template_id  
WHERE etul.sent_at >= $1 AND etul.sent_at <= $2
GROUP BY et.id, et.name
ORDER BY usage_count DESC;
```

#### 2. Sending Method Distribution
```sql
-- Query for n8n vs supabase usage
SELECT 
  sent_via,
  COUNT(*) as count,
  ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER(), 2) as percentage
FROM email_template_usage_logs
WHERE sent_at >= $1 AND sent_at <= $2
GROUP BY sent_via;
```

#### 3. AI Usage Tracking  
```sql
-- Query for AI generation statistics
SELECT 
  ai_generated,
  COUNT(*) as count,
  AVG(recipient_count) as avg_recipients_per_email
FROM email_template_usage_logs
WHERE sent_at >= $1 AND sent_at <= $2
GROUP BY ai_generated;
```

### Real-time Queue Monitoring:
```typescript
// UI Component for queue monitoring
function QueueMonitorCard() {
  const [queueStats, setQueueStats] = useState(null);
  
  useEffect(() => {
    // Real-time subscription to queue changes
    const subscription = supabase
      .channel('email-queue')
      .on('postgres_changes', 
        { 
          event: '*', 
          schema: 'public', 
          table: 'email_scheduled_queue' 
        },
        (payload) => {
          console.log('Queue updated:', payload);
          refreshQueueStats();
        }
      )
      .subscribe();
    
    return () => supabase.removeChannel(subscription);
  }, []);
  
  const refreshQueueStats = async () => {
    const { data } = await supabase
      .from('email_scheduled_queue')
      .select('status')
      .then(result => {
        const stats = result.data.reduce((acc, item) => {
          acc[item.status] = (acc[item.status] || 0) + 1;
          return acc;
        }, {});
        
        setQueueStats(stats);
      });
  };
```

**Queue Status UI:**
```typescript
// UI Display
<div className="grid grid-cols-4 gap-4">
  <Card>
    <CardHeader>Pending</CardHeader>
    <CardContent>{queueStats?.pending || 0}</CardContent>
  </Card>
  <Card>
    <CardHeader>Processing</CardHeader>
    <CardContent>{queueStats?.processing || 0}</CardContent>
  </Card>
  <Card>
    <CardHeader>Sent</CardHeader>
    <CardContent>{queueStats?.sent || 0}</CardContent>
  </Card>
  <Card>
    <CardHeader>Failed</CardHeader>
    <CardContent>{queueStats?.failed || 0}</CardContent>
  </Card>
</div>
```

## 🔄 Data Flow Summary

```mermaid
graph LR
    A[SmartEmailComposer UI] --> B[enhancedEmailTemplateService]
    B --> C[email_templates_enhanced]
    
    A --> D[emailFlowConfigService]  
    D --> E[email_flow_config]
    
    A --> F[Schedule/Send Logic]
    F --> G[email_scheduled_queue]
    
    A --> H[AI Processing]
    H --> I[aiEmailContentGenerator]
    I --> J[External AI APIs]
    
    F --> K[Email Sending]
    K --> L[N8n Webhook OR Supabase Email]
    L --> M[email_template_usage_logs]
    
    N[ShareLinkProcessor UI] --> O[shareLinkParserService]
    O --> P[Document Generation]
    
    Q[Analytics Dashboard] --> R[Multiple Table Queries]
    R --> S[email_template_usage_logs + JOINs]
```

## 🚀 Implementation Tips

### 1. Real-time UI Updates
```typescript
// Subscribe to config changes
useEffect(() => {
  const subscription = supabase
    .channel('config-updates')
    .on('postgres_changes',
      { event: 'UPDATE', schema: 'public', table: 'email_flow_config' },
      (payload) => {
        setConfig(payload.new);
      }
    )
    .subscribe();
    
  return () => supabase.removeChannel(subscription);
}, []);
```

### 2. Optimistic UI Updates
```typescript
const toggleN8nFlow = async (enabled: boolean) => {
  // Optimistically update UI
  setConfig(prev => ({ ...prev, useN8nFlow: enabled }));
  
  try {
    // Make API call
    await emailFlowConfigService.toggleN8nFlow(enabled);
  } catch (error) {
    // Revert on error
    setConfig(prev => ({ ...prev, useN8nFlow: !enabled }));
    toast.error('Failed to update configuration');
  }
};
```

### 3. Form Validation
```typescript
const validateTemplateVariables = (variables, template) => {
  const errors = {};
  
  template.variables?.forEach(variable => {
    if (variable.required && !variables[variable.key]) {
      errors[variable.key] = `${variable.label} is required`;
    }
  });
  
  return errors;
};
```

---

**📝 Note**: Mapping này có thể được mở rộng khi thêm các UI components mới hoặc thay đổi database schema.