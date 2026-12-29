import { useEffect, useState } from 'react';
import { Bookmark, Check, Copy, Download, ShieldCheck, Star, X } from 'lucide-react';
import { type CatalogItem, getCategoryLabelBn } from '../types';
import {
  formatCompactNumber,
  getAverageRating,
  getRelatedItems,
  resolveAutoDownloadUrl,
} from '../lib/algorithms';
import { CoverImage } from './CoverImage';

interface ItemDetailModalProps {
  item: CatalogItem | null;
  allItems: CatalogItem[];
  isBookmarked: boolean;
  justDownloaded: boolean;
  userRating: number;
  onClose: () => void;
  onDownload: (item: CatalogItem) => void;
  onToggleBookmark: (itemId: string) => void;
  onSelectItem: (item: CatalogItem) => void;
  onRate: (item: CatalogItem, stars: number) => void;
}

export function ItemDetailModal({
  item,
  allItems,
  isBookmarked,
  justDownloaded,
  userRating,
  onClose,
  onDownload,
  onToggleBookmark,
  onSelectItem,
  onRate,
}: ItemDetailModalProps) {
  const [copiedKey, setCopiedKey] = useState<'link' | 'hash' | null>(null);

  useEffect(() => {
    if (!item) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [item, onClose]);

  if (!item) return null;

  const resolved = resolveAutoDownloadUrl(item.downloadUrl);
  const avgRating = getAverageRating(item.ratingSum, item.ratingCount);
  const related = getRelatedItems(item, allItems, 3);
  const typeLabel = item.type === 'game' ? 'গেম' : 'সফটওয়্যার ও ফাইল';

  const handleCopy = async (text: string, key: 'link' | 'hash') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Clipboard may be restricted
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-6 bg-slate-900/55 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto bg-white border border-slate-200 rounded-2xl shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-4 sm:px-6 py-3 sm:py-4 bg-white/95 backdrop-blur border-b border-slate-200">
          <div className="text-xs text-slate-600 truncate">
            {typeLabel}
            <span aria-hidden="true" className="mx-1.5 text-slate-400">/</span>
            {getCategoryLabelBn(item.category)}
            <span aria-hidden="true" className="mx-1.5 text-slate-400">/</span>
            <span className="font-mono font-semibold text-sky-700">v{item.version}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বিস্তারিত উইন্ডো বন্ধ করুন"
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-8 space-y-6 sm:space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 items-start">
            <div className="lg:col-span-2 aspect-[4/3] w-full rounded-xl overflow-hidden bg-slate-100 border border-slate-200">
              <CoverImage
                src={item.coverImageUrl}
                alt={item.title}
                type={item.type}
                className="w-full h-full"
              />
            </div>

            <div className="lg:col-span-3 flex flex-col">
              <h2
                id="detail-modal-title"
                className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight"
              >
                {item.title}
              </h2>

              <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-600">
                <span>{item.developer}</span>
                <span aria-hidden="true" className="text-slate-400">·</span>
                <span>{item.platform}</span>
                <span aria-hidden="true" className="text-slate-400">·</span>
                <span className="font-mono tabular-nums text-slate-700">
                  {formatCompactNumber(item.downloads)} ডাউনলোড
                </span>
                {avgRating > 0 && (
                  <>
                    <span aria-hidden="true" className="text-slate-400">·</span>
                    <span className="inline-flex items-center gap-1 font-mono tabular-nums text-amber-700 font-semibold">
                      <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" aria-hidden="true" />
                      {avgRating.toFixed(1)} ({item.ratingCount})
                    </span>
                  </>
                )}
              </div>

              <p className="mt-5 text-sm sm:text-base text-slate-700 leading-relaxed">
                {item.description}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onDownload(item)}
                  className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-xl whitespace-nowrap transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 ${
                    justDownloaded
                      ? 'bg-emerald-600 text-white'
                      : 'bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-500 hover:brightness-110 text-white shadow-sm'
                  }`}
                >
                  {justDownloaded ? (
                    <>
                      <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                      ডাউনলোড শুরু হয়েছে
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                      ডাউনলোড ({item.fileSize})
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => onToggleBookmark(item.id)}
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 text-sm font-medium border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 rounded-xl whitespace-nowrap transition-colors"
                >
                  <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current text-sky-600' : ''}`} />
                  {isBookmarked ? 'সেভ করা হয়েছে' : 'সেভ করুন'}
                </button>

                <button
                  type="button"
                  onClick={() => handleCopy(resolved.url || item.downloadUrl, 'link')}
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 text-sm font-medium border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 rounded-xl whitespace-nowrap transition-colors"
                >
                  {copiedKey === 'link' ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  {copiedKey === 'link' ? 'কপি হয়েছে' : 'লিংক কপি'}
                </button>
              </div>

              <div className="mt-4 flex items-center gap-2 text-xs text-slate-600">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                <span>ডাইরেক্ট সোর্স: {resolved.providerLabel}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-5 border-y border-slate-200 text-sm">
            <div>
              <div className="text-xs text-slate-500">ভার্সন</div>
              <div className="mt-1 font-mono font-semibold text-slate-900 tabular-nums">
                v{item.version}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">ফাইল সাইজ</div>
              <div className="mt-1 font-mono font-semibold text-slate-900 tabular-nums">
                {item.fileSize}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">ফরম্যাট</div>
              <div className="mt-1 font-mono font-semibold text-sky-700">
                {item.fileFormat}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">রেটিং দিন</div>
              <div className="mt-1 flex items-center gap-1" role="group" aria-label="রেটিং দিন">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => onRate(item, star)}
                    aria-label={`${star} স্টার রেটিং দিন`}
                    className="p-0.5 text-slate-300 hover:text-amber-500 transition-colors"
                  >
                    <Star
                      className={`w-4 h-4 ${
                        star <= userRating ? 'fill-amber-500 text-amber-500' : ''
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {item.checksum && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <span className="text-slate-500 mr-2">SHA-256 চেকসাম:</span>
                <span className="font-mono text-slate-700 break-all">
                  {item.checksum}
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(item.checksum || '', 'hash')}
                className="text-sky-700 hover:underline font-medium shrink-0 self-start sm:self-auto"
              >
                {copiedKey === 'hash' ? 'কপি হয়েছে' : 'হ্যাশ কপি'}
              </button>
            </div>
          )}

          {item.tags.length > 0 && (
            <div className="text-xs text-slate-500">
              ট্যাগ:{' '}
              <span className="text-slate-700">
                {item.tags.join(' · ')}
              </span>
            </div>
          )}

          {related.length > 0 && (
            <section className="pt-2">
              <h3 className="font-display text-base font-bold text-slate-900 mb-4">
                প্রস্তাবিত ডাউনলোড
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {related.map((rec) => (
                  <button
                    key={rec.id}
                    type="button"
                    onClick={() => onSelectItem(rec)}
                    className="group flex flex-col text-left bg-slate-50 border border-slate-200 hover:border-sky-400 rounded-xl overflow-hidden transition-colors"
                  >
                    <div className="aspect-[16/10] w-full overflow-hidden bg-slate-100">
                      <CoverImage
                        src={rec.coverImageUrl}
                        alt={rec.title}
                        type={rec.type}
                        className="w-full h-full group-hover:scale-[1.04] transition-transform"
                      />
                    </div>
                    <div className="p-3">
                      <div className="text-sm font-semibold text-slate-900 line-clamp-1">
                        {rec.title}
                      </div>
                      <div className="text-xs text-slate-500 font-mono mt-0.5">
                        {rec.fileFormat} · {rec.fileSize}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
