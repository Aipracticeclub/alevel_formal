import { DatabaseSync } from 'node:sqlite';
import { readFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

// Used by both the API and importer. SQLite files stay outside Git.
export function openDatabase(filename = process.env.DATABASE_PATH || 'storage/as-cs.sqlite') {
  if (filename !== ':memory:') mkdirSync(dirname(resolve(filename)), { recursive: true });
  const db = new DatabaseSync(filename);
  try {
    db.exec('PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL;');
    // Older banks have ratings only. Keep the questions available for manual classification.
    db.exec('BEGIN IMMEDIATE');
    const columns = db.prepare('PRAGMA table_info(questions)').all();
    if (columns.some(column => column.name === 'difficulty')) {
      db.exec("ALTER TABLE questions ADD COLUMN category TEXT CHECK (category IN ('calculation', 'definition', 'explanation', 'scenario usage'))");
      db.exec('ALTER TABLE questions DROP COLUMN difficulty');
    }
    db.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'));
    db.exec('COMMIT');
    return db;
  } catch (error) {
    db.close();
    throw error;
  }
}
