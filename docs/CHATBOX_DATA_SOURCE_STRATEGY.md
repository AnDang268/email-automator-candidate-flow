# 📊 CHATBOX DATA SOURCE STRATEGY - NGUỒN DỮ LIỆU CHO AI CHATBOX

> **Vấn đề:** Chatbox lấy data từ đâu? Khai báo manual hay AI tự động query database?
> **Giải pháp:** Hybrid approach - Kết hợp Static KB + Dynamic Querying (RAG)

---

## 🎯 TÓM TẮT 3 PHƯƠNG ÁN

### Option 1: Static Knowledge Base Only ❌ (Không đủ)

```
┌─────────────────────┐
│   User Question     │
│  "Có bao nhiêu      │
│   ứng viên?"        │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│  Static FAQs        │
│  - "Cách thêm UV?"  │
│  - "Gửi email?"     │
└──────────┬──────────┘
           │
           ▼
    ❌ KHÔNG TÌM THẤY
    (FAQs không có số liệu thực tế)
```

**Ưu điểm:**
- ✅ Đơn giản, dễ implement
- ✅ An toàn (không query DB trực tiếp)
- ✅ Response nhanh

**Nhược điểm:**
- ❌ Không trả lời được câu hỏi về data thực tế
- ❌ Phải maintain FAQs thủ công
- ❌ Không realtime
- ❌ User phải tự vào dashboard xem data

### Option 2: Dynamic Database Query Only ⚠️ (Rủi ro cao)

```
┌─────────────────────┐
│   User Question     │
│  "Có bao nhiêu      │
│   ứng viên?"        │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│   AI Analyzes       │
│   Query Intent      │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│  Auto-Generate SQL  │
│  SELECT COUNT(*)    │
│  FROM candidates    │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│  Execute Query      │
│  Result: 1,234      │
└──────────┬──────────┘
           │
           ▼
    ✅ "Có 1,234 ứng viên"
```

**Ưu điểm:**
- ✅ Realtime data
- ✅ Không cần maintain FAQs
- ✅ Trả lời mọi câu hỏi về data

**Nhược điểm:**
- ❌ RỦI RO BẢO MẬT cao (SQL injection, data leakage)
- ❌ Phức tạp implement (cần AI function calling)
- ❌ Chi phí AI cao (nhiều API calls)
- ❌ Có thể query sai dữ liệu

### Option 3: HYBRID APPROACH ✅ (RECOMMENDED)

```
┌─────────────────────────────────────────────────┐
│            User Question                        │
│         "Có bao nhiêu ứng viên?"                │
└────────────────────┬────────────────────────────┘
                     │
                     ▼
         ┌───────────────────────┐
         │  Question Classifier   │
         │  (AI phân loại)        │
         └───────────┬────────────┘
                     │
        ┌────────────┴────────────┐
        │                         │
        ▼                         ▼
┌──────────────┐         ┌──────────────────┐
│ General Q    │         │ Data-Specific Q  │
│ (How-to,     │         │ (Stats, Reports) │
│  FAQs)       │         │                  │
└──────┬───────┘         └────────┬─────────┘
       │                          │
       ▼                          ▼
┌──────────────┐         ┌──────────────────┐
│ Static KB    │         │ Predefined       │
│ Search       │         │ Safe Functions   │
└──────┬───────┘         └────────┬─────────┘
       │                          │
       │                          ▼
       │                 ┌──────────────────┐
       │                 │ Execute Function │
       │                 │ - getCandidates  │
       │                 │ - getEmailStats  │
       │                 │ - getInterviews  │
       │                 └────────┬─────────┘
       │                          │
       └──────────┬───────────────┘
                  ▼
          ┌──────────────┐
          │ AI Response  │
          │ Generation   │
          └──────┬───────┘
                 │
                 ▼
         ✅ Answer to User
```

**Ưu điểm:**
- ✅ Best of both worlds
- ✅ An toàn (whitelist functions)
- ✅ Realtime data khi cần
- ✅ FAQs cho general questions
- ✅ Scalable

**Nhược điểm:**
- ⚠️ Phức tạp hơn một chút
- ⚠️ Cần define functions trước

---

## 🏗️ KIẾN TRÚC HYBRID APPROACH

### 1. Question Classification Flow

```typescript
User Question
    ↓
┌─────────────────────────────────┐
│ Question Classifier             │
│                                 │
│ Types:                          │
│ - GENERAL: How-to, FAQs        │
│ - DATA_QUERY: Stats, counts    │
│ - ACTION: Create, update       │
│ - HELP: Navigation, support    │
└────────────┬────────────────────┘
             │
    ┌────────┴────────┐
    │                 │
    ▼                 ▼
STATIC KB       DYNAMIC QUERY
(FAQs)          (Safe Functions)
```

### 2. Safe Function Whitelist

```typescript
// Predefined safe functions AI có thể call
const SAFE_FUNCTIONS = {
  // Candidate queries
  'getCandidateCount': () => SELECT COUNT(*) FROM candidates,
  'getCandidatesByStatus': (status) => SELECT * FROM candidates WHERE status = $1,
  'getRecentCandidates': (limit) => SELECT * FROM candidates ORDER BY created_at DESC LIMIT $1,

  // Email queries
  'getEmailStats': () => SELECT status, COUNT(*) FROM email_logs GROUP BY status,
  'getRecentEmails': (limit) => SELECT * FROM email_logs ORDER BY sent_at DESC LIMIT $1,

  // Interview queries
  'getUpcomingInterviews': () => SELECT * FROM interview_schedules WHERE date >= NOW(),
  'getInterviewCount': () => SELECT COUNT(*) FROM interview_schedules,

  // Dashboard stats
  'getDashboardStats': () => {...}, // Tổng hợp stats
}
```

### 3. Data Access Layer Architecture

```
┌──────────────────────────────────────────────────┐
│              CHATBOT AI LAYER                     │
│  - Phân loại câu hỏi                             │
│  - Xác định function cần gọi                     │
│  - Generate response từ data                     │
└─────────────────┬────────────────────────────────┘
                  │
                  ▼
┌──────────────────────────────────────────────────┐
│        SAFE FUNCTION REGISTRY                     │
│  - Whitelist các functions được phép             │
│  - Validate parameters                           │
│  - Rate limiting                                 │
└─────────────────┬────────────────────────────────┘
                  │
                  ▼
┌──────────────────────────────────────────────────┐
│         DATA SERVICE LAYER                        │
│  - dashboardStatsService                         │
│  - candidateService                              │
│  - emailLogsService                              │
└─────────────────┬────────────────────────────────┘
                  │
                  ▼
┌──────────────────────────────────────────────────┐
│            SUPABASE + RLS                         │
│  - Row Level Security đảm bảo permissions        │
│  - User chỉ thấy data họ được phép               │
└──────────────────────────────────────────────────┘
```

---

## 💻 IMPLEMENTATION CODE

### File: `src/services/chatbotDataService.ts`

```typescript
import { supabase } from '@/integrations/supabase/client';

/**
 * Safe data access functions cho chatbot
 * Tất cả functions này đã được validate và có RLS protection
 */

export interface DataQueryResult {
  success: boolean;
  data: any;
  error?: string;
}

export class ChatbotDataService {
  private static instance: ChatbotDataService;

  private constructor() {}

  static getInstance(): ChatbotDataService {
    if (!ChatbotDataService.instance) {
      ChatbotDataService.instance = new ChatbotDataService();
    }
    return ChatbotDataService.instance;
  }

  /**
   * CANDIDATE QUERIES
   */

  async getCandidateCount(filters?: { status?: string }): Promise<DataQueryResult> {
    try {
      let query = supabase.from('candidates').select('*', { count: 'exact', head: true });

      if (filters?.status) {
        query = query.eq('status', filters.status);
      }

      const { count, error } = await query;

      if (error) throw error;

      return {
        success: true,
        data: {
          count,
          filters: filters || {},
        },
      };
    } catch (error) {
      return {
        success: false,
        data: null,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  async getCandidatesByStatus(status: string, limit = 10): Promise<DataQueryResult> {
    try {
      const { data, error } = await supabase
        .from('candidates')
        .select('id, full_name, email, phone, status, created_at')
        .eq('status', status.toUpperCase())
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) throw error;

      return {
        success: true,
        data: {
          candidates: data,
          count: data?.length || 0,
          status,
        },
      };
    } catch (error) {
      return {
        success: false,
        data: null,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  async getRecentCandidates(limit = 5): Promise<DataQueryResult> {
    try {
      const { data, error } = await supabase
        .from('candidates')
        .select('id, full_name, email, status, created_at')
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) throw error;

      return {
        success: true,
        data: {
          candidates: data,
          count: data?.length || 0,
        },
      };
    } catch (error) {
      return {
        success: false,
        data: null,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * EMAIL QUERIES
   */

  async getEmailStats(): Promise<DataQueryResult> {
    try {
      const { data, error } = await supabase
        .from('email_logs')
        .select('status')
        .order('sent_at', { ascending: false })
        .limit(1000); // Last 1000 emails

      if (error) throw error;

      // Count by status
      const stats = data?.reduce((acc: any, log: any) => {
        const status = log.status || 'unknown';
        acc[status] = (acc[status] || 0) + 1;
        return acc;
      }, {});

      return {
        success: true,
        data: {
          stats,
          total: data?.length || 0,
        },
      };
    } catch (error) {
      return {
        success: false,
        data: null,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  async getRecentEmails(limit = 5): Promise<DataQueryResult> {
    try {
      const { data, error } = await supabase
        .from('email_logs')
        .select('id, recipient_email, subject, status, sent_at')
        .order('sent_at', { ascending: false })
        .limit(limit);

      if (error) throw error;

      return {
        success: true,
        data: {
          emails: data,
          count: data?.length || 0,
        },
      };
    } catch (error) {
      return {
        success: false,
        data: null,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * INTERVIEW QUERIES
   */

  async getUpcomingInterviews(limit = 10): Promise<DataQueryResult> {
    try {
      const { data, error } = await supabase
        .from('interview_schedules')
        .select(`
          id,
          interview_date,
          location,
          status,
          candidates (full_name, email)
        `)
        .gte('interview_date', new Date().toISOString())
        .order('interview_date', { ascending: true })
        .limit(limit);

      if (error) throw error;

      return {
        success: true,
        data: {
          interviews: data,
          count: data?.length || 0,
        },
      };
    } catch (error) {
      return {
        success: false,
        data: null,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  async getInterviewCount(filters?: { status?: string }): Promise<DataQueryResult> {
    try {
      let query = supabase
        .from('interview_schedules')
        .select('*', { count: 'exact', head: true });

      if (filters?.status) {
        query = query.eq('status', filters.status);
      }

      const { count, error } = await query;

      if (error) throw error;

      return {
        success: true,
        data: {
          count,
          filters: filters || {},
        },
      };
    } catch (error) {
      return {
        success: false,
        data: null,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * DASHBOARD STATS
   */

  async getDashboardStats(): Promise<DataQueryResult> {
    try {
      // Parallel queries
      const [candidatesCount, emailsCount, interviewsCount] = await Promise.all([
        this.getCandidateCount(),
        this.getEmailStats(),
        this.getInterviewCount(),
      ]);

      return {
        success: true,
        data: {
          candidates: candidatesCount.data,
          emails: emailsCount.data,
          interviews: interviewsCount.data,
          timestamp: new Date().toISOString(),
        },
      };
    } catch (error) {
      return {
        success: false,
        data: null,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * FUNCTION REGISTRY
   * Whitelist các functions AI được phép call
   */

  async executeFunction(
    functionName: string,
    params?: Record<string, any>
  ): Promise<DataQueryResult> {
    console.log(`🔧 Executing safe function: ${functionName}`, params);

    switch (functionName) {
      // Candidates
      case 'getCandidateCount':
        return this.getCandidateCount(params);
      case 'getCandidatesByStatus':
        return this.getCandidatesByStatus(params?.status, params?.limit);
      case 'getRecentCandidates':
        return this.getRecentCandidates(params?.limit);

      // Emails
      case 'getEmailStats':
        return this.getEmailStats();
      case 'getRecentEmails':
        return this.getRecentEmails(params?.limit);

      // Interviews
      case 'getUpcomingInterviews':
        return this.getUpcomingInterviews(params?.limit);
      case 'getInterviewCount':
        return this.getInterviewCount(params);

      // Dashboard
      case 'getDashboardStats':
        return this.getDashboardStats();

      default:
        return {
          success: false,
          data: null,
          error: `Function "${functionName}" is not whitelisted`,
        };
    }
  }

  /**
   * Get available functions for AI
   */
  getAvailableFunctions(): Array<{
    name: string;
    description: string;
    parameters: Record<string, any>;
  }> {
    return [
      {
        name: 'getCandidateCount',
        description: 'Đếm số lượng ứng viên, có thể filter theo status',
        parameters: {
          status: 'optional - PENDING | INTERVIEW | ACCEPTED | REJECTED',
        },
      },
      {
        name: 'getCandidatesByStatus',
        description: 'Lấy danh sách ứng viên theo trạng thái',
        parameters: {
          status: 'required - PENDING | INTERVIEW | ACCEPTED | REJECTED',
          limit: 'optional - số lượng kết quả (default 10)',
        },
      },
      {
        name: 'getRecentCandidates',
        description: 'Lấy danh sách ứng viên mới nhất',
        parameters: {
          limit: 'optional - số lượng kết quả (default 5)',
        },
      },
      {
        name: 'getEmailStats',
        description: 'Thống kê email đã gửi (success, failed, pending)',
        parameters: {},
      },
      {
        name: 'getRecentEmails',
        description: 'Lấy danh sách email gần đây',
        parameters: {
          limit: 'optional - số lượng kết quả (default 5)',
        },
      },
      {
        name: 'getUpcomingInterviews',
        description: 'Lấy danh sách lịch phỏng vấn sắp tới',
        parameters: {
          limit: 'optional - số lượng kết quả (default 10)',
        },
      },
      {
        name: 'getInterviewCount',
        description: 'Đếm số lượng lịch phỏng vấn',
        parameters: {
          status: 'optional - scheduled | completed | cancelled',
        },
      },
      {
        name: 'getDashboardStats',
        description: 'Lấy tổng quan thống kê toàn bộ hệ thống',
        parameters: {},
      },
    ];
  }
}

export const chatbotDataService = ChatbotDataService.getInstance();
```

### File: `src/services/chatbotIntentClassifier.ts`

```typescript
/**
 * Classify user question để xác định cần dùng Static KB hay Dynamic Query
 */

export enum QuestionType {
  GENERAL = 'general', // How-to, FAQs
  DATA_QUERY = 'data_query', // Stats, counts, lists
  ACTION = 'action', // Create, update, delete
  HELP = 'help', // Navigation, support
}

export interface ClassificationResult {
  type: QuestionType;
  confidence: number;
  suggestedFunction?: string;
  parameters?: Record<string, any>;
}

export class ChatbotIntentClassifier {
  private static instance: ChatbotIntentClassifier;

  private constructor() {}

  static getInstance(): ChatbotIntentClassifier {
    if (!ChatbotIntentClassifier.instance) {
      ChatbotIntentClassifier.instance = new ChatbotIntentClassifier();
    }
    return ChatbotIntentClassifier.instance;
  }

  /**
   * Classify user question
   */
  classify(question: string): ClassificationResult {
    const lowerQ = question.toLowerCase().trim();

    // DATA_QUERY patterns
    if (this.isDataQuery(lowerQ)) {
      return this.classifyDataQuery(lowerQ);
    }

    // ACTION patterns
    if (this.isAction(lowerQ)) {
      return {
        type: QuestionType.ACTION,
        confidence: 0.8,
      };
    }

    // HELP patterns
    if (this.isHelp(lowerQ)) {
      return {
        type: QuestionType.HELP,
        confidence: 0.9,
      };
    }

    // Default: GENERAL (FAQs)
    return {
      type: QuestionType.GENERAL,
      confidence: 0.7,
    };
  }

  /**
   * Check if question is data query
   */
  private isDataQuery(question: string): boolean {
    const dataKeywords = [
      'bao nhiêu',
      'có bao',
      'số lượng',
      'count',
      'thống kê',
      'stats',
      'danh sách',
      'list',
      'hiển thị',
      'show',
      'xem',
      'view',
      'mới nhất',
      'recent',
      'gần đây',
    ];

    return dataKeywords.some(keyword => question.includes(keyword));
  }

  /**
   * Classify data query type and extract parameters
   */
  private classifyDataQuery(question: string): ClassificationResult {
    // Candidate queries
    if (question.includes('ứng viên') || question.includes('candidate')) {
      if (question.includes('bao nhiêu') || question.includes('số lượng')) {
        // Extract status if mentioned
        let status: string | undefined;
        if (question.includes('pending') || question.includes('chờ')) status = 'PENDING';
        if (question.includes('interview') || question.includes('phỏng vấn')) status = 'INTERVIEW';
        if (question.includes('accepted') || question.includes('nhận')) status = 'ACCEPTED';
        if (question.includes('rejected') || question.includes('từ chối')) status = 'REJECTED';

        return {
          type: QuestionType.DATA_QUERY,
          confidence: 0.9,
          suggestedFunction: 'getCandidateCount',
          parameters: status ? { status } : undefined,
        };
      }

      if (question.includes('danh sách') || question.includes('list')) {
        // Extract status
        let status = 'PENDING'; // default
        if (question.includes('interview') || question.includes('phỏng vấn')) status = 'INTERVIEW';
        if (question.includes('accepted') || question.includes('nhận')) status = 'ACCEPTED';
        if (question.includes('rejected') || question.includes('từ chối')) status = 'REJECTED';

        return {
          type: QuestionType.DATA_QUERY,
          confidence: 0.9,
          suggestedFunction: 'getCandidatesByStatus',
          parameters: { status },
        };
      }

      if (question.includes('mới nhất') || question.includes('recent')) {
        return {
          type: QuestionType.DATA_QUERY,
          confidence: 0.9,
          suggestedFunction: 'getRecentCandidates',
          parameters: { limit: 5 },
        };
      }
    }

    // Email queries
    if (question.includes('email')) {
      if (question.includes('thống kê') || question.includes('stats')) {
        return {
          type: QuestionType.DATA_QUERY,
          confidence: 0.9,
          suggestedFunction: 'getEmailStats',
        };
      }

      if (question.includes('gần đây') || question.includes('recent')) {
        return {
          type: QuestionType.DATA_QUERY,
          confidence: 0.9,
          suggestedFunction: 'getRecentEmails',
          parameters: { limit: 5 },
        };
      }
    }

    // Interview queries
    if (question.includes('phỏng vấn') || question.includes('interview')) {
      if (question.includes('sắp tới') || question.includes('upcoming')) {
        return {
          type: QuestionType.DATA_QUERY,
          confidence: 0.9,
          suggestedFunction: 'getUpcomingInterviews',
          parameters: { limit: 10 },
        };
      }

      if (question.includes('bao nhiêu') || question.includes('count')) {
        return {
          type: QuestionType.DATA_QUERY,
          confidence: 0.9,
          suggestedFunction: 'getInterviewCount',
        };
      }
    }

    // Dashboard stats
    if (
      question.includes('tổng quan') ||
      question.includes('dashboard') ||
      question.includes('overview')
    ) {
      return {
        type: QuestionType.DATA_QUERY,
        confidence: 0.9,
        suggestedFunction: 'getDashboardStats',
      };
    }

    // Default data query
    return {
      type: QuestionType.DATA_QUERY,
      confidence: 0.6,
    };
  }

  /**
   * Check if question is action request
   */
  private isAction(question: string): boolean {
    const actionKeywords = [
      'thêm',
      'tạo',
      'add',
      'create',
      'xóa',
      'delete',
      'sửa',
      'update',
      'edit',
      'gửi',
      'send',
    ];

    return actionKeywords.some(keyword => question.includes(keyword));
  }

  /**
   * Check if question is help request
   */
  private isHelp(question: string): boolean {
    const helpKeywords = [
      'giúp',
      'help',
      'hướng dẫn',
      'guide',
      'hỗ trợ',
      'support',
      'liên hệ',
      'contact',
    ];

    return helpKeywords.some(keyword => question.includes(keyword));
  }
}

export const intentClassifier = ChatbotIntentClassifier.getInstance();
```

### Update: `src/services/chatbotService.ts` (Enhanced với Dynamic Querying)

```typescript
// ... (keep existing imports)
import { chatbotDataService } from './chatbotDataService';
import { intentClassifier, QuestionType } from './chatbotIntentClassifier';

export class ChatbotService {
  // ... (keep existing methods)

  /**
   * ENHANCED: Generate AI response with dynamic data access
   */
  private async generateAIResponse(
    userMessage: string,
    context: string,
    history: ChatMessage[]
  ): Promise<{ content: string; provider: string; model: string }> {
    try {
      // 1. Classify question type
      const classification = intentClassifier.classify(userMessage);

      console.log('🧠 Question classified as:', classification);

      // 2. If DATA_QUERY, execute function to get realtime data
      let dataContext = '';
      if (
        classification.type === QuestionType.DATA_QUERY &&
        classification.suggestedFunction
      ) {
        const result = await chatbotDataService.executeFunction(
          classification.suggestedFunction,
          classification.parameters
        );

        if (result.success) {
          dataContext = `\n\n📊 REALTIME DATA:\n${JSON.stringify(result.data, null, 2)}`;
          console.log('✅ Got realtime data:', result.data);
        } else {
          console.warn('⚠️ Failed to get data:', result.error);
        }
      }

      // 3. Build enhanced system prompt
      const systemPrompt = `Bạn là trợ lý AI của hệ thống Email Automator - HR Candidate Management.

Nhiệm vụ:
- Trả lời câu hỏi của người dùng về hệ thống
- Hướng dẫn sử dụng các tính năng
- Cung cấp thông tin realtime từ database
- Giải thích workflow và quy trình
- Hỗ trợ troubleshooting

Nguyên tắc:
- Trả lời ngắn gọn, súc tích (2-3 đoạn văn)
- Sử dụng tiếng Việt
- Có thể dùng markdown để format (bold, list, code)
- Khi có REALTIME DATA, ưu tiên dùng data đó thay vì thông tin chung
- Nếu không biết, hãy thừa nhận và suggest liên hệ admin

${context}
${dataContext}

Available functions bạn có thể suggest user:
${chatbotDataService.getAvailableFunctions().map(f => `- ${f.name}: ${f.description}`).join('\n')}`;

      // 4. Build conversation history
      const conversationHistory = history.slice(-5).map((msg) => ({
        role: msg.role,
        content: msg.content,
      }));

      // 5. Call AI
      const request: AIRequest = {
        prompt: userMessage,
        systemPrompt,
        options: {
          temperature: 0.7,
          maxTokens: 1500, // Increased for data responses
        },
        conversationHistory,
      };

      const response = await universalAI.generateContent(request, 'gemini-2.0-flash');

      if (response.success && response.content) {
        return {
          content: response.content,
          provider: response.provider || 'unknown',
          model: response.model || 'unknown',
        };
      } else {
        return {
          content: 'Xin lỗi, tôi không thể xử lý yêu cầu của bạn lúc này. Vui lòng thử lại sau.',
          provider: 'fallback',
          model: 'none',
        };
      }
    } catch (error) {
      console.error('Failed to generate AI response:', error);
      return {
        content: 'Đã xảy ra lỗi khi xử lý yêu cầu. Vui lòng thử lại sau.',
        provider: 'error',
        model: 'none',
      };
    }
  }
}
```

---

## 🔒 SECURITY CONSIDERATIONS

### 1. Function Whitelisting

```typescript
✅ CHỈ những functions được define trong chatbotDataService
❌ KHÔNG BAO GIỜ cho AI tự generate SQL
✅ Validate tất cả parameters
✅ Rate limiting per user
```

### 2. Row Level Security (RLS)

```sql
-- Tất cả queries đều qua RLS policies hiện có
-- User CHỈ thấy data họ được phép access

-- Example: candidates table
CREATE POLICY "Users can view candidates based on permissions"
    ON candidates FOR SELECT
    USING (
        -- Check user permissions
        EXISTS (
            SELECT 1 FROM user_permissions
            WHERE user_id = auth.uid()
            AND resource = 'candidates'
            AND action = 'read'
        )
    );
```

### 3. Data Sanitization

```typescript
// Luôn sanitize output trước khi return
function sanitizeData(data: any): any {
  // Remove sensitive fields
  const sensitiveFields = ['password', 'api_key', 'secret'];

  if (Array.isArray(data)) {
    return data.map(item => omit(item, sensitiveFields));
  }

  return omit(data, sensitiveFields);
}
```

### 4. Audit Logging

```sql
-- Log mọi data access từ chatbot
INSERT INTO chat_analytics (
  conversation_id,
  event_type,
  metadata
) VALUES (
  $1,
  'data_access',
  jsonb_build_object(
    'function', 'getCandidateCount',
    'user_id', auth.uid(),
    'timestamp', NOW()
  )
);
```

---

## 📊 EXAMPLE CONVERSATIONS

### Example 1: Data Query

```
User: "Có bao nhiêu ứng viên đang chờ phỏng vấn?"

AI Process:
1. Classify → DATA_QUERY
2. Function → getCandidateCount({ status: 'INTERVIEW' })
3. Execute → SELECT COUNT(*) FROM candidates WHERE status = 'INTERVIEW'
4. Result → { count: 23 }
5. Response → "Hiện có 23 ứng viên đang chờ phỏng vấn."
```

### Example 2: Mixed Query

```
User: "Cho tôi xem 5 ứng viên mới nhất và cách gửi email cho họ"

AI Process:
1. Classify → DATA_QUERY + GENERAL
2. Function → getRecentCandidates({ limit: 5 })
3. Execute → SELECT * FROM candidates ORDER BY created_at DESC LIMIT 5
4. Result → [{ name: "Nguyen Van A", ... }, ...]
5. Static KB → "Cách gửi email tự động..."
6. Response →
   "📋 5 ứng viên mới nhất:
   1. Nguyen Van A - nguyenvana@email.com
   2. ...

   📧 Để gửi email cho họ:
   - Vào hồ sơ ứng viên
   - Click 'Gửi email'
   - ..."
```

### Example 3: Dashboard Overview

```
User: "Tổng quan hệ thống hiện tại?"

AI Process:
1. Classify → DATA_QUERY
2. Function → getDashboardStats()
3. Execute → Multiple parallel queries
4. Result → { candidates: {...}, emails: {...}, interviews: {...} }
5. Response →
   "📊 Tổng quan hệ thống:

   👥 Ứng viên: 1,234 total
   - Pending: 345
   - Interview: 123
   - Accepted: 456
   - Rejected: 310

   📧 Email: 5,678 sent
   - Success: 5,123
   - Failed: 234
   - Pending: 321

   📅 Phỏng vấn: 45 scheduled
   - Upcoming: 23
   - Completed: 22"
```

---

## 🎯 SUMMARY

### Phương Án Recommended: HYBRID

```typescript
┌─────────────────────────────────────────┐
│         USER QUESTION                    │
└────────────────┬────────────────────────┘
                 │
                 ▼
        ┌────────────────┐
        │   Classify     │
        │   Question     │
        └────────┬───────┘
                 │
    ┌────────────┴────────────┐
    │                         │
    ▼                         ▼
┌─────────────┐      ┌─────────────────┐
│  STATIC KB  │      │ DYNAMIC QUERY   │
│  (FAQs)     │      │ (Safe Functions)│
└─────────────┘      └─────────────────┘
    │                         │
    │                         ▼
    │                ┌─────────────────┐
    │                │ Execute with    │
    │                │ RLS Protection  │
    │                └─────────────────┘
    │                         │
    └──────────┬──────────────┘
               ▼
       ┌──────────────┐
       │ AI Response  │
       └──────────────┘
```

### Implementation Files

```
✅ chatbotDataService.ts - Safe functions
✅ chatbotIntentClassifier.ts - Question classification
✅ chatbotService.ts (enhanced) - Integrated flow
```

### Security

```
✅ Function whitelist only
✅ RLS policies enforced
✅ Parameter validation
✅ Audit logging
✅ No direct SQL generation
```

---

**Câu hỏi của bạn đã được trả lời đầy đủ!** 🎯

Bạn có muốn tôi implement luôn code này không? 🚀
