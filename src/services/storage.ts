import {
  AimSessionRecord,
  AppSettings,
  HistoryEntry,
  SensiProfile,
} from '../types';
import { createId } from '../utils/format';

const KEYS = {
  settings: 'orage_boost_settings_v1',
  history: 'orage_boost_history_v1',
  sensiProfiles: 'orage_boost_sensi_profiles_v1',
  aimSessions: 'orage_boost_aim_sessions_v1',
  favoriteTips: 'orage_boost_favorite_tips_v1',
  pingHistory: 'orage_boost_ping_history_v1',
} as const;

export const DEFAULT_SETTINGS: AppSettings = {
  userName: 'Player',
  theme: 'dark',
  notifications: true,
  autoRefreshSeconds: 4,
  autoStartWindows: false,
  language: 'pt-BR',
  saveHistoryLocally: true,
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed: unknown = JSON.parse(raw);
    return parsed as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function loadSettings(): AppSettings {
  const saved = readJson<Partial<AppSettings>>(KEYS.settings, {});
  return {
    ...DEFAULT_SETTINGS,
    ...saved,
    userName:
      typeof saved.userName === 'string' && saved.userName.trim()
        ? saved.userName.trim().slice(0, 40)
        : DEFAULT_SETTINGS.userName,
    theme: saved.theme === 'light' ? 'light' : 'dark',
    autoRefreshSeconds:
      typeof saved.autoRefreshSeconds === 'number' && saved.autoRefreshSeconds >= 2 && saved.autoRefreshSeconds <= 60
        ? saved.autoRefreshSeconds
        : DEFAULT_SETTINGS.autoRefreshSeconds,
  };
}

export function saveSettings(settings: AppSettings): boolean {
  return writeJson(KEYS.settings, settings);
}

export function loadHistory(): HistoryEntry[] {
  const list = readJson<unknown>(KEYS.history, []);
  return Array.isArray(list) ? (list as HistoryEntry[]) : [];
}

export function addHistoryEntry(entry: Omit<HistoryEntry, 'id' | 'timestamp'>): HistoryEntry[] {
  const settings = loadSettings();
  if (!settings.saveHistoryLocally) {
    return loadHistory();
  }
  const current = loadHistory();
  const next: HistoryEntry[] = [
    {
      ...entry,
      id: createId('hist'),
      timestamp: new Date().toISOString(),
    },
    ...current,
  ].slice(0, 150);
  writeJson(KEYS.history, next);
  return next;
}

export function deleteHistoryEntry(id: string): HistoryEntry[] {
  const next = loadHistory().filter((item) => item.id !== id);
  writeJson(KEYS.history, next);
  return next;
}

export function clearHistory(): void {
  writeJson(KEYS.history, []);
}

export function loadSensiProfiles(): SensiProfile[] {
  const list = readJson<unknown>(KEYS.sensiProfiles, []);
  return Array.isArray(list) ? (list as SensiProfile[]) : [];
}

export function saveSensiProfile(profile: SensiProfile): SensiProfile[] {
  const next = [profile, ...loadSensiProfiles()].slice(0, 50);
  writeJson(KEYS.sensiProfiles, next);
  return next;
}

export function deleteSensiProfile(id: string): SensiProfile[] {
  const next = loadSensiProfiles().filter((p) => p.id !== id);
  writeJson(KEYS.sensiProfiles, next);
  return next;
}

export function loadAimSessions(): AimSessionRecord[] {
  const list = readJson<unknown>(KEYS.aimSessions, []);
  return Array.isArray(list) ? (list as AimSessionRecord[]) : [];
}

export function saveAimSession(session: AimSessionRecord): AimSessionRecord[] {
  const next = [session, ...loadAimSessions()].slice(0, 100);
  writeJson(KEYS.aimSessions, next);
  return next;
}

export function loadFavoriteTips(): string[] {
  const list = readJson<unknown>(KEYS.favoriteTips, []);
  return Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string') : [];
}

export function toggleFavoriteTip(tipId: string): string[] {
  const current = loadFavoriteTips();
  const exists = current.includes(tipId);
  const next = exists ? current.filter((id) => id !== tipId) : [...current, tipId];
  writeJson(KEYS.favoriteTips, next);
  return next;
}

export function exportAllData(): Record<string, unknown> {
  return {
    app: 'ORAGE BOOST',
    version: '1.0.0',
    exportedAt: new Date().toISOString(),
    settings: loadSettings(),
    history: loadHistory(),
    sensiProfiles: loadSensiProfiles(),
    aimSessions: loadAimSessions(),
    favoriteTips: loadFavoriteTips(),
  };
}

export function importAllData(raw: unknown): { ok: boolean; message: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, message: 'Arquivo JSON inválido.' };
  }
  const data = raw as Record<string, unknown>;
  if (data.app !== 'ORAGE BOOST') {
    return { ok: false, message: 'Este arquivo não pertence ao ORAGE BOOST.' };
  }
  try {
    if (data.settings && typeof data.settings === 'object') {
      saveSettings({ ...DEFAULT_SETTINGS, ...(data.settings as Partial<AppSettings>) });
    }
    if (Array.isArray(data.history)) writeJson(KEYS.history, data.history.slice(0, 150));
    if (Array.isArray(data.sensiProfiles)) writeJson(KEYS.sensiProfiles, data.sensiProfiles.slice(0, 50));
    if (Array.isArray(data.aimSessions)) writeJson(KEYS.aimSessions, data.aimSessions.slice(0, 100));
    if (Array.isArray(data.favoriteTips)) writeJson(KEYS.favoriteTips, data.favoriteTips);
    return { ok: true, message: 'Backup restaurado com sucesso.' };
  } catch {
    return { ok: false, message: 'Falha ao importar os dados.' };
  }
}
