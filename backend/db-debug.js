import { neon } from '@neondatabase/serverless';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve('../.env') });

const sql = neon(process.env.VITE_NEON_DB_URL);

async function run() {
  try {
    console.log("=== USERS ===");
    const users = await sql`SELECT id, email, tenant_id, name, role, plan_tier FROM users`;
    console.table(users);

    console.log("\n=== STORAGE CONNECTIONS ===");
    const conns = await sql`SELECT id, tenant_id, provider, name, is_active, credentials_encrypted FROM storage_connections`;
    console.table(conns);

    console.log("\n=== FILES ===");
    const files = await sql`SELECT id, name, storage_key, storage_url, connection_id FROM files LIMIT 5`;
    console.table(files);

  } catch (err) {
    console.error("Error:", err);
  }
}

run();
