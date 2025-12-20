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
   * Generate dynamic signature from company_contacts data
   */
  static generateDynamicSignature(
    hrContact: {
      full_name?: string;
      title?: string;
      phone?: string;
      email?: string;
      hrManagerName?: string;
      hrManagerTitle?: string;
      contactPhone?: string;
      companyEmail?: string;
    },
    companyInfo: {
      company_name?: string;
      website?: string;
      address?: string;
      companyName?: string;
      companyAddress?: string;
      companyWebsite?: string;
      companyBranchAddress?: string;
      companyTaxCode?: string;
      companyPhone?: string;
      companyLogoUrl?: string;
    }
  ): string {
    // Import environment config for dynamic URL loading
    // Use dynamic import to avoid circular dependencies
    const getLogoUrl = () => {
      if (typeof window !== 'undefined') {
        // Browser environment - auto-detect from current URL
        const currentOrigin = window.location.origin;
        return `${currentOrigin}/logo-ktt-do.png`;
      } else {
        // Server-side environment - use environment detection
        const environment = process.env.NODE_ENV || 'development';
        const environmentUrls = {
          development: 'http://localhost:8080',
          production: 'https://hrflow.kienthanhtin.com',
          staging: 'https://staging-hrflow.kienthanhtin.com'
        };
        const baseUrl = environmentUrls[environment as keyof typeof environmentUrls] || environmentUrls.development;
        return `${baseUrl}/logo-ktt-do.png`;
      }
    };

    const fallbackLogoUrl = getLogoUrl();

    // Clean values to avoid "undefined" display
    const cleanValue = (value: any) => value && value !== 'undefined' ? value : '';

    // Use absolute URL for logo to ensure it displays in email clients
    const getBaseUrl = () => {
      if (typeof window !== 'undefined') {
        return window.location.origin;
      } else {
        const environment = process.env.NODE_ENV || 'development';
        const environmentUrls = {
          development: 'http://localhost:8080',
          production: 'https://hrflow.kienthanhtin.com',
          staging: 'https://staging-hrflow.kienthanhtin.com'
        };
        return environmentUrls[environment as keyof typeof environmentUrls] || environmentUrls.development;
      }
    };

    const logoUrl = companyInfo?.companyLogoUrl
      ? (companyInfo.companyLogoUrl.startsWith('http') ? companyInfo.companyLogoUrl : `${getBaseUrl()}${companyInfo.companyLogoUrl}`)
      : fallbackLogoUrl;

    // Use requested defaults if data is missing
    const hrName = cleanValue(hrContact?.hrManagerName || hrContact?.full_name);
    const hrTitle = cleanValue(hrContact?.hrManagerTitle || hrContact?.title);
    const hrPhone = cleanValue(hrContact?.contactPhone || hrContact?.phone);
    const hrEmail = cleanValue(hrContact?.companyEmail || hrContact?.email);

    const companyName = cleanValue(companyInfo?.companyName || companyInfo?.company_name);
    const branchAddress = cleanValue(companyInfo?.companyBranchAddress || companyInfo?.address);
    const companyAddress = cleanValue(companyInfo?.companyAddress || companyInfo?.address);
    const taxCode = cleanValue(companyInfo?.companyTaxCode);
    const companyPhone = cleanValue(companyInfo?.companyPhone);

    const taxCodeDisplay = taxCode ? `Mã số thuế: ${taxCode}, ` : '';
    const phoneDisplay = companyPhone ? `Điện thoại: ${companyPhone}` : '';

    return `Trân trọng,<br><br>
<table style="width: 100%; max-width: 600px; border-collapse: collapse; font-family: Arial, sans-serif;">
  <tr>
    <td style="vertical-align: middle; width: 120px; padding-right: 20px;">
      <img src="${logoUrl}" alt="Logo" style="width: 120px; height: auto; display: block;">
    </td>
    <td style="vertical-align: top;">
      <div style="font-size: 13px; line-height: 1.6; color: #000;">
        <strong style="font-size: 14px;">${hrName}</strong> - ${hrTitle}<br>
        Di động: <strong>${hrPhone}</strong><br>
        Email: <a href="mailto:${hrEmail}" style="color: #000; text-decoration: underline;">${hrEmail}</a><br>
        Chi nhánh: ${branchAddress}
      </div>
    </td>
  </tr>
  <tr>
    <td colspan="2" style="padding-top: 15px;">
      <hr style="border: none; border-top: 1px solid #eee; margin: 0 0 10px 0;">
      <div style="font-size: 13px; line-height: 1.6; color: #000;">
        <strong style="font-size: 14px;">${companyName}</strong><br>
        Địa chỉ: <span style="color: #3b82f6;">${companyAddress}</span><br>
        ${taxCodeDisplay}${phoneDisplay}
      </div>
    </td>
  </tr>
</table>`;
  }

  /**
   * Convert plaintext to natural HTML with smart formatting (like manual email composition)
   */
  static plaintextToHtml(plaintext: string, dynamicSignature?: string): string {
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

    // 3. Fix wrong contact variables and info - PRESERVE VARIABLES for later substitution
    // Only fix hardcoded values, not variables
    html = html.replace(/Hr Team\s*–\s*0123456789/g, '{{contactPerson}} – {{contactPhone}}');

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

    // 10. Enhanced signature replacement with DYNAMIC data from company_contacts

    // Use dynamic signature nếu được cung cấp, nếu không thì fallback
    console.log('🔍 EmailFormatConverter signature info:', {
      hasDynamicSignature: !!dynamicSignature,
      dynamicSignatureLength: dynamicSignature?.length || 0
    });

    // Generate fallback signature with correct logo URL
    const logoSignature = dynamicSignature || this.generateDynamicSignature({}, {});

    console.log('📧 Using signature:', logoSignature.substring(0, 100) + '...');

    // COMPREHENSIVE signature patterns to catch all template variations
    // We want to replace the entire signature section starting from "Trân trọng,"

    // Pattern 1: Standard template signature from database
    html = html.replace(
      /(Trân trọng,<br><br>{{hrManagerName}}, {{hrManagerTitle}}<br>Bộ phận Hành chính – Nhân sự<br>{{companyName}})/g,
      logoSignature
    );

    // Pattern 2: With strong tags
    html = html.replace(
      /(Trân trọng,<br><br>Phòng Nhân sự<br>Bộ phận Hành chính – Nhân sự<br><strong>CÔNG TY TNHH KIÊN THÀNH TÍN<\/strong>)/g,
      logoSignature
    );

    // Pattern 3: Without strong tags
    html = html.replace(
      /(Trân trọng,<br><br>Phòng Nhân sự<br>Bộ phận Hành chính – Nhân sự<br>CÔNG TY TNHH KIÊN THÀNH TÍN)/g,
      logoSignature
    );

    // Pattern 4: Direct HR name format
    html = html.replace(
      /(Trân trọng,<br><br>Trần Thúy Ngọc - Nhân viên Nhân sự hành chính<br>Di động: 0919 534 349<br>Email: nhansu@kienthanhtin\.com)/g,
      logoSignature
    );

    // Pattern 5: Template format with variables
    html = html.replace(
      /(Trân trọng,<br><br>[^<]*<br>Bộ phận Hành chính – Nhân sự<br>[^<]*)/g,
      logoSignature
    );

    // Pattern 6: Simple signature
    html = html.replace(
      /(Trân trọng,<br><br>Phòng Nhân sự<br>Bộ phận Hành chính – Nhân sự)$/,
      logoSignature
    );

    // Pattern 7: Any signature ending with contact footer
    html = html.replace(
      /(Trân trọng,<br><br>[\s\S]*?CÔNG TY TNHH KIÊN THÀNH TÍN[\s\S]*?email:\s*[^<]*@kienthanhtin\.com[\s\S]*?Website:\s*[^<]*kienthanhtin\.com)/gi,
      logoSignature
    );

    // Pattern 8: Catch-all for "Trân trọng," at the end
    if (!html.includes(logoSignature.substring(0, 20))) {
      html = html.replace(/(Trân trọng,.*)$/s, logoSignature);
    }

    // 11. FINAL "Liên hệ" cleanup after HTML conversion
    html = html.replace(/<br><br>Liên hệ:[\s\S]*$/g, '');
    html = html.replace(/<br>Liên hệ:[\s\S]*$/g, '');
    html = html.replace(/Liên hệ:[\s\S]*$/g, '');
    html = html.replace(/Liên hệ:<br>[\s\S]*$/g, '');

    // 12. Clean up multiple consecutive breaks
    html = html.replace(/(<br>){3,}/g, '<br><br>');

    // 13. Ensure proper bullet point indentation with forced black color
    html = html.replace(/(\s{3})([•-]) (.+)/g, '<div style="margin-left: 20px; color: #000000 !important;">$2 $3</div>');

    // 14. Clean color fixing - Ensure proper black color without breaking email clients
    // Remove any conflicting color styles first
    html = html.replace(/color:\s*[^#;!][^;!]*;/g, '');
    html = html.replace(/color:\s*rgb\([^)]*\);?/g, '');

    // 15. Apply consistent black color properly for email clients
    html = html.replace(/<(strong|b)([^>]*?)>/g, '<$1$2 style="color: #000000; font-weight: bold;">');
    html = html.replace(/<(span|div|p)([^>]*?)>/g, '<$1$2 style="color: #000000;">');
    html = html.replace(/<a([^>]*?)>/g, '<a$1 style="color: #000000; text-decoration: underline;">');

    // 16. Wrap in natural email layout - NO max-width constraint for mobile-friendly emails
    // FIXED: Use standard color property without !important for better email client compatibility
    return `<div style="font-family: Arial, sans-serif; font-size: 14px; line-height: 1.6; color: #000000;">${html}</div>`;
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
    variables: Record<string, string | number | boolean>,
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