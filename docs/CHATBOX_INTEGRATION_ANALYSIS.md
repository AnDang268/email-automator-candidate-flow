# 🤖 PHÂN TÍCH TÍCH HỢP CHATBOX - BA SENIOR REPORT

> **Dự án:** Email Automator Candidate Flow
> **Tính năng:** Tích hợp AI Chatbox hỗ trợ người dùng
> **Phân tích bởi:** Claude AI - BA Senior
> **Ngày:** 2025-12-13
> **Trạng thái:** Ready for Development

---

## 📋 MỤC LỤC

1. [Executive Summary](#executive-summary)
2. [Phân Tích Hiện Trạng](#phân-tích-hiện-trạng)
3. [Kiến Trúc Đề Xuất](#kiến-trúc-đề-xuất)
4. [Chi Tiết Implementation](#chi-tiết-implementation)
5. [Database Schema](#database-schema)
6. [API Endpoints](#api-endpoints)
7. [Testing Strategy](#testing-strategy)
8. [Deployment Plan](#deployment-plan)

---

## 🎯 EXECUTIVE SUMMARY

### Mục Tiêu
Tích hợp AI Chatbox vào hệ thống HR Candidate Management để:
- Hỗ trợ người dùng 24/7 về các thắc mắc liên quan đến hệ thống
- Tự động trả lời FAQ về ứng viên, email, lịch phỏng vấn
- Tích hợp với AI providers miễn phí (Google Gemini, Grok)
- Nâng cao UX/UI với giao diện chatbox hiện đại

### Phương Án Đề Xuất
**✅ PHƯƠNG ÁN 1: CUSTOM AI CHATBOX** (Recommended)

**Lý do lựa chọn:**
- ✅ Tận dụng 100% infrastructure AI providers hiện có
- ✅ Full control về UI/UX theo Vercel Design Standards
- ✅ Sử dụng FREE AI (Google Gemini 2.0 Flash)
- ✅ Tích hợp sâu với business logic (candidates, emails, interviews)
- ✅ Lưu trữ conversation history trong Supabase
- ✅ Tương thích với kiến trúc hiện tại

---

## 🔍 PHÂN TÍCH HIỆN TRẠNG

### 1. Tech Stack Hiện Tại

#### Frontend
```typescript
- React 18 + TypeScript
- Vite (Build tool)
- Radix UI (shadcn-ui components)
- Tailwind CSS
- React Query (@tanstack/react-query)
- React Router v6
```

#### Backend
```typescript
- Supabase (PostgreSQL + Auth + Storage + Edge Functions)
- Express.js (Email Server)
- Nodemailer (SMTP)
```

#### AI Infrastructure
```typescript
- UniversalAIManager (Multi-provider support)
- Providers: Google Gemini, OpenAI GPT, Anthropic Claude
- Auto-fallback chain
- Config-based provider management
```

#### UI Components Available
```typescript
- Dialog, Popover, Sheet (Radix UI)
- Button, Card, Avatar, Badge
- ScrollArea, Separator
- Toast notifications (Sonner)
- Form components (react-hook-form)
```

### 2. Kiến Trúc Hiện Tại

```
┌─────────────────────────────────────────────────────────┐
│                    FRONTEND (React)                      │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │   Routes     │  │  Components  │  │    Hooks     │  │
│  │              │  │              │  │              │  │
│  │ - Protected  │  │ - Lazy Load  │  │ - useAuth    │  │
│  │ - Public     │  │ - Radix UI   │  │ - useQuery   │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  │
│                                                          │
│  ┌──────────────────────────────────────────────────┐  │
│  │           Services Layer                          │  │
│  │  - AI Services (100+ services)                   │  │
│  │  - Email Services                                │  │
│  │  - Calendar Services                             │  │
│  └──────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
                          ↕
┌─────────────────────────────────────────────────────────┐
│                 BACKEND (Supabase)                       │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │  PostgreSQL  │  │     Auth     │  │   Storage    │  │
│  │              │  │              │  │              │  │
│  │ - RLS        │  │ - JWT        │  │ - Files      │  │
│  │ - Triggers   │  │ - Sessions   │  │ - Images     │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  │
└─────────────────────────────────────────────────────────┘
                          ↕
┌─────────────────────────────────────────────────────────┐
│              AI PROVIDERS (External)                     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │Google Gemini │  │  OpenAI GPT  │  │Anthropic Claude│
│  │   (FREE)     │  │   (Paid)     │  │   (Paid)     │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  │
└─────────────────────────────────────────────────────────┘
```

### 3. AI Provider Infrastructure

**File:** `src/services/ai/UniversalAIManager.ts`

```typescript
✅ Đã có sẵn:
- Multi-provider support (Gemini, OpenAI, Claude)
- Auto-fallback chain khi provider fail
- Config-based management (ai_providers_list)
- Validation & error handling
- Priority-based provider selection

📊 Current Providers:
1. Google Gemini 2.0 Flash (FREE) - Priority: 95
2. GPT-4o (Paid) - Priority: 90
3. Claude 3.5 Sonnet (Paid) - Priority: 85
```

### 4. Patterns Đã Sử dụng

```typescript
✅ Service Layer Pattern
✅ Custom Hooks (useAuth, usePermissions, useAIProvider)
✅ Context Providers (AuthProvider)
✅ Protected Routes
✅ Error Boundaries
✅ Lazy Loading
✅ React Query for data fetching
```

---

## 🏗️ KIẾN TRÚC ĐỀ XUẤT

### 1. Chatbox System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                  CHATBOX SYSTEM                              │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │              FRONTEND LAYER                           │  │
│  │                                                       │  │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  │  │
│  │  │  ChatWidget │  │ ChatContext │  │ useChatbot  │  │  │
│  │  │  (Popover)  │  │  Provider   │  │    Hook     │  │  │
│  │  └─────────────┘  └─────────────┘  └─────────────┘  │  │
│  │                                                       │  │
│  │  Components:                                          │  │
│  │  - ChatbotWidget.tsx (Main UI)                       │  │
│  │  - ChatMessage.tsx (Message bubble)                  │  │
│  │  - ChatInput.tsx (Input field)                       │  │
│  │  - ChatbotToggle.tsx (Float button)                  │  │
│  └──────────────────────────────────────────────────────┘  │
│                           ↕                                  │
│  ┌──────────────────────────────────────────────────────┐  │
│  │              SERVICE LAYER                            │  │
│  │                                                       │  │
│  │  ┌─────────────────────────────────────────────┐    │  │
│  │  │      chatbotService.ts                      │    │  │
│  │  │  - sendMessage()                            │    │  │
│  │  │  - getConversationHistory()                 │    │  │
│  │  │  - saveConversation()                       │    │  │
│  │  │  - generateAIResponse()                     │    │  │
│  │  └─────────────────────────────────────────────┘    │  │
│  │                                                       │  │
│  │  ┌─────────────────────────────────────────────┐    │  │
│  │  │      chatbotKnowledgeBase.ts                │    │  │
│  │  │  - FAQs về candidates                       │    │  │
│  │  │  - FAQs về email automation                 │    │  │
│  │  │  - FAQs về interview scheduling             │    │  │
│  │  │  - System documentation context             │    │  │
│  │  └─────────────────────────────────────────────┘    │  │
│  └──────────────────────────────────────────────────────┘  │
│                           ↕                                  │
│  ┌──────────────────────────────────────────────────────┐  │
│  │        AI INTEGRATION LAYER                           │  │
│  │                                                       │  │
│  │  ┌─────────────────────────────────────────────┐    │  │
│  │  │    UniversalAIManager (Existing)            │    │  │
│  │  │  ↓                                           │    │  │
│  │  │  Google Gemini 2.0 Flash (Primary)          │    │  │
│  │  │  ↓ Fallback                                  │    │  │
│  │  │  Grok (Optional - if configured)            │    │  │
│  │  └─────────────────────────────────────────────┘    │  │
│  └──────────────────────────────────────────────────────┘  │
│                           ↕                                  │
│  ┌──────────────────────────────────────────────────────┐  │
│  │              DATABASE LAYER                           │  │
│  │                                                       │  │
│  │  Tables:                                              │  │
│  │  - chat_conversations (lưu sessions)                 │  │
│  │  - chat_messages (lưu messages)                      │  │
│  │  - chat_knowledge_base (FAQs, docs)                  │  │
│  │  - chat_analytics (usage stats)                      │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

### 2. Component Hierarchy

```
App.tsx
└── ChatbotProvider (Context)
    ├── AppLayout
    │   └── OperaStyleSidebar
    │   └── Main Content
    │       └── Pages...
    └── ChatbotWidget (Global Widget)
        ├── ChatbotToggle (Float button bottom-right)
        └── ChatPopover (Dialog/Popover)
            ├── ChatHeader
            │   ├── Title
            │   ├── Status indicator
            │   └── Close button
            ├── ChatMessages (ScrollArea)
            │   ├── WelcomeMessage
            │   └── ChatMessage[] (list)
            │       ├── UserMessage
            │       └── BotMessage
            │           ├── Avatar
            │           ├── Content (Markdown support)
            │           ├── Timestamp
            │           └── Actions (Copy, Retry)
            ├── QuickActions (Suggestions)
            │   └── Button[] (FAQ shortcuts)
            └── ChatInput
                ├── Textarea (auto-resize)
                ├── Send button
                └── Typing indicator
```

### 3. Data Flow

```
User Input
    ↓
ChatInput Component
    ↓
useChatbot Hook
    ↓
chatbotService.sendMessage()
    ↓
┌─────────────────────────────────────────┐
│ 1. Save user message to DB              │
│ 2. Build context from knowledge base    │
│ 3. Call UniversalAIManager              │
│    - Try Google Gemini first (FREE)     │
│    - Fallback to other providers        │
│ 4. Parse AI response                    │
│ 5. Save bot response to DB              │
│ 6. Update UI state                      │
└─────────────────────────────────────────┘
    ↓
Update ChatMessages Component
    ↓
Display Response to User
```

---

## 💻 CHI TIẾT IMPLEMENTATION

### PHASE 1: DATABASE SETUP (Backend)

#### Migration File: `20251213000000_create_chatbot_system.sql`

```sql
-- ============================================
-- CHATBOT SYSTEM TABLES
-- ============================================

-- 1. Chat Conversations Table
CREATE TABLE IF NOT EXISTS chat_conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    session_id VARCHAR(255) NOT NULL, -- For anonymous users
    title VARCHAR(255),
    metadata JSONB DEFAULT '{}'::jsonb, -- Device info, context
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    is_active BOOLEAN DEFAULT true
);

-- Index for fast lookups
CREATE INDEX idx_chat_conversations_user_id ON chat_conversations(user_id);
CREATE INDEX idx_chat_conversations_session_id ON chat_conversations(session_id);
CREATE INDEX idx_chat_conversations_active ON chat_conversations(is_active);

-- 2. Chat Messages Table
CREATE TABLE IF NOT EXISTS chat_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID REFERENCES chat_conversations(id) ON DELETE CASCADE,
    role VARCHAR(20) NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
    content TEXT NOT NULL,
    metadata JSONB DEFAULT '{}'::jsonb, -- Provider used, model, tokens
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    is_deleted BOOLEAN DEFAULT false
);

-- Index for conversation lookup
CREATE INDEX idx_chat_messages_conversation ON chat_messages(conversation_id, created_at);
CREATE INDEX idx_chat_messages_role ON chat_messages(role);

-- 3. Chat Knowledge Base Table (FAQs, Documentation)
CREATE TABLE IF NOT EXISTS chat_knowledge_base (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category VARCHAR(100) NOT NULL, -- 'faq', 'candidate', 'email', 'interview'
    question TEXT NOT NULL,
    answer TEXT NOT NULL,
    keywords TEXT[], -- For better matching
    context_data JSONB DEFAULT '{}'::jsonb,
    priority INTEGER DEFAULT 0, -- Higher priority = shown first
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Full text search index
CREATE INDEX idx_kb_question_search ON chat_knowledge_base USING GIN (to_tsvector('english', question));
CREATE INDEX idx_kb_category ON chat_knowledge_base(category);
CREATE INDEX idx_kb_active ON chat_knowledge_base(is_active);

-- 4. Chat Analytics Table
CREATE TABLE IF NOT EXISTS chat_analytics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID REFERENCES chat_conversations(id) ON DELETE CASCADE,
    event_type VARCHAR(50) NOT NULL, -- 'message_sent', 'helpful', 'not_helpful'
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_chat_analytics_conversation ON chat_analytics(conversation_id);
CREATE INDEX idx_chat_analytics_event ON chat_analytics(event_type, created_at);

-- ============================================
-- RLS POLICIES
-- ============================================

-- Enable RLS
ALTER TABLE chat_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_knowledge_base ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_analytics ENABLE ROW LEVEL SECURITY;

-- Conversations: Users can only see their own
CREATE POLICY "Users can view own conversations"
    ON chat_conversations FOR SELECT
    USING (
        auth.uid() = user_id
        OR session_id = current_setting('request.headers')::json->>'x-session-id'
    );

CREATE POLICY "Users can create own conversations"
    ON chat_conversations FOR INSERT
    WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

CREATE POLICY "Users can update own conversations"
    ON chat_conversations FOR UPDATE
    USING (auth.uid() = user_id);

-- Messages: Users can see messages in their conversations
CREATE POLICY "Users can view messages in own conversations"
    ON chat_messages FOR SELECT
    USING (
        conversation_id IN (
            SELECT id FROM chat_conversations
            WHERE user_id = auth.uid()
               OR session_id = current_setting('request.headers')::json->>'x-session-id'
        )
    );

CREATE POLICY "Users can create messages in own conversations"
    ON chat_messages FOR INSERT
    WITH CHECK (
        conversation_id IN (
            SELECT id FROM chat_conversations
            WHERE user_id = auth.uid()
        )
    );

-- Knowledge Base: Public read access
CREATE POLICY "Anyone can view active knowledge base"
    ON chat_knowledge_base FOR SELECT
    USING (is_active = true);

-- Only admins can manage knowledge base
CREATE POLICY "Admins can manage knowledge base"
    ON chat_knowledge_base FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- Analytics: Users can view their own analytics
CREATE POLICY "Users can view own analytics"
    ON chat_analytics FOR SELECT
    USING (
        conversation_id IN (
            SELECT id FROM chat_conversations WHERE user_id = auth.uid()
        )
    );

CREATE POLICY "Anyone can insert analytics"
    ON chat_analytics FOR INSERT
    WITH CHECK (true);

-- ============================================
-- FUNCTIONS
-- ============================================

-- Function: Update conversation timestamp on new message
CREATE OR REPLACE FUNCTION update_conversation_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE chat_conversations
    SET updated_at = NOW()
    WHERE id = NEW.conversation_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_conversation_timestamp
    AFTER INSERT ON chat_messages
    FOR EACH ROW
    EXECUTE FUNCTION update_conversation_timestamp();

-- Function: Search knowledge base
CREATE OR REPLACE FUNCTION search_knowledge_base(
    search_query TEXT,
    search_category VARCHAR DEFAULT NULL,
    limit_count INTEGER DEFAULT 5
)
RETURNS TABLE (
    id UUID,
    category VARCHAR,
    question TEXT,
    answer TEXT,
    relevance REAL
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        kb.id,
        kb.category,
        kb.question,
        kb.answer,
        ts_rank(to_tsvector('english', kb.question), plainto_tsquery('english', search_query)) as relevance
    FROM chat_knowledge_base kb
    WHERE
        kb.is_active = true
        AND (search_category IS NULL OR kb.category = search_category)
        AND to_tsvector('english', kb.question) @@ plainto_tsquery('english', search_query)
    ORDER BY relevance DESC, kb.priority DESC
    LIMIT limit_count;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- SEED DATA: Default Knowledge Base
-- ============================================

INSERT INTO chat_knowledge_base (category, question, answer, keywords, priority) VALUES
-- System FAQs
('faq', 'Làm sao để thêm ứng viên mới?',
 'Để thêm ứng viên mới:\n1. Vào trang Dashboard\n2. Click nút "Thêm ứng viên"\n3. Điền thông tin cơ bản: Họ tên, Email, SĐT\n4. Upload CV (tùy chọn)\n5. Click "Lưu"\n\nHệ thống có hỗ trợ import hàng loạt từ Excel/CSV.',
 ARRAY['thêm', 'ứng viên', 'candidate', 'add'], 10),

('faq', 'Cách gửi email tự động cho ứng viên?',
 'Hệ thống hỗ trợ 2 cách gửi email:\n1. **Email thủ công**: Click vào ứng viên → Chọn "Gửi email"\n2. **Email tự động**: Khi bạn thay đổi trạng thái ứng viên (PENDING → INTERVIEW → ACCEPTED/REJECTED), email sẽ tự động được gửi theo template đã cấu hình.\n\nBạn có thể tùy chỉnh template tại: Email Config → Templates',
 ARRAY['email', 'gửi', 'automation', 'template'], 10),

('faq', 'Làm sao để schedule phỏng vấn?',
 'Để đặt lịch phỏng vấn:\n1. Vào hồ sơ ứng viên\n2. Click "Schedule Interview"\n3. Chọn ngày giờ, phòng họp\n4. Thêm interviewer\n5. Email thông báo sẽ tự động gửi đến ứng viên và interviewer\n\nHệ thống tích hợp với Google Calendar để tránh trùng lịch.',
 ARRAY['phỏng vấn', 'interview', 'schedule', 'lịch'], 9),

-- Candidate FAQs
('candidate', 'Các trạng thái của ứng viên là gì?',
 'Hệ thống có 4 trạng thái chính:\n- **PENDING**: Ứng viên mới, chưa xử lý\n- **INTERVIEW**: Đã mời phỏng vấn\n- **ACCEPTED**: Đã nhận việc\n- **REJECTED**: Đã từ chối\n\nMỗi lần thay đổi trạng thái sẽ tự động trigger email thông báo.',
 ARRAY['trạng thái', 'status', 'workflow'], 8),

-- Email FAQs
('email', 'Tại sao email không được gửi?',
 'Kiểm tra các nguyên nhân sau:\n1. **SMTP config**: Vào Email Config kiểm tra Gmail App Password\n2. **Email queue**: Xem Email Queue Monitor để check lỗi\n3. **Template**: Đảm bảo template email đã được active\n4. **Recipient email**: Kiểm tra email ứng viên có hợp lệ\n\nNếu vẫn lỗi, xem logs tại System Admin → Email Logs',
 ARRAY['email', 'lỗi', 'error', 'not sent'], 7);

COMMENT ON TABLE chat_conversations IS 'Stores chatbot conversation sessions';
COMMENT ON TABLE chat_messages IS 'Stores individual messages in conversations';
COMMENT ON TABLE chat_knowledge_base IS 'FAQ and documentation for chatbot context';
COMMENT ON TABLE chat_analytics IS 'Analytics and user feedback for chatbot';
```

### PHASE 2: SERVICES LAYER (Frontend)

#### File: `src/services/chatbotService.ts`

```typescript
import { supabase } from '@/integrations/supabase/client';
import { universalAI } from './ai/UniversalAIManager';
import type { AIRequest } from './ai/providers/BaseProvider';

export interface ChatMessage {
  id: string;
  conversationId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  metadata?: Record<string, any>;
  createdAt: string;
}

export interface ChatConversation {
  id: string;
  userId?: string;
  sessionId: string;
  title?: string;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
  isActive: boolean;
}

export class ChatbotService {
  private static instance: ChatbotService;

  private constructor() {}

  static getInstance(): ChatbotService {
    if (!ChatbotService.instance) {
      ChatbotService.instance = new ChatbotService();
    }
    return ChatbotService.instance;
  }

  /**
   * Get or create conversation for current user/session
   */
  async getOrCreateConversation(userId?: string): Promise<ChatConversation> {
    // Generate session ID for anonymous users
    const sessionId = this.getSessionId();

    try {
      // Try to find existing active conversation
      const { data: existing, error: findError } = await supabase
        .from('chat_conversations')
        .select('*')
        .eq('is_active', true)
        .eq(userId ? 'user_id' : 'session_id', userId || sessionId)
        .order('updated_at', { ascending: false })
        .limit(1)
        .single();

      if (existing && !findError) {
        return existing as ChatConversation;
      }

      // Create new conversation
      const { data: newConv, error: createError } = await supabase
        .from('chat_conversations')
        .insert({
          user_id: userId || null,
          session_id: sessionId,
          title: 'Hỗ trợ chung',
          metadata: {
            userAgent: navigator.userAgent,
            timestamp: new Date().toISOString(),
          },
        })
        .select()
        .single();

      if (createError) throw createError;

      return newConv as ChatConversation;
    } catch (error) {
      console.error('Failed to get/create conversation:', error);
      throw error;
    }
  }

  /**
   * Get conversation history
   */
  async getConversationHistory(conversationId: string): Promise<ChatMessage[]> {
    try {
      const { data, error } = await supabase
        .from('chat_messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .eq('is_deleted', false)
        .order('created_at', { ascending: true });

      if (error) throw error;

      return (data || []) as ChatMessage[];
    } catch (error) {
      console.error('Failed to get conversation history:', error);
      return [];
    }
  }

  /**
   * Send message and get AI response
   */
  async sendMessage(
    conversationId: string,
    userMessage: string
  ): Promise<{ userMsg: ChatMessage; botMsg: ChatMessage }> {
    try {
      // 1. Save user message
      const { data: userMsg, error: userError } = await supabase
        .from('chat_messages')
        .insert({
          conversation_id: conversationId,
          role: 'user',
          content: userMessage,
          metadata: { timestamp: new Date().toISOString() },
        })
        .select()
        .single();

      if (userError) throw userError;

      // 2. Build context from knowledge base
      const context = await this.buildContext(userMessage);

      // 3. Get conversation history for context
      const history = await this.getConversationHistory(conversationId);

      // 4. Generate AI response
      const aiResponse = await this.generateAIResponse(userMessage, context, history);

      // 5. Save bot response
      const { data: botMsg, error: botError } = await supabase
        .from('chat_messages')
        .insert({
          conversation_id: conversationId,
          role: 'assistant',
          content: aiResponse.content,
          metadata: {
            provider: aiResponse.provider,
            model: aiResponse.model,
            timestamp: new Date().toISOString(),
          },
        })
        .select()
        .single();

      if (botError) throw botError;

      return {
        userMsg: userMsg as ChatMessage,
        botMsg: botMsg as ChatMessage,
      };
    } catch (error) {
      console.error('Failed to send message:', error);
      throw error;
    }
  }

  /**
   * Build context from knowledge base
   */
  private async buildContext(userMessage: string): Promise<string> {
    try {
      // Search knowledge base for relevant FAQs
      const { data, error } = await supabase.rpc('search_knowledge_base', {
        search_query: userMessage,
        limit_count: 3,
      });

      if (error || !data || data.length === 0) {
        return 'Không tìm thấy thông tin liên quan trong knowledge base.';
      }

      // Format context
      const contextItems = data.map((item: any, idx: number) =>
        `${idx + 1}. **${item.question}**\n${item.answer}`
      );

      return `Thông tin tham khảo từ knowledge base:\n\n${contextItems.join('\n\n')}`;
    } catch (error) {
      console.error('Failed to build context:', error);
      return '';
    }
  }

  /**
   * Generate AI response using UniversalAIManager
   */
  private async generateAIResponse(
    userMessage: string,
    context: string,
    history: ChatMessage[]
  ): Promise<{ content: string; provider: string; model: string }> {
    try {
      // Build conversation history for AI
      const conversationHistory = history.slice(-5).map((msg) => ({
        role: msg.role,
        content: msg.content,
      }));

      // Build prompt
      const systemPrompt = `Bạn là trợ lý AI của hệ thống Email Automator - HR Candidate Management.

Nhiệm vụ:
- Trả lời câu hỏi của người dùng về hệ thống
- Hướng dẫn sử dụng các tính năng
- Giải thích workflow và quy trình
- Hỗ trợ troubleshooting

Nguyên tắc:
- Trả lời ngắn gọn, súc tích (2-3 đoạn văn)
- Sử dụng tiếng Việt
- Có thể dùng markdown để format (bold, list, code)
- Nếu không biết, hãy thừa nhận và suggest liên hệ admin

${context}`;

      const request: AIRequest = {
        prompt: userMessage,
        systemPrompt,
        options: {
          temperature: 0.7,
          maxTokens: 1000,
        },
        conversationHistory,
      };

      // Call AI with Gemini as primary (FREE)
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

  /**
   * Get or generate session ID
   */
  private getSessionId(): string {
    const STORAGE_KEY = 'chatbot_session_id';
    let sessionId = sessionStorage.getItem(STORAGE_KEY);

    if (!sessionId) {
      sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      sessionStorage.setItem(STORAGE_KEY, sessionId);
    }

    return sessionId;
  }

  /**
   * Track analytics event
   */
  async trackEvent(conversationId: string, eventType: string, metadata?: Record<string, any>) {
    try {
      await supabase.from('chat_analytics').insert({
        conversation_id: conversationId,
        event_type: eventType,
        metadata: metadata || {},
      });
    } catch (error) {
      console.error('Failed to track event:', error);
    }
  }
}

export const chatbotService = ChatbotService.getInstance();
```

#### File: `src/services/chatbotKnowledgeBase.ts`

```typescript
/**
 * Static knowledge base for quick responses (fallback nếu DB chậm)
 */

export interface KnowledgeItem {
  category: string;
  question: string;
  answer: string;
  keywords: string[];
}

export const staticKnowledgeBase: KnowledgeItem[] = [
  // Quick Commands
  {
    category: 'quick',
    question: 'Các tính năng chính',
    answer: `Hệ thống có các tính năng chính:

📋 **Quản lý ứng viên**
- Thêm/sửa/xóa ứng viên
- Import hàng loạt từ Excel/CSV
- Upload và parse CV tự động

📧 **Email automation**
- Template email tùy chỉnh
- Gửi email tự động theo workflow
- Theo dõi email logs

📅 **Lịch phỏng vấn**
- Schedule interviews
- Tích hợp Google Calendar
- Thông báo tự động

👥 **Quản lý người dùng**
- Phân quyền theo role
- Audit logs
- Permission management`,
    keywords: ['tính năng', 'features', 'có gì', 'làm được gì'],
  },

  {
    category: 'quick',
    question: 'Liên hệ hỗ trợ',
    answer: `Để được hỗ trợ trực tiếp:

📧 Email: support@company.com
📱 Hotline: 1900-xxxx
🕐 Giờ làm việc: 8:00 - 17:00 (T2-T6)

Hoặc liên hệ IT Admin qua Slack/Teams`,
    keywords: ['hỗ trợ', 'support', 'help', 'liên hệ', 'contact'],
  },

  // Troubleshooting
  {
    category: 'troubleshooting',
    question: 'Tôi quên mật khẩu',
    answer: `Để reset mật khẩu:

1. Click "Quên mật khẩu" ở trang login
2. Nhập email đăng ký
3. Check email để nhận link reset
4. Click vào link và tạo mật khẩu mới

Nếu không nhận được email, kiểm tra spam folder hoặc liên hệ admin.`,
    keywords: ['quên', 'mật khẩu', 'password', 'reset', 'forgot'],
  },
];

/**
 * Search static knowledge base
 */
export function searchStaticKB(query: string, limit = 3): KnowledgeItem[] {
  const lowerQuery = query.toLowerCase();

  return staticKnowledgeBase
    .filter(item =>
      item.keywords.some(kw => lowerQuery.includes(kw.toLowerCase())) ||
      item.question.toLowerCase().includes(lowerQuery) ||
      item.answer.toLowerCase().includes(lowerQuery)
    )
    .slice(0, limit);
}
```

### PHASE 3: REACT COMPONENTS

#### File: `src/contexts/ChatbotContext.tsx`

```typescript
import { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { chatbotService, ChatMessage, ChatConversation } from '@/services/chatbotService';

interface ChatbotContextType {
  isOpen: boolean;
  messages: ChatMessage[];
  conversation: ChatConversation | null;
  isLoading: boolean;
  error: string | null;

  openChat: () => void;
  closeChat: () => void;
  toggleChat: () => void;
  sendMessage: (message: string) => Promise<void>;
  clearError: () => void;
}

const ChatbotContext = createContext<ChatbotContextType | undefined>(undefined);

export function ChatbotProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [conversation, setConversation] = useState<ChatConversation | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openChat = useCallback(async () => {
    setIsOpen(true);

    // Load or create conversation
    if (!conversation) {
      try {
        const conv = await chatbotService.getOrCreateConversation(user?.id);
        setConversation(conv);

        // Load history
        const history = await chatbotService.getConversationHistory(conv.id);
        setMessages(history);

        // Add welcome message if empty
        if (history.length === 0) {
          setMessages([{
            id: 'welcome',
            conversationId: conv.id,
            role: 'assistant',
            content: '👋 Xin chào! Tôi là trợ lý AI. Tôi có thể giúp gì cho bạn?',
            createdAt: new Date().toISOString(),
          }]);
        }
      } catch (err) {
        setError('Không thể tải cuộc hội thoại. Vui lòng thử lại.');
        console.error(err);
      }
    }
  }, [conversation, user]);

  const closeChat = useCallback(() => {
    setIsOpen(false);
  }, []);

  const toggleChat = useCallback(() => {
    if (isOpen) {
      closeChat();
    } else {
      openChat();
    }
  }, [isOpen, openChat, closeChat]);

  const sendMessage = useCallback(async (message: string) => {
    if (!conversation || !message.trim()) return;

    setIsLoading(true);
    setError(null);

    try {
      const { userMsg, botMsg } = await chatbotService.sendMessage(
        conversation.id,
        message.trim()
      );

      setMessages(prev => [...prev, userMsg, botMsg]);

      // Track analytics
      await chatbotService.trackEvent(conversation.id, 'message_sent', {
        messageLength: message.length,
      });
    } catch (err) {
      setError('Không thể gửi tin nhắn. Vui lòng thử lại.');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, [conversation]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return (
    <ChatbotContext.Provider
      value={{
        isOpen,
        messages,
        conversation,
        isLoading,
        error,
        openChat,
        closeChat,
        toggleChat,
        sendMessage,
        clearError,
      }}
    >
      {children}
    </ChatbotContext.Provider>
  );
}

export function useChatbot() {
  const context = useContext(ChatbotContext);
  if (!context) {
    throw new Error('useChatbot must be used within ChatbotProvider');
  }
  return context;
}
```

#### File: `src/components/Chatbot/ChatbotWidget.tsx`

```typescript
import { useState, useRef, useEffect } from 'react';
import { useChatbot } from '@/contexts/ChatbotContext';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  MessageCircle,
  X,
  Send,
  Loader2,
  Bot,
  User,
  AlertCircle
} from 'lucide-react';
import { cn } from '@/lib/utils';
import ReactMarkdown from 'react-markdown';

export function ChatbotWidget() {
  const {
    isOpen,
    messages,
    isLoading,
    error,
    toggleChat,
    closeChat,
    sendMessage,
    clearError,
  } = useChatbot();

  const [input, setInput] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Auto scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const message = input.trim();
    setInput('');
    await sendMessage(message);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const quickActions = [
    'Làm sao thêm ứng viên?',
    'Cách gửi email tự động?',
    'Schedule phỏng vấn như thế nào?',
  ];

  return (
    <>
      {/* Float Toggle Button */}
      {!isOpen && (
        <Button
          onClick={toggleChat}
          size="lg"
          className="fixed bottom-6 right-6 h-14 w-14 rounded-full shadow-lg hover:shadow-xl transition-all z-50"
        >
          <MessageCircle className="h-6 w-6" />
        </Button>
      )}

      {/* Chat Window */}
      {isOpen && (
        <Card className="fixed bottom-6 right-6 w-[400px] h-[600px] shadow-2xl flex flex-col z-50 animate-in slide-in-from-bottom-5">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b">
            <div className="flex items-center gap-2">
              <Bot className="h-5 w-5 text-primary" />
              <div>
                <h3 className="font-semibold">Trợ lý AI</h3>
                <Badge variant="secondary" className="text-xs">
                  Online
                </Badge>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={closeChat}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          {/* Messages */}
          <ScrollArea className="flex-1 p-4" ref={scrollRef}>
            <div className="space-y-4">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={cn(
                    'flex gap-3',
                    msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'
                  )}
                >
                  <Avatar className="h-8 w-8">
                    <AvatarFallback>
                      {msg.role === 'user' ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
                    </AvatarFallback>
                  </Avatar>

                  <div
                    className={cn(
                      'rounded-lg px-4 py-2 max-w-[80%]',
                      msg.role === 'user'
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted'
                    )}
                  >
                    {msg.role === 'assistant' ? (
                      <ReactMarkdown className="prose prose-sm dark:prose-invert">
                        {msg.content}
                      </ReactMarkdown>
                    ) : (
                      <p className="text-sm">{msg.content}</p>
                    )}
                    <p className="text-xs opacity-70 mt-1">
                      {new Date(msg.createdAt).toLocaleTimeString('vi-VN', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                </div>
              ))}

              {isLoading && (
                <div className="flex gap-3">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback>
                      <Bot className="h-4 w-4" />
                    </AvatarFallback>
                  </Avatar>
                  <div className="bg-muted rounded-lg px-4 py-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                  </div>
                </div>
              )}
            </div>
          </ScrollArea>

          {/* Error Alert */}
          {error && (
            <div className="px-4 py-2 bg-destructive/10 border-t border-destructive/20">
              <div className="flex items-center gap-2 text-sm text-destructive">
                <AlertCircle className="h-4 w-4" />
                <p>{error}</p>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearError}
                >
                  <X className="h-3 w-3" />
                </Button>
              </div>
            </div>
          )}

          {/* Quick Actions */}
          {messages.length <= 1 && (
            <div className="px-4 py-2 border-t">
              <p className="text-xs text-muted-foreground mb-2">Câu hỏi gợi ý:</p>
              <div className="flex flex-wrap gap-2">
                {quickActions.map((action) => (
                  <Button
                    key={action}
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setInput(action);
                      inputRef.current?.focus();
                    }}
                    className="text-xs"
                  >
                    {action}
                  </Button>
                ))}
              </div>
            </div>
          )}

          <Separator />

          {/* Input */}
          <div className="p-4">
            <div className="flex gap-2">
              <Textarea
                ref={inputRef}
                placeholder="Nhập câu hỏi của bạn..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                className="min-h-[60px] max-h-[120px] resize-none"
                disabled={isLoading}
              />
              <Button
                onClick={handleSend}
                disabled={!input.trim() || isLoading}
                size="icon"
                className="h-[60px] w-[60px]"
              >
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Nhấn Enter để gửi, Shift + Enter để xuống dòng
            </p>
          </div>
        </Card>
      )}
    </>
  );
}
```

### PHASE 4: INTEGRATION

#### Update `src/App.tsx`

```typescript
// Add import
import { ChatbotProvider } from '@/contexts/ChatbotContext';
import { ChatbotWidget } from '@/components/Chatbot/ChatbotWidget';

// Wrap app with ChatbotProvider
<AuthProvider>
  <ChatbotProvider>  {/* ADD THIS */}
    <BrowserRouter>
      <Suspense fallback={<PageLoading message="Đang tải..." />}>
        <Routes>
          {/* ... existing routes */}
        </Routes>
      </Suspense>
    </BrowserRouter>
    <ChatbotWidget />  {/* ADD THIS */}
  </ChatbotProvider>  {/* ADD THIS */}
</AuthProvider>
```

---

## 📊 DATABASE SCHEMA

### Entity Relationship Diagram

```
┌─────────────────────────┐
│   chat_conversations    │
├─────────────────────────┤
│ id (PK)                 │
│ user_id (FK) nullable   │◄──────┐
│ session_id              │       │
│ title                   │       │ 1:N
│ metadata (JSONB)        │       │
│ created_at              │       │
│ updated_at              │       │
│ is_active               │       │
└─────────────────────────┘       │
          │                        │
          │ 1:N                    │
          ▼                        │
┌─────────────────────────┐       │
│     chat_messages       │       │
├─────────────────────────┤       │
│ id (PK)                 │       │
│ conversation_id (FK)    │───────┘
│ role (user/assistant)   │
│ content (TEXT)          │
│ metadata (JSONB)        │
│ created_at              │
│ is_deleted              │
└─────────────────────────┘

┌─────────────────────────┐
│  chat_knowledge_base    │
├─────────────────────────┤
│ id (PK)                 │
│ category                │
│ question (TEXT)         │
│ answer (TEXT)           │
│ keywords (TEXT[])       │
│ context_data (JSONB)    │
│ priority                │
│ is_active               │
│ created_at              │
│ updated_at              │
└─────────────────────────┘

┌─────────────────────────┐
│    chat_analytics       │
├─────────────────────────┤
│ id (PK)                 │
│ conversation_id (FK)    │
│ event_type              │
│ metadata (JSONB)        │
│ created_at              │
└─────────────────────────┘
```

---

## 🔌 API ENDPOINTS

### Supabase PostgREST APIs

```typescript
// 1. Get/Create Conversation
POST /rest/v1/chat_conversations
{
  "user_id": "uuid" | null,
  "session_id": "string",
  "title": "string"
}

// 2. Get Conversation History
GET /rest/v1/chat_messages?conversation_id=eq.{id}&order=created_at.asc

// 3. Send Message
POST /rest/v1/chat_messages
{
  "conversation_id": "uuid",
  "role": "user" | "assistant",
  "content": "string",
  "metadata": {}
}

// 4. Search Knowledge Base (RPC)
POST /rest/v1/rpc/search_knowledge_base
{
  "search_query": "string",
  "search_category": "string" | null,
  "limit_count": number
}

// 5. Track Analytics
POST /rest/v1/chat_analytics
{
  "conversation_id": "uuid",
  "event_type": "string",
  "metadata": {}
}
```

### AI Provider Integration

```typescript
// UniversalAIManager already supports:
const response = await universalAI.generateContent({
  prompt: userMessage,
  systemPrompt: contextualPrompt,
  options: {
    temperature: 0.7,
    maxTokens: 1000
  },
  conversationHistory: previousMessages
}, 'gemini-2.0-flash'); // Use free Gemini
```

---

## 🧪 TESTING STRATEGY

### Unit Tests

```typescript
// chatbotService.test.ts
describe('ChatbotService', () => {
  test('should create conversation for authenticated user', async () => {
    const conv = await chatbotService.getOrCreateConversation('user-123');
    expect(conv.userId).toBe('user-123');
  });

  test('should send message and get AI response', async () => {
    const result = await chatbotService.sendMessage('conv-id', 'Hello');
    expect(result.userMsg.role).toBe('user');
    expect(result.botMsg.role).toBe('assistant');
  });

  test('should build context from knowledge base', async () => {
    // Mock Supabase RPC
    const context = await chatbotService['buildContext']('thêm ứng viên');
    expect(context).toContain('knowledge base');
  });
});
```

### Integration Tests

```typescript
// Chatbot E2E flow
test('Full chatbot conversation flow', async () => {
  // 1. Open chatbot
  // 2. Send message
  // 3. Verify AI response
  // 4. Check DB persistence
  // 5. Verify analytics tracking
});
```

### Manual Testing Checklist

```
✅ Chatbot mở/đóng smoothly
✅ Messages hiển thị đúng (user vs bot)
✅ AI response trong < 5 giây
✅ Markdown rendering hoạt động
✅ Quick actions clickable
✅ Conversation history load đúng
✅ Anonymous user có thể chat
✅ Authenticated user có session riêng
✅ Error handling hiển thị rõ ràng
✅ Mobile responsive
```

---

## 🚀 DEPLOYMENT PLAN

### Step-by-Step Deployment

#### 1. Database Migration (5 phút)

```bash
# Run migration
npx supabase db push

# Verify tables created
npx supabase db diff
```

#### 2. Install Dependencies (2 phút)

```bash
npm install react-markdown
```

#### 3. Code Implementation (30-45 phút)

```bash
# Create files in order:
1. Migration SQL
2. chatbotService.ts
3. chatbotKnowledgeBase.ts
4. ChatbotContext.tsx
5. ChatbotWidget.tsx
6. Update App.tsx
```

#### 4. Configure AI Provider (5 phút)

```typescript
// Ensure Gemini API key configured in app_config
INSERT INTO ai_providers_list (...) VALUES (
  'gemini-2.0-flash',
  'Google Gemini 2.0 Flash',
  'google',
  'YOUR_GEMINI_API_KEY', -- FREE tier
  true,
  95
);
```

#### 5. Seed Knowledge Base (10 phút)

```sql
-- Run seed data from migration
-- Add custom FAQs for your business
```

#### 6. Testing (15 phút)

```bash
npm run dev
# Test all scenarios
```

#### 7. Production Deploy (5 phút)

```bash
npm run build
# Deploy to Vercel/your hosting
```

### Rollback Plan

```sql
-- If needed, rollback migration
DROP TABLE IF EXISTS chat_analytics;
DROP TABLE IF EXISTS chat_messages;
DROP TABLE IF EXISTS chat_knowledge_base;
DROP TABLE IF EXISTS chat_conversations;
```

---

## 📈 MONITORING & ANALYTICS

### Key Metrics to Track

```sql
-- 1. Total Conversations
SELECT COUNT(*) FROM chat_conversations;

-- 2. Messages per Day
SELECT
  DATE(created_at) as date,
  COUNT(*) as message_count
FROM chat_messages
GROUP BY DATE(created_at)
ORDER BY date DESC;

-- 3. Average Response Time
SELECT
  AVG(EXTRACT(EPOCH FROM (bot.created_at - user.created_at))) as avg_response_seconds
FROM chat_messages user
JOIN chat_messages bot ON bot.conversation_id = user.conversation_id
WHERE user.role = 'user' AND bot.role = 'assistant'
  AND bot.created_at > user.created_at;

-- 4. Most Asked Questions
SELECT
  content,
  COUNT(*) as frequency
FROM chat_messages
WHERE role = 'user'
GROUP BY content
ORDER BY frequency DESC
LIMIT 10;

-- 5. AI Provider Usage
SELECT
  metadata->>'provider' as provider,
  COUNT(*) as usage_count
FROM chat_messages
WHERE role = 'assistant'
GROUP BY metadata->>'provider';
```

---

## 🎨 UI/UX ENHANCEMENTS (Optional Future)

### Phase 2 Improvements

1. **Voice Input**: Thêm speech-to-text
2. **File Upload**: Cho phép user upload file trong chat
3. **Rich Media**: Hiển thị images, videos trong responses
4. **Typing Indicator**: Hiển thị "AI đang trả lời..."
5. **Conversation Management**: List previous conversations
6. **Export Chat**: Export conversation history
7. **Multi-language**: Support English/Vietnamese toggle
8. **Dark Mode**: Auto detect system theme

---

## 💰 COST ESTIMATION

### Free Tier Usage

```
✅ Google Gemini 2.0 Flash (FREE)
- 15 RPM (requests per minute)
- 1M TPM (tokens per minute)
- Unlimited free tier

✅ Supabase (FREE tier)
- 500MB database
- 1GB file storage
- 50K monthly active users

Total Monthly Cost: $0 (trong free tier limits)
```

### Scalability Plan

```
When hitting limits:
1. Upgrade Supabase to Pro ($25/month)
2. Add Grok as backup provider (if Gemini rate limited)
3. Consider caching common responses
4. Implement rate limiting per user
```

---

## ✅ IMPLEMENTATION CHECKLIST

### Backend (Database & Services)

- [ ] Run migration `20251213000000_create_chatbot_system.sql`
- [ ] Verify tables created successfully
- [ ] Seed default knowledge base data
- [ ] Test RLS policies
- [ ] Create `chatbotService.ts`
- [ ] Create `chatbotKnowledgeBase.ts`
- [ ] Test service methods in isolation

### Frontend (React Components)

- [ ] Create `ChatbotContext.tsx`
- [ ] Create `ChatbotWidget.tsx`
- [ ] Create `ChatMessage.tsx` (if separated)
- [ ] Create `ChatInput.tsx` (if separated)
- [ ] Update `App.tsx` with ChatbotProvider
- [ ] Test component rendering
- [ ] Test message sending flow

### AI Integration

- [ ] Verify UniversalAIManager initialized
- [ ] Configure Gemini API key in `ai_providers_list`
- [ ] Test AI response generation
- [ ] Test fallback chain
- [ ] Verify response quality

### Testing

- [ ] Unit tests for chatbotService
- [ ] Integration tests for full flow
- [ ] Manual testing checklist
- [ ] Mobile responsive testing
- [ ] Performance testing (response time)

### Deployment

- [ ] Build production bundle
- [ ] Deploy to staging
- [ ] Smoke testing
- [ ] Deploy to production
- [ ] Monitor errors/performance

---

## 🎯 SUCCESS CRITERIA

### Must Have (MVP)

✅ User có thể mở/đóng chatbox
✅ User có thể gửi message và nhận AI response
✅ AI response trong < 5 giây
✅ Conversation history được lưu
✅ Knowledge base FAQs hoạt động
✅ Mobile responsive

### Should Have

✅ Quick action buttons
✅ Markdown formatting in responses
✅ Error handling graceful
✅ Analytics tracking

### Could Have (Future)

- Voice input
- File upload
- Conversation export
- Multi-language

---

## 📚 REFERENCES

### Documentation Links

- [Supabase PostgREST API](https://supabase.com/docs/guides/api)
- [React Query](https://tanstack.com/query/latest)
- [Radix UI](https://www.radix-ui.com/)
- [Google Gemini API](https://ai.google.dev/docs)
- [Tailwind CSS](https://tailwindcss.com/docs)

### Code Examples

- UniversalAIManager: `src/services/ai/UniversalAIManager.ts`
- AuthContext pattern: `src/hooks/useAuth.tsx`
- Supabase client: `src/integrations/supabase/client.ts`

---

## 👨‍💼 NEXT STEPS

### Immediate Actions

1. ✅ Review phân tích này với team
2. ✅ Confirm AI provider (Gemini free)
3. ✅ Xác nhận timeline (1-2 ngày implementation)
4. ✅ Assign developer
5. ✅ Kick-off meeting

### Development Timeline

```
Day 1:
- Morning: Database migration + Services
- Afternoon: React components

Day 2:
- Morning: Integration + Testing
- Afternoon: Deploy + Monitor
```

---

## 📞 CONTACT & SUPPORT

**Câu hỏi về phân tích này?**

- Clarify requirements
- Technical questions về implementation
- Estimation adjustments

**Sẵn sàng để development!** 🚀

---

*Document này được tạo bởi Claude AI - BA Senior Analysis*
*Last updated: 2025-12-13*
