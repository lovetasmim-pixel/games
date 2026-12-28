import type { CatalogItem, DownloadHistoryEntry } from '../types';
import { resolveAutoDownloadUrl } from './algorithms';

const FAVORITES_KEY = 'playvault_favorites_v1';
const HISTORY_KEY = 'playvault_download_history_v1';
const LOCAL_DL_COUNT_KEY = 'playvault_local_dl_counts_v1';
const THEME_KEY = 'playvault_theme_v1';

export function loadFavorites(): string[] {
  try {
    const raw = window.localStorage.getItem(FAVORITES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function saveFavorites(ids: string[]): void {
  try {
    window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadDownloadHistory(): DownloadHistoryEntry[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 50) : [];
  } catch {
    return [];
  }
}

export function saveDownloadHistory(entries: DownloadHistoryEntry[]): void {
  try {
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(entries.slice(0, 50)));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadLocalDownloadBoosts(): Record<string, number> {
  try {
    const raw = window.localStorage.getItem(LOCAL_DL_COUNT_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return typeof parsed === 'object' && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}

export function recordLocalDownloadBoost(itemId: string): Record<string, number> {
  const current = loadLocalDownloadBoosts();
  const next = { ...current, [itemId]: (current[itemId] || 0) + 1 };
  try {
    window.localStorage.setItem(LOCAL_DL_COUNT_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function loadSavedTheme(): 'light' | 'dark' {
  try {
    const raw = window.localStorage.getItem(THEME_KEY);
    if (raw === 'dark' || raw === 'light') return raw;
  } catch {
    // Ignore storage errors
  }
  return 'dark';
}

export function saveTheme(theme: 'light' | 'dark'): void {
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore storage errors
  }
}

/**
 * Triggers an automatic browser download for an item using the smart URL resolver.
 * Never opens blank popups or uses unsafe protocols.
 */
export function triggerAutomaticDownload(item: CatalogItem): {
  ok: boolean;
  resolvedUrl: string;
  providerLabel: string;
  error?: string;
} {
  const resolved = resolveAutoDownloadUrl(item.downloadUrl);
  if (!resolved.isValid) {
    return {
      ok: false,
      resolvedUrl: '',
      providerLabel: resolved.providerLabel,
      error: resolved.error || 'Invalid download link.',
    };
  }

  const link = document.createElement('a');
  link.href = resolved.url;
  if (resolved.isDirectAuto) {
    link.setAttribute('download', `${item.slug}.${item.fileFormat.toLowerCase()}`);
  }
  link.rel = 'noopener noreferrer';

  // For same-origin server endpoints, triggering hidden <a download> starts file download cleanly in-place
  if (!resolved.url.startsWith('/api/')) {
    link.target = '_blank';
  }

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  return {
    ok: true,
    resolvedUrl: resolved.url,
    providerLabel: resolved.providerLabel,
  };
}
