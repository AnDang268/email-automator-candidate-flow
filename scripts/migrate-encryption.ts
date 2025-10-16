import './setup-env'; // MUST be the first import
import { createClient } from '@supabase/supabase-js';
import { webcrypto } from 'crypto';

// --- Self-contained Encryption Logic ---
// This logic is duplicated from src/utils/encryption.ts to avoid dependency issues.

const ENCRYPTION_PREFIX = 'AES256GCM:';
const OLD_ENCRYPTION_PREFIX = 'ENC:';

function getEncryptionKey(): string {
  // In a script environment, we use process.env directly.
  const key = process.env.VITE_ENCRYPTION_KEY;
  if (!key || key.length < 32) {
    console.error('CRITICAL: VITE_ENCRYPTION_KEY is not set or is too short. Must be at least 32 characters.');
    throw new Error('Encryption key is not configured in your .env file.');
  }
  return key;
}

async function importKey(): Promise<webcrypto.CryptoKey> {
  const keyString = getEncryptionKey();
  const keyBuffer = new TextEncoder().encode(keyString.slice(0, 32)); // Ensure key is 32 bytes for AES-256
  return webcrypto.subtle.importKey(
    'raw',
    keyBuffer,
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt']
  );
}

async function encrypt(plaintext: string | null | undefined): Promise<string | null> {
  if (!plaintext) return null;

  if (plaintext.startsWith(ENCRYPTION_PREFIX)) {
    return plaintext;
  }

  try {
    const key = await importKey();
    const iv = webcrypto.getRandomValues(new Uint8Array(12));
    const encodedPlaintext = new TextEncoder().encode(plaintext);

    const ciphertext = await webcrypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      encodedPlaintext
    );

    const ivB64 = Buffer.from(iv).toString('base64');
    const ciphertextB64 = Buffer.from(ciphertext).toString('base64');

    return `${ENCRYPTION_PREFIX}${ivB64}:${ciphertextB64}`;
  } catch (error) {
    console.error('Encryption error:', error);
    return plaintext;
  }
}

async function decrypt(encryptedText: string | null | undefined): Promise<string | null> {
  if (!encryptedText) return null;

  if (encryptedText.startsWith(OLD_ENCRYPTION_PREFIX)) {
    try {
      const encoded = encryptedText.replace(OLD_ENCRYPTION_PREFIX, '');
      return Buffer.from(encoded, 'base64').toString('utf-8');
    } catch (error) {
      console.error('Old format decryption error:', error);
      return encryptedText;
    }
  }

  if (!encryptedText.startsWith(ENCRYPTION_PREFIX)) {
    return encryptedText;
  }

  try {
    const key = await importKey();
    const parts = encryptedText.replace(ENCRYPTION_PREFIX, '').split(':');
    if (parts.length !== 2) {
      throw new Error('Invalid encrypted format.');
    }

    const [ivB64, ciphertextB64] = parts;
    const iv = new Uint8Array(Buffer.from(ivB64, 'base64'));
    const ciphertext = new Uint8Array(Buffer.from(ciphertextB64, 'base64'));

    const decryptedBuffer = await webcrypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      key,
      ciphertext
    );

    return new TextDecoder().decode(decryptedBuffer);
  } catch (error) {
    console.error('Decryption error:', error);
    return encryptedText;
  }
}

// --- Migration Logic ---

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error("Supabase URL or Anon Key is not defined. Make sure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set in your .env.development file.");
}

const supabase = createClient(supabaseUrl, supabaseAnonKey);

const SENSITIVE_FIELDS: Record<string, string[]> = {
  contracts: ['admin_password', 'ftp_password'],
  user_resources: ['password', 'license_key'],
  basic_assets: ['admin_password', 'pin_code'],
  network_devices: ['admin_password', 'wifi_password']
};

async function migrateTable(tableName: string, fields: string[]) {
  console.log(`--- Scanning table: ${tableName} ---`);
  const { data, error } = await supabase.from(tableName).select(`id, ${fields.join(', ')}`);

  if (error) {
    console.error(`[ERROR] Failed to fetch data from ${tableName}:`, error.message);
    return;
  }

  let migrationCount = 0;
  for (const row of data) {
    const updates: Record<string, any> = {};
    let needsUpdate = false;

    for (const field of fields) {
      const oldValue = row[field];
      if (oldValue && typeof oldValue === 'string' && oldValue.startsWith(OLD_ENCRYPTION_PREFIX)) {
        console.log(`  [FOUND] Old encryption in ${tableName}(id=${row.id}) for field '${field}'.`);
        const decryptedValue = await decrypt(oldValue);
        if (decryptedValue === oldValue) {
            console.warn(`  [WARN] Decryption failed for row ${row.id}. Skipping.`);
            continue;
        }
        const newValue = await encrypt(decryptedValue);
        if (newValue && newValue !== oldValue) {
          updates[field] = newValue;
          needsUpdate = true;
          console.log(`    -> Staged for migration.`);
        } else {
          console.warn(`  [WARN] Encryption failed for row ${row.id}.`);
        }
      }
    }

    if (needsUpdate) {
      const { error: updateError } = await supabase.from(tableName).update(updates).eq('id', row.id);
      if (updateError) {
        console.error(`  [ERROR] Failed to update row ${row.id}:`, updateError.message);
      } else {
        console.log(`  [SUCCESS] Migrated data for row ${row.id}.`);
        migrationCount++;
      }
    }
  }
  console.log(`--- Finished ${tableName}: Migrated ${migrationCount} rows. ---`);
}

async function runMigration() {
  console.log('Starting Encryption Data Migration');
  for (const tableName in SENSITIVE_FIELDS) {
    await migrateTable(tableName, SENSITIVE_FIELDS[tableName]);
  }
  console.log('Migration process finished.');
}

runMigration().catch(err => {
    console.error("\n[CRITICAL] Migration script failed:", err);
    process.exit(1);
});