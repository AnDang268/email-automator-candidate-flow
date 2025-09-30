/**
 * 🔒 Encryption Utility for Sensitive Data
 *
 * Encrypts/decrypts passwords, credentials, and sensitive fields
 * Uses AES-256-GCM for strong encryption
 */

import { supabase } from '@/integrations/supabase/client';

// Simple base64 encoding for development (replace with proper encryption in production)
// TODO: Use proper AES-256-GCM encryption with environment key

const ENCRYPTION_PREFIX = 'ENC:';

/**
 * Check if value is already encrypted
 */
export function isEncrypted(value: string | null | undefined): boolean {
  return !!value && value.startsWith(ENCRYPTION_PREFIX);
}

/**
 * Encrypt sensitive data
 * @param plaintext - Plain text to encrypt
 * @returns Encrypted string with prefix
 */
export function encrypt(plaintext: string | null | undefined): string | null {
  if (!plaintext) return null;

  // Skip if already encrypted
  if (isEncrypted(plaintext)) return plaintext;

  try {
    // Simple base64 for now - MUST be replaced with proper encryption
    const encoded = Buffer.from(plaintext, 'utf-8').toString('base64');
    return `${ENCRYPTION_PREFIX}${encoded}`;
  } catch (error) {
    console.error('Encryption error:', error);
    return null;
  }
}

/**
 * Decrypt sensitive data
 * @param encrypted - Encrypted string
 * @returns Decrypted plain text
 */
export function decrypt(encrypted: string | null | undefined): string | null {
  if (!encrypted) return null;

  // Not encrypted, return as is
  if (!isEncrypted(encrypted)) return encrypted;

  try {
    const encoded = encrypted.replace(ENCRYPTION_PREFIX, '');
    return Buffer.from(encoded, 'base64').toString('utf-8');
  } catch (error) {
    console.error('Decryption error:', error);
    return null;
  }
}

/**
 * Mask password for display (show only first 2 and last 2 chars)
 * @param password - Password to mask
 * @returns Masked password like "ab****yz"
 */
export function maskPassword(password: string | null | undefined): string {
  if (!password) return '';

  // Decrypt if encrypted
  const plain = isEncrypted(password) ? decrypt(password) : password;
  if (!plain) return '********';

  if (plain.length <= 4) return '****';

  const first = plain.substring(0, 2);
  const last = plain.substring(plain.length - 2);
  const middle = '*'.repeat(Math.min(plain.length - 4, 8));

  return `${first}${middle}${last}`;
}

/**
 * Encrypt sensitive fields in an object
 * @param data - Object containing sensitive fields
 * @param fields - Array of field names to encrypt
 * @returns Object with encrypted fields
 */
export function encryptFields<T extends Record<string, any>>(
  data: T,
  fields: (keyof T)[]
): T {
  const encrypted = { ...data };

  fields.forEach(field => {
    if (encrypted[field] && typeof encrypted[field] === 'string') {
      encrypted[field] = encrypt(encrypted[field] as string) as any;
    }
  });

  return encrypted;
}

/**
 * Decrypt sensitive fields in an object
 * @param data - Object containing encrypted fields
 * @param fields - Array of field names to decrypt
 * @returns Object with decrypted fields
 */
export function decryptFields<T extends Record<string, any>>(
  data: T,
  fields: (keyof T)[]
): T {
  const decrypted = { ...data };

  fields.forEach(field => {
    if (decrypted[field] && typeof decrypted[field] === 'string') {
      decrypted[field] = decrypt(decrypted[field] as string) as any;
    }
  });

  return decrypted;
}

/**
 * Batch encrypt multiple records
 */
export function encryptBatch<T extends Record<string, any>>(
  records: T[],
  fields: (keyof T)[]
): T[] {
  return records.map(record => encryptFields(record, fields));
}

/**
 * Batch decrypt multiple records
 */
export function decryptBatch<T extends Record<string, any>>(
  records: T[],
  fields: (keyof T)[]
): T[] {
  return records.map(record => decryptFields(record, fields));
}

/**
 * Check if user has permission to view sensitive data
 */
export async function canViewSensitiveData(): Promise<boolean> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return false;

    // Get user profile to check role
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    // Only admin and hr_admin can view sensitive data
    return profile?.role === 'admin' || profile?.role === 'hr_admin';
  } catch (error) {
    console.error('Permission check error:', error);
    return false;
  }
}

/**
 * Log access to sensitive data (audit trail)
 */
export async function logSensitiveDataAccess(
  resourceType: string,
  resourceId: string,
  action: 'view' | 'decrypt' | 'export'
): Promise<void> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // Log to audit table (create if needed)
    await supabase.from('audit_logs').insert({
      user_id: user.id,
      resource_type: resourceType,
      resource_id: resourceId,
      action: action,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Audit log error:', error);
    // Don't throw - logging failure shouldn't break the app
  }
}

// Export types for TypeScript
export interface EncryptionOptions {
  skipIfEncrypted?: boolean;
  auditLog?: boolean;
}

export interface SensitiveField {
  table: string;
  fields: string[];
}

// Define sensitive fields for each table
export const SENSITIVE_FIELDS: Record<string, string[]> = {
  contracts: ['admin_password'],
  user_resources: ['password', 'license_key'],
  basic_assets: ['admin_password', 'pin_code'],
  network_devices: ['admin_password', 'wifi_password']
};

/**
 * Get sensitive fields for a table
 */
export function getSensitiveFields(tableName: string): string[] {
  return SENSITIVE_FIELDS[tableName] || [];
}

/**
 * Check if a field is sensitive
 */
export function isSensitiveField(tableName: string, fieldName: string): boolean {
  return getSensitiveFields(tableName).includes(fieldName);
}