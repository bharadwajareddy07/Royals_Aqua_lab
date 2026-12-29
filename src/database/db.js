import Dexie from 'dexie';
import { DB_NAME, SCHEMA_V1 } from './schema.js';
import { applyMigrations, seedDefaults } from './migrations.js';

export const db = new Dexie(DB_NAME);

db.version(1).stores(SCHEMA_V1);

applyMigrations(db);

export async function ensureDbReady() {
  if (!db.isOpen()) {
    await db.open();
  }
  await seedDefaults(db);
  return db;
}

export async function getStorageEstimate() {
  if (navigator.storage && navigator.storage.estimate) {
    try {
      return await navigator.storage.estimate();
    } catch {
      return null;
    }
  }
  return null;
}
