/**
 * 🔒 Encryption Utility for Sensitive Data
 *
 * Encrypts/decrypts passwords, credentials, and sensitive fields.
 * Uses AES-256-GCM for strong, authenticated encryption.
 */

import { supabase } from "@/integrations/supabase/client";

// New prefix to distinguish from the old insecure 'ENC:' format.
const ENCRYPTION_PREFIX = "AES256GCM:";
const OLD_ENCRYPTION_PREFIX = "ENC:";

// --- Core Crypto Functions ---

/**
 * Gets the encryption key from environment variables.
 * Throws an error if the key is not set or invalid.
 */
function getEncryptionKey(): string {
  const key = process.env.VITE_ENCRYPTION_KEY;
  if (!key || key.length < 32) {
    console.error(
      "CRITICAL: VITE_ENCRYPTION_KEY is not set or is too short. Must be at least 32 characters.",
    );
    throw new Error("Encryption key is not configured.");
  }
  return key;
}

/**
 * Imports a raw string key into a CryptoKey for use with the Web Crypto API.
 */
async function importKey(): Promise<CryptoKey> {
  const keyString = getEncryptionKey();
  const keyBuffer = new TextEncoder().encode(keyString.slice(0, 32)); // Ensure key is 32 bytes for AES-256
  return crypto.subtle.importKey(
    "raw",
    keyBuffer,
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt", "decrypt"],
  );
}

/**
 * Encrypts plaintext using AES-256-GCM.
 * @param plaintext The string to encrypt.
 * @returns A promise that resolves to the encrypted string in 'iv:ciphertext' format, or null if input is empty.
 */
export async function encrypt(
  plaintext: string | null | undefined,
): Promise<string | null> {
  if (!plaintext) return null;

  // Do not re-encrypt data that's already in the new format.
  if (plaintext.startsWith(ENCRYPTION_PREFIX)) {
    return plaintext;
  }

  try {
    const key = await importKey();
    const iv = crypto.getRandomValues(new Uint8Array(12)); // 96-bit IV is recommended for GCM
    const encodedPlaintext = new TextEncoder().encode(plaintext);

    const ciphertext = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      key,
      encodedPlaintext,
    );

    const ivB64 = btoa(String.fromCharCode.apply(null, Array.from(iv)));
    const ciphertextB64 = btoa(
      String.fromCharCode.apply(null, Array.from(new Uint8Array(ciphertext))),
    );

    return `${ENCRYPTION_PREFIX}${ivB64}:${ciphertextB64}`;
  } catch (error) {
    console.error("Encryption error:", error);
    // Return the original plaintext in case of an error to prevent data loss during transition.
    return plaintext;
  }
}

/**
 * Decrypts a string encrypted with AES-256-GCM.
 * @param encryptedText The string to decrypt (in 'iv:ciphertext' format).
 * @returns A promise that resolves to the decrypted plaintext, or the original string if not encrypted.
 */
export async function decrypt(
  encryptedText: string | null | undefined,
): Promise<string | null> {
  if (!encryptedText) return null;

  // Handle old, insecure Base64 format for migration purposes.
  if (encryptedText.startsWith(OLD_ENCRYPTION_PREFIX)) {
    try {
      const encoded = encryptedText.replace(OLD_ENCRYPTION_PREFIX, "");
      return decodeURIComponent(escape(atob(encoded)));
    } catch (error) {
      console.error("Old format decryption error:", error);
      return encryptedText; // Return as is if decoding fails
    }
  }

  if (!encryptedText.startsWith(ENCRYPTION_PREFIX)) {
    return encryptedText; // Not encrypted with the new format, return as is.
  }

  try {
    const key = await importKey();
    const parts = encryptedText.replace(ENCRYPTION_PREFIX, "").split(":");
    if (parts.length !== 2) {
      throw new Error("Invalid encrypted format.");
    }

    const [ivB64, ciphertextB64] = parts;
    const iv = new Uint8Array(Array.from(atob(ivB64), (c) => c.charCodeAt(0)));
    const ciphertext = new Uint8Array(
      Array.from(atob(ciphertextB64), (c) => c.charCodeAt(0)),
    );

    const decryptedBuffer = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv },
      key,
      ciphertext,
    );

    return new TextDecoder().decode(decryptedBuffer);
  } catch (error) {
    console.error("Decryption error:", error);
    return encryptedText; // Return original encrypted text on failure to prevent data loss.
  }
}

// --- Field and Batch Processing ---

/**
 * Masks a password for display, showing only the first 2 and last 2 characters.
 */
export async function maskPassword(
  password: string | null | undefined,
): Promise<string> {
  if (!password) return "";
  const plain = await decrypt(password);
  if (!plain) return "********";
  if (plain.length <= 4) return "****";
  const first = plain.substring(0, 2);
  const last = plain.substring(plain.length - 2);
  const middle = "*".repeat(Math.min(plain.length - 4, 8));
  return `${first}${middle}${last}`;
}

/**
 * Encrypts specified fields in an object.
 */
export async function encryptFields<T extends Record<string, any>>(
  data: T,
  fields: (keyof T)[],
): Promise<T> {
  const encryptedData = { ...data };
  for (const field of fields) {
    const value = data[field];
    if (value && typeof value === "string") {
      encryptedData[field] = (await encrypt(value)) as any;
    }
  }
  return encryptedData;
}

/**
 * Decrypts specified fields in an object.
 */
export async function decryptFields<T extends Record<string, any>>(
  data: T,
  fields: (keyof T)[],
): Promise<T> {
  const decryptedData = { ...data };
  for (const field of fields) {
    const value = data[field];
    if (value && typeof value === "string") {
      decryptedData[field] = (await decrypt(value)) as any;
    }
  }
  return decryptedData;
}

// --- Permission and Auditing (Unchanged) ---

export async function canViewSensitiveData(): Promise<boolean> {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return false;
    const { data: profile } = await supabase
      .from("profiles")
      .select("role_code")
      .eq("id", user.id)
      .single();
    // Updated to use role_code and check for admin/super_admin
    return ["admin", "super_admin", "hr_admin"].includes(
      profile?.role_code || "",
    );
  } catch (error) {
    console.error("Permission check error:", error);
    return false;
  }
}

// ... (rest of the file is unchanged as it's good practice)

/**
 * Log access to sensitive data (audit trail)
 */
export async function logSensitiveDataAccess(
  resourceType: string,
  resourceId: string,
  action: "view" | "decrypt" | "export",
): Promise<void> {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    await supabase.from("audit_logs").insert({
      user_id: user.id,
      resource_type: resourceType,
      resource_id: resourceId,
      action: action,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Audit log error:", error);
  }
}

// --- Sensitive Field Definitions (Unchanged) ---

export const SENSITIVE_FIELDS: Record<string, string[]> = {
  contracts: ["admin_password", "ftp_password"],
  user_resources: ["password", "license_key"],
  assets: ["admin_password", "pin_code"],
  network_devices: ["admin_password", "wifi_password"], // Kept for legacy/safety
};

export function getSensitiveFields(tableName: string): string[] {
  return SENSITIVE_FIELDS[tableName] || [];
}

export function isSensitiveField(
  tableName: string,
  fieldName: string,
): boolean {
  return getSensitiveFields(tableName).includes(fieldName);
}
