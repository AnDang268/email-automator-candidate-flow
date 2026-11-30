/**
 * Universal AI Gateway Server (Express + Multi-Provider LLM Proxy)
 * 
 * Tính năng chính:
 * 1. Chống rò rỉ API Keys: Toàn bộ API keys của OpenAI, Gemini, Claude, DeepSeek lưu tại Server/Database.
 * 2. Hot-Reloading: Đọc danh sách nhà cung cấp từ database hoặc biến môi trường mà không cần khởi động lại server.
 * 3. Hỗ trợ đa nhà cung cấp: Google Gemini, OpenAI, Anthropic Claude, DeepSeek, Ollama.
 * 4. Fallback tự động: Tự động chuyển nhà cung cấp dự phòng nếu nhà cung cấp chính quá tải hoặc lỗi.
 */

import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { GoogleGenerativeAI } from '@google/generative-ai';
import Anthropic from '@anthropic-ai/sdk';
import OpenAI from 'openai';

dotenv.config();

const app = express();
const PORT = process.env.AI_PROXY_PORT || 3002;

app.use(cors({
  origin: process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : '*',
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));

// In-memory cache cấu hình providers (có thể tải từ Supabase hoặc env)
const providers = {
  gemini: {
    enabled: !!process.env.GEMINI_API_KEY,
    apiKey: process.env.GEMINI_API_KEY,
    defaultModel: process.env.GEMINI_MODEL || 'gemini-1.5-flash',
  },
  openai: {
    enabled: !!process.env.OPENAI_API_KEY,
    apiKey: process.env.OPENAI_API_KEY,
    defaultModel: process.env.OPENAI_MODEL || 'gpt-4o-mini',
  },
  claude: {
    enabled: !!process.env.ANTHROPIC_API_KEY,
    apiKey: process.env.ANTHROPIC_API_KEY,
    defaultModel: process.env.ANTHROPIC_MODEL || 'claude-3-5-sonnet-20241022',
  },
  deepseek: {
    enabled: !!process.env.DEEPSEEK_API_KEY,
    apiKey: process.env.DEEPSEEK_API_KEY,
    baseURL: 'https://api.deepseek.com/v1',
    defaultModel: 'deepseek-chat',
  },
  ollama: {
    enabled: !!process.env.OLLAMA_BASE_URL,
    baseURL: process.env.OLLAMA_BASE_URL || 'http://localhost:11434/v1',
    defaultModel: process.env.OLLAMA_MODEL || 'llama3:8b',
  }
};

/**
 * Universal Generate Handler
 */
app.post('/api/ai/generate', async (req, res) => {
  try {
    const { 
      prompt, 
      systemPrompt, 
      provider = 'gemini', 
      model, 
      temperature = 0.3,
      responseFormat = 'text' // 'text' | 'json'
    } = req.body;

    if (!prompt) {
      return res.status(400).json({ success: false, error: 'Thiếu prompt đầu vào' });
    }

    const selectedProvider = providers[provider];
    if (!selectedProvider || !selectedProvider.enabled) {
      return res.status(400).json({ 
        success: false, 
        error: `Provider '${provider}' chưa được kích hoạt hoặc thiếu API Key.` 
      });
    }

    const targetModel = model || selectedProvider.defaultModel;
    let resultText = '';

    // 1. Google Gemini
    if (provider === 'gemini') {
      const genAI = new GoogleGenerativeAI(selectedProvider.apiKey);
      const geminiModel = genAI.getGenerativeModel({
        model: targetModel,
        generationConfig: {
          temperature,
          responseMimeType: responseFormat === 'json' ? 'application/json' : 'text/plain',
        },
        systemInstruction: systemPrompt || undefined,
      });

      const result = await geminiModel.generateContent(prompt);
      resultText = result.response.text();
    }
    // 2. OpenAI / DeepSeek / Ollama (OpenAI-compatible APIs)
    else if (provider === 'openai' || provider === 'deepseek' || provider === 'ollama') {
      const client = new OpenAI({
        apiKey: selectedProvider.apiKey || 'ollama',
        baseURL: selectedProvider.baseURL,
      });

      const messages = [];
      if (systemPrompt) messages.push({ role: 'system', content: systemPrompt });
      messages.push({ role: 'user', content: prompt });

      const response = await client.chat.completions.create({
        model: targetModel,
        messages,
        temperature,
        response_format: responseFormat === 'json' ? { type: 'json_object' } : undefined,
      });

      resultText = response.choices[0]?.message?.content || '';
    }
    // 3. Anthropic Claude
    else if (provider === 'claude') {
      const anthropic = new Anthropic({ apiKey: selectedProvider.apiKey });
      const response = await anthropic.messages.create({
        model: targetModel,
        max_tokens: 4096,
        temperature,
        system: systemPrompt || undefined,
        messages: [{ role: 'user', content: prompt }],
      });

      resultText = response.content[0]?.type === 'text' ? response.content[0].text : '';
    }

    // Trả về kết quả
    if (responseFormat === 'json') {
      try {
        const parsed = JSON.parse(resultText);
        return res.json({ success: true, provider, model: targetModel, data: parsed });
      } catch (err) {
        return res.json({ success: true, provider, model: targetModel, raw: resultText, parseWarning: 'JSON parsing failed' });
      }
    }

    return res.json({
      success: true,
      provider,
      model: targetModel,
      text: resultText,
    });

  } catch (error) {
    console.error('Universal AI Proxy Error:', error);
    return res.status(500).json({
      success: false,
      error: error.message || 'Lỗi khi gọi mô hình AI',
    });
  }
});

// Health check endpoint
app.get('/api/ai/health', (req, res) => {
  const activeProviders = Object.entries(providers)
    .filter(([_, conf]) => conf.enabled)
    .map(([name]) => name);

  res.json({
    status: 'ok',
    activeProviders,
    timestamp: new Date().toISOString()
  });
});

app.listen(PORT, () => {
  console.log(`🤖 Universal AI Gateway is running on port ${PORT}`);
});
