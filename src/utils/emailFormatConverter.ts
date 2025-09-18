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

    // No title/company formatting - emails start directly with "Kính gửi"

    // Auto-bold ALL variables {{}} per hr_email_rules_updated (1).md
    // This ensures variables are bold when rendered, but preserves the template format
    html = html.replace(/\{\{([^}]+)\}\}/g, '<strong>{{$1}}</strong>');

    // Bold other important text but remove ** markers
    html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

    // Bold company name when it appears
    html = html.replace(/(Công ty TNHH Kiên Thành Tín|CÔNG TY TNHH KIÊN THÀNH TÍN|Kiên Thành Tín)/g, '<strong>$1</strong>');

    // Convert to simple HTML with natural line breaks
    html = html
      .replace(/\n\n/g, '<br><br>')  // Double line breaks for paragraphs
      .replace(/\n/g, '<br>');       // Single line breaks

    // Enhanced signature replacement with proper logo table format (matches HR rules exactly)
    html = html.replace(
      /(Trân trọng,<br><br>Phòng Nhân sự<br>Bộ phận Hành chính – Nhân sự<br><strong>CÔNG TY TNHH KIÊN THÀNH TÍN<\/strong>)/g,
      'Trân trọng,<br><br><table style="margin-top: 20px; width: 100%;"><tr><td style="vertical-align: top; width: 80px; padding-right: 15px;"><img src="/574c0b7c-dfa8-4ad0-9b8f-866cde134d3e.png" alt="Kiên Thành Tín Logo" style="width: 80px;"></td><td style="vertical-align: top;"><div style="font-size: 12px; line-height: 1.4; color: #000;"><strong>Trần Thùy Ngọc</strong> - Nhân viên Nhân sự hành chính<br>Di động: <strong>0919 534 349</strong><br>Email: <a href="mailto:nhansu@kienthanhtin.com">nhansu@kienthanhtin.com</a><br>Chi nhánh 1: 66 An Dương Vương, Phường An Lạc A, Quận Bình Tân, TP Hồ Chí Minh<br><br><hr style="border: none; border-top: 1px solid #ccc; margin: 10px 0;"><strong>CÔNG TY TNHH KIÊN THÀNH TÍN</strong><br>Địa chỉ: 30 đường số 5, Phường 11, Quận 6, TPHCM<br>Mã số thuế: 0311814107, Điện thoại: (028) 3751 9135</div></td></tr></table>'
    );

    // Also match the plain text version
    html = html.replace(
      /(Trân trọng,<br><br>Phòng Nhân sự<br>Bộ phận Hành chính – Nhân sự<br>CÔNG TY TNHH KIÊN THÀNH TÍN)/g,
      'Trân trọng,<br><br><table style="margin-top: 20px; width: 100%;"><tr><td style="vertical-align: top; width: 80px; padding-right: 15px;"><img src="/574c0b7c-dfa8-4ad0-9b8f-866cde134d3e.png" alt="Kiên Thành Tín Logo" style="width: 80px;"></td><td style="vertical-align: top;"><div style="font-size: 12px; line-height: 1.4; color: #000;"><strong>Trần Thùy Ngọc</strong> - Nhân viên Nhân sự hành chính<br>Di động: <strong>0919 534 349</strong><br>Email: <a href="mailto:nhansu@kienthanhtin.com">nhansu@kienthanhtin.com</a><br>Chi nhánh 1: 66 An Dương Vương, Phường An Lạc A, Quận Bình Tân, TP Hồ Chí Minh<br><br><hr style="border: none; border-top: 1px solid #ccc; margin: 10px 0;"><strong>CÔNG TY TNHH KIÊN THÀNH TÍN</strong><br>Địa chỉ: 30 đường số 5, Phường 11, Quận 6, TPHCM<br>Mã số thuế: 0311814107, Điện thoại: (028) 3751 9135</div></td></tr></table>'
    );

    // AGGRESSIVE "Liên hệ" REMOVAL - Multiple patterns and approaches

    // Remove "Liên hệ" sections in all possible formats
    html = html.replace(/<br><br>Liên hệ:[\s\S]*$/g, ''); // At end of email
    html = html.replace(/<br>Liên hệ:[\s\S]*$/g, ''); // At end with single break
    html = html.replace(/Liên hệ:[\s\S]*$/g, ''); // At very end

    // Remove contact sections before table/signature
    html = html.replace(/Liên hệ:[\s\S]*?(?=<br><br><table)/g, '');
    html = html.replace(/Liên hệ:[\s\S]*?(?=<table)/g, '');

    // Remove specific contact info patterns
    html = html.replace(/Liên hệ:<br>Email:[^<]*\|[^<]*\|[^<]*/g, '');
    html = html.replace(/Liên hệ:<br>.*?nhansu@kienthanhtin\.com.*$/g, '');
    html = html.replace(/Liên hệ:<br>.*?0919 534 349.*$/g, '');

    // Remove any leftover contact patterns
    html = html.replace(/<br><br>Liên hệ:.*$/g, '');
    html = html.replace(/<br>Liên hệ:.*$/g, '');

    // Also replace wrong contact info with correct info
    html = html.replace(/Hr Team – 0123456789/g, 'Trần Thùy Ngọc – 0919 534 349');
    html = html.replace(/{{contactPerson}} – {{contactPhone}}/g, 'Trần Thùy Ngọc – 0919 534 349');

    // Clean up multiple consecutive breaks
    html = html.replace(/(<br>){3,}/g, '<br><br>');

    // Ensure proper bullet point indentation
    html = html.replace(/(\s{3})([•-]) (.+)/g, '<div style="margin-left: 20px; color: #000;">$2 $3</div>');

    // Force ALL text to be black - override any existing colors
    html = html.replace(/color:\s*[^;]+;/g, 'color: #000000;');
    html = html.replace(/style="([^"]*)"/, (match, styles) => {
      return `style="${styles.replace(/color:\s*[^;]+;?/g, '')} color: #000000;"`;
    });

    // Wrap in simple div with natural email styling - ensure all text is black
    return `<div style="font-family: Arial, sans-serif; font-size: 14px; line-height: 1.6; color: #000000; max-width: 600px;">${html}</div>`;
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
    // First substitute variables with bold formatting for HTML
    let rendered = content;
    for (const [key, value] of Object.entries(variables)) {
      const regex = new RegExp(`\\{\\{${key}\\}\\}`, 'g');
      const replacement = String(value || '');

      if (outputFormat === 'html') {
        // Make substituted variables bold in HTML
        rendered = rendered.replace(regex, `<strong>${replacement}</strong>`);
      } else {
        // Plain text substitution
        rendered = rendered.replace(regex, replacement);
      }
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