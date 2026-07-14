import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const __dirname = dirname(fileURLToPath(import.meta.url));

export function createPool(connectionString: string): pg.Pool {
  return new pg.Pool({
    connectionString,
    ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
  });
}

export async function runMigrations(pool: pg.Pool): Promise<void> {
  const sqlPath = join(__dirname, '..', '..', 'sql', 'V1__identity_rbac.sql');
  const sql = readFileSync(sqlPath, 'utf8');
  await pool.query(sql);
}

export type DbPool = pg.Pool;
