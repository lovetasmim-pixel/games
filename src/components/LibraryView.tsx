import { useState } from 'react';
import { Bookmark, Clock, Download, Trash2 } from 'lucide-react';
import { type CatalogItem, type DownloadHistoryEntry, getCategoryLabelBn } from '../types';
import { CoverImage } from './CoverImage';

interface LibraryViewProps {
  items: CatalogItem[];
  favoriteIds: string[];
  history: DownloadHistoryEntry[];
  onOpenDetail: (item: CatalogItem) => void;
  onDownload: (item: CatalogItem) => void;
  onToggleBookmark: (itemId: string) => void;
  onClearHistory: () => void;
  onExplore: () => void;
}

export function LibraryView({
  items,
  favoriteIds,
  history,
  onOpenDetail,
  onDownload,
  onToggleBookmark,
  onClearHistory,
  onExplore,
}: LibraryViewProps) {
  const [tab, setTab] = useState<'favorites' | 'history'>('favorites');
  const savedItems = items.filter((item) => favoriteIds.includes(item.id));

  const handleRedownloadHistory = (entry: DownloadHistoryEntry) => {
    const match = items.find((i) => i.id === entry.itemId);
    if (match) {
      onDownload(match);
    } else {
      const link = document.createElement('a');
      link.href = entry.downloadUrl;
      link.setAttribute('download', '');
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-0 sm:px-2 py-2 sm:py-4 space-y-6 sm:space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 tracking-tight">
            আমার লাইব্রেরি
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            আপনার সেভ করা গেম, সফটওয়্যার বুকমার্ক ও দ্রুত পুনঃডাউনলোড ইতিহাস দেখুন।
          </p>
        </div>

        <div
          className="inline-flex items-center p-1 bg-slate-100 border border-slate-200 rounded-xl self-start"
          role="tablist"
          aria-label="লাইব্রেরি বিভাগ"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'favorites'}
            onClick={() => setTab('favorites')}
            className={`inline-flex items-center gap-2 px-4 py-1.5 text-sm font-medium rounded-lg whitespace-nowrap transition-colors ${
              tab === 'favorites'
                ? 'bg-gradient-to-r from-violet-600 to-cyan-500 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Bookmark className="w-4 h-4" aria-hidden="true" />
            সেভ করা ({savedItems.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'history'}
            onClick={() => setTab('history')}
            className={`inline-flex items-center gap-2 px-4 py-1.5 text-sm font-medium rounded-lg whitespace-nowrap transition-colors ${
              tab === 'history'
                ? 'bg-gradient-to-r from-violet-600 to-cyan-500 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Clock className="w-4 h-4" aria-hidden="true" />
            ইতিহাস ({history.length})
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="gv-surface border border-slate-200 rounded-2xl p-5">
          <div className="text-xs text-slate-500">সেভ করা আইটেম</div>
          <div className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {savedItems.length}
          </div>
        </div>
        <div className="gv-surface border border-slate-200 rounded-2xl p-5">
          <div className="text-xs text-slate-500">মোট ডাউনলোড</div>
          <div className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {history.length}
          </div>
        </div>
        <div className="gv-surface border border-slate-200 rounded-2xl p-5">
          <div className="text-xs text-slate-500">সেভ করা গেম</div>
          <div className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {savedItems.filter((i) => i.type === 'game').length}
          </div>
        </div>
        <div className="gv-surface border border-slate-200 rounded-2xl p-5">
          <div className="text-xs text-slate-500">সেভ করা ফাইল</div>
          <div className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {savedItems.filter((i) => i.type === 'file').length}
          </div>
        </div>
      </div>

      {tab === 'favorites' ? (
        savedItems.length === 0 ? (
          <div className="gv-surface border border-slate-200 rounded-2xl p-12 text-center">
            <Bookmark className="w-8 h-8 mx-auto text-slate-400 mb-3" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-slate-900">এখনো কোনো আইটেম সেভ করা হয়নি</h2>
            <p className="mt-1 text-sm text-slate-600 max-w-md mx-auto">
              যেকোনো গেম, সফটওয়্যার বা মড বুকমার্ক করে এখানে সংরক্ষণ করুন।
            </p>
            <button
              type="button"
              onClick={onExplore}
              className="mt-6 px-5 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-500 rounded-xl transition-all hover:brightness-110"
            >
              ক্যাটালগ দেখুন
            </button>
          </div>
        ) : (
          <div className="gv-surface border border-slate-200 rounded-2xl divide-y divide-slate-200">
            {savedItems.map((item) => (
              <div
                key={item.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 hover:bg-slate-50 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => onOpenDetail(item)}
                  className="flex items-center gap-4 text-left min-w-0"
                >
                  <div className="w-20 h-14 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                    <CoverImage
                      src={item.coverImageUrl}
                      alt={item.title}
                      type={item.type}
                      className="w-full h-full"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-900 truncate">{item.title}</div>
                    <div className="text-xs text-slate-500 font-mono mt-0.5">
                      {getCategoryLabelBn(item.category)} · v{item.version} · {item.fileSize}
                    </div>
                  </div>
                </button>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onDownload(item)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-gradient-to-r from-violet-600 to-cyan-500 hover:brightness-110 rounded-lg transition-all whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    ডাউনলোড
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleBookmark(item.id)}
                    aria-label={`${item.title} সেভ তালিকা থেকে সরান`}
                    className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      ) : history.length === 0 ? (
        <div className="gv-surface border border-slate-200 rounded-2xl p-12 text-center">
          <Clock className="w-8 h-8 mx-auto text-slate-400 mb-3" aria-hidden="true" />
          <h2 className="text-lg font-semibold text-slate-900">ডাউনলোডের কোনো ইতিহাস নেই</h2>
          <p className="mt-1 text-sm text-slate-600 max-w-md mx-auto">
            আপনি যে ফাইলগুলো ডাউনলোড করবেন তা এখানে দ্রুত পুনঃডাউনলোডের জন্য সংরক্ষিত থাকবে।
          </p>
          <button
            type="button"
            onClick={onExplore}
            className="mt-6 px-5 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-500 rounded-xl transition-all hover:brightness-110"
          >
            ডাউনলোড শুরু করুন
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={onClearHistory}
              className="text-xs font-medium text-rose-600 hover:underline"
            >
              ইতিহাস মুছুন
            </button>
          </div>
          <div className="gv-surface border border-slate-200 rounded-2xl overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 bg-slate-50">
                  <th className="py-3 px-4">নাম</th>
                  <th className="py-3 px-4">ফরম্যাট</th>
                  <th className="py-3 px-4">সাইজ</th>
                  <th className="py-3 px-4">সময়</th>
                  <th className="py-3 px-4 text-right">অ্যাকশন</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {history.map((entry, idx) => (
                  <tr
                    key={`${entry.itemId}-${entry.downloadedAtMs}-${idx}`}
                    className="hover:bg-slate-50"
                  >
                    <td className="py-3 px-4 font-medium text-slate-900">{entry.title}</td>
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-sky-700">{entry.fileFormat}</td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-700 tabular-nums">
                      {entry.fileSize}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {new Date(entry.downloadedAtMs).toLocaleString('bn-BD', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleRedownloadHistory(entry)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 hover:underline whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        আবার ডাউনলোড
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
