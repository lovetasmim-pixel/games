import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateTrendingScore,
  generateSlug,
  getBayesianRating,
  getRelatedItems,
  isFreeCatalogItem,
  parseFileSizeToBytes,
  prioritizeAndroidFirst,
  resolveAutoDownloadUrl,
  searchAndRankItems,
  validateCatalogInput,
} from './algorithms';
import { BD_ESSENTIAL_LINKS, filterBdLinks } from '../data/bdLinks';
import type { CatalogItem, CatalogItemInput } from '../types';

const now = 1_750_000_000_000;

function makeItem(overrides: Partial<CatalogItem>): CatalogItem {
  return {
    id: overrides.id || 'item-1',
    title: overrides.title || 'Sample Game',
    slug: overrides.slug || 'sample-game',
    type: overrides.type || 'game',
    category: overrides.category || 'Action',
    description: overrides.description || 'High speed tactical action experience with offline support.',
    version: overrides.version || '1.0.0',
    fileSize: overrides.fileSize || '500 MB',
    fileFormat: overrides.fileFormat || 'ZIP',
    coverImageUrl: overrides.coverImageUrl || '/src/assets/images/test.jpg',
    downloadUrl: overrides.downloadUrl || '/api/demo-download/sample-game',
    platform: overrides.platform || 'Windows',
    developer: overrides.developer || 'Studio One',
    tags: overrides.tags || ['action', 'offline'],
    featured: overrides.featured ?? false,
    status: overrides.status || 'published',
    downloads: overrides.downloads ?? 100,
    ratingSum: overrides.ratingSum ?? 45,
    ratingCount: overrides.ratingCount ?? 10,
    ownerId: overrides.ownerId || 'admin-1',
    createdAtMs: overrides.createdAtMs ?? now - 3_600_000 * 48,
    updatedAtMs: overrides.updatedAtMs ?? now - 3_600_000 * 2,
    source: 'starter',
  };
}

test('resolveAutoDownloadUrl converts Google Drive and Dropbox links into direct downloads', () => {
  const gdrive = resolveAutoDownloadUrl('https://drive.google.com/file/d/1AbCdEfGhIjK/view?usp=sharing');
  assert.equal(gdrive.isValid, true);
  assert.equal(gdrive.provider, 'google-drive');
  assert.equal(gdrive.url, 'https://drive.google.com/uc?export=download&id=1AbCdEfGhIjK');

  const dropbox = resolveAutoDownloadUrl('https://www.dropbox.com/s/xyz/game.zip?dl=0');
  assert.equal(dropbox.isValid, true);
  assert.equal(dropbox.provider, 'dropbox');
  assert.equal(dropbox.url, 'https://www.dropbox.com/s/xyz/game.zip?dl=1');

  const github = resolveAutoDownloadUrl('https://github.com/org/repo/blob/main/release.zip');
  assert.equal(github.isValid, true);
  assert.equal(github.provider, 'github');
  assert.equal(github.url, 'https://raw.githubusercontent.com/org/repo/main/release.zip');
});

test('resolveAutoDownloadUrl blocks dangerous XSS protocols', () => {
  const xss = resolveAutoDownloadUrl('javascript:alert(1)');
  assert.equal(xss.isValid, false);
  assert.equal(xss.provider, 'invalid');

  const dataUri = resolveAutoDownloadUrl('data:text/html,<h1>hack</h1>');
  assert.equal(dataUri.isValid, false);
});

test('calculateTrendingScore boosts recent, popular, and featured items', () => {
  const older = makeItem({ id: 'old', downloads: 120, createdAtMs: now - 3_600_000 * 24 * 60 });
  const newer = makeItem({ id: 'new', downloads: 120, createdAtMs: now - 3_600_000 * 6 });
  const featured = makeItem({
    id: 'feat',
    downloads: 120,
    createdAtMs: now - 3_600_000 * 6,
    featured: true,
  });

  assert.ok(calculateTrendingScore(newer, now) > calculateTrendingScore(older, now));
  assert.ok(calculateTrendingScore(featured, now) > calculateTrendingScore(newer, now));
});

test('searchAndRankItems ranks exact matches first and tolerates typos', () => {
  const items = [
    makeItem({ id: '1', title: 'Apex Rally', tags: ['racing', 'car', 'alpine'], fileFormat: 'ZIP' }),
    makeItem({ id: '2', title: 'Iron Citadel', tags: ['strategy', 'medieval'], fileFormat: 'ISO' }),
    makeItem({ id: '3', title: 'Nova Studio Toolkit', type: 'file', category: 'Toolkit', fileFormat: 'EXE', tags: ['audio', 'studio'] }),
  ];

  const exact = searchAndRankItems(items, 'Apex Rally', now);
  assert.equal(exact[0]?.item.id, '1');

  const typo = searchAndRankItems(items, 'rallly', now);
  assert.equal(typo[0]?.item.id, '1');

  const formatHit = searchAndRankItems(items, 'exe', now);
  assert.equal(formatHit[0]?.item.id, '3');
});

test('getRelatedItems prioritizes Jaccard tag overlap and category affinity', () => {
  const target = makeItem({ id: 'a', category: 'Racing', tags: ['car', 'drift', 'offline'] });
  const similar = makeItem({ id: 'b', category: 'Racing', tags: ['car', 'speed', 'offline'] });
  const unrelated = makeItem({ id: 'c', type: 'file', category: 'Document', tags: ['pdf', 'guide'] });

  const related = getRelatedItems(target, [target, similar, unrelated], 2);
  assert.equal(related[0]?.id, 'b');
});

test('validateCatalogInput enforces blueprint constraints and rejects unsafe URLs', () => {
  const valid: CatalogItemInput = {
    title: 'Orbital Drift',
    slug: 'orbital-drift',
    type: 'game',
    category: 'Adventure',
    description: 'Explore sunlit ring worlds in a minimalist orbital vessel.',
    version: '1.4.2',
    fileSize: '1.2 GB',
    fileFormat: 'ZIP',
    coverImageUrl: '/src/assets/images/hero.jpg',
    downloadUrl: 'https://example.com/orbital.zip',
    platform: 'Windows, Linux',
    developer: 'Helios Interactive',
    tags: ['sci-fi', 'space'],
    featured: true,
    status: 'published',
  };
  assert.deepEqual(validateCatalogInput(valid), {});

  const bad = validateCatalogInput({
    ...valid,
    slug: 'INVALID SLUG!',
    downloadUrl: 'javascript:alert(1)',
    tags: ['1', '2', '3', '4', '5', '6', '7', '8', '9'],
  });
  assert.ok(bad.slug);
  assert.ok(bad.downloadUrl);
  assert.ok(bad.tags);
});

test('utility helpers parse sizes, smooth ratings, and generate valid slugs', () => {
  assert.equal(generateSlug('Apex Rally 2026!'), 'apex-rally-2026');
  assert.equal(parseFileSizeToBytes('2 MB'), 2 * 1024 ** 2);
  assert.ok(getBayesianRating(5, 1) < getBayesianRating(250, 50));
});

test('isFreeCatalogItem separates 100% free/open-source items from paid store items', () => {
  assert.equal(isFreeCatalogItem(makeItem({ fileFormat: 'FREE', tags: [] })), true);
  assert.equal(isFreeCatalogItem(makeItem({ fileFormat: 'GITHUB', tags: [] })), true);
  assert.equal(isFreeCatalogItem(makeItem({ fileFormat: 'STEAM', tags: ['gta', 'free'] })), false);
  assert.equal(isFreeCatalogItem(makeItem({ fileFormat: 'PLAY', tags: ['android'] })), false);
  assert.equal(isFreeCatalogItem(makeItem({ fileFormat: 'ZIP', tags: ['cc0', 'resources'] })), true);
});

test('prioritizeAndroidFirst places Android games ahead of PC games and files while preserving order', () => {
  const pc = makeItem({ id: 'pc', type: 'game', platform: 'Windows' });
  const android1 = makeItem({ id: 'a1', type: 'game', platform: 'Android' });
  const file = makeItem({ id: 'f1', type: 'file', platform: 'Android' });
  const android2 = makeItem({ id: 'a2', type: 'game', platform: 'Windows, Android' });

  const ordered = prioritizeAndroidFirst([pc, android1, file, android2]);
  assert.deepEqual(
    ordered.map((i) => i.id),
    ['a1', 'a2', 'pc', 'f1'],
  );
});

test('BD_ESSENTIAL_LINKS uses safe https:// URLs and filterBdLinks matches by category and keyword', () => {
  assert.ok(BD_ESSENTIAL_LINKS.length >= 80);
  for (const link of BD_ESSENTIAL_LINKS) {
    assert.ok(link.url.startsWith('https://'), `Expected https URL for ${link.id}`);
  }

  const nidHits = filterBdLinks(BD_ESSENTIAL_LINKS, 'All', 'nid');
  assert.ok(nidHits.some((l) => l.id === 'bd-nid'));

  const eduResults = filterBdLinks(BD_ESSENTIAL_LINKS, 'Education', 'nctb');
  assert.ok(eduResults.some((l) => l.id === 'bd-nctb'));
  assert.ok(eduResults.every((l) => l.category === 'Education'));

  const toolsHits = filterBdLinks(BD_ESSENTIAL_LINKS, 'Daily & Bangla Tools', 'avro');
  assert.ok(toolsHits.some((l) => l.id === 'bd-avro'));

  const pdfHits = filterBdLinks(BD_ESSENTIAL_LINKS, 'PDF Books & Study', 'open library');
  assert.ok(pdfHits.some((l) => l.id === 'bd-openlibrary'));
});

