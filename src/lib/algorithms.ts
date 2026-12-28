import {
  ASSET_URL_PATTERN,
  BLUEPRINT_LIMITS,
  type CatalogItem,
  type CatalogItemInput,
  DOWNLOAD_URL_PATTERN,
  SLUG_PATTERN,
} from '../types';

export type DownloadProvider =
  | 'direct-server'
  | 'google-drive'
  | 'dropbox'
  | 'github'
  | 'direct'
  | 'invalid';

export interface ResolvedDownloadLink {
  url: string;
  originalUrl: string;
  provider: DownloadProvider;
  providerLabel: string;
  isDirectAuto: boolean;
  isValid: boolean;
  error?: string;
}

export interface SearchRankedItem {
  item: CatalogItem;
  score: number;
  matchReason: string;
}

/**
 * Generates a clean URL-safe slug matching blueprint pattern ^[a-z0-9-]+$.
 */
export function generateSlug(title: string): string {
  const cleaned = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  if (cleaned.length >= 2) {
    return cleaned.slice(0, BLUEPRINT_LIMITS.slug.max);
  }
  const fallback = `item-${Math.abs(hashString(title || 'gamevault')).toString(36)}`;
  return fallback.slice(0, BLUEPRINT_LIMITS.slug.max);
}

function hashString(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash * 31 + input.charCodeAt(i)) | 0;
  }
  return hash;
}

/**
 * Validates and converts common cloud-sharing URLs into direct automatic download URLs.
 * Blocks dangerous schemes like javascript:, data:, vbscript:, and file:.
 */
export function resolveAutoDownloadUrl(rawUrl: string): ResolvedDownloadLink {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return {
      url: '',
      originalUrl: rawUrl,
      provider: 'invalid',
      providerLabel: 'Invalid link',
      isDirectAuto: false,
      isValid: false,
      error: 'Download URL cannot be empty.',
    };
  }

  // Block dangerous schemes explicitly
  if (/^(javascript|data|vbscript|file):/i.test(trimmed)) {
    return {
      url: '',
      originalUrl: rawUrl,
      provider: 'invalid',
      providerLabel: 'Blocked scheme',
      isDirectAuto: false,
      isValid: false,
      error: 'For security, only https://, http://, or server /api/ links are allowed.',
    };
  }

  // Safe local server download endpoint
  if (trimmed.startsWith('/api/')) {
    return {
      url: trimmed,
      originalUrl: rawUrl,
      provider: 'direct-server',
      providerLabel: 'GameVault Direct Server',
      isDirectAuto: true,
      isValid: true,
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      url: '',
      originalUrl: rawUrl,
      provider: 'invalid',
      providerLabel: 'Invalid URL',
      isDirectAuto: false,
      isValid: false,
      error: 'Enter a valid URL (e.g. https://example.com/file.zip).',
    };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return {
      url: '',
      originalUrl: rawUrl,
      provider: 'invalid',
      providerLabel: 'Invalid protocol',
      isDirectAuto: false,
      isValid: false,
      error: 'Only http:// or https:// links are allowed.',
    };
  }

  const host = parsed.hostname.toLowerCase();

  // Google Drive automatic download converter
  if (host.includes('drive.google.com')) {
    const pathMatch = parsed.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
    const idParam = parsed.searchParams.get('id');
    const fileId = pathMatch?.[1] || idParam;
    if (fileId) {
      return {
        url: `https://drive.google.com/uc?export=download&id=${encodeURIComponent(fileId)}`,
        originalUrl: rawUrl,
        provider: 'google-drive',
        providerLabel: 'Google Drive (Auto Download)',
        isDirectAuto: true,
        isValid: true,
      };
    }
  }

  // Dropbox automatic download converter (dl=0 -> dl=1)
  if (host.includes('dropbox.com')) {
    const converted = new URL(parsed.toString());
    converted.searchParams.set('dl', '1');
    return {
      url: converted.toString(),
      originalUrl: rawUrl,
      provider: 'dropbox',
      providerLabel: 'Dropbox (Auto Download)',
      isDirectAuto: true,
      isValid: true,
    };
  }

  // GitHub blob -> raw automatic download converter
  if (host === 'github.com' && parsed.pathname.includes('/blob/')) {
    const rawPath = parsed.pathname.replace('/blob/', '/');
    return {
      url: `https://raw.githubusercontent.com${rawPath}`,
      originalUrl: rawUrl,
      provider: 'github',
      providerLabel: 'GitHub Direct Raw',
      isDirectAuto: true,
      isValid: true,
    };
  }

  if (host === 'github.com' && parsed.pathname.includes('/releases/download/')) {
    return {
      url: parsed.toString(),
      originalUrl: rawUrl,
      provider: 'github',
      providerLabel: 'GitHub Release Direct',
      isDirectAuto: true,
      isValid: true,
    };
  }

  if (host === 'github.com' && parsed.pathname.includes('/releases')) {
    return {
      url: parsed.toString(),
      originalUrl: rawUrl,
      provider: 'github',
      providerLabel: 'GitHub Releases (Official)',
      isDirectAuto: false,
      isValid: true,
    };
  }

  if (host === 'store.steampowered.com') {
    return {
      url: parsed.toString(),
      originalUrl: rawUrl,
      provider: 'direct',
      providerLabel: 'Steam Official Store',
      isDirectAuto: false,
      isValid: true,
    };
  }

  if (host === 'play.google.com') {
    return {
      url: parsed.toString(),
      originalUrl: rawUrl,
      provider: 'direct',
      providerLabel: 'Google Play Store',
      isDirectAuto: false,
      isValid: true,
    };
  }

  const hasBinaryExt = /\.(zip|rar|7z|exe|msi|apk|iso|dmg|tar|gz|pdf|bin|appimage|pkg)$/i.test(
    parsed.pathname,
  );

  return {
    url: parsed.toString(),
    originalUrl: rawUrl,
    provider: 'direct',
    providerLabel: hasBinaryExt ? 'Direct file link' : 'Official download page',
    isDirectAuto: hasBinaryExt,
    isValid: true,
  };
}

/**
 * Bayesian smoothed star rating preventing low-count skew.
 */
export function getBayesianRating(
  ratingSum: number,
  ratingCount: number,
  priorMean = 4.2,
  priorWeight = 5,
): number {
  const safeSum = Math.max(0, ratingSum);
  const safeCount = Math.max(0, ratingCount);
  const score = (priorWeight * priorMean + safeSum) / (priorWeight + safeCount);
  return Math.round(score * 100) / 100;
}

/**
 * Average display rating (0 when unrated).
 */
export function getAverageRating(ratingSum: number, ratingCount: number): number {
  if (ratingCount <= 0) return 0;
  return Math.round((ratingSum / ratingCount) * 10) / 10;
}

/**
 * Returns true when an item is a verified 100% free or open-source release.
 */
export function isFreeCatalogItem(
  item: Pick<CatalogItem, 'fileFormat' | 'tags'>,
): boolean {
  const fmt = item.fileFormat.trim().toUpperCase();
  if (fmt === 'FREE' || fmt === 'GITHUB') return true;
  if (fmt === 'STEAM' || fmt === 'PLAY') return false;
  return item.tags.some((t) => /^(free|open-source|cc0)$/i.test(t.trim()));
}

/**
 * Returns true when an item targets Android / APK releases.
 */
export function isAndroidCatalogItem(
  item: Pick<CatalogItem, 'platform' | 'fileFormat'>,
): boolean {
  return /android|apk/i.test(`${item.platform} ${item.fileFormat}`);
}

/**
 * Places Android games ahead of non-Android items while preserving relative order.
 */
export function prioritizeAndroidFirst<T extends Pick<CatalogItem, 'type' | 'platform' | 'fileFormat'>>(
  items: T[],
): T[] {
  const androidGames: T[] = [];
  const others: T[] = [];
  for (const item of items) {
    if (item.type === 'game' && isAndroidCatalogItem(item)) {
      androidGames.push(item);
    } else {
      others.push(item);
    }
  }
  return [...androidGames, ...others];
}

/**
 * Time-decay trending ranking algorithm combining log-scaled downloads,
 * Bayesian quality score, recency gravity, and editorial promotion.
 */
export function calculateTrendingScore(
  item: Pick<
    CatalogItem,
    'downloads' | 'ratingSum' | 'ratingCount' | 'createdAtMs' | 'featured'
  >,
  nowMs: number = Date.now(),
): number {
  const ageHours = Math.max(0, (nowMs - item.createdAtMs) / 3_600_000);
  const demandSignal = Math.log10(Math.max(0, item.downloads) + 10) * 34;
  const qualitySignal = getBayesianRating(item.ratingSum, item.ratingCount) * 12;
  const decayFactor = Math.pow(ageHours / 24 + 2, 0.42);
  const featuredMultiplier = item.featured ? 1.18 : 1;

  return Math.round(((demandSignal + qualitySignal) / decayFactor) * featuredMultiplier * 100) / 100;
}

/**
 * Parses human-readable sizes like "1.4 GB" or "420 MB" into bytes for sorting.
 */
export function parseFileSizeToBytes(fileSize: string): number {
  const match = fileSize.trim().match(/^([\d.]+)\s*(b|kb|mb|gb|tb)?$/i);
  if (!match) return 0;
  const value = Number.parseFloat(match[1]);
  if (!Number.isFinite(value) || value < 0) return 0;
  const unit = (match[2] || 'b').toLowerCase();
  const multipliers: Record<string, number> = {
    b: 1,
    kb: 1024,
    mb: 1024 ** 2,
    gb: 1024 ** 3,
    tb: 1024 ** 4,
  };
  return Math.round(value * (multipliers[unit] || 1));
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
}

export function formatCompactNumber(num: number): string {
  if (!Number.isFinite(num) || num < 0) return '0';
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
  return String(Math.round(num));
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .trim()
    .split(/[\s,.;:/\\|()[\]{}-]+/)
    .filter((t) => t.length >= 1);
}

/**
 * Computes bounded Levenshtein distance for typo-tolerant search matching.
 */
export function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const prev = new Array<number>(b.length + 1);
  const curr = new Array<number>(b.length + 1);

  for (let j = 0; j <= b.length; j += 1) {
    prev[j] = j;
  }

  for (let i = 1; i <= a.length; i += 1) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j += 1) {
      prev[j] = curr[j];
    }
  }
  return prev[b.length];
}

/**
 * Weighted multi-field search with fuzzy typo tolerance and trending tie-breaker.
 */
export function searchAndRankItems(
  items: CatalogItem[],
  query: string,
  nowMs: number = Date.now(),
): SearchRankedItem[] {
  const cleanQuery = query.trim().toLowerCase();
  if (!cleanQuery) {
    return items
      .map((item) => ({
        item,
        score: calculateTrendingScore(item, nowMs),
        matchReason: 'Trending rank',
      }))
      .sort((a, b) => b.score - a.score);
  }

  const queryTokens = tokenize(cleanQuery);
  const results: SearchRankedItem[] = [];

  for (const item of items) {
    const titleLower = item.title.toLowerCase();
    const titleTokens = tokenize(titleLower);
    const categoryLower = item.category.toLowerCase();
    const developerLower = item.developer.toLowerCase();
    const formatLower = item.fileFormat.toLowerCase().replace(/^\./, '');
    const descLower = item.description.toLowerCase();
    const tagsLower = item.tags.map((t) => t.toLowerCase());

    let score = 0;
    let bestReason = 'Partial match';

    if (titleLower === cleanQuery) {
      score += 120;
      bestReason = 'Exact title match';
    } else if (titleLower.startsWith(cleanQuery)) {
      score += 75;
      bestReason = 'Title prefix match';
    } else if (titleLower.includes(cleanQuery)) {
      score += 55;
      bestReason = 'Title match';
    }

    for (const qt of queryTokens) {
      if (titleTokens.includes(qt)) {
        score += 36;
        if (score < 70) bestReason = 'Title keyword';
        continue;
      }
      if (titleTokens.some((tt) => tt.startsWith(qt))) {
        score += 24;
        if (score < 50) bestReason = 'Title prefix';
        continue;
      }
      if (tagsLower.some((tag) => tag === qt)) {
        score += 30;
        if (score < 50) bestReason = 'Exact tag match';
        continue;
      }
      if (tagsLower.some((tag) => tag.includes(qt))) {
        score += 18;
        if (score < 40) bestReason = 'Tag match';
        continue;
      }
      if (formatLower === qt.replace(/^\./, '')) {
        score += 26;
        bestReason = 'File format match';
        continue;
      }
      if (categoryLower.includes(qt) || developerLower.includes(qt)) {
        score += 20;
        bestReason = 'Category or developer';
        continue;
      }
      if (descLower.includes(qt)) {
        score += 10;
        continue;
      }

      // Fuzzy match tolerance for queries >= 4 chars
      if (qt.length >= 4) {
        const maxDist = qt.length >= 7 ? 2 : 1;
        const fuzzyHit =
          titleTokens.some((tt) => Math.abs(tt.length - qt.length) <= maxDist && levenshteinDistance(tt, qt) <= maxDist) ||
          tagsLower.some((tag) => Math.abs(tag.length - qt.length) <= maxDist && levenshteinDistance(tag, qt) <= maxDist);
        if (fuzzyHit) {
          score += 14;
          bestReason = 'Typo-tolerant fuzzy match';
        }
      }
    }

    if (score > 0) {
      const trendingBoost = Math.min(18, calculateTrendingScore(item, nowMs) * 0.15);
      results.push({
        item,
        score: Math.round((score + trendingBoost) * 100) / 100,
        matchReason: bestReason,
      });
    }
  }

  return results.sort((a, b) => b.score - a.score);
}

/**
 * Recommends related games or files using Jaccard tag similarity,
 * category/type affinity, and Bayesian rating.
 */
export function getRelatedItems(
  target: CatalogItem,
  pool: CatalogItem[],
  limit = 3,
): CatalogItem[] {
  const targetTokens = new Set([
    ...target.tags.map((t) => t.toLowerCase()),
    target.category.toLowerCase(),
    ...tokenize(target.platform),
  ]);

  const scored = pool
    .filter((candidate) => candidate.id !== target.id && candidate.status === 'published')
    .map((candidate) => {
      const candidateTokens = new Set([
        ...candidate.tags.map((t) => t.toLowerCase()),
        candidate.category.toLowerCase(),
        ...tokenize(candidate.platform),
      ]);

      let intersection = 0;
      for (const tok of targetTokens) {
        if (candidateTokens.has(tok)) intersection += 1;
      }
      const union = targetTokens.size + candidateTokens.size - intersection;
      const jaccard = union > 0 ? intersection / union : 0;

      const sameCategory = candidate.category.toLowerCase() === target.category.toLowerCase() ? 0.35 : 0;
      const sameType = candidate.type === target.type ? 0.25 : 0;
      const ratingAffinity = getBayesianRating(candidate.ratingSum, candidate.ratingCount) * 0.03;

      return {
        item: candidate,
        affinity: jaccard + sameCategory + sameType + ratingAffinity,
      };
    })
    .sort((a, b) => b.affinity - a.affinity);

  return scored.slice(0, limit).map((entry) => entry.item);
}

/**
 * Validates admin catalog form input strictly against firebase-blueprint.json constraints.
 */
export function validateCatalogInput(input: CatalogItemInput): Record<string, string> {
  const errors: Record<string, string> = {};

  if (
    input.title.trim().length < BLUEPRINT_LIMITS.title.min ||
    input.title.trim().length > BLUEPRINT_LIMITS.title.max
  ) {
    errors.title = `Title must be between ${BLUEPRINT_LIMITS.title.min} and ${BLUEPRINT_LIMITS.title.max} characters.`;
  }

  if (
    input.slug.trim().length < BLUEPRINT_LIMITS.slug.min ||
    input.slug.trim().length > BLUEPRINT_LIMITS.slug.max ||
    !SLUG_PATTERN.test(input.slug.trim())
  ) {
    errors.slug = 'Slug may only contain lowercase letters, numbers, and hyphens (-).';
  }

  if (
    input.category.trim().length < BLUEPRINT_LIMITS.category.min ||
    input.category.trim().length > BLUEPRINT_LIMITS.category.max
  ) {
    errors.category = 'Please choose a valid category.';
  }

  if (
    input.description.trim().length < BLUEPRINT_LIMITS.description.min ||
    input.description.trim().length > BLUEPRINT_LIMITS.description.max
  ) {
    errors.description = `Description must be at least ${BLUEPRINT_LIMITS.description.min} characters.`;
  }

  if (input.version.trim().length < 1 || input.version.trim().length > BLUEPRINT_LIMITS.version.max) {
    errors.version = 'Enter a version (e.g. 1.2.0).';
  }

  if (input.fileSize.trim().length < 1 || input.fileSize.trim().length > BLUEPRINT_LIMITS.fileSize.max) {
    errors.fileSize = 'Enter file size (e.g. 420 MB).';
  }

  if (input.fileFormat.trim().length < 1 || input.fileFormat.trim().length > BLUEPRINT_LIMITS.fileFormat.max) {
    errors.fileFormat = 'Enter file format (e.g. ZIP, APK, EXE).';
  }

  const cover = input.coverImageUrl.trim();
  if (!cover || cover.length > BLUEPRINT_LIMITS.coverImageUrl.max || !ASSET_URL_PATTERN.test(cover)) {
    errors.coverImageUrl = 'Upload a valid cover image or provide an https:// image URL.';
  }

  const resolvedDownload = resolveAutoDownloadUrl(input.downloadUrl);
  if (
    !resolvedDownload.isValid ||
    resolvedDownload.url.length > BLUEPRINT_LIMITS.downloadUrl.max ||
    !DOWNLOAD_URL_PATTERN.test(resolvedDownload.url)
  ) {
    errors.downloadUrl = resolvedDownload.error || 'Enter a valid download link.';
  }

  if (input.platform.trim().length < 1 || input.platform.trim().length > BLUEPRINT_LIMITS.platform.max) {
    errors.platform = 'Enter supported platforms (e.g. Windows, Android).';
  }

  if (input.developer.trim().length < 1 || input.developer.trim().length > BLUEPRINT_LIMITS.developer.max) {
    errors.developer = 'Enter the developer or publisher name.';
  }

  if (input.checksum && input.checksum.length > BLUEPRINT_LIMITS.checksum.max) {
    errors.checksum = 'Checksum can be at most 128 characters.';
  }

  const cleanTags = input.tags.map((t) => t.trim()).filter(Boolean);
  if (cleanTags.length > BLUEPRINT_LIMITS.tags.maxItems) {
    errors.tags = `Maximum ${BLUEPRINT_LIMITS.tags.maxItems} tags allowed.`;
  } else if (cleanTags.some((t) => t.length > BLUEPRINT_LIMITS.tags.maxLen)) {
    errors.tags = `Each tag must be ${BLUEPRINT_LIMITS.tags.maxLen} characters or fewer.`;
  }

  return errors;
}
