/**
 * Database Migration Script
 * Manually creates tables for the Pausiva database
 */

import { Database } from "bun:sqlite";

const DB_PATH = process.env.DATABASE_URL ?? "./pausiva.db";

console.log("📦 Creating Pausiva database...\n");
console.log(`Database path: ${DB_PATH}\n`);

// Create database connection
const db = new Database(DB_PATH);

// Enable WAL mode
db.run("PRAGMA journal_mode = WAL");

console.log("Creating tables...\n");

// Create users table
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY NOT NULL,
    full_name TEXT,
    phone TEXT NOT NULL UNIQUE,
    email TEXT,
    birth_date TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL
  );
`);
console.log("✓ Created users table");

// Create doctors table
db.exec(`
  CREATE TABLE IF NOT EXISTS doctors (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    specialty TEXT NOT NULL,
    email TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL
  );
`);
console.log("✓ Created doctors table");

// Create patients table
db.exec(`
  CREATE TABLE IF NOT EXISTS patients (
    id TEXT PRIMARY KEY NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    dni TEXT,
    clinical_profile TEXT NOT NULL DEFAULT '{}',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL
  );
`);
console.log("✓ Created patients table");

// Create appointments table
db.exec(`
  CREATE TABLE IF NOT EXISTS appointments (
    id TEXT PRIMARY KEY NOT NULL,
    patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    doctor_id TEXT REFERENCES doctors(id),
    type TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'scheduled',
    scheduled_at TEXT NOT NULL,
    notes TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL
  );
`);
console.log("✓ Created appointments table");

// Create plans table
db.exec(`
  CREATE TABLE IF NOT EXISTS plans (
    id TEXT PRIMARY KEY NOT NULL,
    appointment_id TEXT NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
    plan TEXT NOT NULL,
    start_date TEXT,
    end_date TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL
  );
`);
console.log("✓ Created plans table");

// Create followings table
db.exec(`
  CREATE TABLE IF NOT EXISTS followings (
    id TEXT PRIMARY KEY NOT NULL,
    patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    appointment_id TEXT REFERENCES appointments(id),
    type TEXT NOT NULL,
    severity_score INTEGER,
    is_urgent INTEGER DEFAULT 0,
    summary TEXT,
    contacted_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL,
    message_count INTEGER DEFAULT 1,
    transcript_url TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL
  );
`);
console.log("✓ Created followings table");

// Create memberships table
db.exec(`
  CREATE TABLE IF NOT EXISTS memberships (
    id TEXT PRIMARY KEY NOT NULL,
    patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    tier TEXT NOT NULL DEFAULT 'standard',
    status TEXT NOT NULL DEFAULT 'active',
    price REAL NOT NULL DEFAULT 50.0,
    currency TEXT NOT NULL DEFAULT 'PEN',
    start_date TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    end_date TEXT,
    auto_renew INTEGER DEFAULT 1,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL
  );
`);
console.log("✓ Created memberships table");

// Create patient_timeline_events table
db.exec(`
  CREATE TABLE IF NOT EXISTS patient_timeline_events (
    id TEXT PRIMARY KEY NOT NULL,
    patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    event_type TEXT NOT NULL,
    occurred_at TEXT NOT NULL,
    summary TEXT NOT NULL,
    payload TEXT NOT NULL DEFAULT '{}',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL
  );
`);
console.log("✓ Created patient_timeline_events table");

// Create indexes
db.exec(`
  CREATE INDEX IF NOT EXISTS idx_users_phone ON users(phone);
  CREATE INDEX IF NOT EXISTS idx_appointments_patient ON appointments(patient_id);
  CREATE INDEX IF NOT EXISTS idx_appointments_doctor ON appointments(doctor_id);
  CREATE INDEX IF NOT EXISTS idx_memberships_patient ON memberships(patient_id);
  CREATE INDEX IF NOT EXISTS idx_memberships_status ON memberships(status);
  CREATE INDEX IF NOT EXISTS idx_timeline_patient ON patient_timeline_events(patient_id);
`);
console.log("✓ Created indexes");

console.log("\n✅ Database schema created successfully!");
console.log("\nNext steps:");
console.log("  bun run db:seed    # Seed with sample data");

db.close();
