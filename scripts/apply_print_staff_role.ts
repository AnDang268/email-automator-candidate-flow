
import { Client } from 'pg';
import * as fs from 'fs';
import * as path from 'path';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';

// Fix for __dirname in ESM
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load env vars
dotenv.config({ path: '.env.local' });
dotenv.config({ path: '.env' });

const dbUrl = process.env.DATABASE_URL;

if (!dbUrl) {
    console.error('❌ Missing DATABASE_URL');
    process.exit(1);
}

const client = new Client({
    connectionString: dbUrl,
    ssl: { rejectUnauthorized: false }
});

async function run() {
    const migrationPath = 'supabase/migrations/20260111180000_create_print_staff_role.sql';
    const fullPath = path.join(process.cwd(), migrationPath);

    if (!fs.existsSync(fullPath)) {
        console.error(`❌ File not found: ${fullPath}`);
        process.exit(1);
    }

    const sql = fs.readFileSync(fullPath, 'utf-8');

    console.log(`\n🔄 Connecting to database...`);
    await client.connect();

    try {
        // 1. Run Migration
        console.log(`\n🔄 Executing migration: ${migrationPath}...`);
        await client.query(sql);
        console.log('✅ Migration executed successfully!');

        // 2. Update User Role
        const targetEmail = 'phanminhtuan151293@gmail.com';
        console.log(`\n🔄 Updating role for user: ${targetEmail} -> print_staff`);

        const { rows } = await client.query(`
          UPDATE profiles 
          SET role_code = 'print_staff' 
          WHERE email = $1 
          RETURNING id, full_name, role_code;
      `, [targetEmail]);

        if (rows.length > 0) {
            console.log(`✅ User updated: ${rows[0].full_name} is now '${rows[0].role_code}'`);
        } else {
            console.log(`⚠️ User ${targetEmail} not found.`);
        }

    } catch (err) {
        console.error('❌ Error:', err);
        process.exit(1);
    } finally {
        await client.end();
    }
}

run().catch(err => {
    console.error("FATAL:", err);
    process.exit(1);
});
