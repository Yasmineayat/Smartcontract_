// config/database.js
import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import path from 'path';
import { fileURLToPath } from 'url';
import { mkdirSync } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let db = null;

export const initDatabase = async () => {
  try {
    // Ensure database directory exists
    const dbDir = path.join(__dirname, '../database');
    try {
      mkdirSync(dbDir, { recursive: true });
    } catch (err) {
      // Directory might already exist
    }

    // Open database connection
    db = await open({
      filename: path.join(dbDir, 'contracts.db'),
      driver: sqlite3.Database
    });

    console.log('SQLite database connected successfully');

    // Create tables
    await createTables();
    
    return db;
  } catch (error) {
    console.error('Database connection error:', error);
    throw error;
  }
};

const createTables = async () => {
  try {
    // Create contracts table
    await db.exec(`
      CREATE TABLE IF NOT EXISTS contracts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        start_date TEXT NOT NULL,
        end_date TEXT NOT NULL,
        creator TEXT NOT NULL,
        status TEXT DEFAULT 'Created',
        hedera_file_id TEXT,
        hedera_transaction_id TEXT,
        contract_hash TEXT,
        file_name TEXT,
        file_hash TEXT,
        file_path TEXT,
        contract_type TEXT NOT NULL CHECK(contract_type IN ('form', 'file')),
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create parties table
    await db.exec(`
      CREATE TABLE IF NOT EXISTS parties (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        contract_id INTEGER NOT NULL,
        email TEXT NOT NULL,
        name TEXT NOT NULL,
        role TEXT NOT NULL,
        signed BOOLEAN DEFAULT 0,
        signed_at DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (contract_id) REFERENCES contracts (id) ON DELETE CASCADE
      )
    `);

    // Create obligations table
    await db.exec(`
      CREATE TABLE IF NOT EXISTS obligations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        contract_id INTEGER NOT NULL,
        party TEXT NOT NULL,
        obligation TEXT NOT NULL,
        deadline TEXT NOT NULL,
        completed BOOLEAN DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (contract_id) REFERENCES contracts (id) ON DELETE CASCADE
      )
    `);

    // Create audit_logs table
    await db.exec(`
      CREATE TABLE IF NOT EXISTS audit_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        action TEXT NOT NULL,
        user_email TEXT NOT NULL,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        hedera_transaction_id TEXT,
        contract_file_id TEXT,
        contract_hash TEXT,
        file_hash TEXT,
        contract_id INTEGER,
        details TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (contract_id) REFERENCES contracts (id) ON DELETE SET NULL
      )
    `);

    // Create indexes for better performance
    await db.exec(`
      CREATE INDEX IF NOT EXISTS idx_contracts_creator ON contracts(creator);
      CREATE INDEX IF NOT EXISTS idx_contracts_status ON contracts(status);
      CREATE INDEX IF NOT EXISTS idx_contracts_created_at ON contracts(created_at);
      CREATE INDEX IF NOT EXISTS idx_parties_contract_id ON parties(contract_id);
      CREATE INDEX IF NOT EXISTS idx_parties_email ON parties(email);
      CREATE INDEX IF NOT EXISTS idx_obligations_contract_id ON obligations(contract_id);
      CREATE INDEX IF NOT EXISTS idx_audit_logs_user_email ON audit_logs(user_email);
      CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON audit_logs(timestamp);
      CREATE INDEX IF NOT EXISTS idx_audit_logs_contract_id ON audit_logs(contract_id);
    `);

    console.log('Database tables created successfully');
  } catch (error) {
    console.error('Error creating tables:', error);
    throw error;
  }
};

export const getDatabase = () => {
  if (!db) {
    throw new Error('Database not initialized. Call initDatabase() first.');
  }
  return db;
};

export default { initDatabase, getDatabase };
