/**
 * AI Client Service (Frontend SDK)
 * Giao tiếp an toàn với Universal AI Gateway (không chứa API key).
 */

export interface AIGenerateOptions {
  provider?: 'gemini' | 'openai' | 'claude' | 'deepseek' | 'ollama';
  model?: string;
  temperature?: number;
  systemPrompt?: string;
  responseFormat?: 'text' | 'json';
}

export interface AIResponse<T = any> {
  success: boolean;
  provider?: string;
  model?: string;
  text?: string;
  data?: T;
  error?: string;
}

const AI_GATEWAY_URL = import.meta.env.VITE_AI_GATEWAY_URL || 'http://localhost:3002';

export class AIClientService {
  /**
   * Gọi AI sinh văn bản thông thường (Email, tóm tắt, dịch thuật)
   */
  static async generateText(prompt: string, options: AIGenerateOptions = {}): Promise<string> {
    const res = await this.callProxy({ prompt, ...options, responseFormat: 'text' });
    if (!res.success) throw new Error(res.error || 'AI generation failed');
    return res.text || '';
  }

  /**
   * Gọi AI trích xuất dữ liệu có cấu trúc (JSON object) từ văn bản, PDF, CV hoặc báo cáo
   */
  static async extractStructuredData<T = any>(
    content: string, 
    schemaDescription: string, 
    options: AIGenerateOptions = {}
  ): Promise<T> {
    const systemPrompt = `Bạn là hệ thống trích xuất dữ liệu tự động.
Nhiệm vụ: Trích xuất thông tin từ tài liệu đầu vào và trả về ĐÚNG định dạng JSON theo schema:
${schemaDescription}

Quy tắc bắt buộc:
1. Chỉ trả về chuỗi JSON thuần túy, không có markdown block \`\`\`json.
2. Nếu không tìm thấy thông tin nào, hãy gán null hoặc mảng rỗng, tuyệt đối không tự bịa đặt.`;

    const res = await this.callProxy<T>({
      prompt: content,
      systemPrompt,
      ...options,
      responseFormat: 'json',
      temperature: 0.1, // Nhiệt độ thấp để đảm bảo độ chính xác
    });

    if (!res.success) throw new Error(res.error || 'Failed to extract structured data');
    return res.data as T;
  }

  /**
   * Hàm gọi proxy nội bộ
   */
  private static async callProxy<T = any>(payload: any): Promise<AIResponse<T>> {
    try {
      const response = await fetch(`${AI_GATEWAY_URL}/api/ai/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        return {
          success: false,
          error: errorData.error || `Lỗi máy chủ AI: ${response.statusText}`,
        };
      }

      return await response.json();
    } catch (err: any) {
      console.error('AI Client Network Error:', err);
      return {
        success: false,
        error: err.message || 'Không thể kết nối đến máy chủ AI Gateway',
      };
    }
  }
}
