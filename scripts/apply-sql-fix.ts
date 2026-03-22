import pkg from 'pg';
const { Client } = pkg;
import * as fs from 'fs';
import * as path from 'path';
import * as dotenv from 'dotenv';

// Load .env file
dotenv.config();

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  console.error('DATABASE_URL is not defined in .env');
  process.exit(1);
}

const migrationPath = path.resolve(process.cwd(), 'supabase/migrations/20260322_fix_app_config_key_constraint.sql');

async function applyMigration() {
  const client = new Client({
    connectionString: databaseUrl,
    ssl: {
      rejectUnauthorized: false
    }
  });

  try {
    await client.connect();
    console.log('Connected to the database');

    const sql = fs.readFileSync(migrationPath, 'utf8');
    console.log('Reading migration file...');

    // Split SQL by statements if necessary, but pg.Client.query can handle multiple statements
    // if they are semicolon separated and not using specific features that block it.
    // However, DO blocks and multi-statement scripts generally work fine.
    
    await client.query(sql);
    console.log('Migration applied successfully!');

    // Verify the constraint
    const res = await client.query(`
      SELECT conname, pg_get_constraintdef(oid) as definition
      FROM pg_constraint
      WHERE conrelid = 'public.app_config'::regclass
        AND contype = 'c'
      ORDER BY conname;
    `);

    console.log('\nCurrent constraints on app_config:');
    console.table(res.rows);

    // Verify seeded values
    const configRes = await client.query(`
      SELECT key, value, is_encrypted, is_active 
      FROM app_config 
      WHERE key LIKE 'MISA_AMIS_%'
    `);
    console.log('\nMISA configurations in app_config:');
    console.table(configRes.rows);

  } catch (err) {
    console.error('Error applying migration:', err);
  } finally {
    await client.end();
  }
}

applyMigration();
