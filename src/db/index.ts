import { drizzle } from 'drizzle-orm/pglite';
import { PGlite } from '@electric-sql/pglite';
import * as schema from './schema.ts';

// Using in-memory for this hackathon prototype so it always starts fresh, 
// or a local folder so it persists. Let's use a local folder to keep data between reloads.
// The Vite dev server restarts might wipe memory, so persistent folder is better.
export const client = new PGlite(process.env.NODE_ENV === 'test' ? 'memory://' : './.database');
export const db = drizzle(client, { schema });
