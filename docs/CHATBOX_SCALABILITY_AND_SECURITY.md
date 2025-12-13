# 🔒 CHATBOX SCALABILITY & SECURITY - MỞ RỘNG & BẢO MẬT

> **Vấn đề:** Mở rộng thêm modules (Tài sản, Thông báo, Pháp lý) - Chatbox có trả lời được không? Bảo mật như thế nào?
> **Giải pháp:** Modular Architecture + Permission-based Access + AI Content Filtering

---

## 🎯 TÓM TẮT

### ✅ CÓ THỂ MỞ RỘNG

```
Hiện tại: HR/Candidate Module
    ↓
Tương lai: + Tài sản + Thông báo + Pháp lý + Wiki + ...
    ↓
Chatbox: Tự động support tất cả modules
```

### ✅ CHATBOX SẼ TRẢ LỜI

```
User: "Tôi có bao nhiêu laptop được cấp?"
Bot: "✅ Bạn có 2 laptop:
      1. MacBook Pro 16" (Serial: ABC123)
      2. Dell XPS 13 (Serial: DEF456)"

User: "Hợp đồng lao động của tôi hết hạn khi nào?"
Bot: "✅ Hợp đồng của bạn hết hạn: 31/12/2025
      (Còn 378 ngày)"
```

### 🔒 BẢO MẬT TUYỆT ĐỐI

```
User A: "Lương của Nguyễn Văn B là bao nhiêu?"
Bot: "❌ Bạn không có quyền truy cập thông tin này."

User (không phải HR): "Danh sách tất cả nhân viên có lương > 20M?"
Bot: "❌ Thông tin này chỉ dành cho HR Manager."

User: "API key của hệ thống?"
Bot: "❌ Thông tin bảo mật không được chia sẻ qua chatbox."
```

---

## 🏗️ KIẾN TRÚC MỞ RỘNG (MODULAR)

### 1. Module Registry Pattern

```
┌──────────────────────────────────────────────────┐
│           CHATBOT CORE ENGINE                     │
│  - Question Classification                        │
│  - Intent Analysis                                │
│  - Response Generation                            │
└────────────────┬─────────────────────────────────┘
                 │
                 ▼
┌──────────────────────────────────────────────────┐
│          MODULE REGISTRY                          │
│  - Dynamic module loading                         │
│  - Permission checking                            │
│  - Function routing                               │
└────────────────┬─────────────────────────────────┘
                 │
    ┌────────────┼────────────┬────────────┬───────────┐
    │            │            │            │           │
    ▼            ▼            ▼            ▼           ▼
┌────────┐  ┌────────┐  ┌────────┐  ┌────────┐  ┌────────┐
│   HR   │  │ Assets │  │ Legal  │  │ Notif. │  │  Wiki  │
│ Module │  │ Module │  │ Module │  │ Module │  │ Module │
└────────┘  └────────┘  └────────┘  └────────┘  └────────┘
    │            │            │            │           │
    ▼            ▼            ▼            ▼           ▼
┌────────────────────────────────────────────────────────┐
│              PERMISSION LAYER (RLS)                    │
│  - User có quyền gì?                                  │
│  - Data nào được phép access?                         │
│  - Sensitive data filtering                           │
└────────────────────────────────────────────────────────┘
    │
    ▼
┌────────────────────────────────────────────────────────┐
│              SUPABASE DATABASE                         │
│  - candidates, email_logs, interview_schedules        │
│  - basic_assets, contracts, network_devices           │
│  - wiki_articles, notifications                       │
│  - legal_documents, user_resources                    │
└────────────────────────────────────────────────────────┘
```

### 2. Module Structure

Mỗi module có cấu trúc chuẩn:

```typescript
interface ChatbotModule {
  name: string;
  category: string;
  enabled: boolean;
  permissions: string[]; // Required permissions

  // Safe functions
  functions: ModuleFunction[];

  // Knowledge base
  knowledgeBase: KnowledgeItem[];

  // Data classification
  dataClassification: {
    public: string[];      // Ai cũng xem được
    internal: string[];    // Authenticated users
    confidential: string[]; // Specific roles only
    restricted: string[];   // Strictly controlled
  };
}

interface ModuleFunction {
  name: string;
  description: string;
  requiredPermissions: string[];
  parameters: Record<string, any>;
  execute: (params: any, user: User) => Promise<any>;
}
```

---

## 📦 MỞ RỘNG CHO CÁC MODULE MỚI

### Module 1: QUẢN LÝ TÀI SẢN (Assets)

#### File: `src/services/modules/assetsModule.ts`

```typescript
import { supabase } from '@/integrations/supabase/client';
import type { ChatbotModule, ModuleFunction } from './types';

export const assetsModule: ChatbotModule = {
  name: 'assets',
  category: 'Quản lý tài sản',
  enabled: true,
  permissions: ['assets.read'],

  dataClassification: {
    // Public: Không có (tài sản là internal trở lên)
    public: [],

    // Internal: User thấy tài sản được cấp cho mình
    internal: ['assigned_assets', 'my_devices'],

    // Confidential: Admin thấy tất cả tài sản
    confidential: ['all_assets', 'asset_value', 'purchase_info'],

    // Restricted: Không có (hoặc dành cho CEO/Finance)
    restricted: ['financial_details'],
  },

  functions: [
    {
      name: 'getMyAssets',
      description: 'Lấy danh sách tài sản được cấp cho user hiện tại',
      requiredPermissions: ['assets.read'],
      parameters: {
        type: 'optional - laptop | monitor | phone | all',
      },
      execute: async (params, user) => {
        // Lấy tài sản của user hiện tại
        const { data, error } = await supabase
          .from('basic_assets')
          .select('id, name, category, serial_number, assigned_date, status')
          .eq('assigned_to', user.id)
          .eq('status', 'active');

        if (error) throw error;

        // Filter by type if specified
        let assets = data || [];
        if (params?.type && params.type !== 'all') {
          assets = assets.filter(a =>
            a.category?.toLowerCase() === params.type.toLowerCase()
          );
        }

        return {
          success: true,
          data: {
            assets,
            count: assets.length,
            user_id: user.id,
          },
        };
      },
    },

    {
      name: 'getAssetCount',
      description: 'Đếm số lượng tài sản (theo category hoặc status)',
      requiredPermissions: ['assets.read', 'assets.admin'],
      parameters: {
        category: 'optional - laptop | monitor | phone',
        status: 'optional - active | inactive | maintenance',
      },
      execute: async (params, user) => {
        // Check admin permission
        if (!user.permissions?.includes('assets.admin')) {
          throw new Error('Bạn không có quyền xem thống kê tài sản');
        }

        let query = supabase
          .from('basic_assets')
          .select('*', { count: 'exact', head: true });

        if (params?.category) {
          query = query.eq('category', params.category);
        }
        if (params?.status) {
          query = query.eq('status', params.status);
        }

        const { count, error } = await query;

        if (error) throw error;

        return {
          success: true,
          data: {
            count,
            filters: params || {},
          },
        };
      },
    },

    {
      name: 'getAssetsByUser',
      description: 'Lấy tài sản của một user cụ thể (Admin only)',
      requiredPermissions: ['assets.admin'],
      parameters: {
        user_id: 'required - UUID của user',
      },
      execute: async (params, user) => {
        // Strict admin check
        if (!user.permissions?.includes('assets.admin')) {
          throw new Error('Chỉ Admin mới có quyền xem tài sản của người khác');
        }

        if (!params?.user_id) {
          throw new Error('Missing required parameter: user_id');
        }

        const { data, error } = await supabase
          .from('basic_assets')
          .select(`
            id, name, category, serial_number, assigned_date, status,
            profiles!assigned_to (full_name, email)
          `)
          .eq('assigned_to', params.user_id)
          .eq('status', 'active');

        if (error) throw error;

        return {
          success: true,
          data: {
            assets: data,
            count: data?.length || 0,
            user_id: params.user_id,
          },
        };
      },
    },
  ],

  knowledgeBase: [
    {
      category: 'assets',
      question: 'Cách yêu cầu cấp phát tài sản mới?',
      answer: `Để yêu cầu cấp phát tài sản mới:

1. Vào menu **Assets** → **Request Asset**
2. Chọn loại tài sản cần (Laptop, Monitor, Phone...)
3. Điền lý do và thông tin chi tiết
4. Submit request

Request sẽ được gửi đến IT Admin để phê duyệt. Bạn sẽ nhận thông báo khi được duyệt/từ chối.`,
      keywords: ['tài sản', 'asset', 'yêu cầu', 'request', 'cấp phát'],
    },
    {
      category: 'assets',
      question: 'Tôi mất laptop, phải làm gì?',
      answer: `Nếu mất laptop hoặc tài sản công ty:

🚨 **Khẩn cấp:**
1. Báo ngay cho IT Admin (Slack/Email/Hotline)
2. Báo cáo cho Line Manager
3. Viết incident report trong vòng 24h

📝 **Thủ tục:**
- IT sẽ lock thiết bị từ xa
- Security sẽ investigation
- Có thể cần làm việc với pháp lý nếu cần

⚠️ **Lưu ý:** Tài sản công ty có tracking và bảo hiểm.`,
      keywords: ['mất', 'thất lạc', 'lost', 'laptop', 'asset', 'bị đánh cắp'],
    },
  ],
};
```

#### Conversation Examples:

```
User: "Tôi có bao nhiêu laptop?"
→ Function: getMyAssets({ type: 'laptop' })
→ RLS: CHỈ lấy assets của user hiện tại
→ Response:
  "📱 Bạn có **1 laptop** được cấp:

   1. **MacBook Pro 16" 2023**
      - Serial: ABC123456
      - Ngày cấp: 15/03/2024
      - Status: Active

   Nếu cần hỗ trợ kỹ thuật, liên hệ IT helpdesk."

---

User (Admin): "Có bao nhiêu laptop đang active?"
→ Permission Check: assets.admin ✅
→ Function: getAssetCount({ category: 'laptop', status: 'active' })
→ Response:
  "💻 Hiện có **234 laptop** đang active trong hệ thống.

   📊 Phân loại:
   - MacBook: 123
   - Dell: 78
   - HP: 33

   Xem chi tiết tại Assets Dashboard."

---

User (Regular): "Nguyễn Văn A có bao nhiêu laptop?"
→ Permission Check: assets.admin ❌
→ Response:
  "❌ Bạn không có quyền xem tài sản của người khác.

   Bạn chỉ có thể xem tài sản được cấp cho mình.
   Nếu cần thông tin này, vui lòng liên hệ IT Admin."
```

---

### Module 2: THÔNG BÁO (Notifications)

#### File: `src/services/modules/notificationsModule.ts`

```typescript
export const notificationsModule: ChatbotModule = {
  name: 'notifications',
  category: 'Thông báo',
  enabled: true,
  permissions: ['notifications.read'],

  dataClassification: {
    // Public: Thông báo chung toàn công ty
    public: ['company_announcements', 'public_events'],

    // Internal: Thông báo của team/department
    internal: ['team_notifications', 'department_news'],

    // Confidential: Thông báo cá nhân
    confidential: ['personal_notifications', 'private_messages'],

    // Restricted: Thông báo nhạy cảm (HR, Legal)
    restricted: ['hr_confidential', 'legal_notices'],
  },

  functions: [
    {
      name: 'getMyNotifications',
      description: 'Lấy thông báo của user hiện tại',
      requiredPermissions: ['notifications.read'],
      parameters: {
        limit: 'optional - số lượng (default 10)',
        status: 'optional - unread | read | all',
      },
      execute: async (params, user) => {
        let query = supabase
          .from('notifications')
          .select('id, title, content, type, created_at, is_read')
          .or(`recipient_id.eq.${user.id},recipient_id.is.null`) // Personal or broadcast
          .order('created_at', { ascending: false })
          .limit(params?.limit || 10);

        if (params?.status === 'unread') {
          query = query.eq('is_read', false);
        } else if (params?.status === 'read') {
          query = query.eq('is_read', true);
        }

        const { data, error } = await query;
        if (error) throw error;

        return {
          success: true,
          data: {
            notifications: data,
            count: data?.length || 0,
            unread_count: data?.filter(n => !n.is_read).length || 0,
          },
        };
      },
    },

    {
      name: 'getUnreadCount',
      description: 'Đếm số thông báo chưa đọc',
      requiredPermissions: ['notifications.read'],
      parameters: {},
      execute: async (params, user) => {
        const { count, error } = await supabase
          .from('notifications')
          .select('*', { count: 'exact', head: true })
          .or(`recipient_id.eq.${user.id},recipient_id.is.null`)
          .eq('is_read', false);

        if (error) throw error;

        return {
          success: true,
          data: { unread_count: count || 0 },
        };
      },
    },
  ],

  knowledgeBase: [
    {
      category: 'notifications',
      question: 'Cách bật/tắt thông báo email?',
      answer: `Để cấu hình thông báo email:

1. Vào **Profile** → **Settings** → **Notifications**
2. Chọn loại thông báo muốn nhận qua email:
   - ✅ Thông báo quan trọng (bắt buộc)
   - 📧 Candidate updates
   - 📅 Interview reminders
   - 💬 Team mentions
3. Chọn tần suất:
   - Realtime (ngay lập tức)
   - Daily digest (tổng hợp hàng ngày)
   - Weekly summary
4. Save settings

Lưu ý: Một số thông báo bắt buộc không thể tắt.`,
      keywords: ['thông báo', 'notification', 'email', 'bật', 'tắt', 'settings'],
    },
  ],
};
```

#### Conversation Examples:

```
User: "Tôi có bao nhiêu thông báo chưa đọc?"
→ Function: getUnreadCount()
→ Response:
  "🔔 Bạn có **5 thông báo** chưa đọc:

   1. [Urgent] Phỏng vấn với Nguyễn Văn A - 14:00 hôm nay
   2. Email automation failed - 3 emails
   3. New candidate: Trần Thị B applied
   4. Team meeting reminder - Tomorrow 10AM
   5. System maintenance notice - This weekend

   Xem tất cả tại Notifications."

---

User: "Thông báo mới nhất của tôi?"
→ Function: getMyNotifications({ limit: 3, status: 'unread' })
→ Response:
  "📬 3 thông báo mới nhất:

   1. 🔴 [Urgent] **Interview Reminder**
      Phỏng vấn Nguyễn Văn A - Hôm nay 14:00
      Location: Meeting Room 3
      (2 giờ trước)

   2. ⚠️ **Email Failed**
      3 emails không gửi được
      Lý do: SMTP connection timeout
      (5 giờ trước)

   3. ℹ️ **New Candidate**
      Trần Thị B đã apply vị trí Senior Dev
      CV đã được upload
      (1 ngày trước)"
```

---

### Module 3: PHÁP LÝ (Legal Documents)

#### File: `src/services/modules/legalModule.ts`

```typescript
export const legalModule: ChatbotModule = {
  name: 'legal',
  category: 'Pháp lý & Hợp đồng',
  enabled: true,
  permissions: ['legal.read'],

  dataClassification: {
    // Public: Policies công khai
    public: ['company_policies', 'code_of_conduct', 'employee_handbook'],

    // Internal: Thông tin hợp đồng cá nhân
    internal: ['my_contract', 'my_nda'],

    // Confidential: Hợp đồng của team/department
    confidential: ['team_contracts', 'vendor_agreements'],

    // Restricted: Thông tin nhạy cảm (salary, termination)
    restricted: ['salary_details', 'termination_docs', 'legal_disputes'],
  },

  functions: [
    {
      name: 'getMyContract',
      description: 'Lấy thông tin hợp đồng lao động của user',
      requiredPermissions: ['legal.read'],
      parameters: {},
      execute: async (params, user) => {
        const { data, error } = await supabase
          .from('contracts')
          .select('id, contract_type, start_date, end_date, status')
          .eq('user_id', user.id)
          .eq('status', 'active')
          .single();

        if (error) throw error;

        // FILTER SENSITIVE DATA - KHÔNG trả về salary, clauses
        return {
          success: true,
          data: {
            contract_type: data.contract_type,
            start_date: data.start_date,
            end_date: data.end_date,
            status: data.status,
            // KHÔNG include: salary, confidential_clauses, termination_terms
          },
        };
      },
    },

    {
      name: 'searchPolicies',
      description: 'Tìm kiếm công văn, nội quy công ty',
      requiredPermissions: ['legal.read'],
      parameters: {
        keyword: 'required - từ khóa tìm kiếm',
        category: 'optional - leave | remote | benefits',
      },
      execute: async (params, user) => {
        if (!params?.keyword) {
          throw new Error('Vui lòng nhập từ khóa tìm kiếm');
        }

        const { data, error } = await supabase
          .from('company_policies')
          .select('id, title, category, summary, effective_date')
          .or(`title.ilike.%${params.keyword}%,summary.ilike.%${params.keyword}%`)
          .eq('is_public', true) // CHỈ policies công khai
          .order('effective_date', { ascending: false })
          .limit(5);

        if (error) throw error;

        return {
          success: true,
          data: {
            policies: data,
            count: data?.length || 0,
          },
        };
      },
    },
  ],

  knowledgeBase: [
    {
      category: 'legal',
      question: 'Hợp đồng lao động của tôi loại gì?',
      answer: `Để xem thông tin hợp đồng của bạn:

**Cách 1: Hỏi chatbot**
"Hợp đồng của tôi là gì?" hoặc "Contract info?"

**Cách 2: Xem trên Portal**
Vào Profile → Contracts → View My Contract

ℹ️ **Thông tin bạn có thể xem:**
- Loại hợp đồng (Full-time, Part-time, Contract)
- Ngày bắt đầu / Ngày hết hạn
- Trạng thái (Active, Expired)

⚠️ **Thông tin nhạy cảm (salary, clauses) chỉ xem trên Portal, KHÔNG qua chatbot.**`,
      keywords: ['hợp đồng', 'contract', 'lao động', 'employment'],
    },

    {
      category: 'legal',
      question: 'Chính sách remote work?',
      answer: `🏠 **Chính sách làm việc từ xa:**

**Điều kiện:**
- Full-time employees
- Đã qua thử việc
- Công việc không yêu cầu on-site

**Quy định:**
- Tối đa 2 ngày/tuần
- Đăng ký trước 24h trên HR Portal
- Online đúng giờ hành chính (8:00-17:00)
- Tham gia đầy đủ meetings

**Devices:**
- Laptop công ty (bắt buộc)
- VPN access (IT cấp)

Xem chi tiết: Company Policies → Remote Work Policy`,
      keywords: ['remote', 'wfh', 'work from home', 'làm từ xa'],
    },
  ],
};
```

#### Conversation Examples:

```
User: "Hợp đồng của tôi hết hạn khi nào?"
→ Permission: ✅ legal.read (own contract)
→ Function: getMyContract()
→ RLS: CHỈ lấy contract của user hiện tại
→ Filter: KHÔNG trả về salary, clauses
→ Response:
  "📄 **Thông tin hợp đồng của bạn:**

   - Loại: Full-time Employment Contract
   - Ngày bắt đầu: 01/03/2024
   - Ngày hết hạn: 28/02/2026
   - Trạng thái: Active
   - Còn: **378 ngày** (tính từ hôm nay)

   ⚠️ Nếu cần gia hạn hoặc có thắc mắc về điều khoản,
   vui lòng liên hệ HR Department."

---

User: "Chính sách nghỉ phép?"
→ Function: searchPolicies({ keyword: 'nghỉ phép' })
→ Response:
  "📋 **Chính sách nghỉ phép:**

   🌴 **Annual Leave:**
   - 12 ngày/năm (full-time)
   - Tăng 1 ngày/năm sau mỗi 2 năm (max 18 ngày)

   🏥 **Sick Leave:**
   - 30 ngày/năm (có lương)
   - Cần giấy bác sĩ nếu > 2 ngày liên tiếp

   📅 **Đăng ký:**
   - Online: HR Portal → Leave Request
   - Approve trước ít nhất 3 ngày

   Xem full policy: Company Policies → Leave Policy"

---

User: "Lương của Nguyễn Văn A bao nhiêu?"
→ Data Classification: RESTRICTED ❌
→ Response:
  "❌ **Không thể cung cấp thông tin này.**

   Lý do:
   - Thông tin lương là STRICTLY CONFIDENTIAL
   - Chỉ HR Manager và người liên quan được xem
   - Chatbot không được phép truy cập salary data

   Nếu bạn cần thông tin này (và có quyền),
   vui lòng:
   1. Login vào HR Portal trực tiếp
   2. Hoặc liên hệ HR Department"
```

---

## 🔒 HỆ THỐNG BẢO MẬT 5 LỚP

### Layer 1: DATA CLASSIFICATION

```typescript
enum DataClassification {
  PUBLIC = 'public',           // Level 0: Ai cũng xem được
  INTERNAL = 'internal',       // Level 1: Authenticated users
  CONFIDENTIAL = 'confidential', // Level 2: Specific roles only
  RESTRICTED = 'restricted',   // Level 3: Strictly controlled
  SECRET = 'secret',           // Level 4: CEO/Legal only (NEVER in chatbot)
}

// Example classification
const dataMap = {
  // Public
  'company_policies': DataClassification.PUBLIC,
  'office_hours': DataClassification.PUBLIC,

  // Internal
  'my_assets': DataClassification.INTERNAL,
  'my_contract_dates': DataClassification.INTERNAL,
  'team_notifications': DataClassification.INTERNAL,

  // Confidential
  'team_budget': DataClassification.CONFIDENTIAL,
  'vendor_contracts': DataClassification.CONFIDENTIAL,

  // Restricted
  'salary_info': DataClassification.RESTRICTED,
  'termination_docs': DataClassification.RESTRICTED,
  'legal_disputes': DataClassification.RESTRICTED,

  // Secret (NEVER expose via chatbot)
  'api_keys': DataClassification.SECRET,
  'encryption_keys': DataClassification.SECRET,
  'board_meetings': DataClassification.SECRET,
};
```

### Layer 2: PERMISSION-BASED ACCESS

```typescript
// Permission matrix
const permissionMatrix = {
  'regular_user': {
    assets: ['read_own'],
    notifications: ['read_own'],
    legal: ['read_public', 'read_own_contract'],
    hr: ['read_own'],
  },

  'team_lead': {
    assets: ['read_own', 'read_team'],
    notifications: ['read_own', 'read_team', 'create_team'],
    legal: ['read_public', 'read_own_contract'],
    hr: ['read_own', 'read_team_limited'],
  },

  'admin': {
    assets: ['read_all', 'write_all'],
    notifications: ['read_all', 'write_all'],
    legal: ['read_public', 'read_own_contract'],
    hr: ['read_own'],
  },

  'hr_manager': {
    assets: ['read_all'],
    notifications: ['read_all', 'write_all'],
    legal: ['read_all', 'write_all'],
    hr: ['read_all', 'write_all'],
  },
};

// Check function
async function checkPermission(
  user: User,
  resource: string,
  action: string
): Promise<boolean> {
  const userRole = user.role;
  const userPermissions = permissionMatrix[userRole];

  if (!userPermissions[resource]) return false;

  return userPermissions[resource].includes(action);
}
```

### Layer 3: AI CONTENT FILTERING

```typescript
/**
 * AI Safety Layer - Filter sensitive content từ response
 */

class AIContentFilter {
  // PII patterns (Personal Identifiable Information)
  private static PII_PATTERNS = [
    /\b\d{3}-\d{2}-\d{4}\b/g,           // SSN
    /\b\d{9,12}\b/g,                     // ID numbers
    /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, // Emails (in sensitive contexts)
    /\b\d{10,}\b/g,                      // Phone numbers
    /\b\d+\s?VND\b/gi,                   // Salary amounts
    /\b\$\d+[\d,]*\b/g,                  // Dollar amounts
  ];

  // Sensitive keywords
  private static SENSITIVE_KEYWORDS = [
    'password', 'api_key', 'secret', 'token',
    'salary', 'bonus', 'compensation',
    'termination', 'fired', 'dismissed',
    'legal dispute', 'lawsuit', 'litigation',
  ];

  /**
   * Filter response trước khi gửi cho user
   */
  static filterResponse(response: string, user: User): string {
    let filtered = response;

    // 1. Remove PII patterns
    this.PII_PATTERNS.forEach(pattern => {
      filtered = filtered.replace(pattern, '[REDACTED]');
    });

    // 2. Check for sensitive keywords
    const lowerResponse = filtered.toLowerCase();
    const hasSensitive = this.SENSITIVE_KEYWORDS.some(kw =>
      lowerResponse.includes(kw)
    );

    if (hasSensitive) {
      // Log cảnh báo
      console.warn('⚠️ AI response contains sensitive keywords', {
        user: user.id,
        keywords: this.SENSITIVE_KEYWORDS.filter(kw =>
          lowerResponse.includes(kw)
        ),
      });

      // Thêm disclaimer
      filtered += '\n\n⚠️ _Lưu ý: Thông tin nhạy cảm đã được che. Để xem đầy đủ, vui lòng login vào Portal._';
    }

    return filtered;
  }

  /**
   * Check if question is asking for restricted info
   */
  static isRestrictedQuery(question: string): boolean {
    const lowerQ = question.toLowerCase();

    const restrictedPatterns = [
      /lương.*của.*ai/,                   // "lương của Nguyễn Văn A"
      /salary.*of/,
      /api.*key/,
      /password/,
      /thông tin.*cá nhân.*của/,         // "thông tin cá nhân của X"
    ];

    return restrictedPatterns.some(pattern => pattern.test(lowerQ));
  }
}

// Usage in chatbotService
async generateAIResponse(userMessage: string): Promise<string> {
  // 1. Check if asking restricted info
  if (AIContentFilter.isRestrictedQuery(userMessage)) {
    return `❌ Câu hỏi này liên quan đến thông tin bảo mật.

Chatbot không được phép truy cập:
- Thông tin cá nhân của người khác
- Thông tin lương, thưởng
- API keys, passwords
- Legal disputes

Nếu bạn cần thông tin này và có quyền, vui lòng:
1. Login vào Portal trực tiếp
2. Hoặc liên hệ HR/IT Admin`;
  }

  // 2. Generate response
  const rawResponse = await universalAI.generateContent(...);

  // 3. Filter sensitive content
  const filteredResponse = AIContentFilter.filterResponse(
    rawResponse.content,
    currentUser
  );

  return filteredResponse;
}
```

### Layer 4: ROW LEVEL SECURITY (RLS)

```sql
-- Example: Contracts table RLS

-- Policy 1: Users can ONLY see their own contract (non-salary info)
CREATE POLICY "users_see_own_contract"
    ON contracts FOR SELECT
    USING (
        user_id = auth.uid()
        -- Automatically filters columns via SELECT clause
    );

-- Policy 2: HR can see all contracts
CREATE POLICY "hr_see_all_contracts"
    ON contracts FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid()
            AND role IN ('hr_manager', 'admin')
        )
    );

-- Policy 3: NEVER expose salary via chatbot function
-- (Implement in application layer)
CREATE OR REPLACE FUNCTION get_my_contract_info()
RETURNS TABLE (
    contract_type VARCHAR,
    start_date DATE,
    end_date DATE,
    status VARCHAR
    -- KHÔNG include salary, clauses, termination_terms
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        c.contract_type,
        c.start_date,
        c.end_date,
        c.status
    FROM contracts c
    WHERE c.user_id = auth.uid()
    AND c.status = 'active';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

### Layer 5: AUDIT TRAIL

```sql
-- Audit logging cho mọi data access từ chatbot

CREATE TABLE chatbot_audit_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id),
    session_id VARCHAR,

    -- Query info
    question TEXT NOT NULL,
    intent_type VARCHAR,
    function_called VARCHAR,
    parameters JSONB,

    -- Data accessed
    data_classification VARCHAR, -- public, internal, confidential, restricted
    resources_accessed TEXT[],

    -- Permission check
    permission_required VARCHAR,
    permission_granted BOOLEAN,
    denial_reason TEXT,

    -- Response info
    response_filtered BOOLEAN,
    sensitive_content_detected BOOLEAN,

    -- Metadata
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

    -- Compliance
    gdpr_compliant BOOLEAN DEFAULT true,
    retention_days INTEGER DEFAULT 90
);

-- Index for audit queries
CREATE INDEX idx_audit_user ON chatbot_audit_log(user_id, created_at DESC);
CREATE INDEX idx_audit_sensitive ON chatbot_audit_log(sensitive_content_detected, created_at DESC);
CREATE INDEX idx_audit_denied ON chatbot_audit_log(permission_granted, created_at DESC) WHERE permission_granted = false;

-- Function: Log every chatbot interaction
CREATE OR REPLACE FUNCTION log_chatbot_interaction(
    p_user_id UUID,
    p_question TEXT,
    p_function VARCHAR,
    p_data_classification VARCHAR,
    p_permission_granted BOOLEAN
) RETURNS VOID AS $$
BEGIN
    INSERT INTO chatbot_audit_log (
        user_id,
        question,
        function_called,
        data_classification,
        permission_granted,
        ip_address,
        user_agent
    ) VALUES (
        p_user_id,
        p_question,
        p_function,
        p_data_classification,
        p_permission_granted,
        inet_client_addr(),
        current_setting('request.headers')::json->>'user-agent'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

---

## 📊 MONITORING & COMPLIANCE

### Security Dashboards

```sql
-- 1. Denied access attempts (security monitoring)
SELECT
    DATE(created_at) as date,
    user_id,
    question,
    function_called,
    denial_reason,
    COUNT(*) as attempts
FROM chatbot_audit_log
WHERE permission_granted = false
GROUP BY DATE(created_at), user_id, question, function_called, denial_reason
ORDER BY date DESC, attempts DESC;

-- 2. Sensitive content detections
SELECT
    user_id,
    question,
    function_called,
    resources_accessed,
    created_at
FROM chatbot_audit_log
WHERE sensitive_content_detected = true
ORDER BY created_at DESC
LIMIT 50;

-- 3. Most accessed restricted resources
SELECT
    function_called,
    data_classification,
    COUNT(*) as access_count,
    COUNT(DISTINCT user_id) as unique_users
FROM chatbot_audit_log
WHERE data_classification IN ('confidential', 'restricted')
GROUP BY function_called, data_classification
ORDER BY access_count DESC;

-- 4. GDPR compliance check
SELECT
    COUNT(*) as total_logs,
    COUNT(*) FILTER (WHERE created_at < NOW() - INTERVAL '90 days') as expired_logs,
    COUNT(*) FILTER (WHERE gdpr_compliant = false) as non_compliant_logs
FROM chatbot_audit_log;
```

### Alerts

```typescript
// Alert on suspicious activities
async function checkSuspiciousActivity(userId: string): Promise<void> {
  // Check: Nhiều denied attempts trong short time
  const deniedAttempts = await supabase
    .from('chatbot_audit_log')
    .select('*')
    .eq('user_id', userId)
    .eq('permission_granted', false)
    .gte('created_at', new Date(Date.now() - 5 * 60 * 1000).toISOString()) // Last 5 mins
    .then(({ data }) => data?.length || 0);

  if (deniedAttempts >= 5) {
    // Alert security team
    await sendSecurityAlert({
      type: 'suspicious_chatbot_activity',
      user_id: userId,
      details: `User attempted ${deniedAttempts} denied actions in 5 minutes`,
      severity: 'high',
    });

    // Temporary block chatbot for this user
    await blockChatbotAccess(userId, '15 minutes');
  }
}
```

---

## 🚀 IMPLEMENTATION ROADMAP

### Phase 1: Core Modules (Week 1-2)
```
✅ HR Module (already in analysis)
✅ Assets Module
✅ Notifications Module
```

### Phase 2: Advanced Modules (Week 3-4)
```
✅ Legal Module
✅ Wiki Module (knowledge base)
✅ Reports Module
```

### Phase 3: Security Hardening (Week 5)
```
✅ AI Content Filtering
✅ Audit Logging
✅ GDPR Compliance
✅ Security Testing
```

### Phase 4: Monitoring & Optimization (Week 6)
```
✅ Security Dashboards
✅ Performance Optimization
✅ User Training
✅ Documentation
```

---

## ✅ SUMMARY - TRẢ LỜI CÂU HỎI

### ❓ "Sau này tích hợp nhiều modules, có mở rộng được không?"

**✅ CÓ - Kiến trúc Modular**
```typescript
- Thêm module mới: Tạo file moduleService.ts
- Đăng ký vào registry
- Define safe functions + permissions
- Auto work với chatbot
```

### ❓ "Chatbox sẽ trả lời thông tin lại cho user?"

**✅ CÓ - Dựa vào permissions**
```typescript
User có quyền → Bot trả lời realtime data
User không quyền → Bot từ chối + suggest cách khác
```

### ❓ "Bảo mật: AI có tự trả lời thông tin nhạy cảm không?"

**❌ KHÔNG - 5 lớp bảo mật**
```typescript
Layer 1: Data Classification (Public → Secret)
Layer 2: Permission Matrix
Layer 3: AI Content Filtering (PII detection)
Layer 4: RLS (Database level)
Layer 5: Audit Trail (100% logged)

Kết quả:
- Salary, API keys, passwords: NEVER via chatbot
- Personal data of others: Denied
- Restricted info: Only if user có quyền
```

---

## 📈 SCALING POTENTIAL

```
Current: 1 module (HR/Candidates)
    ↓
Phase 1: +3 modules (Assets, Notifications, Legal)
    ↓
Phase 2: +5 modules (Wiki, Reports, Finance, IT, Admin)
    ↓
Future: Unlimited modules

Chatbot: Tự động support TẤT CẢ modules
         với bảo mật TUYỆT ĐỐI
```

---

**Bạn yên tâm về:**
1. ✅ Mở rộng vô hạn modules
2. ✅ Chatbox trả lời mọi thứ (trong phạm vi quyền)
3. ✅ Bảo mật tuyệt đối (5 lớp protection)
4. ✅ Audit trail đầy đủ (compliance)

**Bạn muốn tôi:**
1. Implement các modules này ngay? 🚀
2. Tạo thêm ví dụ cho module cụ thể? 📝
3. Chi tiết về security testing? 🔒
