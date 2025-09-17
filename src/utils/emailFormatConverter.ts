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
   * Convert plaintext to HTML with proper formatting
   */
  static plaintextToHtml(plaintext: string): string {
    if (!plaintext) return '';

    let html = plaintext
      // Escape HTML characters
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;')

      // Convert line breaks
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')
      .replace(/\n\n/g, '</p><p>')
      .replace(/\n/g, '<br>')

      // Handle special formatting
      .replace(/═+/g, '<hr style="border: 1px solid #333; margin: 15px 0;">')
      .replace(/>>>\s*(.+?)\s*<<</g, '<div style="background: #e3f2fd; padding: 10px; border: 2px solid #2196f3; text-align: center; font-weight: bold; margin: 15px 0;">$1</div>')
      .replace(/•\s*(.+)/g, '<li style="margin: 5px 0;">$1</li>')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>');

    // Wrap paragraphs
    html = '<p>' + html + '</p>';

    // Fix multiple paragraphs
    html = html.replace(/<p><\/p>/g, '');

    // Handle lists
    html = html.replace(/(<li[^>]*>.*?<\/li>)/gs, (match) => {
      return `<ul style="margin: 10px 0; padding-left: 20px;">${match}</ul>`;
    });

    // Add basic HTML structure
    return `<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Email</title>
    <style>
        body {
            font-family: "Times New Roman", serif;
            line-height: 1.6;
            color: #333;
            max-width: 800px;
            margin: 0 auto;
            padding: 20px;
            background-color: #ffffff;
        }
        .header { text-align: center; margin-bottom: 30px; }
        .title { font-size: 24px; font-weight: bold; margin-bottom: 10px; color: #000; }
        .signature { margin-top: 30px; }
        .footer { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; font-size: 14px; color: #666; }
        hr { border: 1px solid #333; margin: 15px 0; }
        strong { color: #000; }
    </style>
</head>
<body>
    ${html}
</body>
</html>`;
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
   * Enhanced plaintext to HTML for email templates
   */
  static enhancedPlaintextToHtml(plaintext: string): string {
    if (!plaintext) return '';

    let html = plaintext;

    // Preserve line breaks and structure
    html = html
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n');

    // Convert email header (THƯ MỜI PHỎNG VẤN)
    html = html.replace(/^([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ\s]+)$/gm,
      '<div class="title">$1</div>');

    // Convert separator lines
    html = html.replace(/^═+$/gm, '<div class="divider"></div>');

    // Convert company name (CÔNG TY TNHH...)
    html = html.replace(/^(CÔNG TY[^:\n]+)$/gm, '<div class="company-name">$1</div>');

    // Convert section headers
    html = html.replace(/^([A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ\s]+):?\s*$/gm,
      '<div class="section-title">$1</div>');

    // Convert bullet points
    html = html.replace(/^•\s*(.+)$/gm, '<div class="info-item"><strong>•</strong> $1</div>');

    // Convert highlight sections (>>> content <<<)
    html = html.replace(/>>>\s*(.+?)\s*<<</g,
      '<div class="position-highlight">$1</div>');

    // Convert paragraphs
    html = html.split('\n\n').map(paragraph => {
      if (paragraph.trim() &&
          !paragraph.includes('<div') &&
          !paragraph.includes('═')) {
        return `<p>${paragraph.trim()}</p>`;
      }
      return paragraph;
    }).join('\n\n');

    // Add HTML structure
    return `<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Email Template</title>
    <style>
        body {
            font-family: "Times New Roman", serif;
            line-height: 1.6;
            color: #333;
            max-width: 800px;
            margin: 0 auto;
            padding: 20px;
            background-color: #ffffff;
        }
        .title {
            font-size: 24px;
            font-weight: bold;
            text-transform: uppercase;
            text-align: center;
            margin-bottom: 10px;
            color: #000;
        }
        .divider {
            border-top: 2px solid #000;
            margin: 20px 0;
        }
        .company-name {
            font-size: 18px;
            font-weight: bold;
            text-align: center;
            margin-bottom: 20px;
        }
        .section-title {
            font-weight: bold;
            font-size: 16px;
            margin: 25px 0 15px 0;
            color: #000;
        }
        .info-item {
            margin: 8px 0;
            padding-left: 20px;
        }
        .info-item strong {
            color: #000;
        }
        .position-highlight {
            background-color: #e3f2fd;
            padding: 10px;
            border: 2px solid #2196f3;
            text-align: center;
            font-weight: bold;
            font-size: 18px;
            margin: 20px 0;
        }
        .signature {
            margin-top: 30px;
        }
        .footer {
            text-align: center;
            margin-top: 30px;
            padding-top: 20px;
            border-top: 1px solid #ddd;
            font-size: 14px;
            color: #666;
        }
        p {
            margin: 10px 0;
        }
    </style>
</head>
<body>
    ${html}
</body>
</html>`;
  }
}