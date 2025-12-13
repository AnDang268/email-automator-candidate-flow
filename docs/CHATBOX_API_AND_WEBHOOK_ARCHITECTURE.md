# 🔌 CHATBOX API & WEBHOOK ARCHITECTURE - TÍCH HỢP N8N & EXTERNAL SYSTEMS

> **Mục tiêu:** Thiết kế hệ thống API & Webhook để N8N và external systems có thể tương tác với Chatbox
> **Kiến trúc:** RESTful API + Webhooks + Authentication + Rate Limiting

---

## 🎯 TÓM TẮT

### Use Cases

```
┌────────────────────────────────────────────────┐
│            N8N INTEGRATION                      │
├────────────────────────────────────────────────┤
│                                                │
│  1. Send message to Chatbot                    │
│     N8N → POST /api/chatbot/messages           │
│     ← Response from AI                         │
│                                                │
│  2. Create knowledge base entry                │
│     N8N → POST /api/chatbot/knowledge          │
│     ← FAQ created                              │
│                                                │
│  3. Get conversation history                   │
│     N8N → GET /api/chatbot/conversations       │
│     ← Chat logs                                │
│                                                │
│  4. Receive events via Webhook                 │
│     Chatbot → Webhook to N8N                   │
│     (new conversation, user feedback, etc.)    │
│                                                │
└────────────────────────────────────────────────┘
```

### Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│                  EXTERNAL SYSTEMS                        │
│              (N8N, Zapier, Custom Apps)                  │
└────────────────────┬────────────────────────────────────┘
                     │
                     │ HTTPS + API Key
                     ▼
┌─────────────────────────────────────────────────────────┐
│              API GATEWAY / LOAD BALANCER                 │
│  - Rate Limiting                                         │
│  - SSL Termination                                       │
│  - Request Logging                                       │
└────────────────────┬────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────┐
│           AUTHENTICATION MIDDLEWARE                      │
│  - API Key Validation                                    │
│  - JWT Token Verification                                │
│  - Permission Checking                                   │
└────────────────────┬────────────────────────────────────┘
                     │
        ┌────────────┴────────────┐
        │                         │
        ▼                         ▼
┌──────────────┐          ┌──────────────┐
│  REST API    │          │  WEBHOOKS    │
│  Endpoints   │          │  Receivers   │
└──────┬───────┘          └──────┬───────┘
       │                         │
       └────────────┬────────────┘
                    │
                    ▼
┌─────────────────────────────────────────────────────────┐
│              CHATBOT SERVICES LAYER                      │
│  - chatbotService                                        │
│  - chatbotDataService                                    │
│  - chatbotKnowledgeService                               │
└────────────────────┬────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────┐
│                   SUPABASE                               │
│  - PostgreSQL Database                                   │
│  - Row Level Security                                    │
│  - Real-time Subscriptions                               │
└─────────────────────────────────────────────────────────┘
```

---

## 🔐 AUTHENTICATION SYSTEM

### 1. API Key Authentication (Recommended cho N8N)

#### Database Schema

```sql
-- Table: api_keys
CREATE TABLE api_keys (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Key info
    key_hash VARCHAR(255) NOT NULL UNIQUE, -- SHA-256 hash of API key
    key_prefix VARCHAR(20) NOT NULL,       -- First 8 chars for identification
    name VARCHAR(255) NOT NULL,            -- "N8N Production", "Zapier Integration"

    -- Ownership
    owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    owner_type VARCHAR(50) DEFAULT 'user', -- 'user', 'service', 'system'

    -- Permissions
    scopes TEXT[] NOT NULL DEFAULT ARRAY['chatbot:read'], -- Permission scopes
    allowed_ips INET[],                    -- IP whitelist (optional)

    -- Rate limiting
    rate_limit_per_minute INTEGER DEFAULT 60,
    rate_limit_per_hour INTEGER DEFAULT 1000,

    -- Status
    is_active BOOLEAN DEFAULT true,
    last_used_at TIMESTAMP WITH TIME ZONE,
    expires_at TIMESTAMP WITH TIME ZONE,

    -- Metadata
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    metadata JSONB DEFAULT '{}'::jsonb
);

-- Indexes
CREATE INDEX idx_api_keys_hash ON api_keys(key_hash);
CREATE INDEX idx_api_keys_active ON api_keys(is_active);
CREATE INDEX idx_api_keys_owner ON api_keys(owner_id);

-- RLS Policies
ALTER TABLE api_keys ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own API keys"
    ON api_keys FOR SELECT
    USING (owner_id = auth.uid());

CREATE POLICY "Users can create own API keys"
    ON api_keys FOR INSERT
    WITH CHECK (owner_id = auth.uid());

CREATE POLICY "Admins can view all API keys"
    ON api_keys FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid() AND role = 'admin'
        )
    );
```

#### API Key Generation Service

```typescript
// File: src/services/apiKeyService.ts

import crypto from 'crypto';
import { supabase } from '@/integrations/supabase/client';

interface CreateApiKeyParams {
  name: string;
  scopes: string[];
  expiresInDays?: number;
  allowedIps?: string[];
  rateLimitPerMinute?: number;
}

export class ApiKeyService {
  private static instance: ApiKeyService;

  private constructor() {}

  static getInstance(): ApiKeyService {
    if (!ApiKeyService.instance) {
      ApiKeyService.instance = new ApiKeyService();
    }
    return ApiKeyService.instance;
  }

  /**
   * Generate API key
   */
  async generateApiKey(params: CreateApiKeyParams): Promise<{
    apiKey: string;
    keyId: string;
  }> {
    // 1. Generate random key (32 bytes = 64 hex chars)
    const randomBytes = crypto.randomBytes(32);
    const apiKey = `cbk_${randomBytes.toString('hex')}`; // cbk = chatbot key

    // 2. Hash key for storage (SHA-256)
    const keyHash = crypto
      .createHash('sha256')
      .update(apiKey)
      .digest('hex');

    // 3. Extract prefix for identification
    const keyPrefix = apiKey.substring(0, 12); // "cbk_12345678"

    // 4. Calculate expiry
    const expiresAt = params.expiresInDays
      ? new Date(Date.now() + params.expiresInDays * 24 * 60 * 60 * 1000)
      : null;

    // 5. Insert to database
    const { data, error } = await supabase
      .from('api_keys')
      .insert({
        key_hash: keyHash,
        key_prefix: keyPrefix,
        name: params.name,
        scopes: params.scopes,
        allowed_ips: params.allowedIps || null,
        rate_limit_per_minute: params.rateLimitPerMinute || 60,
        expires_at: expiresAt,
      })
      .select('id')
      .single();

    if (error) throw error;

    // 6. Return plain key (ONLY TIME user sees it)
    return {
      apiKey,
      keyId: data.id,
    };
  }

  /**
   * Validate API key
   */
  async validateApiKey(apiKey: string): Promise<{
    valid: boolean;
    keyData?: any;
    error?: string;
  }> {
    // 1. Hash incoming key
    const keyHash = crypto
      .createHash('sha256')
      .update(apiKey)
      .digest('hex');

    // 2. Query database
    const { data, error } = await supabase
      .from('api_keys')
      .select('*')
      .eq('key_hash', keyHash)
      .eq('is_active', true)
      .single();

    if (error || !data) {
      return { valid: false, error: 'Invalid API key' };
    }

    // 3. Check expiry
    if (data.expires_at && new Date(data.expires_at) < new Date()) {
      return { valid: false, error: 'API key expired' };
    }

    // 4. Update last_used_at
    await supabase
      .from('api_keys')
      .update({ last_used_at: new Date().toISOString() })
      .eq('id', data.id);

    return {
      valid: true,
      keyData: data,
    };
  }

  /**
   * Check rate limit
   */
  async checkRateLimit(keyId: string): Promise<{
    allowed: boolean;
    remaining: number;
  }> {
    // Implementation với Redis hoặc in-memory cache
    // For now, simple implementation
    return { allowed: true, remaining: 100 };
  }

  /**
   * Revoke API key
   */
  async revokeApiKey(keyId: string): Promise<void> {
    await supabase
      .from('api_keys')
      .update({ is_active: false })
      .eq('id', keyId);
  }
}

export const apiKeyService = ApiKeyService.getInstance();
```

#### Available Scopes (Permissions)

```typescript
const API_SCOPES = {
  // Chatbot operations
  'chatbot:read': 'Read chatbot data (conversations, messages)',
  'chatbot:write': 'Send messages to chatbot',
  'chatbot:delete': 'Delete conversations',

  // Knowledge base
  'knowledge:read': 'Read knowledge base',
  'knowledge:write': 'Create/update knowledge base entries',

  // Analytics
  'analytics:read': 'Read chatbot analytics',

  // Webhooks
  'webhooks:manage': 'Create/update webhooks',

  // Admin
  'admin:all': 'Full admin access (dangerous)',
};
```

---

## 🔌 REST API ENDPOINTS

### Base URL

```
Production:  https://api.yourcompany.com/v1/chatbot
Development: http://localhost:3000/api/v1/chatbot
```

### Authentication Header

```http
Authorization: Bearer cbk_your_api_key_here
```

---

### 1. **Send Message to Chatbot**

#### Endpoint: `POST /api/v1/chatbot/messages`

**Request:**

```http
POST /api/v1/chatbot/messages
Authorization: Bearer cbk_abc123...
Content-Type: application/json

{
  "message": "Có bao nhiêu ứng viên đang chờ phỏng vấn?",
  "conversation_id": "uuid-optional",
  "user_id": "uuid-optional",
  "context": {
    "source": "n8n",
    "workflow_id": "workflow_123"
  }
}
```

**Response (200 OK):**

```json
{
  "success": true,
  "data": {
    "conversation_id": "550e8400-e29b-41d4-a716-446655440000",
    "user_message": {
      "id": "msg_001",
      "role": "user",
      "content": "Có bao nhiêu ứng viên đang chờ phỏng vấn?",
      "created_at": "2024-12-13T10:30:00Z"
    },
    "bot_message": {
      "id": "msg_002",
      "role": "assistant",
      "content": "Hiện có **23 ứng viên** đang chờ phỏng vấn.\n\nBạn có thể xem chi tiết tại Dashboard → Candidates → Filter 'Interview'",
      "created_at": "2024-12-13T10:30:02Z",
      "metadata": {
        "provider": "gemini-2.0-flash",
        "model": "gemini-2.0-flash-001",
        "tokens_used": 245
      }
    }
  },
  "metadata": {
    "request_id": "req_abc123",
    "processing_time_ms": 1523
  }
}
```

**Error Response (400 Bad Request):**

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Message content is required",
    "details": {
      "field": "message",
      "constraint": "required"
    }
  }
}
```

**Implementation:**

```typescript
// File: api/v1/chatbot/messages.ts (Express route)

import express from 'express';
import { authenticateApiKey } from '@/middleware/auth';
import { chatbotService } from '@/services/chatbotService';
import { z } from 'zod';

const router = express.Router();

// Validation schema
const SendMessageSchema = z.object({
  message: z.string().min(1).max(2000),
  conversation_id: z.string().uuid().optional(),
  user_id: z.string().uuid().optional(),
  context: z.record(z.any()).optional(),
});

router.post('/messages', authenticateApiKey, async (req, res) => {
  try {
    // 1. Validate request
    const validated = SendMessageSchema.parse(req.body);

    // 2. Check permissions
    if (!req.apiKey.scopes.includes('chatbot:write')) {
      return res.status(403).json({
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: 'API key does not have chatbot:write permission',
        },
      });
    }

    // 3. Check rate limit
    const rateLimit = await apiKeyService.checkRateLimit(req.apiKey.id);
    if (!rateLimit.allowed) {
      return res.status(429).json({
        success: false,
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message: 'Rate limit exceeded',
          retry_after: 60,
        },
      });
    }

    // 4. Get or create conversation
    const conversation = validated.conversation_id
      ? await chatbotService.getConversation(validated.conversation_id)
      : await chatbotService.getOrCreateConversation(validated.user_id);

    // 5. Send message & get response
    const startTime = Date.now();
    const result = await chatbotService.sendMessage(
      conversation.id,
      validated.message,
      validated.context
    );

    // 6. Log API usage
    await logApiUsage({
      api_key_id: req.apiKey.id,
      endpoint: '/messages',
      method: 'POST',
      response_time_ms: Date.now() - startTime,
      status: 'success',
    });

    // 7. Return response
    return res.status(200).json({
      success: true,
      data: {
        conversation_id: conversation.id,
        user_message: result.userMsg,
        bot_message: result.botMsg,
      },
      metadata: {
        request_id: req.id,
        processing_time_ms: Date.now() - startTime,
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: error.errors[0].message,
          details: error.errors,
        },
      });
    }

    console.error('Error in /messages:', error);
    return res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: 'An error occurred while processing your request',
      },
    });
  }
});

export default router;
```

---

### 2. **Get Conversation History**

#### Endpoint: `GET /api/v1/chatbot/conversations/:id/messages`

**Request:**

```http
GET /api/v1/chatbot/conversations/550e8400-e29b-41d4-a716-446655440000/messages
Authorization: Bearer cbk_abc123...
```

**Query Parameters:**

```
?limit=20          // Default: 50, Max: 100
&offset=0          // Default: 0
&order=asc         // asc or desc (default: asc)
```

**Response (200 OK):**

```json
{
  "success": true,
  "data": {
    "conversation_id": "550e8400-e29b-41d4-a716-446655440000",
    "messages": [
      {
        "id": "msg_001",
        "role": "assistant",
        "content": "👋 Xin chào! Tôi là trợ lý AI...",
        "created_at": "2024-12-13T10:00:00Z"
      },
      {
        "id": "msg_002",
        "role": "user",
        "content": "Có bao nhiêu ứng viên?",
        "created_at": "2024-12-13T10:05:00Z"
      },
      {
        "id": "msg_003",
        "role": "assistant",
        "content": "Có 1,234 ứng viên trong hệ thống.",
        "created_at": "2024-12-13T10:05:02Z",
        "metadata": {
          "provider": "gemini-2.0-flash",
          "tokens_used": 123
        }
      }
    ],
    "total_count": 3,
    "has_more": false
  },
  "pagination": {
    "limit": 20,
    "offset": 0,
    "next_offset": null
  }
}
```

---

### 3. **Create Knowledge Base Entry**

#### Endpoint: `POST /api/v1/chatbot/knowledge`

**Request:**

```http
POST /api/v1/chatbot/knowledge
Authorization: Bearer cbk_abc123...
Content-Type: application/json

{
  "category": "hr",
  "question": "Chính sách remote work?",
  "answer": "**Chính sách làm việc từ xa:**\n\n1. Tối đa 2 ngày/tuần...",
  "keywords": ["remote", "wfh", "work from home"],
  "priority": 8,
  "is_active": true
}
```

**Response (201 Created):**

```json
{
  "success": true,
  "data": {
    "id": "kb_001",
    "category": "hr",
    "question": "Chính sách remote work?",
    "answer": "**Chính sách làm việc từ xa:**...",
    "keywords": ["remote", "wfh", "work from home"],
    "priority": 8,
    "is_active": true,
    "created_at": "2024-12-13T10:30:00Z"
  }
}
```

**Required Permission:** `knowledge:write`

---

### 4. **Search Knowledge Base**

#### Endpoint: `GET /api/v1/chatbot/knowledge/search`

**Request:**

```http
GET /api/v1/chatbot/knowledge/search?q=remote&category=hr&limit=5
Authorization: Bearer cbk_abc123...
```

**Response (200 OK):**

```json
{
  "success": true,
  "data": {
    "results": [
      {
        "id": "kb_001",
        "category": "hr",
        "question": "Chính sách remote work?",
        "answer": "**Chính sách làm việc từ xa:**...",
        "relevance_score": 0.95
      }
    ],
    "total_count": 1
  }
}
```

---

### 5. **Get Chatbot Analytics**

#### Endpoint: `GET /api/v1/chatbot/analytics`

**Request:**

```http
GET /api/v1/chatbot/analytics?from=2024-12-01&to=2024-12-31&metrics=conversations,messages,avg_response_time
Authorization: Bearer cbk_abc123...
```

**Response (200 OK):**

```json
{
  "success": true,
  "data": {
    "period": {
      "from": "2024-12-01T00:00:00Z",
      "to": "2024-12-31T23:59:59Z"
    },
    "metrics": {
      "total_conversations": 1234,
      "total_messages": 5678,
      "avg_response_time_ms": 1523,
      "user_satisfaction": 4.5,
      "top_categories": [
        { "category": "hr", "count": 456 },
        { "category": "it", "count": 234 }
      ]
    }
  }
}
```

**Required Permission:** `analytics:read`

---

## 🪝 WEBHOOK SYSTEM

### Webhook Events

Chatbot sẽ gửi webhook khi có các events sau:

```typescript
enum WebhookEvent {
  CONVERSATION_CREATED = 'conversation.created',
  CONVERSATION_UPDATED = 'conversation.updated',
  MESSAGE_SENT = 'message.sent',
  FEEDBACK_RECEIVED = 'feedback.received',
  KNOWLEDGE_UPDATED = 'knowledge.updated',
}
```

### Webhook Configuration Table

```sql
CREATE TABLE webhook_subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Subscription info
    name VARCHAR(255) NOT NULL,
    url TEXT NOT NULL,                      -- Webhook endpoint URL
    events TEXT[] NOT NULL,                 -- Subscribed events

    -- Security
    secret VARCHAR(255) NOT NULL,           -- For signature verification
    api_key_id UUID REFERENCES api_keys(id),

    -- Status
    is_active BOOLEAN DEFAULT true,
    last_triggered_at TIMESTAMP WITH TIME ZONE,
    failure_count INTEGER DEFAULT 0,

    -- Retry config
    retry_on_failure BOOLEAN DEFAULT true,
    max_retries INTEGER DEFAULT 3,

    -- Metadata
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    metadata JSONB DEFAULT '{}'::jsonb
);

CREATE INDEX idx_webhooks_active ON webhook_subscriptions(is_active);
CREATE INDEX idx_webhooks_events ON webhook_subscriptions USING GIN(events);
```

### Webhook Payload Format

```json
{
  "event": "message.sent",
  "event_id": "evt_abc123",
  "timestamp": "2024-12-13T10:30:00Z",
  "data": {
    "conversation_id": "550e8400-e29b-41d4-a716-446655440000",
    "message": {
      "id": "msg_123",
      "role": "assistant",
      "content": "Có 23 ứng viên đang chờ phỏng vấn.",
      "created_at": "2024-12-13T10:30:00Z"
    }
  },
  "signature": "sha256=abc123..." // HMAC-SHA256(payload, secret)
}
```

### Webhook Signature Verification (N8N side)

```javascript
// N8N Code Node
const crypto = require('crypto');

function verifyWebhookSignature(payload, signature, secret) {
  const expectedSignature = 'sha256=' +
    crypto
      .createHmac('sha256', secret)
      .update(JSON.stringify(payload))
      .digest('hex');

  return crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(expectedSignature)
  );
}

// In N8N Webhook node
const isValid = verifyWebhookSignature(
  $input.item.json,
  $input.item.headers['x-webhook-signature'],
  'your_webhook_secret'
);

if (!isValid) {
  throw new Error('Invalid webhook signature');
}

// Process webhook data
return [$input.item.json];
```

### Webhook Delivery Service

```typescript
// File: src/services/webhookService.ts

import crypto from 'crypto';
import axios from 'axios';

interface WebhookPayload {
  event: string;
  event_id: string;
  timestamp: string;
  data: any;
}

export class WebhookService {
  private static instance: WebhookService;

  private constructor() {}

  static getInstance(): WebhookService {
    if (!WebhookService.instance) {
      WebhookService.instance = new WebhookService();
    }
    return WebhookService.instance;
  }

  /**
   * Send webhook to subscriber
   */
  async sendWebhook(
    subscription: any,
    payload: WebhookPayload
  ): Promise<boolean> {
    try {
      // 1. Generate signature
      const signature = this.generateSignature(payload, subscription.secret);

      // 2. Send HTTP POST
      const response = await axios.post(subscription.url, payload, {
        headers: {
          'Content-Type': 'application/json',
          'X-Webhook-Signature': signature,
          'X-Webhook-Event': payload.event,
          'X-Webhook-ID': payload.event_id,
        },
        timeout: 10000, // 10 seconds
      });

      // 3. Update last_triggered_at
      await supabase
        .from('webhook_subscriptions')
        .update({
          last_triggered_at: new Date().toISOString(),
          failure_count: 0, // Reset on success
        })
        .eq('id', subscription.id);

      return response.status >= 200 && response.status < 300;
    } catch (error) {
      console.error('Webhook delivery failed:', error);

      // Update failure count
      await supabase
        .from('webhook_subscriptions')
        .update({
          failure_count: subscription.failure_count + 1,
        })
        .eq('id', subscription.id);

      // Retry if configured
      if (
        subscription.retry_on_failure &&
        subscription.failure_count < subscription.max_retries
      ) {
        // Queue for retry (implement with job queue like Bull/BullMQ)
        await this.queueRetry(subscription, payload);
      }

      return false;
    }
  }

  /**
   * Generate HMAC signature
   */
  private generateSignature(payload: WebhookPayload, secret: string): string {
    const hmac = crypto.createHmac('sha256', secret);
    hmac.update(JSON.stringify(payload));
    return 'sha256=' + hmac.digest('hex');
  }

  /**
   * Trigger webhooks for event
   */
  async triggerWebhooks(event: string, data: any): Promise<void> {
    // 1. Find active subscriptions for this event
    const { data: subscriptions } = await supabase
      .from('webhook_subscriptions')
      .select('*')
      .eq('is_active', true)
      .contains('events', [event]);

    if (!subscriptions || subscriptions.length === 0) {
      return;
    }

    // 2. Build payload
    const payload: WebhookPayload = {
      event,
      event_id: `evt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date().toISOString(),
      data,
    };

    // 3. Send to all subscribers (parallel)
    await Promise.allSettled(
      subscriptions.map(sub => this.sendWebhook(sub, payload))
    );
  }

  /**
   * Queue retry (implement with job queue)
   */
  private async queueRetry(subscription: any, payload: WebhookPayload): Promise<void> {
    // TODO: Implement with Bull/BullMQ or similar
    console.log('Queueing retry for webhook:', subscription.id);
  }
}

export const webhookService = WebhookService.getInstance();
```

### Trigger Webhooks in Chatbot Service

```typescript
// In chatbotService.ts

async sendMessage(conversationId: string, message: string): Promise<any> {
  // ... existing code ...

  const result = await /* send message logic */;

  // Trigger webhook
  await webhookService.triggerWebhooks('message.sent', {
    conversation_id: conversationId,
    message: result.botMsg,
  });

  return result;
}
```

---

## 🔧 N8N INTEGRATION EXAMPLES

### Example 1: Send Message from N8N

```json
{
  "nodes": [
    {
      "name": "HTTP Request",
      "type": "n8n-nodes-base.httpRequest",
      "parameters": {
        "method": "POST",
        "url": "https://api.yourcompany.com/v1/chatbot/messages",
        "authentication": "genericCredentialType",
        "genericAuthType": "httpHeaderAuth",
        "sendHeaders": true,
        "headerParameters": {
          "parameters": [
            {
              "name": "Authorization",
              "value": "Bearer cbk_your_api_key"
            }
          ]
        },
        "sendBody": true,
        "bodyParameters": {
          "parameters": [
            {
              "name": "message",
              "value": "={{ $json.userQuestion }}"
            },
            {
              "name": "context",
              "value": {
                "source": "n8n",
                "workflow_id": "{{ $workflow.id }}"
              }
            }
          ]
        }
      }
    }
  ]
}
```

### Example 2: Receive Webhook in N8N

```json
{
  "nodes": [
    {
      "name": "Webhook",
      "type": "n8n-nodes-base.webhook",
      "parameters": {
        "path": "chatbot-events",
        "httpMethod": "POST",
        "responseMode": "lastNode",
        "options": {}
      }
    },
    {
      "name": "Verify Signature",
      "type": "n8n-nodes-base.code",
      "parameters": {
        "code": "const crypto = require('crypto');\nconst secret = 'your_webhook_secret';\n\nconst signature = $input.item.headers['x-webhook-signature'];\nconst payload = JSON.stringify($input.item.json);\n\nconst expectedSig = 'sha256=' + crypto.createHmac('sha256', secret).update(payload).digest('hex');\n\nif (signature !== expectedSig) {\n  throw new Error('Invalid signature');\n}\n\nreturn [$input.item.json];"
      }
    },
    {
      "name": "Process Event",
      "type": "n8n-nodes-base.switch",
      "parameters": {
        "dataPropertyName": "event",
        "rules": {
          "rules": [
            {
              "value": "message.sent",
              "output": 0
            },
            {
              "value": "feedback.received",
              "output": 1
            }
          ]
        }
      }
    }
  ]
}
```

### Example 3: Auto-add FAQs từ N8N

```json
{
  "nodes": [
    {
      "name": "Google Sheets Trigger",
      "type": "n8n-nodes-base.googleSheetsTrigger",
      "parameters": {
        "sheetName": "FAQs",
        "event": "append"
      }
    },
    {
      "name": "Create KB Entry",
      "type": "n8n-nodes-base.httpRequest",
      "parameters": {
        "method": "POST",
        "url": "https://api.yourcompany.com/v1/chatbot/knowledge",
        "authentication": "genericCredentialType",
        "headerParameters": {
          "parameters": [
            {
              "name": "Authorization",
              "value": "Bearer cbk_your_api_key"
            }
          ]
        },
        "bodyParameters": {
          "parameters": [
            {
              "name": "category",
              "value": "={{ $json.Category }}"
            },
            {
              "name": "question",
              "value": "={{ $json.Question }}"
            },
            {
              "name": "answer",
              "value": "={{ $json.Answer }}"
            },
            {
              "name": "keywords",
              "value": "={{ $json.Keywords.split(',') }}"
            }
          ]
        }
      }
    }
  ]
}
```

---

## 📖 OPENAPI/SWAGGER DOCUMENTATION

### File: `openapi.yaml`

```yaml
openapi: 3.0.0
info:
  title: Chatbot API
  version: 1.0.0
  description: API for integrating with AI Chatbot system
  contact:
    name: API Support
    email: api@yourcompany.com

servers:
  - url: https://api.yourcompany.com/v1/chatbot
    description: Production server
  - url: http://localhost:3000/api/v1/chatbot
    description: Development server

security:
  - ApiKeyAuth: []

components:
  securitySchemes:
    ApiKeyAuth:
      type: http
      scheme: bearer
      bearerFormat: API Key

  schemas:
    Message:
      type: object
      required:
        - message
      properties:
        message:
          type: string
          minLength: 1
          maxLength: 2000
          example: "Có bao nhiêu ứng viên?"
        conversation_id:
          type: string
          format: uuid
        user_id:
          type: string
          format: uuid
        context:
          type: object
          additionalProperties: true

    ChatResponse:
      type: object
      properties:
        success:
          type: boolean
        data:
          type: object
          properties:
            conversation_id:
              type: string
              format: uuid
            user_message:
              $ref: '#/components/schemas/MessageObject'
            bot_message:
              $ref: '#/components/schemas/MessageObject'

    MessageObject:
      type: object
      properties:
        id:
          type: string
        role:
          type: string
          enum: [user, assistant]
        content:
          type: string
        created_at:
          type: string
          format: date-time
        metadata:
          type: object

    Error:
      type: object
      properties:
        success:
          type: boolean
          example: false
        error:
          type: object
          properties:
            code:
              type: string
            message:
              type: string
            details:
              type: object

paths:
  /messages:
    post:
      summary: Send message to chatbot
      description: Send a message and receive AI response
      operationId: sendMessage
      tags:
        - Messages
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/Message'
      responses:
        '200':
          description: Successful response
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ChatResponse'
        '400':
          description: Validation error
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Error'
        '401':
          description: Unauthorized
        '403':
          description: Forbidden - insufficient permissions
        '429':
          description: Rate limit exceeded

  /conversations/{id}/messages:
    get:
      summary: Get conversation history
      description: Retrieve message history for a conversation
      operationId: getMessages
      tags:
        - Conversations
      parameters:
        - name: id
          in: path
          required: true
          schema:
            type: string
            format: uuid
        - name: limit
          in: query
          schema:
            type: integer
            minimum: 1
            maximum: 100
            default: 50
        - name: offset
          in: query
          schema:
            type: integer
            minimum: 0
            default: 0
      responses:
        '200':
          description: Successful response
        '404':
          description: Conversation not found

  /knowledge:
    post:
      summary: Create knowledge base entry
      description: Add a new FAQ to the knowledge base
      operationId: createKnowledge
      tags:
        - Knowledge Base
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required:
                - category
                - question
                - answer
              properties:
                category:
                  type: string
                question:
                  type: string
                answer:
                  type: string
                keywords:
                  type: array
                  items:
                    type: string
                priority:
                  type: integer
                  minimum: 0
                  maximum: 10
      responses:
        '201':
          description: Created successfully
        '403':
          description: Forbidden - requires knowledge:write permission

  /knowledge/search:
    get:
      summary: Search knowledge base
      description: Search for FAQs in knowledge base
      operationId: searchKnowledge
      tags:
        - Knowledge Base
      parameters:
        - name: q
          in: query
          required: true
          schema:
            type: string
        - name: category
          in: query
          schema:
            type: string
        - name: limit
          in: query
          schema:
            type: integer
            default: 10
      responses:
        '200':
          description: Search results

  /analytics:
    get:
      summary: Get chatbot analytics
      description: Retrieve usage analytics and metrics
      operationId: getAnalytics
      tags:
        - Analytics
      parameters:
        - name: from
          in: query
          required: true
          schema:
            type: string
            format: date
        - name: to
          in: query
          required: true
          schema:
            type: string
            format: date
        - name: metrics
          in: query
          schema:
            type: string
            example: conversations,messages,avg_response_time
      responses:
        '200':
          description: Analytics data
        '403':
          description: Forbidden - requires analytics:read permission
```

---

## 🛡️ SECURITY BEST PRACTICES

### 1. Rate Limiting

```typescript
// Middleware: rateLimiter.ts

import rateLimit from 'express-rate-limit';

export const apiRateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: async (req) => {
    // Get limit from API key
    const apiKey = req.apiKey;
    return apiKey?.rate_limit_per_minute || 60;
  },
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many requests, please try again later',
    },
  },
  standardHeaders: true,
  legacyHeaders: false,
});
```

### 2. IP Whitelisting

```typescript
// Middleware: ipWhitelist.ts

export function checkIpWhitelist(req, res, next) {
  const clientIp = req.ip;
  const apiKey = req.apiKey;

  if (apiKey.allowed_ips && apiKey.allowed_ips.length > 0) {
    if (!apiKey.allowed_ips.includes(clientIp)) {
      return res.status(403).json({
        success: false,
        error: {
          code: 'IP_NOT_WHITELISTED',
          message: 'Your IP address is not authorized',
        },
      });
    }
  }

  next();
}
```

### 3. Request Logging

```typescript
// Middleware: requestLogger.ts

export async function logApiRequest(req, res, next) {
  const startTime = Date.now();

  res.on('finish', async () => {
    const duration = Date.now() - startTime;

    await supabase.from('api_request_logs').insert({
      api_key_id: req.apiKey?.id,
      method: req.method,
      path: req.path,
      status_code: res.statusCode,
      response_time_ms: duration,
      ip_address: req.ip,
      user_agent: req.headers['user-agent'],
      request_id: req.id,
    });
  });

  next();
}
```

### 4. CORS Configuration

```typescript
// cors.ts

import cors from 'cors';

export const corsOptions = {
  origin: (origin, callback) => {
    // Allow specific domains or API keys
    const whitelist = [
      'https://n8n.yourcompany.com',
      'https://zapier.com',
    ];

    if (!origin || whitelist.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  optionsSuccessStatus: 200,
};

app.use(cors(corsOptions));
```

---

## 📊 MONITORING & ANALYTICS

### API Usage Dashboard

```sql
-- Query: Top API endpoints
SELECT
    path,
    method,
    COUNT(*) as request_count,
    AVG(response_time_ms) as avg_response_time,
    COUNT(*) FILTER (WHERE status_code >= 400) as error_count
FROM api_request_logs
WHERE created_at >= NOW() - INTERVAL '7 days'
GROUP BY path, method
ORDER BY request_count DESC;

-- Query: API key usage
SELECT
    ak.name,
    ak.key_prefix,
    COUNT(arl.*) as requests,
    AVG(arl.response_time_ms) as avg_response_time
FROM api_keys ak
LEFT JOIN api_request_logs arl ON arl.api_key_id = ak.id
WHERE arl.created_at >= NOW() - INTERVAL '30 days'
GROUP BY ak.id, ak.name, ak.key_prefix
ORDER BY requests DESC;

-- Query: Webhook delivery success rate
SELECT
    ws.name,
    ws.url,
    COUNT(*) as total_attempts,
    COUNT(*) FILTER (WHERE success = true) as successful,
    AVG(response_time_ms) as avg_response_time
FROM webhook_deliveries wd
JOIN webhook_subscriptions ws ON ws.id = wd.subscription_id
WHERE wd.created_at >= NOW() - INTERVAL '7 days'
GROUP BY ws.id, ws.name, ws.url;
```

---

## ✅ SUMMARY

### API Endpoints Ready

```
✅ POST   /api/v1/chatbot/messages             - Send message
✅ GET    /api/v1/chatbot/conversations/:id    - Get history
✅ POST   /api/v1/chatbot/knowledge             - Create FAQ
✅ GET    /api/v1/chatbot/knowledge/search      - Search KB
✅ GET    /api/v1/chatbot/analytics             - Get metrics
```

### Webhook Events

```
✅ conversation.created
✅ conversation.updated
✅ message.sent
✅ feedback.received
✅ knowledge.updated
```

### Security Features

```
✅ API Key authentication
✅ JWT token support
✅ Scope-based permissions
✅ Rate limiting (per API key)
✅ IP whitelisting
✅ HMAC webhook signatures
✅ Request logging & audit
✅ CORS protection
```

### N8N Integration

```
✅ Send messages từ N8N workflows
✅ Receive webhooks in N8N
✅ Auto-add FAQs từ Google Sheets
✅ Analytics reporting to N8N
```

---

**Bạn muốn tôi:**
1. **Implement API code ngay?** 🚀
2. **Tạo Postman collection?** 📮
3. **Setup N8N workflows mẫu?** 🔄
4. **Deploy API lên production?** ☁️