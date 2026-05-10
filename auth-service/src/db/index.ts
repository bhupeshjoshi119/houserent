import 'dotenv/config';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';

// serverless pe har invocation naya connection banata hai
// max: 1 rakho taaki connection exhaust na ho
const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 1,
    idleTimeoutMillis: 10000,
    connectionTimeoutMillis: 10000,
})

export const db = drizzle(pool);