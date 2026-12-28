export type CatalogItemType = 'game' | 'file';
export type CatalogItemStatus = 'published' | 'draft';

export interface CatalogItem {
  id: string;
  title: string;
  slug: string;
  type: CatalogItemType;
  category: string;
  description: string;
  version: string;
  fileSize: string;
  fileFormat: string;
  coverImageUrl: string;
  downloadUrl: string;
  platform: string;
  developer: string;
  checksum?: string;
  tags: string[];
  featured: boolean;
  status: CatalogItemStatus;
  downloads: number;
  ratingSum: number;
  ratingCount: number;
  ownerId: string;
  createdAtMs: number;
  updatedAtMs: number;
  source: 'cloud' | 'starter';
}

export interface CatalogItemInput {
  title: string;
  slug: string;
  type: CatalogItemType;
  category: string;
  description: string;
  version: string;
  fileSize: string;
  fileFormat: string;
  coverImageUrl: string;
  downloadUrl: string;
  platform: string;
  developer: string;
  checksum?: string;
  tags: string[];
  featured: boolean;
  status: CatalogItemStatus;
}

export interface DownloadHistoryEntry {
  itemId: string;
  title: string;
  type: CatalogItemType;
  fileFormat: string;
  fileSize: string;
  coverImageUrl: string;
  downloadUrl: string;
  downloadedAtMs: number;
}

export const ADMIN_EMAIL = 'lovetasmim@gmail.com';

export const BLUEPRINT_LIMITS = {
  title: { min: 2, max: 120 },
  slug: { min: 2, max: 120 },
  category: { min: 2, max: 40 },
  description: { min: 10, max: 2000 },
  version: { min: 1, max: 30 },
  fileSize: { min: 1, max: 30 },
  fileFormat: { min: 1, max: 20 },
  coverImageUrl: { min: 1, max: 500 },
  downloadUrl: { min: 1, max: 1000 },
  platform: { min: 1, max: 60 },
  developer: { min: 1, max: 80 },
  checksum: { max: 128 },
  tags: { maxItems: 8, maxLen: 30 },
} as const;

export const SLUG_PATTERN = /^[a-z0-9-]+$/;
export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
export const ASSET_URL_PATTERN = /^(https?:\/\/|\/api\/|\/src\/assets\/).+$/;
export const DOWNLOAD_URL_PATTERN = /^(https?:\/\/|\/api\/).+$/;

export const GAME_CATEGORIES = [
  'Fighting',
  'Action',
  'Sports',
  'Racing',
  'Strategy',
  'Adventure',
  'RPG',
  'Simulation',
  'Indie',
] as const;

export const FILE_CATEGORIES = [
  'Software',
  'Tools',
  'Mods',
  'Resources',
  'Apps',
  'Toolkit',
  'Archive',
  'Document',
  'Media',
  'Utility',
] as const;

export const CATEGORY_LABELS_BN: Record<string, string> = {
  All: 'সবগুলো',
  Fighting: 'ফাইটিং',
  Action: 'অ্যাকশন',
  Sports: 'স্পোর্টস',
  Racing: 'রেসিং',
  Strategy: 'স্ট্র্যাটেজি',
  Adventure: 'অ্যাডভেঞ্চার',
  RPG: 'আরপিজি',
  Simulation: 'সিমুলেশন',
  Indie: 'ইন্ডি',
  Software: 'সফটওয়্যার',
  Tools: 'টুলস',
  Mods: 'মডস',
  Resources: 'রিসোর্স',
  Apps: 'অ্যাপস',
  Toolkit: 'টুলকিট',
  Archive: 'আর্কাইভ',
  Document: 'ডকুমেন্ট',
  Media: 'মিডিয়া',
  Utility: 'ইউটিলিটি',
};

export function getCategoryLabelBn(category: string): string {
  return CATEGORY_LABELS_BN[category] || category;
}
