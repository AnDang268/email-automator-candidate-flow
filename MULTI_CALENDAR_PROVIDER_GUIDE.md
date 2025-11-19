# 🗓️ Multi-Calendar Provider Architecture

## 📋 Tổng quan

Hệ thống hiện hỗ trợ **nhiều calendar providers**:
- ✅ **Google Calendar** - Google Workspace / Gmail
- ✅ **Outlook Calendar** - Microsoft 365 / Outlook.com

Users có thể kết nối với một hoặc nhiều providers cùng lúc và chọn nơi đồng bộ events.

---

## 🏗️ Kiến trúc

### 1. Interface-based Design

Mọi calendar provider đều implement interface `ICalendarProvider`:

```typescript
interface ICalendarProvider {
  readonly providerType: 'google' | 'outlook';
  readonly providerName: string;

  // Configuration
  isConfigured(): Promise<{configured, enabled, missingFields}>;

  // OAuth Flow
  getAuthUrl(): Promise<string>;
  exchangeCodeForToken(code: string): Promise<TokenResult>;

  // Event Management
  createEvent(event: CalendarEvent): Promise<EventResult>;
  updateEvent(eventId: string, event: Partial<CalendarEvent>): Promise<Result>;
  deleteEvent(eventId: string): Promise<Result>;

  // Connection Management
  isConnected(): Promise<boolean>;
  disconnect(): Promise<Result>;
  listAccounts(): Promise<CalendarAccountInfo[]>;
}
```

### 2. Provider Implementations

**Google Calendar Provider:**
- File: `src/services/calendar/GoogleCalendarProvider.ts`
- Wraps existing `GoogleCalendarService`
- OAuth: Google OAuth 2.0
- API: Google Calendar API v3
- Meeting link: Google Meet

**Outlook Calendar Provider:**
- File: `src/services/calendar/OutlookCalendarService.ts`
- OAuth: Microsoft OAuth 2.0 (Azure AD)
- API: Microsoft Graph API
- Meeting link: Microsoft Teams

### 3. Factory Pattern

`CalendarProviderFactory` quản lý tất cả providers:

```typescript
// Get specific provider
const googleProvider = CalendarProviderFactory.getProvider('google');
const outlookProvider = CalendarProviderFactory.getProvider('outlook');

// Get all configured providers
const configuredProviders = await CalendarProviderFactory.getConfiguredProviders();

// Get all connected providers for current user
const connectedProviders = await CalendarProviderFactory.getConnectedProviders();

// Get default provider
const defaultProvider = await CalendarProviderFactory.getDefaultProvider();
```

---

## 🎯 Sử dụng trong Code

### Tạo event với provider cụ thể

```typescript
import { CalendarProviderFactory } from '@/services/calendar/CalendarProviderFactory';

// Option 1: Dùng Google Calendar
const googleProvider = CalendarProviderFactory.getProvider('google');
await googleProvider.createEvent({
  title: 'Interview with John',
  startDate: '2025-11-20',
  startTime: '14:00',
  endDate: '2025-11-20',
  endTime: '15:00',
  location: 'Office',
});

// Option 2: Dùng Outlook Calendar
const outlookProvider = CalendarProviderFactory.getProvider('outlook');
await outlookProvider.createEvent({
  title: 'Team Meeting',
  startDate: '2025-11-21',
  startTime: '10:00',
  endDate: '2025-11-21',
  endTime: '11:00',
  meetingLink: 'teams.microsoft.com/...',
});

// Option 3: Dùng provider mặc định (provider đầu tiên đã connect)
const defaultProvider = await CalendarProviderFactory.getDefaultProvider();
if (defaultProvider) {
  await defaultProvider.createEvent(event);
}
```

### Sync event tới nhiều providers

```typescript
const providers = await CalendarProviderFactory.getConnectedProviders();

// Tạo event trên tất cả providers đã kết nối
for (const provider of providers) {
  await provider.createEvent(event);
}
```

### Kiểm tra provider nào đã kết nối

```typescript
const googleProvider = CalendarProviderFactory.getProvider('google');
const outlookProvider = CalendarProviderFactory.getProvider('outlook');

const isGoogleConnected = await googleProvider.isConnected();
const isOutlookConnected = await outlookProvider.isConnected();

console.log('Google:', isGoogleConnected ? '✅ Connected' : '❌ Not connected');
console.log('Outlook:', isOutlookConnected ? '✅ Connected' : '❌ Not connected');
```

---

## 🎨 UI Components

### CalendarProvidersPanel

Component để quản lý các calendar providers:

```tsx
import { CalendarProvidersPanel } from '@/components/calendar/CalendarProvidersPanel';

function CalendarSettings() {
  return (
    <Dialog>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cài đặt Calendar</DialogTitle>
        </DialogHeader>
        <CalendarProvidersPanel />
      </DialogContent>
    </Dialog>
  );
}
```

**Tính năng:**
- ✅ Hiển thị tất cả providers (Google, Outlook)
- ✅ Trạng thái: Đã kết nối / Chưa kết nối / Chưa cấu hình
- ✅ Nút kết nối/ngắt kết nối cho từng provider
- ✅ Tự động mở OAuth popup
- ✅ Real-time status updates

### Callback Pages

**Google Calendar Callback:**
- Route: `/calendar/callback`
- File: `src/pages/GoogleCalendarCallback.tsx`

**Outlook Calendar Callback:**
- Route: `/calendar/outlook/callback`
- File: `src/pages/OutlookCalendarCallback.tsx`

**Cần thêm routes vào App.tsx:**

```tsx
import OutlookCalendarCallback from '@/pages/OutlookCalendarCallback';

<Routes>
  <Route path="/calendar/callback" element={<GoogleCalendarCallback />} />
  <Route path="/calendar/outlook/callback" element={<OutlookCalendarCallback />} />
</Routes>
```

---

## ⚙️ Admin Configuration

### Cấu hình trong app_config table

**Google Calendar:**
```
google_calendar.enabled = true
google_calendar.client_id = "xxx.apps.googleusercontent.com"
google_calendar.client_secret = "GOCSPX-xxx"
google_calendar.redirect_uri = "https://hrflow.kienthanhtin.com/calendar/callback"
```

**Outlook Calendar:**
```
outlook_calendar.enabled = true
outlook_calendar.client_id = "12345678-1234-1234-1234-123456789abc"
outlook_calendar.client_secret = "your-secret~xxx"
outlook_calendar.redirect_uri = "https://hrflow.kienthanhtin.com/calendar/outlook/callback"
outlook_calendar.tenant_id = "common"
```

### User-specific OAuth tokens

**Google:**
```
google_calendar.user.{user_id}.access_token
google_calendar.user.{user_id}.refresh_token
google_calendar.user.{user_id}.token_expiry
google_calendar.user.{user_id}.connected = true
```

**Outlook:**
```
outlook_calendar.user.{user_id}.access_token
outlook_calendar.user.{user_id}.refresh_token
outlook_calendar.user.{user_id}.token_expiry
outlook_calendar.user.{user_id}.email
outlook_calendar.user.{user_id}.name
outlook_calendar.user.{user_id}.connected = true
```

---

## 🔄 OAuth Flow

### Google Calendar

1. User click "Kết nối với Google Calendar"
2. App tạo OAuth URL với `prompt=select_account consent`
3. Popup mở → User chọn Google account
4. User approve permissions (Calendar, Calendar.events)
5. Google redirect về `/calendar/callback?code=xxx`
6. App exchange code → access_token + refresh_token
7. Save tokens vào `app_config` table
8. Close popup, update UI status

### Outlook Calendar

1. User click "Kết nối với Outlook Calendar"
2. App tạo OAuth URL với Microsoft endpoint
3. Popup mở → User chọn Microsoft account
4. User approve permissions (Calendars.ReadWrite, User.Read, OnlineMeetings.ReadWrite)
5. Microsoft redirect về `/calendar/outlook/callback?code=xxx`
6. App exchange code → access_token + refresh_token
7. Fetch user info (email, name) from Microsoft Graph
8. Save tokens + user info vào `app_config` table
9. Close popup, update UI status

---

## 🔐 Token Management

### Automatic Token Refresh

Cả 2 providers đều tự động refresh token khi hết hạn:

**Google:**
```typescript
// Token expiry: 1 hour
// Auto-refresh when expired
const token = await googleProvider.getValidAccessToken();
```

**Outlook:**
```typescript
// Token expiry: 1 hour
// Auto-refresh when expired
const token = await outlookProvider.getValidAccessToken();
```

### Token Storage

Tokens được lưu trong `app_config` table với RLS policies:
- ✅ User chỉ đọc/ghi được tokens của chính mình
- ✅ Tokens được encrypt khi lưu (tuỳ chọn)
- ✅ Refresh token không bao giờ expire (trừ khi user revoke)

---

## 📊 Database Schema

### Current (app_config approach)

```sql
-- System config
google_calendar.enabled
google_calendar.client_id
google_calendar.client_secret
outlook_calendar.enabled
outlook_calendar.client_id
outlook_calendar.client_secret

-- User tokens
google_calendar.user.{uuid}.access_token
google_calendar.user.{uuid}.refresh_token
outlook_calendar.user.{uuid}.access_token
outlook_calendar.user.{uuid}.refresh_token
```

### Future (dedicated table for multi-account)

```sql
CREATE TABLE calendar_accounts (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id),
  provider VARCHAR(20) NOT NULL, -- 'google' or 'outlook'
  account_email TEXT NOT NULL,
  account_name TEXT,

  -- OAuth tokens
  access_token TEXT NOT NULL,
  refresh_token TEXT NOT NULL,
  token_expiry TIMESTAMPTZ NOT NULL,

  -- Settings
  is_default BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(user_id, provider, account_email)
);

-- Track which provider synced which event
ALTER TABLE calendar_events
ADD COLUMN synced_providers TEXT[]; -- ['google', 'outlook']
```

---

## 🎯 Use Cases

### Use Case 1: Công ty dùng Google Workspace

```
Admin: Cấu hình Google Calendar trong Admin Panel
Users: Kết nối tài khoản Google công ty
Result: Events tự động sync với Google Calendar, tạo Google Meet
```

### Use Case 2: Công ty dùng Microsoft 365

```
Admin: Cấu hình Outlook Calendar trong Admin Panel
Users: Kết nối tài khoản Microsoft 365
Result: Events tự động sync với Outlook, tạo Teams meetings
```

### Use Case 3: Công ty hybrid (một số dùng Google, một số dùng Outlook)

```
Admin: Cấu hình cả 2 providers
User A: Kết nối Google Calendar
User B: Kết nối Outlook Calendar
Result: Mỗi user dùng provider phù hợp với họ
```

### Use Case 4: User cá nhân dùng cả 2

```
User: Kết nối cả Google và Outlook
User: Khi tạo event, chọn sync tới provider nào
Result: Linh hoạt quản lý events trên nhiều calendars
```

---

## 🔧 Development Setup

### 1. Cấu hình Google Calendar

Xem: `GOOGLE_CALENDAR_SETUP_GUIDE.md` và `FIX_REDIRECT_URI_MISMATCH.md`

### 2. Cấu hình Outlook Calendar

Xem: `OUTLOOK_CALENDAR_SETUP_GUIDE.md`

### 3. Test locally

**Add routes trong App.tsx:**
```tsx
import OutlookCalendarCallback from '@/pages/OutlookCalendarCallback';

<Route path="/calendar/outlook/callback" element={<OutlookCalendarCallback />} />
```

**Update GoogleCalendarSettings.tsx:**
```tsx
import { CalendarProvidersPanel } from '@/components/calendar/CalendarProvidersPanel';

// Replace old connection UI with:
<CalendarProvidersPanel />
```

**Redirect URIs cho local development:**
```
Google: http://localhost:8080/calendar/callback
Outlook: http://localhost:8080/calendar/outlook/callback
```

---

## 📞 API Comparison

| Feature | Google Calendar API | Microsoft Graph API |
|---------|-------------------|-------------------|
| **Base URL** | `https://www.googleapis.com/calendar/v3` | `https://graph.microsoft.com/v1.0` |
| **Auth** | Google OAuth 2.0 | Microsoft OAuth 2.0 |
| **Create Event** | `POST /calendars/primary/events` | `POST /me/calendar/events` |
| **Update Event** | `PATCH /calendars/primary/events/{id}` | `PATCH /me/calendar/events/{id}` |
| **Delete Event** | `DELETE /calendars/primary/events/{id}` | `DELETE /me/calendar/events/{id}` |
| **Meeting** | Google Meet (conferenceData) | Teams (isOnlineMeeting) |
| **Timezone** | `Asia/Ho_Chi_Minh` | `SE Asia Standard Time` |

---

## ✅ Checklist Implementation

- [x] Create `ICalendarProvider` interface
- [x] Implement `GoogleCalendarProvider` (wrapper)
- [x] Implement `OutlookCalendarService`
- [x] Create `CalendarProviderFactory`
- [x] Create `CalendarProvidersPanel` UI component
- [x] Create `OutlookCalendarCallback` page
- [ ] Add routes to App.tsx
- [ ] Update `GoogleCalendarSettings.tsx` to use `CalendarProvidersPanel`
- [ ] Add Outlook config panel in Admin
- [ ] Test Google Calendar connection
- [ ] Test Outlook Calendar connection
- [ ] Test creating events with each provider
- [ ] Documentation

---

## 🚀 Next Steps

### Phase 1: Basic Multi-Provider (Current)
- ✅ Support Google + Outlook
- ✅ Single account per provider
- ✅ Manual provider selection

### Phase 2: Multi-Account Support
- [ ] Multiple Google accounts per user
- [ ] Multiple Outlook accounts per user
- [ ] Default account selection
- [ ] Per-event provider selection

### Phase 3: Advanced Features
- [ ] Bi-directional sync (from calendar to app)
- [ ] Conflict detection
- [ ] Bulk sync to multiple providers
- [ ] Calendar sharing across providers

---

## 📚 Resources

**Google Calendar:**
- API Docs: https://developers.google.com/calendar
- OAuth 2.0: https://developers.google.com/identity/protocols/oauth2

**Outlook Calendar:**
- Microsoft Graph: https://docs.microsoft.com/en-us/graph/
- Azure AD OAuth: https://docs.microsoft.com/en-us/azure/active-directory/develop/

**Multi-Provider Pattern:**
- Factory Pattern: https://refactoring.guru/design-patterns/factory-method
- Strategy Pattern: https://refactoring.guru/design-patterns/strategy
