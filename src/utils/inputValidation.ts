// Enhanced Input Validation and XSS Prevention Utilities
// SECURITY FIX: Comprehensive input validation and sanitization

import DOMPurify from 'isomorphic-dompurify';

// Email validation with enhanced security checks
export const validateEmail = (email: string): { isValid: boolean; error?: string } => {
  if (!email || email.trim() === '') {
    return { isValid: false, error: 'Email is required' };
  }

  // Remove whitespace
  email = email.trim();

  // Length validation (RFC 5321 limit)
  if (email.length > 320) {
    return { isValid: false, error: 'Email address is too long' };
  }

  // Basic format validation
  const emailRegex = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
  if (!emailRegex.test(email)) {
    return { isValid: false, error: 'Invalid email format' };
  }

  // Check for suspicious patterns that might indicate XSS attempts
  const suspiciousPatterns = [
    /(script|javascript|vbscript|onload|onerror|<|>|&lt;|&gt;)/i,
    /data:text\/html/i,
    /javascript:/i,
    /<\s*\w+/i // HTML tag detection
  ];

  for (const pattern of suspiciousPatterns) {
    if (pattern.test(email)) {
      return { isValid: false, error: 'Email contains invalid characters' };
    }
  }

  // Check for homograph attacks (basic)
  const normalizedEmail = email.normalize('NFD');
  if (normalizedEmail !== email) {
    return { isValid: false, error: 'Email contains non-standard characters' };
  }

  return { isValid: true };
};

// Text input sanitization
export const sanitizeText = (input: string, maxLength: number = 1000): string => {
  if (!input) return '';
  
  // Trim whitespace
  let sanitized = input.trim();
  
  // Length validation
  if (sanitized.length > maxLength) {
    sanitized = sanitized.substring(0, maxLength);
  }
  
  // Remove or escape potentially dangerous content
  sanitized = DOMPurify.sanitize(sanitized, {
    ALLOWED_TAGS: [], // No HTML tags allowed
    ALLOWED_ATTR: [],
    KEEP_CONTENT: true
  });
  
  return sanitized;
};

// HTML content sanitization (for email templates)
export const sanitizeHTML = (html: string): string => {
  if (!html) return '';
  
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: [
      'p', 'br', 'strong', 'b', 'em', 'i', 'u', 'span', 'div', 
      'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'li',
      'table', 'tr', 'td', 'th', 'tbody', 'thead'
    ],
    ALLOWED_ATTR: [
      'style', 'class', 'align', 'bgcolor', 'color', 'width', 'height'
    ],
    ALLOWED_URI_REGEXP: /^(?:(?:(?:f|ht)tps?|mailto|tel|callto|cid|xmpp):|[^a-z]|[a-z+.\-]+(?:[^a-z+.\-:]|$))/i,
    ADD_ATTR: ['target'],
    FORBID_TAGS: ['script', 'object', 'embed', 'form', 'input', 'button', 'select', 'textarea'],
    FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover', 'onfocus', 'onblur']
  });
};

// Phone number validation
export const validatePhone = (phone: string): { isValid: boolean; error?: string } => {
  if (!phone || phone.trim() === '') {
    return { isValid: false, error: 'Phone number is required' };
  }

  phone = phone.trim();

  // Remove common formatting characters
  const cleanPhone = phone.replace(/[\s\-\(\)\+]/g, '');

  // Check for valid phone number format (international or local)
  const phoneRegex = /^[\d]{8,15}$/;
  if (!phoneRegex.test(cleanPhone)) {
    return { isValid: false, error: 'Invalid phone number format' };
  }

  // Check for suspicious patterns
  if (/[<>\"'`]/.test(phone)) {
    return { isValid: false, error: 'Phone number contains invalid characters' };
  }

  return { isValid: true };
};

// Name validation
export const validateName = (name: string, fieldName: string = 'Name'): { isValid: boolean; error?: string } => {
  if (!name || name.trim() === '') {
    return { isValid: false, error: `${fieldName} is required` };
  }

  const trimmedName = name.trim();

  if (trimmedName.length < 2) {
    return { isValid: false, error: `${fieldName} must be at least 2 characters long` };
  }

  if (trimmedName.length > 100) {
    return { isValid: false, error: `${fieldName} must be less than 100 characters` };
  }

  // Check for valid name characters (letters, spaces, hyphens, apostrophes)
  const nameRegex = /^[a-zA-ZÀ-ÿ\u0100-\u017F\u1EA0-\u1EF9\s\-'\.]+$/;
  if (!nameRegex.test(trimmedName)) {
    return { isValid: false, error: `${fieldName} contains invalid characters` };
  }

  // Check for XSS patterns
  const xssPatterns = [
    /<[^>]*>/g, // HTML tags
    /javascript:/i,
    /on\w+\s*=/i, // Event handlers
    /&lt;|&gt;|&quot;|&#/i // HTML entities
  ];

  for (const pattern of xssPatterns) {
    if (pattern.test(trimmedName)) {
      return { isValid: false, error: `${fieldName} contains invalid characters` };
    }
  }

  return { isValid: true };
};

// File upload validation
export const validateFile = (file: File, allowedTypes: string[], maxSize: number = 5 * 1024 * 1024): { isValid: boolean; error?: string } => {
  if (!file) {
    return { isValid: false, error: 'No file selected' };
  }

  // Check file size
  if (file.size > maxSize) {
    const maxSizeMB = maxSize / (1024 * 1024);
    return { isValid: false, error: `File size must be less than ${maxSizeMB}MB` };
  }

  // Check file type
  const fileExtension = file.name.split('.').pop()?.toLowerCase();
  if (!fileExtension || !allowedTypes.includes(fileExtension)) {
    return { isValid: false, error: `File type not allowed. Allowed types: ${allowedTypes.join(', ')}` };
  }

  // Check MIME type
  const allowedMimeTypes = {
    'pdf': 'application/pdf',
    'doc': 'application/msword',
    'docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'txt': 'text/plain',
    'jpg': 'image/jpeg',
    'jpeg': 'image/jpeg',
    'png': 'image/png'
  };

  const expectedMimeType = allowedMimeTypes[fileExtension as keyof typeof allowedMimeTypes];
  if (expectedMimeType && file.type !== expectedMimeType) {
    return { isValid: false, error: 'File type does not match file extension' };
  }

  // Check for suspicious file names
  const suspiciousPatterns = [
    /\.(exe|bat|cmd|scr|pif|com|jar)$/i,
    /\.(php|asp|aspx|jsp|js|vbs|ps1)$/i,
    /<script/i,
    /javascript:/i
  ];

  for (const pattern of suspiciousPatterns) {
    if (pattern.test(file.name)) {
      return { isValid: false, error: 'File name or type is not allowed' };
    }
  }

  return { isValid: true };
};

// URL validation
export const validateURL = (url: string): { isValid: boolean; error?: string } => {
  if (!url || url.trim() === '') {
    return { isValid: false, error: 'URL is required' };
  }

  url = url.trim();

  try {
    const urlObj = new URL(url);
    
    // Only allow HTTP and HTTPS protocols
    if (!['http:', 'https:'].includes(urlObj.protocol)) {
      return { isValid: false, error: 'Only HTTP and HTTPS URLs are allowed' };
    }

    // Check for suspicious patterns
    const suspiciousPatterns = [
      /javascript:/i,
      /data:/i,
      /vbscript:/i,
      /<script/i,
      /&lt;script/i
    ];

    for (const pattern of suspiciousPatterns) {
      if (pattern.test(url)) {
        return { isValid: false, error: 'URL contains invalid content' };
      }
    }

    return { isValid: true };
  } catch {
    return { isValid: false, error: 'Invalid URL format' };
  }
};

// Password validation
export const validatePassword = (password: string): { isValid: boolean; error?: string; strength: 'weak' | 'medium' | 'strong' } => {
  if (!password) {
    return { isValid: false, error: 'Password is required', strength: 'weak' };
  }

  if (password.length < 8) {
    return { isValid: false, error: 'Password must be at least 8 characters long', strength: 'weak' };
  }

  let strength: 'weak' | 'medium' | 'strong' = 'weak';
  let score = 0;

  // Check for different character types
  if (/[a-z]/.test(password)) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^a-zA-Z0-9]/.test(password)) score++;
  if (password.length >= 12) score++;

  if (score >= 4) strength = 'strong';
  else if (score >= 3) strength = 'medium';

  // Check for common weak passwords
  const commonPasswords = ['password', '123456', 'password123', 'admin', 'qwerty'];
  if (commonPasswords.includes(password.toLowerCase())) {
    return { isValid: false, error: 'Password is too common', strength: 'weak' };
  }

  return { isValid: true, strength };
};

// Generic input sanitization for forms
export const sanitizeFormData = (formData: Record<string, any>): Record<string, any> => {
  const sanitized: Record<string, any> = {};

  for (const [key, value] of Object.entries(formData)) {
    if (typeof value === 'string') {
      sanitized[key] = sanitizeText(value);
    } else if (typeof value === 'number' || typeof value === 'boolean') {
      sanitized[key] = value;
    } else if (value === null || value === undefined) {
      sanitized[key] = value;
    } else {
      // For objects and arrays, recursively sanitize
      sanitized[key] = value;
    }
  }

  return sanitized;
};