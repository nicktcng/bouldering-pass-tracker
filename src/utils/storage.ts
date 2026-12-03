import { AppData } from '../types';
import { createInitialData } from '../data/presets';

const STORAGE_KEY = 'bouldering_pass_tracker_v1';

export function loadAppData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createInitialData();
      saveAppData(initial);
      return initial;
    }
    const parsed = JSON.parse(raw) as Partial<AppData>;
    if (!Array.isArray(parsed.passes) || !Array.isArray(parsed.logs)) {
      const initial = createInitialData();
      saveAppData(initial);
      return initial;
    }
    return {
      passes: parsed.passes,
      logs: parsed.logs,
      darkMode: Boolean(parsed.darkMode),
      language: parsed.language === 'en' ? 'en' : 'zh',
    };
  } catch {
    return createInitialData();
  }
}

export function saveAppData(data: AppData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    console.error('Failed to save to LocalStorage:', err);
  }
}

export function validateImportedData(raw: unknown): AppData | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.passes) || !Array.isArray(obj.logs)) return null;

  for (const p of obj.passes) {
    if (!p || typeof p !== 'object') return null;
    const pass = p as Record<string, unknown>;
    if (
      typeof pass.id !== 'string' ||
      typeof pass.gymName !== 'string' ||
      typeof pass.passName !== 'string' ||
      typeof pass.totalUses !== 'number' ||
      typeof pass.remainingUses !== 'number'
    ) {
      return null;
    }
  }

  for (const l of obj.logs) {
    if (!l || typeof l !== 'object') return null;
    const log = l as Record<string, unknown>;
    if (
      typeof log.id !== 'string' ||
      typeof log.passId !== 'string' ||
      typeof log.gymName !== 'string' ||
      typeof log.date !== 'string'
    ) {
      return null;
    }
  }

  return {
    passes: obj.passes as AppData['passes'],
    logs: obj.logs as AppData['logs'],
    darkMode: Boolean(obj.darkMode),
  };
}
