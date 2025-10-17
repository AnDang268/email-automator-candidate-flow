# 🛠️ System Admin Module Documentation

## 📋 Overview

System Admin Module tập trung hóa tất cả các chức năng quản trị và cấu hình hệ thống, thay thế các config functions và buttons rải rác trước đây.

## 🏗️ Architecture

### Core Components

#### 1. SystemAdmin Page (`src/pages/SystemAdmin.tsx`)
- **Mục đích**: Trang quản trị tập trung với tab interface
- **Features**:
  - System status monitoring với real-time health checks
  - Email configuration management (SMTP, N8N)
  - AI configuration (Gemini API setup)
  - Database và Security management placeholders
  - URL parameter support cho direct tab access

#### 2. SystemAdminService (`src/services/systemAdminService.ts`)
- **Pattern**: Extends BaseService theo codebase conventions
- **Responsibilities**:
  - System status aggregation
  - Database health checks
  - Performance metrics collection
  - Configuration testing utilities

#### 3. SystemConfigLink (`src/components/SystemConfigLink.tsx`)
- **Mục đích**: Thay thế các AIConfigTrigger buttons rải rác
- **Display Types**:
  - `button`: Standard button link
  - `alert`: Alert box với action button
  - `inline`: Inline text link
- **Config Types**: `all`, `email`, `ai`

## 📊 System Status Interface

```typescript
interface SystemStatus {
  email: {
    configured: boolean;
    active: EmailConfig | null;
    totalConfigs: number;
    lastTested?: string;
    status: 'healthy' | 'warning' | 'error';
  };
  ai: {
    configured: boolean;
    provider: string;
    status: 'healthy' | 'warning' | 'error';
    lastUsed?: string;
  };
  database: {
    connected: boolean;
    tables: number;
    status: 'healthy' | 'warning' | 'error';
  };
  system: {
    version: string;
    uptime: string;
    status: 'healthy' | 'warning' | 'error';
  };
}
```

## 🎯 Navigation & Access

### Sidebar Integration
- **Menu Path**: "Quản trị" → "System Admin"
- **Permission**: Admin only (`adminOnly: true`)
- **Badge**: "ADMIN" với red color
- **URL**: `/system-admin`

### Tab Navigation
- **Overview**: `/system-admin` (default)
- **Email**: `/system-admin?tab=email`
- **AI**: `/system-admin?tab=ai`
- **Database**: `/system-admin?tab=database`
- **Security**: `/system-admin?tab=security`

## 🔄 Migration từ Old System

### Before (Scattered Configs)
```
Pages với riêng config:
- /ai-config (AIConfig page)
- /email-config (EmailConfig page)
- AIConfigTrigger buttons trong:
  - ShareLinkProcessorPage
  - ImportCandidatesDialog
  - SmartEmailComposer
```

### After (Centralized)
```
Tất cả tập trung tại:
- /system-admin (SystemAdmin page)
- SystemConfigLink components thay thế triggers
- Unified administration experience
```

## 🎨 UI/UX Design

### Tab Interface
- **5 tabs**: Overview, Email, AI/ML, Database, Security
- **Responsive grid**: Status cards adapt to screen size
- **Color coding**: Status badges (green=healthy, yellow=warning, red=error)

### Status Cards
```tsx
// Email Status Card Example
<Card>
  <CardHeader>
    <CardTitle>Email System</CardTitle>
    <Mail className="h-4 w-4 text-blue-600" />
  </CardHeader>
  <CardContent>
    <StatusBadge status="healthy" />
    <span>{totalConfigs} cấu hình</span>
  </CardContent>
</Card>
```

### Alert System
- **Success**: Configuration changes saved
- **Warning**: Missing configurations
- **Error**: Connection failures, validation errors

## 🔧 Service Integration

### Email Configuration
- **Integration**: Sử dụng existing `EmailConfigService`
- **Features**: CRUD operations, testing, switching active configs
- **UI**: Inline management trong Email tab

### AI Configuration  
- **Integration**: Sử dụng existing `AIConfigService`
- **Features**: Gemini API setup, validation, availability checking
- **UI**: Unified dialog cho AI setup

### System Monitoring
- **Service**: `SystemAdminService.getSystemStatus()`
- **Real-time**: Status refresh với loading states
- **Health Checks**: Database connectivity, service availability

## 🚀 Usage Examples

### Basic Navigation
```tsx
// Redirect to Email config
<SystemConfigLink configType="email" type="button" />

// Inline AI config link
<SystemConfigLink configType="ai" type="inline" showIcon={true} />

// Alert with config action
<SystemConfigLink configType="all" type="alert" />
```

### URL Parameters
```
/system-admin           -> Overview tab
/system-admin?tab=email -> Email tab
/system-admin?tab=ai    -> AI tab
```

### Service Usage
```tsx
// Load system status
const statusResult = await systemAdminService.getSystemStatus();

// Test email configuration
const testResult = await systemAdminService.testEmailConfiguration(configId);

// Get system metrics
const metricsResult = await systemAdminService.getSystemMetrics();
```

## 🔒 Security & Permissions

### Admin Only Access
- **Route Protection**: ProtectedRoute wrapper
- **Sidebar Visibility**: `adminOnly: true` flag
- **Service Layer**: Proper error handling và validation

### Data Security
- **Masked Configs**: Sensitive data không log ra console
- **Error Handling**: User-friendly messages, detailed logs for debug
- **Validation**: Input sanitization trong service layer

## 🧪 Testing

### Component Testing
```bash
# Run tests for SystemAdmin components
npm test SystemAdmin
npm test SystemConfigLink
```

### Service Testing
```bash
# Test system admin service
npm test systemAdminService
```

### Integration Testing
- Email config CRUD operations
- AI config validation flows
- System status aggregation
- URL parameter handling

## 📈 Performance Considerations

### Loading States
- **Initial Load**: Skeleton loading cho system status
- **Refresh**: Spinner trong refresh button
- **Tab Switching**: Smooth transitions

### Caching
- **System Status**: Cache trong component state
- **Email Configs**: Re-fetch only khi có changes
- **AI Config**: Local storage caching trong AIConfigService

### Error Recovery
- **Retry Logic**: Auto-retry failed health checks
- **Graceful Degradation**: Show partial status nếu một service fail
- **User Feedback**: Clear error messages với suggested actions

## 🔄 Future Enhancements

### Planned Features
1. **Database Management Tab**: Query builder, backup tools
2. **Security Dashboard**: Audit logs, permission management  
3. **System Metrics**: Real performance monitoring
4. **Configuration Import/Export**: Backup và restore configs
5. **Multi-tenant Support**: Organization-level configurations

### Extensibility
- **New Config Types**: Easy thêm config types mới
- **Custom Tabs**: Modular tab system
- **Plugin Architecture**: External service integration
- **API Integration**: REST endpoints cho external management

## 📚 Related Documentation

- [Code Conventions](./CODE_CONVENTIONS.md)
- [Service Architecture](./SERVICE_ARCHITECTURE.md) 
- [Email Configuration Setup](./EMAIL_CONFIG_SETUP.md)
- [System Flows](./SYSTEM_FLOWS.md)