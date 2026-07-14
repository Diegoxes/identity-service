import pg from 'pg';
export declare function createPool(connectionString: string): pg.Pool;
export declare function runMigrations(pool: pg.Pool): Promise<void>;
export type DbPool = pg.Pool;
