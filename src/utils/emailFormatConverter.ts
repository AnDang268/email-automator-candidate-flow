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

    // BULLETPROOF CLEANUP - Fix all template issues at runtime

    // 1. Remove any existing HTML tags completely
    html = html.replace(/<[^>]*>/g, '');

    // 2. COMPREHENSIVE "Liên hệ" REMOVAL - ALL patterns
    html = html.replace(/\r?\n\r?\nLiên hệ:[\s\S]*$/g, ''); // At end with line breaks
    html = html.replace(/\r?\nLiên hệ:[\s\S]*$/g, ''); // At end with single break
    html = html.replace(/Liên hệ:[\s\S]*$/g, ''); // At very end
    html = html.replace(/Liên hệ:[^}]*nhansu@kienthanhtin\.com[^}]*www\.kienthanhtin\.com/g, ''); // Full contact section
    html = html.replace(/Liên hệ:[^}]*Email:[^}]*Điện thoại:[^}]*Website:[^}]*/g, ''); // Contact with pipes

    // 3. Fix wrong contact variables and info
    html = html.replace(/{{contactPerson}}\s*–\s*{{contactPhone}}/g, 'Trần Thùy Ngọc – 0919 534 349');
    html = html.replace(/Hr Team\s*–\s*0123456789/g, 'Trần Thùy Ngọc – 0919 534 349');
    html = html.replace(/{{interviewLocation}}/g, '66 An Dương Vương, P. An Lạc, TP. HCM');

    // 4. Remove ALL separator lines and decorations
    html = html.replace(/^[═\-_*]+$/gm, '');
    html = html.replace(/^[│┌┐└┘├┤┬┴┼]+$/gm, '');

    // 5. Normalize line breaks
    html = html.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    html = html.replace(/\n\s*\n\s*\n/g, '\n\n');

    // 6. Auto-bold ALL variables {{}} per hr_email_rules_updated (1).md
    html = html.replace(/\{\{([^}]+)\}\}/g, '<strong>{{$1}}</strong>');

    // 7. Bold other important text but remove ** markers
    html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

    // 8. Bold company name when it appears
    html = html.replace(/(Công ty TNHH Kiên Thành Tín|CÔNG TY TNHH KIÊN THÀNH TÍN|Kiên Thành Tín)/g, '<strong>$1</strong>');

    // 9. Convert to simple HTML with natural line breaks
    html = html
      .replace(/\n\n/g, '<br><br>')  // Double line breaks for paragraphs
      .replace(/\n/g, '<br>');       // Single line breaks

    // 10. Enhanced signature replacement with NEW KTT RED LOGO and full-width natural layout
    html = html.replace(
      /(Trân trọng,<br><br>Phòng Nhân sự<br>Bộ phận Hành chính – Nhân sự<br><strong>CÔNG TY TNHH KIÊN THÀNH TÍN<\/strong>)/g,
      'Trân trọng,<br><br><table style="margin-top: 20px; width: 100%;"><tr><td style="vertical-align: top; width: 80px; padding-right: 15px;"><img src="/logo-ktt-do.png" alt="Kiên Thành Tín Logo" style="width: 80px; color: #000000;"></td><td style="vertical-align: top;"><div style="font-size: 12px; line-height: 1.4; color: #000000 !important;"><strong style="color: #000000 !important;">Trần Thùy Ngọc</strong> - Nhân viên Nhân sự hành chính<br>Di động: <strong style="color: #000000 !important;">0919 534 349</strong><br>Email: <a href="mailto:nhansu@kienthanhtin.com" style="color: #000000 !important; text-decoration: underline;">nhansu@kienthanhtin.com</a><br>Chi nhánh 1: 66 An Dương Vương, Phường An Lạc A, Quận Bình Tân, TP Hồ Chí Minh<br><br><hr style="border: none; border-top: 1px solid #ccc; margin: 10px 0;"><strong style="color: #000000 !important;">CÔNG TY TNHH KIÊN THÀNH TÍN</strong><br>Địa chỉ: 30 đường số 5, Phường 11, Quận 6, TPHCM<br>Mã số thuế: 0311814107, Điện thoại: (028) 3751 9135</div></td></tr></table>'
    );

    // Also match the plain text version
    html = html.replace(
      /(Trân trọng,<br><br>Phòng Nhân sự<br>Bộ phận Hành chính – Nhân sự<br>CÔNG TY TNHH KIÊN THÀNH TÍN)/g,
      'Trân trọng,<br><br><table style="margin-top: 20px; width: 100%;"><tr><td style="vertical-align: top; width: 80px; padding-right: 15px;"><img src="/logo-ktt-do.png" alt="Kiên Thành Tín Logo" style="width: 80px; color: #000000;"></td><td style="vertical-align: top;"><div style="font-size: 12px; line-height: 1.4; color: #000000 !important;"><strong style="color: #000000 !important;">Trần Thùy Ngọc</strong> - Nhân viên Nhân sự hành chính<br>Di động: <strong style="color: #000000 !important;">0919 534 349</strong><br>Email: <a href="mailto:nhansu@kienthanhtin.com" style="color: #000000 !important; text-decoration: underline;">nhansu@kienthanhtin.com</a><br>Chi nhánh 1: 66 An Dương Vương, Phường An Lạc A, Quận Bình Tân, TP Hồ Chí Minh<br><br><hr style="border: none; border-top: 1px solid #ccc; margin: 10px 0;"><strong style="color: #000000 !important;">CÔNG TY TNHH KIÊN THÀNH TÍN</strong><br>Địa chỉ: 30 đường số 5, Phường 11, Quận 6, TPHCM<br>Mã số thuế: 0311814107, Điện thoại: (028) 3751 9135</div></td></tr></table>'
    );

    // 11. FINAL "Liên hệ" cleanup after HTML conversion
    html = html.replace(/<br><br>Liên hệ:[\s\S]*$/g, '');
    html = html.replace(/<br>Liên hệ:[\s\S]*$/g, '');
    html = html.replace(/Liên hệ:[\s\S]*$/g, '');
    html = html.replace(/Liên hệ:<br>[\s\S]*$/g, '');

    // 12. Clean up multiple consecutive breaks
    html = html.replace(/(<br>){3,}/g, '<br><br>');

    // 13. Ensure proper bullet point indentation with forced black color
    html = html.replace(/(\s{3})([•-]) (.+)/g, '<div style="margin-left: 20px; color: #000000 !important;">$2 $3</div>');

    // 14. AGGRESSIVE color fixing - Force ALL text to be black
    html = html.replace(/color:\s*[^;!]+;/g, 'color: #000000 !important;');
    html = html.replace(/color:\s*[^;!]+!important;/g, 'color: #000000 !important;');

    // 15. Force black color on all remaining elements
    html = html.replace(/<(strong|span|div|p|td|th|a)([^>]*?)>/g, (match, tag, attrs) => {
      // Remove existing color styles and add black
      const cleanAttrs = attrs.replace(/color:\s*[^;"]+;?/g, '');
      const styleMatch = cleanAttrs.match(/style="([^"]*)"/);
      if (styleMatch) {
        const existingStyle = styleMatch[1];
        const newStyle = `${existingStyle}${existingStyle.endsWith(';') ? '' : ';'} color: #000000 !important;`;
        return `<${tag}${cleanAttrs.replace(/style="[^"]*"/, `style="${newStyle}"`)}>`;
      } else {
        return `<${tag}${cleanAttrs} style="color: #000000 !important;">`;
      }
    });

    // 16. Wrap in natural email layout - NO max-width constraint for mobile-friendly emails
    return `<div style="font-family: Arial, sans-serif; font-size: 14px; line-height: 1.6; color: #000000 !important;">${html}</div>`;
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