import { useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  BarChart3,
  Check,
  Copy,
  Database,
  Edit3,
  LogOut,
  Plus,
  Search,
  Shield,
  Trash2,
} from 'lucide-react';
import {
  ADMIN_EMAIL,
  type CatalogItem,
  type CatalogItemInput,
  getCategoryLabelBn,
} from '../types';
import {
  calculateTrendingScore,
  formatCompactNumber,
  getBayesianRating,
  searchAndRankItems,
} from '../lib/algorithms';
import { AdminUploadForm } from './AdminUploadForm';
import { CoverImage } from './CoverImage';

interface AdminDashboardProps {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  cloudItems: CatalogItem[];
  allVisibleItems: CatalogItem[];
  seeding: boolean;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onCreateItem: (input: CatalogItemInput) => Promise<void>;
  onUpdateItem: (id: string, input: CatalogItemInput) => Promise<void>;
  onDeleteItem: (id: string) => Promise<void>;
  onSeedStarter: () => Promise<void>;
  onPreviewItem: (item: CatalogItem) => void;
}

type AdminTab = 'overview' | 'upload' | 'algorithm';

export function AdminDashboard({
  user,
  authReady,
  isAdmin,
  cloudItems,
  allVisibleItems,
  seeding,
  onSignIn,
  onSignOut,
  onCreateItem,
  onUpdateItem,
  onDeleteItem,
  onSeedStarter,
  onPreviewItem,
}: AdminDashboardProps) {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [editingItem, setEditingItem] = useState<CatalogItem | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'game' | 'file'>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [algoTestQuery, setAlgoTestQuery] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const activeDataset = cloudItems.length > 0 ? cloudItems : allVisibleItems;

  const filteredTableItems = useMemo(() => {
    const byType = activeDataset.filter((item) =>
      typeFilter === 'all' ? true : item.type === typeFilter,
    );
    if (!searchQuery.trim()) return byType;
    return searchAndRankItems(byType, searchQuery).map((r) => r.item);
  }, [activeDataset, typeFilter, searchQuery]);

  const categoryBreakdown = useMemo(() => {
    const totals = new Map<string, number>();
    for (const item of activeDataset) {
      totals.set(item.category, (totals.get(item.category) || 0) + Math.max(1, item.downloads));
    }
    const entries = [...totals.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
    const maxVal = entries[0]?.[1] || 1;
    return entries.map(([cat, count]) => ({
      category: cat,
      count,
      percent: Math.round((count / maxVal) * 100),
    }));
  }, [activeDataset]);

  const algorithmRanking = useMemo(() => {
    return searchAndRankItems(activeDataset, algoTestQuery).slice(0, 10);
  }, [activeDataset, algoTestQuery]);

  const totalDownloads = useMemo(
    () => activeDataset.reduce((sum, item) => sum + item.downloads, 0),
    [activeDataset],
  );

  const handleLogin = async () => {
    setAuthError(null);
    try {
      await onSignIn();
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'গুগল সাইন-ইন সম্পন্ন করা যায়নি। অনুগ্রহ করে পপআপ অনুমতি দিয়ে আবার চেষ্টা করুন।',
      );
    }
  };

  const handleFormSubmit = async (input: CatalogItemInput, existingId?: string) => {
    if (existingId) {
      await onUpdateItem(existingId, input);
      setStatusMessage(`"${input.title}" সফলভাবে আপডেট করা হয়েছে।`);
    } else {
      await onCreateItem(input);
      setStatusMessage(`"${input.title}" সফলভাবে প্রকাশিত হয়েছে।`);
    }
    setEditingItem(null);
    setTab('overview');
  };

  const handleToggleStatus = async (item: CatalogItem) => {
    if (item.source !== 'cloud') return;
    await onUpdateItem(item.id, {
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
      checksum: item.checksum,
      tags: item.tags,
      featured: item.featured,
      status: item.status === 'published' ? 'draft' : 'published',
    });
    setStatusMessage(`"${item.title}" এর স্ট্যাটাস আপডেট করা হয়েছে।`);
  };

  const handleCopyLink = async (item: CatalogItem) => {
    try {
      await navigator.clipboard.writeText(item.downloadUrl);
      setCopiedId(item.id);
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Clipboard may be restricted
    }
  };

  if (!authReady) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="h-64 rounded-2xl bg-slate-100 animate-pulse" />
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16">
        <div className="gv-surface border border-slate-200 rounded-2xl p-8 sm:p-10 text-center space-y-5">
          <div className="w-12 h-12 mx-auto rounded-xl bg-gradient-to-br from-violet-100 to-sky-100 border border-violet-200 text-violet-700 flex items-center justify-center">
            <Shield className="w-6 h-6" aria-hidden="true" />
          </div>

          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900">
              অ্যাডমিন কন্ট্রোল প্যানেল
            </h1>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed max-w-md mx-auto">
              কভার ছবি আপলোড, ডাইরেক্ট ডাউনলোড লিংক যুক্ত, রিলিজ পরিচালনা ও লাইভ পরিসংখ্যান দেখতে যাচাইকৃত অ্যাডমিন গুগল অ্যাকাউন্ট দিয়ে সাইন ইন করুন।
            </p>
          </div>

          {user && !isAdmin && (
            <div className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
              বর্তমানে সাইন ইন করা: <strong>{user.email}</strong>। অ্যাডমিন অ্যাক্সেসের জন্য অনুমোদিত অ্যাডমিন ইমেইল (<span className="font-mono">{ADMIN_EMAIL}</span>) প্রয়োজন।
            </div>
          )}

          {authError && (
            <div className="text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-4 py-3">
              {authError}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {!user ? (
              <button
                type="button"
                onClick={handleLogin}
                className="px-6 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-500 hover:brightness-110 rounded-xl transition-all shadow-sm"
              >
                গুগল দিয়ে সাইন ইন করুন
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium border border-slate-200 text-slate-700 hover:bg-slate-100 rounded-xl transition-colors"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                অন্য অ্যাকাউন্ট ব্যবহার করুন
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-0 sm:px-2 py-2 sm:py-4 space-y-6 sm:space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 tracking-tight">
            অ্যাডমিন ড্যাশবোর্ড
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            অ্যাডমিন সেশন: <span className="font-mono font-medium text-sky-700">{user.email}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {cloudItems.length === 0 && (
            <button
              type="button"
              onClick={onSeedStarter}
              disabled={seeding}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 rounded-xl transition-colors whitespace-nowrap"
            >
              <Database className="w-4 h-4" aria-hidden="true" />
              {seeding ? 'সিঙ্ক হচ্ছে...' : 'স্টার্টার ক্যাটালগ সিঙ্ক করুন'}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setEditingItem(null);
              setTab('upload');
            }}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-500 hover:brightness-110 rounded-xl transition-all whitespace-nowrap shadow-sm"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            নতুন আপলোড
          </button>
          <button
            type="button"
            onClick={onSignOut}
            aria-label="সাইন আউট"
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors whitespace-nowrap"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            সাইন আউট
          </button>
        </div>
      </div>

      {statusMessage && (
        <div className="flex items-center justify-between gap-4 text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3">
          <span>{statusMessage}</span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="text-xs font-semibold hover:underline"
          >
            বন্ধ করুন
          </button>
        </div>
      )}

      <div
        className="flex sm:inline-flex items-center p-1 bg-slate-100 border border-slate-200 rounded-xl overflow-x-auto max-w-full"
        role="tablist"
        aria-label="অ্যাডমিন ট্যাব"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'overview'}
          onClick={() => setTab('overview')}
          className={`px-4 py-1.5 text-sm font-medium rounded-lg whitespace-nowrap transition-colors ${
            tab === 'overview'
              ? 'bg-gradient-to-r from-violet-600 to-cyan-500 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          ওভারভিউ ও ক্যাটালগ
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'upload'}
          onClick={() => setTab('upload')}
          className={`px-4 py-1.5 text-sm font-medium rounded-lg whitespace-nowrap transition-colors ${
            tab === 'upload'
              ? 'bg-gradient-to-r from-violet-600 to-cyan-500 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {editingItem ? 'রিলিজ এডিট' : 'নতুন আপলোড'}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'algorithm'}
          onClick={() => setTab('algorithm')}
          className={`inline-flex items-center gap-1.5 px-4 py-1.5 text-sm font-medium rounded-lg whitespace-nowrap transition-colors ${
            tab === 'algorithm'
              ? 'bg-gradient-to-r from-violet-600 to-cyan-500 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <BarChart3 className="w-4 h-4" aria-hidden="true" />
          র‍্যাংকিং ইন্সপেক্টর
        </button>
      </div>

      {tab === 'upload' && (
        <AdminUploadForm
          editingItem={editingItem}
          onCancelEdit={() => {
            setEditingItem(null);
            setTab('overview');
          }}
          onSubmit={handleFormSubmit}
        />
      )}

      {tab === 'overview' && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="gv-surface border border-slate-200 rounded-2xl p-5">
              <div className="text-xs text-slate-500">মোট রিলিজ</div>
              <div className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {activeDataset.length}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                {cloudItems.length > 0 ? 'Firestore লাইভ' : 'স্টার্টার প্রিভিউ'}
              </div>
            </div>
            <div className="gv-surface border border-slate-200 rounded-2xl p-5">
              <div className="text-xs text-slate-500">গেমস</div>
              <div className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {activeDataset.filter((i) => i.type === 'game').length}
              </div>
            </div>
            <div className="gv-surface border border-slate-200 rounded-2xl p-5">
              <div className="text-xs text-slate-500">সফটওয়্যার, টুলস ও মডস</div>
              <div className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {activeDataset.filter((i) => i.type === 'file').length}
              </div>
            </div>
            <div className="gv-surface border border-slate-200 rounded-2xl p-5">
              <div className="text-xs text-slate-500">মোট ডাউনলোড</div>
              <div className="mt-1 font-mono text-2xl font-bold text-sky-700 tabular-nums">
                {formatCompactNumber(totalDownloads)}
              </div>
            </div>
          </div>

          <div className="gv-surface border border-slate-200 rounded-2xl p-6">
            <h2 className="font-display text-base font-bold text-slate-900 mb-4">
              ক্যাটাগরি অনুযায়ী ডাউনলোড
            </h2>
            <div className="space-y-3">
              {categoryBreakdown.map((entry) => (
                <div key={entry.category} className="flex items-center gap-4 text-sm">
                  <div className="w-28 text-slate-700 truncate shrink-0">
                    {getCategoryLabelBn(entry.category)}
                  </div>
                  <div className="flex-1 h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-violet-500 via-blue-500 to-cyan-400 rounded-full transition-all"
                      style={{ width: `${Math.max(5, entry.percent)}%` }}
                    />
                  </div>
                  <div className="w-16 text-right font-mono text-xs text-slate-600 tabular-nums shrink-0">
                    {formatCompactNumber(entry.count)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="gv-surface border border-slate-200 rounded-2xl overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ক্যাটালগ ফিল্টার করুন..."
                  aria-label="অ্যাডমিন ক্যাটালগ ফিল্টার করুন"
                  className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/60"
                />
              </div>

              <div className="inline-flex items-center p-1 bg-slate-100 border border-slate-200 rounded-xl self-start">
                {(['all', 'game', 'file'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTypeFilter(t)}
                    className={`px-3 py-1 text-xs font-medium rounded-lg transition-colors ${
                      typeFilter === t
                        ? 'bg-violet-600 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t === 'all' ? 'সব' : t === 'game' ? 'গেমস' : 'ফাইল'}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 bg-slate-50">
                    <th className="py-3 px-4">রিলিজ</th>
                    <th className="py-3 px-4">ক্যাটাগরি</th>
                    <th className="py-3 px-4 text-right">ডাউনলোড</th>
                    <th className="py-3 px-4">স্ট্যাটাস</th>
                    <th className="py-3 px-4 text-right">অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredTableItems.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => onPreviewItem(item)}
                          className="flex items-center gap-3 text-left min-w-[200px]"
                        >
                          <div className="w-12 h-9 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                            <CoverImage
                              src={item.coverImageUrl}
                              alt={item.title}
                              type={item.type}
                              className="w-full h-full"
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-900 truncate">{item.title}</div>
                            <div className="text-xs text-slate-500 font-mono">
                              v{item.version} · {item.fileSize}
                            </div>
                          </div>
                        </button>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {getCategoryLabelBn(item.category)} · <span className="font-mono font-semibold text-sky-700">{item.fileFormat}</span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-slate-700 tabular-nums">
                        {item.downloads}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {item.source === 'cloud' ? (
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(item)}
                            className={`text-xs font-semibold hover:underline ${
                              item.status === 'published' ? 'text-emerald-700' : 'text-amber-700'
                            }`}
                          >
                            {item.status === 'published' ? 'প্রকাশিত' : 'ড্রাফট'}
                          </button>
                        ) : (
                          <span className="text-xs text-slate-500">স্টার্টার</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleCopyLink(item)}
                            aria-label={`${item.title} এর ডাউনলোড লিংক কপি করুন`}
                            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg transition-colors"
                          >
                            {copiedId === item.id ? (
                              <Check className="w-4 h-4 text-emerald-600" />
                            ) : (
                              <Copy className="w-4 h-4" />
                            )}
                          </button>
                          {item.source === 'cloud' && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingItem(item);
                                  setTab('upload');
                                }}
                                aria-label={`${item.title} এডিট করুন`}
                                className="p-2 text-slate-500 hover:text-sky-700 rounded-lg transition-colors"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              {confirmDeleteId === item.id ? (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await onDeleteItem(item.id);
                                    setConfirmDeleteId(null);
                                    setStatusMessage(`"${item.title}" মুছে ফেলা হয়েছে।`);
                                  }}
                                  className="px-2.5 py-1 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-md"
                                >
                                  নিশ্চিত করুন
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(item.id)}
                                  aria-label={`${item.title} মুছুন`}
                                  className="p-2 text-slate-500 hover:text-rose-600 rounded-lg transition-colors"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'algorithm' && (
        <div className="gv-surface border border-slate-200 rounded-2xl p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                সার্চ ও ট্রেন্ডিং র‍্যাংকিং ইন্সপেক্টর
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                লাইভ জনপ্রিয়তা স্কোর, বেয়েসিয়ান স্টার রেটিং এবং টাইপো-সহনশীল সার্চ র‍্যাংকিং পরীক্ষা করুন।
              </p>
            </div>
            <div className="w-full sm:w-72">
              <label htmlFor="algo-query" className="block text-xs font-medium text-slate-600 mb-1">
                সার্চ কোয়েরি পরীক্ষা করুন
              </label>
              <input
                id="algo-query"
                type="search"
                value={algoTestQuery}
                onChange={(e) => setAlgoTestQuery(e.target.value)}
                placeholder="যেমন: fighter, apk, rallly"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/60"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 bg-slate-50">
                  <th className="py-2.5 px-3">র‍্যাংক</th>
                  <th className="py-2.5 px-3">শিরোনাম</th>
                  <th className="py-2.5 px-3">ম্যাচ সিগন্যাল</th>
                  <th className="py-2.5 px-3 text-right">বেয়েসিয়ান</th>
                  <th className="py-2.5 px-3 text-right">ট্রেন্ডিং</th>
                  <th className="py-2.5 px-3 text-right">মোট</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {algorithmRanking.map((row, idx) => (
                  <tr key={row.item.id}>
                    <td className="py-2.5 px-3 font-mono text-xs text-slate-500 tabular-nums">
                      #{idx + 1}
                    </td>
                    <td className="py-2.5 px-3 font-medium text-slate-900">{row.item.title}</td>
                    <td className="py-2.5 px-3 text-xs text-slate-600">{row.matchReason}</td>
                    <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums text-slate-700">
                      {getBayesianRating(row.item.ratingSum, row.item.ratingCount).toFixed(2)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums text-slate-700">
                      {calculateTrendingScore(row.item).toFixed(2)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-xs font-semibold tabular-nums text-sky-700">
                      {row.score.toFixed(2)}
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
