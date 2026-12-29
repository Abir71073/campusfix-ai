import { client } from './index.ts';

export async function initDb() {
  await client.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'STUDENT',
      name TEXT NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    );

    -- Alter users table if missing columns (for simple prototype iteration)
    ALTER TABLE users ADD COLUMN IF NOT EXISTS specialty TEXT;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS is_available BOOLEAN DEFAULT true;

    CREATE TABLE IF NOT EXISTS user_flags (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id),
      reason TEXT NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS incidents (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      category TEXT NOT NULL,
      location TEXT NOT NULL,
      severity TEXT NOT NULL,
      safety_risk TEXT NOT NULL,
      priority_score INTEGER NOT NULL,
      priority_reasons TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'REPORTED',
      assigned_to INTEGER REFERENCES users(id),
      resolution_notes TEXT,
      lat DOUBLE PRECISION,
      lng DOUBLE PRECISION,
      created_at TIMESTAMP NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
      resolved_at TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS incident_candidates ON incidents (location, category, status);
    CREATE INDEX IF NOT EXISTS incident_history ON incidents (created_at);

    CREATE TABLE IF NOT EXISTS complaints (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id),
      description TEXT NOT NULL,
      location TEXT,
      image_url TEXT,
      ai_category TEXT,
      ai_object TEXT,
      ai_location TEXT,
      ai_problem TEXT,
      ai_duration TEXT,
      ai_safety_risk TEXT,
      ai_severity TEXT,
      ai_lat DOUBLE PRECISION,
      ai_lng DOUBLE PRECISION,
      incident_id TEXT REFERENCES incidents(id),
      status TEXT NOT NULL DEFAULT 'PENDING_ANALYSIS',
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS incident_reporters ON complaints (incident_id, user_id);
  `);
  console.log("Database tables initialized.");
}
