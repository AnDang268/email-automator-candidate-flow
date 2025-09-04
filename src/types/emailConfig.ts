export interface EmailConfig {
  id: string;
  config_name: string;
  email_method: 'N8N' | 'DIRECT';
  is_active: boolean;
  
  // SMTP Configuration
  smtp_host?: string;
  smtp_port?: number;
  smtp_username?: string;
  smtp_password?: string;
  smtp_from_email?: string;
  smtp_from_name?: string;
  smtp_use_tls?: boolean;
  smtp_use_ssl?: boolean;
  
  // N8N Configuration
  n8n_webhook_url?: string;
  
  // Rate limiting
  max_emails_per_hour?: number;
  max_emails_per_day?: number;
  
  // Template settings
  support_html?: boolean;
  support_plaintext?: boolean;
  
  // Metadata
  description?: string;
  created_at: string;
  updated_at: string;
  created_by?: string;
}

export interface EmailConfigInsert {
  config_name: string;
  email_method: 'N8N' | 'DIRECT';
  is_active?: boolean;
  smtp_host?: string;
  smtp_port?: number;
  smtp_username?: string;
  smtp_password?: string;
  smtp_from_email?: string;
  smtp_from_name?: string;
  smtp_use_tls?: boolean;
  smtp_use_ssl?: boolean;
  n8n_webhook_url?: string;
  max_emails_per_hour?: number;
  max_emails_per_day?: number;
  support_html?: boolean;
  support_plaintext?: boolean;
  description?: string;
}

export interface EmailConfigUpdate extends Partial<EmailConfigInsert> {
  id: string;
}

export interface SMTPTestResult {
  success: boolean;
  message: string;
  host?: string;
  port?: number;
  username?: string;
  use_tls?: boolean;
}

export interface EmailProvider {
  name: string;
  smtp_host: string;
  smtp_port: number;
  smtp_use_tls: boolean;
  smtp_use_ssl: boolean;
  description: string;
  setup_guide?: string;
}

// Common email providers
export const EMAIL_PROVIDERS: EmailProvider[] = [
  {
    name: 'Gmail',
    smtp_host: 'smtp.gmail.com',
    smtp_port: 587,
    smtp_use_tls: true,
    smtp_use_ssl: false,
    description: 'Google Gmail SMTP',
    setup_guide: 'Cần bật 2FA và tạo App Password'
  },
  {
    name: 'Outlook/Hotmail',
    smtp_host: 'smtp-mail.outlook.com',
    smtp_port: 587,
    smtp_use_tls: true,
    smtp_use_ssl: false,
    description: 'Microsoft Outlook SMTP',
    setup_guide: 'Sử dụng email và password thông thường'
  },
  {
    name: 'Yahoo Mail',
    smtp_host: 'smtp.mail.yahoo.com',
    smtp_port: 587,
    smtp_use_tls: true,
    smtp_use_ssl: false,
    description: 'Yahoo Mail SMTP',
    setup_guide: 'Cần bật 2FA và tạo App Password'
  },
  {
    name: 'SendGrid',
    smtp_host: 'smtp.sendgrid.net',
    smtp_port: 587,
    smtp_use_tls: true,
    smtp_use_ssl: false,
    description: 'SendGrid SMTP Service',
    setup_guide: 'Sử dụng API Key làm password'
  },
  {
    name: 'Mailgun',
    smtp_host: 'smtp.mailgun.org',
    smtp_port: 587,
    smtp_use_tls: true,
    smtp_use_ssl: false,
    description: 'Mailgun SMTP Service',
    setup_guide: 'Sử dụng domain và API Key'
  },
  {
    name: 'Custom SMTP',
    smtp_host: '',
    smtp_port: 587,
    smtp_use_tls: true,
    smtp_use_ssl: false,
    description: 'Cấu hình SMTP tùy chỉnh',
    setup_guide: 'Nhập thông tin SMTP server của bạn'
  }
];
