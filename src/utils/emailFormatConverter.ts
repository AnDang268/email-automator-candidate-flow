/**
 * 📧 Email Format Converter
 * Chuyển đổi giữa plaintext và HTML cho email templates
 */

export interface EmailContent {
  text: string;
  html: string;
  originalFormat: 'text' | 'html';
}

export class EmailFormatConverter {

  /**
   * Convert plaintext to natural HTML with smart formatting (like manual email composition)
   */
  static plaintextToHtml(plaintext: string): string {
    if (!plaintext) return '';

    let html = plaintext;

    // Remove any existing HTML tags completely
    html = html.replace(/<[^>]*>/g, '');

    // Remove ALL separator lines and decorations completely
    html = html.replace(/^[═\-_*]+$/gm, '');
    html = html.replace(/^[│┌┐└┘├┤┬┴┼]+$/gm, '');

    // Normalize line breaks
    html = html.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    html = html.replace(/\n\s*\n\s*\n/g, '\n\n');

    // Bold company name
    html = html.replace(/(CÔNG TY TNHH KIÊN THÀNH TÍN)/g, '<strong>$1</strong>');
    html = html.replace(/(Kiên Thành Tín)/g, '<strong>$1</strong>');

    // Bold candidate name and title when used together
    html = html.replace(/({{candidateTitle}}\s+{{candidateName}})/g, '<strong>$1</strong>');
    html = html.replace(/({{candidateName}})/g, '<strong>$1</strong>');

    // Bold position
    html = html.replace(/({{position}})/g, '<strong>$1</strong>');

    // Bold main section headers (but keep them natural, not uppercase)
    html = html.replace(/^(Thông Tin Buổi Phỏng Vấn|CHI TIẾT PHỎNG VẤN|Thông Tin Nhận Việc|Hồ Sơ Cần Bổ Sung)$/gm, '<strong>$1</strong>');
    html = html.replace(/^(Hướng Dẫn Đến Địa Điểm|Vui Lòng Xác Nhận Tham Dự|Liên Hệ Hỗ Trợ)$/gm, '<strong>$1</strong>');

    // Bold email subject/title at the beginning
    html = html.replace(/^(Thư Mời Phỏng Vấn|Thư Mời Nhận Việc|Chúc Mừng|Chào Mừng)$/gm, '<strong>$1</strong>');

    // Bold bullet point labels (keep • visible)
    html = html.replace(/^(• )(Vị trí tuyển dụng|Thời gian|Địa điểm|Người phỏng vấn|Người liên hệ|Ngày bắt đầu|Phòng ban|Quản lý)(:.*)/gm, '$1<strong>$2</strong>$3');

    // Convert to simple HTML with natural line breaks
    html = html
      .replace(/\n\n/g, '<br><br>')  // Double line breaks for paragraphs
      .replace(/\n/g, '<br>');       // Single line breaks

    // Add signature formatting with logo - handles both bold and non-bold "Trân trọng"
    html = html.replace(
      /((?:\*\*)?Trân trọng,?(?:\*\*)?)\s*<br><br>\s*(\*\*[^*]+\*\*\s*<br>\s*\*\*[^*]+\*\*\s*<br>\s*\*\*CÔNG TY TNHH KIÊN THÀNH TÍN\*\*)/g,
      '$1<br><br><table style="margin-top: 20px;"><tr><td style="vertical-align: top; padding-right: 15px;"><img src="/574c0b7c-dfa8-4ad0-9b8f-866cde134d3e.png" alt="Kiên Thành Tín Logo" style="width: 80px; height: auto;"></td><td style="vertical-align: top;"><div style="font-size: 12px; line-height: 1.4;"><strong>Trần Thùy Ngọc</strong> - Nhân viên Nhân sự hành chính<br>Di động: <strong>0919 534 349</strong><br>Email: <a href="mailto:nhansu@kienthanhtin.com" style="color: #0066cc;">nhansu@kienthanhtin.com</a><br>Chi nhánh 1: 66 An Dương Vương, Phường An Lạc A, Quận Bình Tân, TP Hồ Chí Minh<br><br><strong>CÔNG TY TNHH KIÊN THÀNH TÍN</strong><br>Địa chỉ: 30 đường số 5, Phường 11, Quận 6, TPHCM<br>Mã số thuế: 0311814107, Điện thoại: (028) 3751 9135</div></td></tr></table>'
    );

    // Handle contact info section
    html = html.replace(
      /\*\*Liên hệ:\*\*<br>\*\*Email:\*\* ([^|]+) \| \*\*Điện thoại:\*\* ([^|]+) \| \*\*Website:\*\* (.+)/g,
      '<br><div style="margin-top: 15px; padding: 10px; background-color: #f8f9fa; border-left: 4px solid #dc3545;"><strong>Liên hệ:</strong><br><strong>Email:</strong> <a href="mailto:$1" style="color: #0066cc;">$1</a> | <strong>Điện thoại:</strong> $2 | <strong>Website:</strong> <a href="http://$3" style="color: #0066cc;">$3</a></div>'
    );

    // Ensure proper bullet point indentation
    html = html.replace(/^(\s{3})([•-]) (.+)/gm, '<div style="margin-left: 20px;">$2 $3</div>');

    // Wrap in simple div with natural email styling
    return `<div style="font-family: arial, sans-serif; font-size: 14px; line-height: 1.6; color: #000000;">${html}</div>`;
  }

  /**
   * Convert HTML to plaintext
   */
  static htmlToPlaintext(html: string): string {
    if (!html) return '';

    return html
      // Remove HTML tags
      .replace(/<script[^>]*>.*?<\/script>/gi, '')
      .replace(/<style[^>]*>.*?<\/style>/gi, '')
      .replace(/<[^>]*>/g, '')

      // Decode HTML entities
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&nbsp;/g, ' ')

      // Fix whitespace
      .replace(/\s+/g, ' ')
      .replace(/\n\s*\n/g, '\n\n')
      .trim();
  }

  /**
   * Detect if content is HTML or plaintext
   */
  static detectFormat(content: string): 'html' | 'text' {
    if (!content) return 'text';

    // Simple HTML detection
    const htmlTags = /<[^>]+>/;
    const hasHtmlStructure = content.includes('<!DOCTYPE') || content.includes('<html') || content.includes('<body>');

    return (htmlTags.test(content) || hasHtmlStructure) ? 'html' : 'text';
  }

  /**
   * Process template content and return both formats
   */
  static processTemplate(content: string): EmailContent {
    const originalFormat = this.detectFormat(content);

    if (originalFormat === 'html') {
      return {
        html: content,
        text: this.htmlToPlaintext(content),
        originalFormat: 'html'
      };
    } else {
      return {
        text: content,
        html: this.plaintextToHtml(content),
        originalFormat: 'text'
      };
    }
  }

  /**
   * Get content in specified format
   */
  static getContent(template: EmailContent, format: 'html' | 'text'): string {
    return format === 'html' ? template.html : template.text;
  }

  /**
   * Convert template with variables substitution
   */
  static renderTemplate(
    content: string,
    variables: Record<string, any>,
    outputFormat: 'html' | 'text' = 'html'
  ): string {
    // First substitute variables
    let rendered = content;
    for (const [key, value] of Object.entries(variables)) {
      const regex = new RegExp(`\\{\\{${key}\\}\\}`, 'g');
      rendered = rendered.replace(regex, String(value || ''));
    }

    // Then convert format if needed
    const processed = this.processTemplate(rendered);
    return this.getContent(processed, outputFormat);
  }

  /**
   * Enhanced plaintext to HTML for completely natural email appearance
   */
  static enhancedPlaintextToHtml(plaintext: string): string {
    // Use the same natural conversion as the main function
    return this.plaintextToHtml(plaintext);
  }
}