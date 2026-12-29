import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { db, ensureDbReady } from '../database/db.js';
import { DEFAULT_LAB_SETTINGS } from '../database/migrations.js';

const SettingsContext = createContext(null);

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(DEFAULT_LAB_SETTINGS);
  const [ready, setReady] = useState(false);
  const [dbError, setDbError] = useState(null);

  const refreshSettings = useCallback(async () => {
    try {
      await ensureDbReady();
      const rec = await db.labSettings.get('default');
      setSettings(rec || DEFAULT_LAB_SETTINGS);
      setDbError(null);
    } catch (err) {
      setDbError(err.message || 'Failed to open local IndexedDB database.');
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    refreshSettings();
  }, [refreshSettings]);

  const updateSettings = useCallback(async (patch) => {
    const current = (await db.labSettings.get('default')) || DEFAULT_LAB_SETTINGS;
    const next = {
      ...current,
      ...patch,
      id: 'default',
    };
    await db.labSettings.put(next);
    setSettings(next);
    return next;
  }, []);

  return (
    <SettingsContext.Provider value={{ settings, ready, dbError, refreshSettings, updateSettings }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used within SettingsProvider');
  return ctx;
}
