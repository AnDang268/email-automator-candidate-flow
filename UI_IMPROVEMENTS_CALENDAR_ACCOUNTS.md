# UI Improvement: Clarify Account Selection

## Current UI (confusing):
```
[Kết nối với Google Calendar]
```
→ User không biết sẽ kết nối với account nào

## Improved UI (clear):
```
┌────────────────────────────────────────────────────┐
│ Connected Accounts                                  │
│                                                     │
│ No accounts connected yet                          │
│                                                     │
│ [+ Kết nối Google Calendar Account]                │
│                                                     │
│ Note: Bạn sẽ được chọn Google account sau khi      │
│ click nút trên                                      │
└────────────────────────────────────────────────────┘
```

## After connecting first account:
```
┌────────────────────────────────────────────────────┐
│ Connected Accounts                                  │
│                                                     │
│ ✅ hr@company.com (Default)                        │
│    Last sync: 2 mins ago                           │
│    [Disconnect]                                     │
│                                                     │
│ [+ Kết nối thêm account]                           │
└────────────────────────────────────────────────────┘
```

## After connecting multiple accounts:
```
┌────────────────────────────────────────────────────┐
│ Connected Accounts                                  │
│                                                     │
│ ✅ hr@company.com (Default)                        │
│    Last sync: 2 mins ago                           │
│    [Set as Default] [Disconnect]                    │
│                                                     │
│ 📧 interviews@company.com                          │
│    Last sync: 5 mins ago                           │
│    [Set as Default] [Disconnect]                    │
│                                                     │
│ 📧 personal@gmail.com                              │
│    Last sync: 10 mins ago                          │
│    [Set as Default] [Disconnect]                    │
│                                                     │
│ [+ Kết nối thêm account]                           │
└────────────────────────────────────────────────────┘
```

## When creating event:
```
┌────────────────────────────────────────────────────┐
│ Create Event                                        │
│                                                     │
│ Title: [Interview with John Doe]                   │
│ Date: [2025-11-20]                                  │
│ Time: [14:00 - 15:00]                              │
│                                                     │
│ Sync to Calendar:                                   │
│ [v] hr@company.com (Default)    ← Dropdown          │
│                                                     │
│ or                                                  │
│                                                     │
│ [x] Sync to multiple calendars:                    │
│     [x] hr@company.com                             │
│     [x] interviews@company.com                     │
│     [ ] personal@gmail.com                         │
│                                                     │
│ [Create Event]                                      │
└────────────────────────────────────────────────────┘
```
