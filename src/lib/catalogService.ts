import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  increment,
  limit,
  query,
  serverTimestamp,
  setDoc,
  type Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  BLUEPRINT_LIMITS,
  type CatalogItem,
  type CatalogItemInput,
} from '../types';
import { resolveAutoDownloadUrl } from './algorithms';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

const ITEMS_COLLECTION = 'items';

function toMillis(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (value && typeof (value as Timestamp).toMillis === 'function') {
    return (value as Timestamp).toMillis();
  }
  return Date.now();
}

function docToCatalogItem(id: string, data: Record<string, unknown>): CatalogItem {
  return {
    id,
    title: String(data.title ?? ''),
    slug: String(data.slug ?? id),
    type: data.type === 'file' ? 'file' : 'game',
    category: String(data.category ?? 'Software'),
    description: String(data.description ?? ''),
    version: String(data.version ?? '1.0.0'),
    fileSize: String(data.fileSize ?? '0 MB'),
    fileFormat: String(data.fileFormat ?? 'ZIP'),
    coverImageUrl: String(data.coverImageUrl ?? ''),
    downloadUrl: String(data.downloadUrl ?? ''),
    platform: String(data.platform ?? 'Windows'),
    developer: String(data.developer ?? 'GameVault'),
    checksum: typeof data.checksum === 'string' && data.checksum ? data.checksum : undefined,
    tags: Array.isArray(data.tags)
      ? data.tags.filter((t): t is string => typeof t === 'string').slice(0, BLUEPRINT_LIMITS.tags.maxItems)
      : [],
    featured: Boolean(data.featured),
    status: data.status === 'draft' ? 'draft' : 'published',
    downloads: typeof data.downloads === 'number' ? data.downloads : 0,
    ratingSum: typeof data.ratingSum === 'number' ? data.ratingSum : 0,
    ratingCount: typeof data.ratingCount === 'number' ? data.ratingCount : 0,
    ownerId: String(data.ownerId ?? ''),
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
    source: 'cloud',
  };
}

function sanitizeInputPayload(input: CatalogItemInput) {
  const resolved = resolveAutoDownloadUrl(input.downloadUrl);
  const cleanTags = input.tags
    .map((t) => t.trim().slice(0, BLUEPRINT_LIMITS.tags.maxLen))
    .filter(Boolean)
    .slice(0, BLUEPRINT_LIMITS.tags.maxItems);

  const payload: Record<string, unknown> = {
    title: input.title.trim().slice(0, BLUEPRINT_LIMITS.title.max),
    slug: input.slug.trim().toLowerCase().slice(0, BLUEPRINT_LIMITS.slug.max),
    type: input.type,
    category: input.category.trim().slice(0, BLUEPRINT_LIMITS.category.max),
    description: input.description.trim().slice(0, BLUEPRINT_LIMITS.description.max),
    version: input.version.trim().slice(0, BLUEPRINT_LIMITS.version.max),
    fileSize: input.fileSize.trim().slice(0, BLUEPRINT_LIMITS.fileSize.max),
    fileFormat: input.fileFormat.trim().toUpperCase().slice(0, BLUEPRINT_LIMITS.fileFormat.max),
    coverImageUrl: input.coverImageUrl.trim().slice(0, BLUEPRINT_LIMITS.coverImageUrl.max),
    downloadUrl: resolved.url.slice(0, BLUEPRINT_LIMITS.downloadUrl.max),
    platform: input.platform.trim().slice(0, BLUEPRINT_LIMITS.platform.max),
    developer: input.developer.trim().slice(0, BLUEPRINT_LIMITS.developer.max),
    tags: cleanTags,
    featured: Boolean(input.featured),
    status: input.status,
  };

  if (input.checksum && input.checksum.trim()) {
    payload.checksum = input.checksum.trim().slice(0, BLUEPRINT_LIMITS.checksum.max);
  }

  return payload;
}

export async function fetchPublishedItems(): Promise<CatalogItem[]> {
  try {
    const q = query(
      collection(db, ITEMS_COLLECTION),
      where('status', '==', 'published'),
      limit(100),
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => docToCatalogItem(d.id, d.data() as Record<string, unknown>));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, ITEMS_COLLECTION);
  }
}

export async function fetchAllAdminItems(): Promise<CatalogItem[]> {
  try {
    const q = query(collection(db, ITEMS_COLLECTION), limit(100));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => docToCatalogItem(d.id, d.data() as Record<string, unknown>));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, ITEMS_COLLECTION);
  }
}

export async function createCatalogItem(input: CatalogItemInput): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Admin sign-in is required.');

  const safeId = `${input.slug.replace(/[^a-z0-9-]/g, '').slice(0, 48)}-${Date.now().toString(36)}`;
  const path = `${ITEMS_COLLECTION}/${safeId}`;
  try {
    await setDoc(doc(db, ITEMS_COLLECTION, safeId), {
      ...sanitizeInputPayload(input),
      downloads: 0,
      ratingSum: 0,
      ratingCount: 0,
      ownerId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return safeId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCatalogItem(id: string, input: CatalogItemInput): Promise<void> {
  const path = `${ITEMS_COLLECTION}/${id}`;
  try {
    await updateDoc(doc(db, ITEMS_COLLECTION, id), {
      ...sanitizeInputPayload(input),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCatalogItem(id: string): Promise<void> {
  const path = `${ITEMS_COLLECTION}/${id}`;
  try {
    await deleteDoc(doc(db, ITEMS_COLLECTION, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function incrementCloudDownload(id: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const path = `${ITEMS_COLLECTION}/${id}`;
  try {
    await updateDoc(doc(db, ITEMS_COLLECTION, id), {
      downloads: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-fatal: download still succeeds even if Firestore rule rejects offline/unverified writes
  }
}

export async function submitUserRating(itemId: string, stars: number): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const boundedStars = Math.max(1, Math.min(5, Math.round(stars)));
  const path = `${ITEMS_COLLECTION}/${itemId}/ratings/${uid}`;
  try {
    await setDoc(doc(db, ITEMS_COLLECTION, itemId, 'ratings', uid), {
      userId: uid,
      stars: boundedStars,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function seedStarterItemsToCloud(starterItems: CatalogItem[]): Promise<number> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Admin sign-in is required.');

  let count = 0;
  for (const item of starterItems.slice(0, 6)) {
    const id = `seed-${item.slug}`;
    const path = `${ITEMS_COLLECTION}/${id}`;
    try {
      await setDoc(doc(db, ITEMS_COLLECTION, id), {
        title: item.title,
        slug: item.slug,
        type: item.type,
        category: item.category,
        description: item.description,
        version: item.version,
        fileSize: item.fileSize,
        fileFormat: item.fileFormat,
        coverImageUrl: item.coverImageUrl,
        downloadUrl: item.downloadUrl,
        platform: item.platform,
        developer: item.developer,
        checksum: item.checksum ?? '',
        tags: item.tags.slice(0, BLUEPRINT_LIMITS.tags.maxItems),
        featured: item.featured,
        status: 'published',
        downloads: 0,
        ratingSum: 0,
        ratingCount: 0,
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      count += 1;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }
  return count;
}
