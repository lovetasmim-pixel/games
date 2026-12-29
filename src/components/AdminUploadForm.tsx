import { type ChangeEvent, type FormEvent, useEffect, useState } from 'react';
import { CheckCircle2, FileUp, ImagePlus, Link2, Loader2 } from 'lucide-react';
import {
  type CatalogItem,
  type CatalogItemInput,
  type CatalogItemType,
  FILE_CATEGORIES,
  GAME_CATEGORIES,
  getCategoryLabelBn,
} from '../types';
import {
  generateSlug,
  resolveAutoDownloadUrl,
  validateCatalogInput,
} from '../lib/algorithms';
import { CoverImage } from './CoverImage';

interface AdminUploadFormProps {
  editingItem: CatalogItem | null;
  onCancelEdit: () => void;
  onSubmit: (input: CatalogItemInput, existingId?: string) => Promise<void>;
}

const DEFAULT_FORM: CatalogItemInput = {
  title: '',
  slug: '',
  type: 'game',
  category: 'Action',
  description: '',
  version: '1.0.0',
  fileSize: '',
  fileFormat: 'ZIP',
  coverImageUrl: '',
  downloadUrl: '',
  platform: 'Windows',
  developer: '',
  checksum: '',
  tags: [],
  featured: false,
  status: 'published',
};

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('নির্বাচিত ফাইলটি পড়া যায়নি।'));
    reader.readAsDataURL(file);
  });
}

export function AdminUploadForm({
  editingItem,
  onCancelEdit,
  onSubmit,
}: AdminUploadFormProps) {
  const [form, setForm] = useState<CatalogItemInput>(DEFAULT_FORM);
  const [tagsText, setTagsText] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [uploadFeedback, setUploadFeedback] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (editingItem) {
      setForm({
        title: editingItem.title,
        slug: editingItem.slug,
        type: editingItem.type,
        category: editingItem.category,
        description: editingItem.description,
        version: editingItem.version,
        fileSize: editingItem.fileSize,
        fileFormat: editingItem.fileFormat,
        coverImageUrl: editingItem.coverImageUrl,
        downloadUrl: editingItem.downloadUrl,
        platform: editingItem.platform,
        developer: editingItem.developer,
        checksum: editingItem.checksum || '',
        tags: editingItem.tags,
        featured: editingItem.featured,
        status: editingItem.status,
      });
      setTagsText(editingItem.tags.join(', '));
      setSlugTouched(true);
    } else {
      setForm(DEFAULT_FORM);
      setTagsText('');
      setSlugTouched(false);
    }
    setErrors({});
    setSubmitError(null);
    setUploadFeedback(null);
  }, [editingItem]);

  const categories = form.type === 'game' ? GAME_CATEGORIES : FILE_CATEGORIES;
  const resolvedPreview = form.downloadUrl.trim()
    ? resolveAutoDownloadUrl(form.downloadUrl)
    : null;

  const handleTitleChange = (value: string) => {
    setForm((prev) => ({
      ...prev,
      title: value,
      slug: slugTouched ? prev.slug : generateSlug(value),
    }));
  };

  const handleTypeChange = (type: CatalogItemType) => {
    const nextCats = type === 'game' ? GAME_CATEGORIES : FILE_CATEGORIES;
    setForm((prev) => ({
      ...prev,
      type,
      category: nextCats[0],
    }));
  };

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    setUploadFeedback(null);
    setErrors((prev) => ({ ...prev, coverImageUrl: '' }));

    try {
      const base64Data = await readFileAsBase64(file);
      const res = await fetch('/api/upload-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filename: file.name,
          mimeType: file.type,
          base64Data,
        }),
      });
      const json = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !json.url) {
        throw new Error(json.error || 'ছবি আপলোড ব্যর্থ হয়েছে।');
      }
      setForm((prev) => ({ ...prev, coverImageUrl: json.url || '' }));
      setUploadFeedback('কভার ছবি সফলভাবে আপলোড হয়েছে।');
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        coverImageUrl: err instanceof Error ? err.message : 'ছবি আপলোড ব্যর্থ হয়েছে।',
      }));
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingFile(true);
    setUploadFeedback(null);
    setErrors((prev) => ({ ...prev, downloadUrl: '' }));

    try {
      const base64Data = await readFileAsBase64(file);
      const res = await fetch('/api/upload-file', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filename: file.name,
          mimeType: file.type || 'application/octet-stream',
          base64Data,
        }),
      });
      const json = (await res.json()) as {
        downloadUrl?: string;
        sizeFormatted?: string;
        fileFormat?: string;
        checksum?: string;
        error?: string;
      };
      if (!res.ok || !json.downloadUrl) {
        throw new Error(json.error || 'ফাইল আপলোড ব্যর্থ হয়েছে।');
      }
      setForm((prev) => ({
        ...prev,
        downloadUrl: json.downloadUrl || prev.downloadUrl,
        fileSize: json.sizeFormatted || prev.fileSize,
        fileFormat: json.fileFormat || prev.fileFormat,
        checksum: json.checksum || prev.checksum,
      }));
      setUploadFeedback('ফাইল আপলোড ও SHA-256 চেকসাম সম্পন্ন হয়েছে।');
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        downloadUrl: err instanceof Error ? err.message : 'ফাইল আপলোড ব্যর্থ হয়েছে।',
      }));
    } finally {
      setUploadingFile(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const parsedTags = tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const payload: CatalogItemInput = {
      ...form,
      tags: parsedTags,
    };

    const validationErrors = validateCatalogInput(payload);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      await onSubmit(payload, editingItem?.id);
      if (!editingItem) {
        setForm(DEFAULT_FORM);
        setTagsText('');
        setSlugTouched(false);
      }
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'রিলিজটি সেভ করা যায়নি।');
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/60 focus:bg-white';

  return (
    <form
      onSubmit={handleSubmit}
      className="gv-surface border border-slate-200 rounded-2xl p-4 sm:p-8 space-y-6"
      noValidate
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            {editingItem ? `"${editingItem.title}" এডিট করুন` : 'নতুন গেম বা ফাইল আপলোড করুন'}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            কভার ছবি আপলোড করুন, সরাসরি ফাইল দিন অথবা Google Drive / Dropbox / GitHub ডাউনলোড লিংক পেস্ট করুন।
          </p>
        </div>
        {editingItem && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-200 rounded-xl hover:bg-slate-100 transition-colors"
          >
            বাতিল
          </button>
        )}
      </div>

      {uploadFeedback && (
        <div className="flex items-center gap-2 text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{uploadFeedback}</span>
        </div>
      )}

      {submitError && (
        <div className="text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-4 py-3">
          {submitError}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <span className="block text-sm font-medium text-slate-700 mb-2">কনটেন্টের ধরন</span>
          <div className="inline-flex p-1 bg-slate-100 border border-slate-200 rounded-xl">
            <button
              type="button"
              onClick={() => handleTypeChange('game')}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                form.type === 'game'
                  ? 'bg-gradient-to-r from-violet-600 to-cyan-500 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              গেম
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange('file')}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                form.type === 'file'
                  ? 'bg-gradient-to-r from-violet-600 to-cyan-500 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              সফটওয়্যার / ফাইল / মড
            </button>
          </div>
        </div>

        <div>
          <label htmlFor="admin-category" className="block text-sm font-medium text-slate-700 mb-2">
            ক্যাটাগরি
          </label>
          <select
            id="admin-category"
            value={form.category}
            onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
            className={inputClass}
          >
            {categories.map((cat) => (
              <option key={cat} value={cat} className="bg-white text-slate-900">
                {getCategoryLabelBn(cat)}
              </option>
            ))}
          </select>
          {errors.category && <p className="mt-1 text-xs text-rose-600">{errors.category}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label htmlFor="admin-title" className="block text-sm font-medium text-slate-700 mb-1.5">
            শিরোনাম
          </label>
          <input
            id="admin-title"
            type="text"
            value={form.title}
            onChange={(e) => handleTitleChange(e.target.value)}
            placeholder="যেমন: Cyber Arena 2026"
            className={inputClass}
          />
          {errors.title && <p className="mt-1 text-xs text-rose-600">{errors.title}</p>}
        </div>

        <div>
          <label htmlFor="admin-slug" className="block text-sm font-medium text-slate-700 mb-1.5">
            ইউআরএল স্লাগ (Slug)
          </label>
          <input
            id="admin-slug"
            type="text"
            value={form.slug}
            onChange={(e) => {
              setSlugTouched(true);
              setForm((prev) => ({ ...prev, slug: e.target.value }));
            }}
            placeholder="cyber-arena-2026"
            className={`${inputClass} font-mono`}
          />
          {errors.slug && <p className="mt-1 text-xs text-rose-600">{errors.slug}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 space-y-3">
          <label htmlFor="admin-cover-url" className="block text-sm font-medium text-slate-700">
            কভার ইমেজ (আপলোড বা লিংক)
          </label>
          <div className="flex flex-col sm:flex-row gap-3">
            <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl cursor-pointer whitespace-nowrap shrink-0 transition-colors">
              {uploadingImage ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <ImagePlus className="w-4 h-4" aria-hidden="true" />
              )}
              {uploadingImage ? 'আপলোড হচ্ছে...' : 'ছবি আপলোড'}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleImageUpload}
                className="sr-only"
              />
            </label>
            <input
              id="admin-cover-url"
              type="text"
              value={form.coverImageUrl}
              onChange={(e) => setForm((prev) => ({ ...prev, coverImageUrl: e.target.value }))}
              placeholder="অথবা https://example.com/cover.jpg লিংক দিন"
              className={inputClass}
            />
          </div>
          {errors.coverImageUrl && (
            <p className="text-xs text-rose-600">{errors.coverImageUrl}</p>
          )}
        </div>

        <div className="aspect-[4/3] w-full max-w-[240px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
          <CoverImage
            src={form.coverImageUrl}
            alt={form.title || 'কভার প্রিভিউ'}
            type={form.type}
            className="w-full h-full"
          />
        </div>
      </div>

      <div className="space-y-3 pt-4 border-t border-slate-200">
        <label htmlFor="admin-download-url" className="block text-sm font-medium text-slate-700">
          অটো ডাউনলোড লিংক বা সরাসরি ফাইল আপলোড
        </label>
        <div className="flex flex-col sm:flex-row gap-3">
          <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl cursor-pointer whitespace-nowrap shrink-0 transition-colors">
            {uploadingFile ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <FileUp className="w-4 h-4" aria-hidden="true" />
            )}
            {uploadingFile ? 'আপলোড হচ্ছে...' : 'ফাইল আপলোড (১৫ MB)'}
            <input type="file" onChange={handleFileUpload} className="sr-only" />
          </label>
          <input
            id="admin-download-url"
            type="text"
            value={form.downloadUrl}
            onChange={(e) => setForm((prev) => ({ ...prev, downloadUrl: e.target.value }))}
            placeholder="Google Drive, Dropbox, GitHub অথবা https:// ডাইরেক্ট লিংক"
            className={`${inputClass} font-mono`}
          />
        </div>
        {resolvedPreview && resolvedPreview.isValid && (
          <div className="flex items-start gap-2 text-xs text-slate-600">
            <Link2 className="w-3.5 h-3.5 mt-0.5 text-sky-600 shrink-0" aria-hidden="true" />
            <span className="break-all">
              সনাক্তকৃত সোর্স: <strong className="text-slate-900">{resolvedPreview.providerLabel}</strong>
              {resolvedPreview.url !== form.downloadUrl.trim() && (
                <> — অটো-রূপান্তরিত লিংক: <span className="font-mono text-sky-700">{resolvedPreview.url}</span></>
              )}
            </span>
          </div>
        )}
        {errors.downloadUrl && <p className="text-xs text-rose-600">{errors.downloadUrl}</p>}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label htmlFor="admin-version" className="block text-sm font-medium text-slate-700 mb-1.5">
            ভার্সন
          </label>
          <input
            id="admin-version"
            type="text"
            value={form.version}
            onChange={(e) => setForm((prev) => ({ ...prev, version: e.target.value }))}
            placeholder="1.0.0"
            className={`${inputClass} font-mono`}
          />
          {errors.version && <p className="mt-1 text-xs text-rose-600">{errors.version}</p>}
        </div>

        <div>
          <label htmlFor="admin-size" className="block text-sm font-medium text-slate-700 mb-1.5">
            ফাইল সাইজ
          </label>
          <input
            id="admin-size"
            type="text"
            value={form.fileSize}
            onChange={(e) => setForm((prev) => ({ ...prev, fileSize: e.target.value }))}
            placeholder="850 MB"
            className={`${inputClass} font-mono`}
          />
          {errors.fileSize && <p className="mt-1 text-xs text-rose-600">{errors.fileSize}</p>}
        </div>

        <div>
          <label htmlFor="admin-format" className="block text-sm font-medium text-slate-700 mb-1.5">
            ফরম্যাট
          </label>
          <input
            id="admin-format"
            type="text"
            value={form.fileFormat}
            onChange={(e) => setForm((prev) => ({ ...prev, fileFormat: e.target.value }))}
            placeholder="APK / ZIP / EXE"
            className={`${inputClass} font-mono`}
          />
          {errors.fileFormat && <p className="mt-1 text-xs text-rose-600">{errors.fileFormat}</p>}
        </div>

        <div>
          <label htmlFor="admin-platform" className="block text-sm font-medium text-slate-700 mb-1.5">
            প্ল্যাটফর্ম
          </label>
          <input
            id="admin-platform"
            type="text"
            value={form.platform}
            onChange={(e) => setForm((prev) => ({ ...prev, platform: e.target.value }))}
            placeholder="Android, Windows"
            className={inputClass}
          />
          {errors.platform && <p className="mt-1 text-xs text-rose-600">{errors.platform}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label htmlFor="admin-developer" className="block text-sm font-medium text-slate-700 mb-1.5">
            ডেভেলপার / প্রকাশক
          </label>
          <input
            id="admin-developer"
            type="text"
            value={form.developer}
            onChange={(e) => setForm((prev) => ({ ...prev, developer: e.target.value }))}
            placeholder="স্টুডিওর নাম"
            className={inputClass}
          />
          {errors.developer && <p className="mt-1 text-xs text-rose-600">{errors.developer}</p>}
        </div>

        <div>
          <label htmlFor="admin-tags" className="block text-sm font-medium text-slate-700 mb-1.5">
            ট্যাগ (কমা দিয়ে আলাদা, সর্বোচ্চ ৮টি)
          </label>
          <input
            id="admin-tags"
            type="text"
            value={tagsText}
            onChange={(e) => setTagsText(e.target.value)}
            placeholder="android, pc, action, offline"
            className={inputClass}
          />
          {errors.tags && <p className="mt-1 text-xs text-rose-600">{errors.tags}</p>}
        </div>
      </div>

      <div>
        <label htmlFor="admin-description" className="block text-sm font-medium text-slate-700 mb-1.5">
          বিবরণ
        </label>
        <textarea
          id="admin-description"
          rows={4}
          value={form.description}
          onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
          placeholder="গেমের ফিচার, ইনস্টলেশন নিয়ম এবং প্রয়োজনীয় কনফিগারেশন লিখুন..."
          className={inputClass}
        />
        {errors.description && <p className="mt-1 text-xs text-rose-600">{errors.description}</p>}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-200">
        <div className="flex flex-wrap items-center gap-6">
          <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={form.featured}
              onChange={(e) => setForm((prev) => ({ ...prev, featured: e.target.checked }))}
              className="w-4 h-4 rounded border-slate-300 bg-white text-violet-600 focus:ring-sky-500"
            />
            ফিচার্ড হিসেবে দেখান
          </label>

          <div className="flex items-center gap-2 text-sm">
            <label htmlFor="admin-status" className="text-slate-600">
              স্ট্যাটাস:
            </label>
            <select
              id="admin-status"
              value={form.status}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  status: e.target.value === 'draft' ? 'draft' : 'published',
                }))
              }
              className="px-3 py-1.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
            >
              <option value="published">প্রকাশিত</option>
              <option value="draft">ড্রাফট</option>
            </select>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting || uploadingImage || uploadingFile}
          className="inline-flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-500 hover:brightness-110 disabled:opacity-60 rounded-xl transition-all whitespace-nowrap shadow-sm"
        >
          {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
          {editingItem ? 'পরিবর্তন সেভ করুন' : 'রিলিজ প্রকাশ করুন'}
        </button>
      </div>
    </form>
  );
}
