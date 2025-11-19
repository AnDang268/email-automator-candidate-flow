# 🗓️ Multi-Account Google Calendar Support

## 📋 Tổng quan

Hệ thống hiện hỗ trợ **kết nối nhiều Google Calendar accounts** cho mỗi user.

### ✅ Use Cases được hỗ trợ:

1. **HR Manager** quản lý nhiều calendar:
   - `hr@company.com` - Lịch phòng nhân sự
   - `interviews@company.com` - Lịch phỏng vấn
   - `personal@gmail.com` - Lịch cá nhân

2. **Team Lead** sync với:
   - `team-frontend@company.com` - Lịch team
   - `personal@company.com` - Lịch cá nhân

3. **Admin** quản lý nhiều phòng ban:
   - Mỗi phòng ban có 1 shared calendar riêng
   - Có thể xem và quản lý tất cả

---

## 🏗️ Kiến trúc mới

### Table: `google_calendar_accounts`

```sql
CREATE TABLE google_calendar_accounts (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id),

  -- Account Info
  account_email TEXT NOT NULL,      -- email Google account
  account_name TEXT,                -- Tên hiển thị

  -- OAuth Tokens
  access_token TEXT NOT NULL,
  refresh_token TEXT NOT NULL,
  token_expiry TIMESTAMPTZ NOT NULL,

  -- Calendar Settings
  calendar_id TEXT DEFAULT 'primary',
  calendar_name TEXT,
  is_default BOOLEAN DEFAULT false,  -- Account mặc định
  is_active BOOLEAN DEFAULT true,

  -- Sync Settings
  auto_sync BOOLEAN DEFAULT true,
  sync_direction VARCHAR(20),        -- to_google, from_google, bidirectional
  sync_event_types TEXT[],           -- ['interview', 'meeting', ...]

  -- Metadata
  last_sync_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(user_id, account_email)
);
```

### Update: `calendar_events`

```sql
ALTER TABLE calendar_events
ADD COLUMN google_account_id UUID REFERENCES google_calendar_accounts(id);
```

Mỗi event bây giờ có thể track:
- Account nào được dùng để sync
- Có thể sync 1 event tới nhiều calendars khác nhau

---

## 🔄 Migration từ single-account

Migration tự động chuyển đổi:

**Before** (trong `app_config`):
```
google_calendar.user.{user_id}.access_token
google_calendar.user.{user_id}.refresh_token
google_calendar.user.{user_id}.token_expiry
```

**After** (trong `google_calendar_accounts`):
```sql
INSERT INTO google_calendar_accounts (
  user_id,
  account_email,
  access_token,
  refresh_token,
  token_expiry,
  is_default = true
)
```

---

## 🎯 Workflow mới

### 1. Kết nối Google Account

```typescript
// User connects first account
GoogleCalendarService.connectAccount();
// → Saves to google_calendar_accounts table
// → Sets is_default = true for first account

// User connects second account
GoogleCalendarService.connectAccount();
// → Adds new row to google_calendar_accounts
// → User can set which one is default
```

### 2. Tạo Event với account cụ thể

```typescript
// Create event and sync to specific account
await GoogleCalendarService.createEvent(event, {
  accountId: 'uuid-of-account',  // Optional
  // If not provided, uses default account
});

// Or sync to multiple accounts
await GoogleCalendarService.createEvent(event, {
  accountIds: ['account-1-uuid', 'account-2-uuid']
});
```

### 3. Quản lý Accounts

```typescript
// List all accounts
const accounts = await GoogleCalendarService.listAccounts();

// Set default account
await GoogleCalendarService.setDefaultAccount(accountId);

// Disconnect account
await GoogleCalendarService.disconnectAccount(accountId);

// Get account info
const account = await GoogleCalendarService.getAccount(accountId);
```

---

## 🔐 Security & Permissions

### RLS Policies

```sql
-- Users can only view their own accounts
CREATE POLICY "Users can view their own Google Calendar accounts"
ON google_calendar_accounts
FOR SELECT TO authenticated
USING (user_id = auth.uid());

-- Users can only modify their own accounts
CREATE POLICY "Users can update their own Google Calendar accounts"
ON google_calendar_accounts
FOR UPDATE TO authenticated
USING (user_id = auth.uid());
```

### Token Encryption

- Access tokens và refresh tokens được lưu encrypted trong database
- Chỉ user owner mới có thể đọc/update
- Tokens tự động refresh khi hết hạn

---

## 🎨 UI/UX Changes cần thiết

### 1. Google Calendar Settings Page

**Old**:
```
[x] Enable Google Calendar
    Client ID: [_____________]
    Client Secret: [_____________]
    [Connect] button
```

**New**:
```
[x] Enable Google Calendar
    Client ID: [_____________]
    Client Secret: [_____________]

Connected Accounts:
+--------------------------------------------------+
| 📧 hr@company.com (Default)                     |
| Last sync: 5 mins ago | [Set Default] [Disconnect] |
+--------------------------------------------------+
| 📧 interviews@company.com                        |
| Last sync: 10 mins ago | [Set Default] [Disconnect]|
+--------------------------------------------------+

[+ Connect Another Account] button
```

### 2. Create Event Form

**Add field**:
```
Sync to Calendar:
  [ v ] hr@company.com (Default)
  or
  [x] Sync to multiple calendars:
      [x] hr@company.com
      [x] interviews@company.com
      [ ] personal@gmail.com
```

---

## 📊 Database Schema

### Before (app_config approach)

```
app_config table:
+-----------------------------------------------------+--------+
| key                                                 | value  |
+-----------------------------------------------------+--------+
| google_calendar.user.{uuid}.access_token            | token1 |
| google_calendar.user.{uuid}.refresh_token           | token2 |
| google_calendar.user.{uuid}.token_expiry            | 2025.. |
+-----------------------------------------------------+--------+

Problem: Only 1 account per user!
```

### After (multi-account approach)

```
google_calendar_accounts table:
+------+----------+---------------------+-------+------------+
| id   | user_id  | account_email       | token | is_default |
+------+----------+---------------------+-------+------------+
| uuid1| user123  | hr@company.com      | xxx   | true       |
| uuid2| user123  | interviews@co.com   | yyy   | false      |
| uuid3| user123  | personal@gmail.com  | zzz   | false      |
+------+----------+---------------------+-------+------------+

calendar_events table:
+------+-------+-------------------+
| id   | title | google_account_id |
+------+-------+-------------------+
| ev1  | Meet  | uuid1 (hr@co.com) |
| ev2  | Talk  | uuid2 (interview) |
+------+-------+-------------------+
```

---

## 🚀 Implementation Steps

### Phase 1: Database ✅

- [x] Create `google_calendar_accounts` table
- [x] Add `google_account_id` to `calendar_events`
- [x] Setup RLS policies
- [x] Migrate existing single-account data

### Phase 2: Backend Service

- [ ] Update `GoogleCalendarService`:
  - [ ] `connectAccount()` - Save to table instead of app_config
  - [ ] `listAccounts()` - Get all accounts for user
  - [ ] `getDefaultAccount()` - Get user's default account
  - [ ] `setDefaultAccount(id)` - Set default
  - [ ] `disconnectAccount(id)` - Remove account
  - [ ] `refreshTokenForAccount(id)` - Refresh specific account
- [ ] Update event sync methods:
  - [ ] `createEvent(event, options)` - Support accountId/accountIds
  - [ ] `updateEvent(eventId, event, options)` - Support account switching
  - [ ] `syncEventToMultipleAccounts(event, accountIds)`

### Phase 3: Frontend UI

- [ ] Create `GoogleCalendarAccountsManager` component
  - [ ] List connected accounts
  - [ ] Connect new account button
  - [ ] Set default account
  - [ ] Disconnect account
  - [ ] Show last sync status
- [ ] Update event creation form:
  - [ ] Account selector dropdown
  - [ ] Multi-account checkbox list
- [ ] Add account badges to event list

### Phase 4: Testing

- [ ] Test connecting multiple accounts
- [ ] Test setting default account
- [ ] Test creating events with different accounts
- [ ] Test syncing to multiple calendars
- [ ] Test disconnecting accounts
- [ ] Test token refresh for each account

---

## 🔧 API Examples

### Connect New Account

```typescript
const result = await GoogleCalendarService.connectAccount({
  code: 'oauth-code-from-google',
  accountEmail: 'hr@company.com',
  setAsDefault: true
});

// Result:
{
  success: true,
  account: {
    id: 'uuid',
    accountEmail: 'hr@company.com',
    isDefault: true
  }
}
```

### Create Event with Specific Account

```typescript
await GoogleCalendarService.createEvent({
  title: 'Interview with John',
  startDate: '2025-11-20',
  startTime: '14:00',
  endDate: '2025-11-20',
  endTime: '15:00'
}, {
  accountId: 'hr-account-uuid'
});
```

### Sync to Multiple Calendars

```typescript
await GoogleCalendarService.syncToMultipleAccounts({
  eventId: 'event-uuid',
  accountIds: [
    'hr-account-uuid',
    'interviews-account-uuid'
  ]
});
```

---

## ⚠️ Breaking Changes

### Migration Impact

**Old code** (will still work during transition):
```typescript
// Old: Used default account implicitly
await GoogleCalendarService.createEvent(event);
```

**New code** (recommended):
```typescript
// New: Explicit account selection
await GoogleCalendarService.createEvent(event, {
  accountId: selectedAccountId  // or omit to use default
});
```

### Deprecation Notice

Methods using `app_config` for tokens will be deprecated:
- ✅ Migration script moves data to new table
- ⚠️ Old keys in `app_config` will be kept for 30 days
- 🗑️ After 30 days, old keys will be cleaned up

---

## 📝 Developer Notes

### Token Storage

**Security**: Tokens stored in `google_calendar_accounts` table with RLS policies.

```typescript
// Getting valid token for specific account
const token = await GoogleCalendarService.getValidTokenForAccount(accountId);

// Auto-refreshes if expired
// Returns null if account not found or refresh failed
```

### Default Account Logic

```typescript
// When user creates event without specifying account:
1. Check if user has default account (is_default = true)
2. If yes, use that account
3. If no, use first active account
4. If no active accounts, prompt user to connect
```

---

## 🎯 Benefits

1. **Flexibility**: Users can manage multiple calendars
2. **Organization**: Separate work/personal/team calendars
3. **Scalability**: Admins can manage company-wide calendars
4. **Security**: Each account has its own tokens and permissions
5. **Reliability**: If one account fails, others still work

---

## 📞 Support

For issues or questions:
- Check `DEBUG_GOOGLE_OAUTH.md` for OAuth troubleshooting
- Check `GOOGLE_CALENDAR_SETUP_GUIDE.md` for initial setup
- See migration file: `20251119000000_add_google_calendar_accounts.sql`
