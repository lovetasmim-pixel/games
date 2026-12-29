import { type FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Bell,
  BookOpen,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronsRight,
  Download,
  FileArchive,
  FileBox,
  Flame,
  Gamepad2,
  Globe,
  HardDrive,
  Home,
  PackageCheck,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Shuffle,
  Smartphone,
  Sparkles,
  TrendingUp,
  UploadCloud,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import {
  type CatalogItem,
  type CatalogItemInput,
  type DownloadHistoryEntry,
  getCategoryLabelBn,
} from './types';
import { STARTER_CATALOG } from './data/starterCatalog';
import {
  calculateTrendingScore,
  formatCompactNumber,
  isFreeCatalogItem,
  parseFileSizeToBytes,
  prioritizeAndroidFirst,
  searchAndRankItems,
} from './lib/algorithms';
import {
  createCatalogItem,
  deleteCatalogItem,
  fetchAllAdminItems,
  fetchPublishedItems,
  incrementCloudDownload,
  seedStarterItemsToCloud,
  submitUserRating,
  updateCatalogItem,
} from './lib/catalogService';
import {
  loadDownloadHistory,
  loadFavorites,
  loadLocalDownloadBoosts,
  recordLocalDownloadBoost,
  saveDownloadHistory,
  saveFavorites,
  triggerAutomaticDownload,
} from './lib/downloadHelper';
import {
  auth,
  isVerifiedAdminUser,
  signInWithGoogle,
  signOutUser,
} from './lib/firebase';
import { ItemCard } from './components/ItemCard';
import { ItemDetailModal } from './components/ItemDetailModal';
import { LibraryView } from './components/LibraryView';
import { AdminDashboard } from './components/AdminDashboard';
import { CoverImage } from './components/CoverImage';
import { BdLinksDirectory } from './components/BdLinksDirectory';

type NavView =
  | 'home'
  | 'pc'
  | 'android'
  | 'software'
  | 'books'
  | 'mods'
  | 'bd'
  | 'library'
  | 'admin';
type SortOption = 'trending' | 'latest' | 'downloads' | 'size';

const SIDEBAR_NAV: { id: NavView; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'হোম', icon: Home },
  { id: 'android', label: 'অ্যান্ড্রয়েড', icon: Smartphone },
  { id: 'pc', label: 'পিসি গেমস', icon: Gamepad2 },
  { id: 'software', label: 'সফটওয়্যার', icon: Wrench },
  { id: 'books', label: 'বই ও PDF', icon: BookOpen },
  { id: 'mods', label: 'মডস', icon: FileArchive },
  { id: 'bd', label: 'জরুরি লিংক', icon: Globe },
  { id: 'library', label: 'লাইব্রেরি', icon: Bookmark },
  { id: 'admin', label: 'অ্যাডমিন', icon: ShieldCheck },
];

const HERO_BACKDROP = '/src/assets/images/cyber_arena_bg_1798363837166.jpg';
const CRATE_ART = '/src/assets/images/sl_reward_chest_1798363925228.jpg';
const UPLOAD_ART = '/src/assets/images/sl_spin_crate_1798363925791.jpg';
const CAT_ART = {
  pc: '/src/assets/images/games/gta_v.jpg',
  android: '/src/assets/images/games/pubg_mobile.jpg',
  software: '/src/assets/images/file_creative_suite_1798360478777.jpg',
  mods: '/src/assets/images/software_mod_pack_1798361540572.jpg',
};

const PARTICLES = [
  { left: '14%', top: '24%', size: 4, delay: '0s', color: '#00DFFF' },
  { left: '28%', top: '58%', size: 3, delay: '1.1s', color: '#FF36E8' },
  { left: '43%', top: '18%', size: 5, delay: '0.6s', color: '#00DFFF' },
  { left: '55%', top: '34%', size: 3, delay: '2s', color: '#C000FF' },
  { left: '67%', top: '14%', size: 4, delay: '0.9s', color: '#FFCC45' },
  { left: '79%', top: '42%', size: 4, delay: '1.6s', color: '#00DFFF' },
  { left: '89%', top: '62%', size: 3, delay: '0.4s', color: '#FF36E8' },
  { left: '34%', top: '76%', size: 4, delay: '2.4s', color: '#00DFFF' },
];

const RATINGS_STORAGE_KEY = 'gamevault_user_ratings_v1';

function loadRatings(): Record<string, number> {
  try {
    const raw = window.localStorage.getItem(RATINGS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return typeof parsed === 'object' && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}

function saveRatings(ratings: Record<string, number>) {
  try {
    window.localStorage.setItem(RATINGS_STORAGE_KEY, JSON.stringify(ratings));
  } catch {
    // Ignore storage errors
  }
}

export default function App() {
  const [activeView, setActiveView] = useState<NavView>('home');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [freeOnly, setFreeOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('trending');

  const [cloudItems, setCloudItems] = useState<CatalogItem[]>([]);
  const [adminItems, setAdminItems] = useState<CatalogItem[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const [favorites, setFavorites] = useState<string[]>(() => loadFavorites());
  const [history, setHistory] = useState<DownloadHistoryEntry[]>(() => loadDownloadHistory());
  const [localBoosts, setLocalBoosts] = useState<Record<string, number>>(() => loadLocalDownloadBoosts());
  const [userRatings, setUserRatings] = useState<Record<string, number>>(() => loadRatings());

  const [selectedItem, setSelectedItem] = useState<CatalogItem | null>(null);
  const [justDownloadedId, setJustDownloadedId] = useState<string | null>(null);
  const [showUpdates, setShowUpdates] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [spotlightIndex, setSpotlightIndex] = useState(0);
  const [spotlightPaused, setSpotlightPaused] = useState(false);

  const toastTimer = useRef<number | null>(null);
  const dlTimer = useRef<number | null>(null);
  const catalogSectionRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const isAdmin = isVerifiedAdminUser(user);

  const flashToast = (message: string) => {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2800);
  };

  const scrollToCatalog = () => {
    window.setTimeout(() => {
      catalogSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 40);
  };

  // Load published catalog from Firestore gracefully
  useEffect(() => {
    let active = true;
    fetchPublishedItems()
      .then((items) => {
        if (active) setCloudItems(items);
      })
      .catch(() => {
        // Fallback smoothly to starter catalog when empty/offline
      });
    return () => {
      active = false;
    };
  }, []);

  // Auth listener for Admin Panel
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (isVerifiedAdminUser(nextUser)) {
        fetchAllAdminItems()
          .then(setAdminItems)
          .catch(() => {
            // Non-fatal
          });
      } else {
        setAdminItems([]);
      }
    });
    return () => unsub();
  }, []);

  // Merge cloud items with starter catalog + live local download boosts
  const catalog = useMemo<CatalogItem[]>(() => {
    const starterBySlug = new Map(STARTER_CATALOG.map((item) => [item.slug, item]));
    const cloudSlugs = new Set(cloudItems.map((item) => item.slug));
    const upgradedCloud = cloudItems.map((item) => {
      const starter = starterBySlug.get(item.slug);
      if (
        starter &&
        starter.type === 'game' &&
        starter.coverImageUrl.startsWith('/src/assets/images/games/') &&
        item.coverImageUrl.startsWith('/src/assets/images/') &&
        !item.coverImageUrl.startsWith('/src/assets/images/games/')
      ) {
        return { ...item, coverImageUrl: starter.coverImageUrl };
      }
      return item;
    });
    const base =
      upgradedCloud.length > 0
        ? [...upgradedCloud, ...STARTER_CATALOG.filter((item) => !cloudSlugs.has(item.slug))]
        : STARTER_CATALOG;
    return base.map((item) => {
      const boost = localBoosts[item.id] || 0;
      const localStars = userRatings[item.id] || 0;
      return {
        ...item,
        downloads: item.downloads + boost,
        ratingSum: item.ratingSum + (localStars && item.source === 'starter' ? localStars : 0),
        ratingCount: item.ratingCount + (localStars && item.source === 'starter' ? 1 : 0),
      };
    });
  }, [cloudItems, localBoosts, userRatings]);

  const totalGames = useMemo(
    () => catalog.filter((i) => i.type === 'game').length,
    [catalog],
  );
  const totalFiles = useMemo(
    () => catalog.filter((i) => i.type === 'file').length,
    [catalog],
  );
  const totalDownloads = useMemo(
    () => catalog.reduce((sum, i) => sum + i.downloads, 0),
    [catalog],
  );

  const featuredPool = useMemo<CatalogItem[]>(() => {
    const marked = catalog.filter((i) => i.featured);
    const ranked = [...catalog]
      .filter((i) => i.type === 'game' && !marked.some((m) => m.id === i.id))
      .sort((a, b) => calculateTrendingScore(b) - calculateTrendingScore(a));
    return [...marked, ...ranked].slice(0, 5);
  }, [catalog]);

  const featuredItem = useMemo(() => {
    if (featuredPool.length === 0) return null;
    return featuredPool[spotlightIndex % featuredPool.length] || featuredPool[0];
  }, [featuredPool, spotlightIndex]);

  useEffect(() => {
    if (activeView !== 'home' || spotlightPaused || featuredPool.length <= 1) return;
    const id = window.setInterval(() => {
      setSpotlightIndex((prev) => (prev + 1) % featuredPool.length);
    }, 6000);
    return () => window.clearInterval(id);
  }, [activeView, spotlightPaused, featuredPool.length]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return;
      }
      if (activeView !== 'home') return;
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      searchInputRef.current?.focus();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeView]);

  const handleSurprisePick = () => {
    const freePool = catalog.filter(
      (i) => i.type === 'game' && (i.fileFormat === 'FREE' || i.fileFormat === 'GITHUB'),
    );
    const pool = freePool.length > 0 ? freePool : catalog;
    if (pool.length === 0) return;
    const filtered =
      selectedItem && pool.length > 1 ? pool.filter((i) => i.id !== selectedItem.id) : pool;
    const pick = filtered[Math.floor(Math.random() * filtered.length)];
    setSelectedItem(pick);
    flashToast(`সারপ্রাইজ বাছাই: ${pick.title} (${pick.fileFormat})`);
  };

  // Prefer a second distinct release for the Latest Upload spotlight card on Home
  const latestSpotlightItem = useMemo(() => {
    const sorted = [...catalog].sort((a, b) => b.createdAtMs - a.createdAtMs);
    return sorted.find((i) => i.id !== featuredItem?.id) || sorted[0] || null;
  }, [catalog, featuredItem]);

  const categories = useMemo(() => {
    const set = new Set<string>(catalog.map((i) => i.category));
    return ['All', ...Array.from(set).sort()];
  }, [catalog]);

  const trendingItems = useMemo(() => {
    const ranked = [...catalog].sort(
      (a, b) => calculateTrendingScore(b) - calculateTrendingScore(a),
    );
    return prioritizeAndroidFirst(ranked).slice(0, 4);
  }, [catalog]);

  const androidGames = useMemo(
    () =>
      [...catalog]
        .filter((i) => i.type === 'game' && /android|apk/i.test(`${i.platform} ${i.fileFormat}`))
        .sort((a, b) => calculateTrendingScore(b) - calculateTrendingScore(a)),
    [catalog],
  );

  const pcGames = useMemo(
    () => catalog.filter((i) => i.type === 'game' && /windows|linux|mac|pc/i.test(i.platform)),
    [catalog],
  );

  const softwareAndTools = useMemo(
    () =>
      catalog.filter(
        (i) => i.type === 'file' && i.category !== 'Document' && !/mod/i.test(i.category),
      ),
    [catalog],
  );

  const pdfBooksAndReaders = useMemo(
    () =>
      catalog.filter(
        (i) =>
          i.category === 'Document' ||
          i.fileFormat === 'PDF' ||
          i.tags.some((t) => /^(pdf|book|ebook|epub)$/i.test(t)),
      ),
    [catalog],
  );

  const latestUploads = useMemo(() => {
    const byDate = [...catalog].sort((a, b) => b.createdAtMs - a.createdAtMs);
    return prioritizeAndroidFirst(byDate).slice(0, 4);
  }, [catalog]);

  // Filtered view for search results or specific sidebar section
  const filteredResults = useMemo(() => {
    let pool = catalog;
    if (activeView === 'pc') {
      pool = pcGames;
    } else if (activeView === 'android') {
      pool = androidGames;
    } else if (activeView === 'software') {
      pool = catalog.filter(
        (i) => i.type === 'file' && i.category !== 'Document' && !/mod/i.test(i.category),
      );
    } else if (activeView === 'books') {
      pool = pdfBooksAndReaders;
    } else if (activeView === 'mods') {
      pool = catalog.filter((i) => /mod/i.test(i.category) || i.tags.some((t) => /mod/i.test(t)));
    }

    if (selectedCategory !== 'All') {
      pool = pool.filter((i) => i.category === selectedCategory);
    }

    if (freeOnly) {
      pool = pool.filter((i) => isFreeCatalogItem(i));
    }

    if (searchQuery.trim()) {
      const ranked = searchAndRankItems(pool, searchQuery);
      return activeView === 'home' ? prioritizeAndroidFirst(ranked.map((r) => r.item)).map((item) => ranked.find((r) => r.item.id === item.id)!) : ranked;
    }

    const sorted = [...pool].sort((a, b) => {
      if (sortBy === 'latest') return b.createdAtMs - a.createdAtMs;
      if (sortBy === 'downloads') return b.downloads - a.downloads;
      if (sortBy === 'size') return parseFileSizeToBytes(b.fileSize) - parseFileSizeToBytes(a.fileSize);
      return calculateTrendingScore(b) - calculateTrendingScore(a);
    });

    const ordered = sortBy === 'trending' && activeView === 'home' ? prioritizeAndroidFirst(sorted) : sorted;
    return ordered.map((item) => ({ item, score: 0, matchReason: '' }));
  }, [catalog, pcGames, androidGames, pdfBooksAndReaders, activeView, selectedCategory, freeOnly, searchQuery, sortBy]);

  const handleNavigate = (view: NavView) => {
    setActiveView(view);
    setSelectedCategory('All');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (activeView === 'library' || activeView === 'admin') {
      setActiveView('home');
    }
    scrollToCatalog();
  };

  const handleDownload = (item: CatalogItem) => {
    const res = triggerAutomaticDownload(item);
    if (!res.ok) {
      flashToast(res.error || 'ডাউনলোড লিংক পাওয়া যায়নি।');
      return;
    }

    const nextBoosts = recordLocalDownloadBoost(item.id);
    setLocalBoosts(nextBoosts);

    const entry: DownloadHistoryEntry = {
      itemId: item.id,
      title: item.title,
      type: item.type,
      fileFormat: item.fileFormat,
      fileSize: item.fileSize,
      coverImageUrl: item.coverImageUrl,
      downloadUrl: res.resolvedUrl,
      downloadedAtMs: Date.now(),
    };
    const nextHistory = [entry, ...history].slice(0, 50);
    setHistory(nextHistory);
    saveDownloadHistory(nextHistory);

    if (item.source === 'cloud') {
      void incrementCloudDownload(item.id);
    }

    setJustDownloadedId(item.id);
    if (dlTimer.current) window.clearTimeout(dlTimer.current);
    dlTimer.current = window.setTimeout(() => setJustDownloadedId(null), 2400);

    flashToast(`"${item.title}" ডাউনলোড হচ্ছে (${res.providerLabel})`);
  };

  const handleToggleBookmark = (itemId: string) => {
    setFavorites((prev) => {
      const exists = prev.includes(itemId);
      const next = exists ? prev.filter((id) => id !== itemId) : [itemId, ...prev];
      saveFavorites(next);
      flashToast(exists ? 'সেভ তালিকা থেকে সরানো হয়েছে।' : 'লাইব্রেরিতে সেভ করা হয়েছে!');
      return next;
    });
  };

  const handleRate = (item: CatalogItem, stars: number) => {
    const next = { ...userRatings, [item.id]: stars };
    setUserRatings(next);
    saveRatings(next);
    if (item.source === 'cloud' && user) {
      void submitUserRating(item.id, stars);
    }
    flashToast(`"${item.title}"-কে ${stars}/৫ স্টার রেটিং দেওয়া হয়েছে!`);
  };

  const handleClearHistory = () => {
    setHistory([]);
    saveDownloadHistory([]);
    flashToast('ডাউনলোডের ইতিহাস মুছে ফেলা হয়েছে।');
  };

  const refreshAdminAndPublic = async () => {
    const [pub, all] = await Promise.all([
      fetchPublishedItems().catch(() => cloudItems),
      isAdmin ? fetchAllAdminItems().catch(() => adminItems) : Promise.resolve([]),
    ]);
    setCloudItems(pub);
    setAdminItems(all);
  };

  const handleCreateItem = async (input: CatalogItemInput) => {
    await createCatalogItem(input);
    await refreshAdminAndPublic();
  };

  const handleUpdateItem = async (id: string, input: CatalogItemInput) => {
    await updateCatalogItem(id, input);
    await refreshAdminAndPublic();
  };

  const handleDeleteItem = async (id: string) => {
    await deleteCatalogItem(id);
    await refreshAdminAndPublic();
  };

  const handleSeedStarter = async () => {
    setSeeding(true);
    try {
      const count = await seedStarterItemsToCloud(STARTER_CATALOG);
      await refreshAdminAndPublic();
      flashToast(`${count}টি স্টার্টার রিলিজ Firestore-এ সিঙ্ক হয়েছে!`);
    } catch (err) {
      flashToast(err instanceof Error ? err.message : 'ক্যাটালগ সিঙ্ক করা যায়নি।');
    } finally {
      setSeeding(false);
    }
  };

  const isFilteringHome =
    selectedCategory !== 'All' || freeOnly || searchQuery.trim().length > 0;

  const viewTitleMap: Record<NavView, { title: string; subtitle: string }> = {
    home: { title: 'খুঁজুন ও ডাউনলোড করুন', subtitle: 'যাচাইকৃত গেমস, APK, সফটওয়্যার, PDF বই ও ফ্রি রিসোর্স।' },
    pc: { title: 'পিসি গেমস', subtitle: 'উইন্ডোজ, লিনাক্স ও ম্যাকের সম্পূর্ণ ইনস্টলার এক ক্লিকে ডাউনলোড করুন।' },
    android: { title: 'অ্যান্ড্রয়েড গেমস', subtitle: 'মোবাইলের জন্য দ্রুত ও হালকা APK ইনস্টলার।' },
    software: { title: 'সফটওয়্যার ও রিসোর্স', subtitle: 'ফ্রি ওপেন-সোর্স টুলস, গেম ইঞ্জিন, অ্যাসেট প্যাক ও ক্রিয়েটর অ্যাপ।' },
    books: { title: 'PDF বই, ই-বুক ও রিডার', subtitle: 'NCTB পাঠ্যবই, বাংলা সাহিত্য, প্রোগ্রামিং বই, বিসিএস/IELTS গাইড এবং ফ্রি PDF রিডার ও এডিটর।' },
    mods: { title: 'মডস ও প্যাক', subtitle: 'ফ্রি GTA RP/MP ক্লায়েন্ট, শেডার, টেক্সচার প্যাক ও এনহ্যান্সমেন্ট ফাইল।' },
    bd: { title: 'বাংলাদেশের জরুরি লিংকসমূহ', subtitle: 'অফিসিয়াল এনআইডি, ই-পাসপোর্ট, বোর্ড রেজাল্ট, রেলওয়ে ই-টিকিট, চাকরি ও জরুরি সেবা।' },
    library: { title: 'আমার লাইব্রেরি', subtitle: 'সেভ করা বুকমার্ক ও ডাউনলোড ইতিহাস।' },
    admin: { title: 'অ্যাডমিন প্যানেল', subtitle: 'ছবি, ফাইল এবং অটো ডাউনলোড লিংক আপলোড করুন।' },
  };

  const stageActive = activeView === 'home';

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-white text-slate-900">
      {/* HERO COCKPIT WRAPPER — crisp pure white background canvas */}
      <div className="relative w-full overflow-hidden bg-white">
        {/* Subtle clean white studio ambient accents + particles */}
        <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none bg-white">
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(ellipse_62%_56%_at_50%_46%,rgba(0,223,255,0.08),rgba(192,0,255,0.04)_52%,rgba(255,255,255,0)_85%)]"
          />

          {/* Floating Galaxy Particles */}
          {stageActive &&
            PARTICLES.map((p, i) => (
              <span
                key={i}
                aria-hidden="true"
                className="sl-particle absolute rounded-full"
                style={{
                  left: p.left,
                  top: p.top,
                  width: p.size,
                  height: p.size,
                  backgroundColor: p.color,
                  boxShadow: `0 0 8px ${p.color}`,
                  animationDelay: p.delay,
                }}
              />
            ))}
        </div>

      {/* TOAST FEEDBACK */}
      {toast && (
        <div
          role="status"
          className="fixed top-20 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 sl-chamfer-sm bg-white/95 border border-[#007BFF] shadow-[0_8px_24px_rgba(15,23,42,0.16)] text-xs sm:text-sm font-bold text-slate-900 whitespace-nowrap max-w-[92vw] truncate"
        >
          {toast}
        </div>
      )}

      {/* ======================== TOP-SCREEN COCKPIT STAGE ======================== */}
      <div
        className={`relative z-10 max-w-[1440px] mx-auto px-3 sm:px-4 lg:px-5 pt-2.5 sm:pt-3 pb-4 flex flex-col gap-3 lg:gap-4 ${
          stageActive ? 'min-h-screen xl:min-h-[min(100vh,960px)]' : 'min-h-screen'
        }`}
      >
        {/* ======================== TOP HEADER ======================== */}
        <header className="grid grid-cols-[minmax(0,1fr)_auto] lg:flex lg:items-center lg:justify-between gap-2.5 sm:gap-3">
          {/* Top-Left Brand Card */}
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              handleNavigate('home');
            }}
            className="sl-glow-cyan justify-self-start min-w-0 max-w-full shrink-0 text-left hover:brightness-105 transition-all"
          >
            <div className="sl-profile-clip p-[2px] bg-gradient-to-r from-[#00DFFF] via-[#007BFF] to-[#C000FF]">
              <div className="sl-profile-clip flex items-center gap-2 sm:gap-3 pr-3.5 sm:pr-5 pl-1.5 py-1.5 bg-white/95 backdrop-blur-md">
                <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-lg p-[2px] bg-gradient-to-br from-[#FF36E8] via-[#C000FF] to-[#00DFFF] shadow-[0_0_12px_rgba(192,0,255,0.4)] shrink-0">
                  <div className="w-full h-full rounded-[6px] bg-slate-900 flex items-center justify-center">
                    <Gamepad2 className="w-5 h-5 sm:w-6 sm:h-6 text-[#00DFFF]" />
                  </div>
                </div>
                <div className="min-w-0 sm:min-w-[152px]">
                  <div className="flex items-center gap-1 sm:gap-1.5">
                    <Zap className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-500 fill-amber-400 shrink-0" />
                    <span className="font-display italic text-xs sm:text-base font-extrabold text-slate-900 tracking-wide leading-none truncate">
                      GameVault
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-2 text-[10px] sm:text-[11px] font-hud font-bold text-slate-600 leading-none tabular-nums">
                    <span className="truncate">গেমস ও ফাইলস</span>
                    <span className="text-sky-700 shrink-0">লাইভ</span>
                  </div>
                  <div className="mt-1 h-1.5 sm:h-2 rounded-full bg-slate-200 border border-slate-300 overflow-hidden">
                    <div className="h-full w-full rounded-full bg-gradient-to-r from-[#007BFF] via-[#00DFFF] to-[#FF36E8]" />
                  </div>
                </div>
              </div>
            </div>
          </button>

          {/* Top-Right 3 Square Icon Buttons (Row 1 on mobile, far right on lg+) */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 justify-self-end lg:order-3">
            <button
              type="button"
              onClick={() => handleNavigate('library')}
              aria-label="সেভ করা লাইব্রেরি খুলুন"
              className={`relative w-9 h-9 sm:w-10 sm:h-10 rounded-xl border shadow-sm flex items-center justify-center transition-all ${
                activeView === 'library'
                  ? 'bg-[#8000FF] border-[#8000FF] text-white'
                  : 'bg-white hover:bg-violet-50 border-slate-300 text-slate-700 hover:text-slate-900'
              }`}
            >
              <Bookmark className="w-4 h-4" />
              {favorites.length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#007BFF] text-white text-[10px] font-bold flex items-center justify-center">
                  {favorites.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('admin')}
              aria-label="অ্যাডমিন প্যানেল খুলুন"
              className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl border shadow-sm flex items-center justify-center transition-all ${
                activeView === 'admin'
                  ? 'bg-[#FF36E8] border-[#FF36E8] text-white'
                  : 'bg-white hover:bg-violet-50 border-slate-300 text-slate-700 hover:text-slate-900'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setShowUpdates(true)}
              aria-label="সর্বশেষ রিলিজ"
              className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white hover:bg-fuchsia-50 border border-fuchsia-300 shadow-sm flex items-center justify-center text-fuchsia-700 transition-all"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#FF36E8] text-white text-[10px] font-bold flex items-center justify-center shadow-sm">
                {Math.min(9, catalog.length)}
              </span>
            </button>
          </div>

          {/* Center 3 Real Platform Counters (Compact 3-col strip on mobile/tablet, center row on lg+) */}
          <div className="col-span-2 grid grid-cols-3 lg:flex lg:items-center gap-1.5 sm:gap-2.5 lg:order-2 min-w-0">
            {/* Total Games */}
            <div className="sl-chamfer-sm p-[1.5px] bg-gradient-to-r from-[#FFCC45] via-[#8000FF]/70 to-[#007BFF]/70 shadow-sm min-w-0">
              <div className="sl-chamfer-sm flex items-center justify-between gap-1 sm:gap-2 pl-1.5 sm:pl-2 pr-1 sm:pr-1.5 py-1 bg-white/95 backdrop-blur-md">
                <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
                  <span className="w-5 h-5 sm:w-7 sm:h-7 rounded-full bg-gradient-to-br from-[#ffe27a] via-[#FFCC45] to-[#e68a00] flex items-center justify-center shadow-sm shrink-0">
                    <Gamepad2 className="w-3 h-3 sm:w-4 sm:h-4 text-[#4a2600]" />
                  </span>
                  <span className="font-mono text-[10px] sm:text-xs xl:text-sm font-bold text-slate-900 tabular-nums truncate">
                    {totalGames}<span className="hidden sm:inline"> টি</span> গেম
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleNavigate('admin')}
                  aria-label="অ্যাডমিন প্যানেলে নতুন গেম আপলোড করুন"
                  className="hidden sm:flex w-6 h-6 rounded-md bg-slate-100 hover:bg-[#FFCC45] hover:text-[#1c0d00] border border-slate-300 items-center justify-center text-slate-700 transition-colors shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Total Files */}
            <div className="sl-chamfer-sm p-[1.5px] bg-gradient-to-r from-[#00DFFF] via-[#007BFF]/80 to-[#8000FF]/70 shadow-sm min-w-0">
              <div className="sl-chamfer-sm flex items-center justify-between gap-1 sm:gap-2 pl-1.5 sm:pl-2 pr-1 sm:pr-1.5 py-1 bg-white/95 backdrop-blur-md">
                <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
                  <span className="w-5 h-5 sm:w-7 sm:h-7 rounded-full bg-gradient-to-br from-[#9df2ff] via-[#00DFFF] to-[#007BFF] flex items-center justify-center shadow-sm shrink-0">
                    <HardDrive className="w-3 h-3 sm:w-4 sm:h-4 text-[#042347]" />
                  </span>
                  <span className="font-mono text-[10px] sm:text-xs xl:text-sm font-bold text-slate-900 tabular-nums truncate">
                    {totalFiles}<span className="hidden sm:inline"> টি</span> ফাইল
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleNavigate('admin')}
                  aria-label="অ্যাডমিন প্যানেলে নতুন ফাইল আপলোড করুন"
                  className="hidden sm:flex w-6 h-6 rounded-md bg-slate-100 hover:bg-[#00DFFF] hover:text-[#041d38] border border-slate-300 items-center justify-center text-slate-700 transition-colors shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Total Downloads */}
            <div className="sl-chamfer-sm p-[1.5px] bg-gradient-to-r from-[#FF36E8] via-[#C000FF]/80 to-[#8000FF]/70 shadow-sm min-w-0">
              <div className="sl-chamfer-sm flex items-center justify-between gap-1 sm:gap-2 pl-1.5 sm:pl-2 pr-1 sm:pr-1.5 py-1 bg-white/95 backdrop-blur-md">
                <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
                  <span className="w-5 h-5 sm:w-7 sm:h-7 rounded-full bg-gradient-to-br from-[#ff9bf2] via-[#FF36E8] to-[#8000FF] flex items-center justify-center shadow-sm shrink-0">
                    <Download className="w-3 h-3 sm:w-4 sm:h-4 text-white" />
                  </span>
                  <span className="font-mono text-[10px] sm:text-xs xl:text-sm font-bold text-slate-900 tabular-nums truncate">
                    {formatCompactNumber(totalDownloads)}<span className="hidden sm:inline"> ডাউনলোড</span>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (activeView !== 'home') handleNavigate('home');
                    scrollToCatalog();
                  }}
                  aria-label="সব ডাউনলোড দেখুন"
                  className="hidden sm:flex w-6 h-6 rounded-md bg-slate-100 hover:bg-[#FF36E8] hover:text-white border border-slate-300 items-center justify-center text-slate-700 transition-colors shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </header>

        {/* ======================== HOME FIRST-VIEWPORT COCKPIT ======================== */}
        {stageActive ? (
          <>
            {/* MOBILE & TABLET NAVIGATION PILLS (top strip right below header) */}
            <div className="flex lg:hidden items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1">
              {SIDEBAR_NAV.map((item) => {
                const Icon = item.icon;
                const active = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 border ${
                      active
                        ? 'bg-gradient-to-r from-[#FF36E8] to-[#8000FF] border-transparent text-white'
                        : 'bg-slate-100 border-slate-300 text-slate-800'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {item.label}
                  </button>
                );
              })}
            </div>

            {/* COCKPIT BODY: Left Vertical Sidebar strictly below Header + Main HUD Column */}
            <div className="flex-1 flex flex-col lg:flex-row gap-3 lg:gap-4 items-stretch lg:items-start">
              {/* LEFT VERTICAL NEON SIDEBAR */}
              <nav
                aria-label="প্ল্যাটফর্ম নেভিগেশন"
                className="hidden lg:flex flex-col shrink-0 sl-glow-purple sticky top-3"
              >
                <div className="sl-chamfer-lg p-[2px] bg-gradient-to-b from-[#FF36E8] via-[#8000FF] to-[#00DFFF]">
                  <div className="sl-chamfer-lg w-[86px] xl:w-[92px] py-2 px-1.5 bg-white/95 backdrop-blur-lg flex flex-col gap-1">
                    {SIDEBAR_NAV.map((item) => {
                      const Icon = item.icon;
                      const active = activeView === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleNavigate(item.id)}
                          aria-current={active ? 'page' : undefined}
                          className={`group flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-xl text-[10.5px] xl:text-[11px] font-hud font-bold transition-all ${
                            active
                              ? 'bg-gradient-to-b from-[#FF36E8] via-[#C000FF] to-[#8000FF] text-white shadow-[0_4px_14px_rgba(192,0,255,0.4)]'
                              : 'text-slate-700 hover:text-slate-900 hover:bg-violet-50 border border-transparent'
                          }`}
                        >
                          <Icon className="w-4 h-4 transition-transform group-hover:scale-110" />
                          <span className="leading-tight text-center">{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </nav>

              {/* RIGHT MAIN COLUMN (Top 3-zone HUD + Bottom Category Row + Search/CTA) */}
              <div className="flex-1 min-w-0 flex flex-col gap-3.5 lg:gap-4 justify-between">
                {/* THREE-ZONE MAIN HUD: stacked on mobile, 2-col on tablet (md), 12-col cockpit on desktop (lg+) */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-3 lg:gap-4 items-center">
                  {/* ---- LEFT COLUMN: Featured Release Banner + Auto-Download Engine Card ---- */}
                  <div className="w-full lg:col-span-4 space-y-3 min-w-0">
                    {featuredItem && (
                      <div
                        className="sl-glow-cyan"
                        onMouseEnter={() => setSpotlightPaused(true)}
                        onMouseLeave={() => setSpotlightPaused(false)}
                      >
                        <div className="sl-chamfer-lg p-[2px] bg-gradient-to-br from-[#00DFFF] via-[#C000FF] to-[#FF36E8]">
                          <div className="sl-chamfer-lg gv-card-sheen relative min-h-[192px] sm:min-h-[210px] overflow-hidden bg-[#101044]">
                            <div
                              key={featuredItem.id}
                              className="gv-spotlight-enter relative min-h-[192px] sm:min-h-[210px] p-4 sm:p-5 flex flex-col justify-between gap-3"
                            >
                            <CoverImage
                              src={featuredItem.coverImageUrl}
                              alt={featuredItem.title}
                              type={featuredItem.type}
                              className="absolute inset-0 w-full h-full object-cover"
                            />
                            <div
                              aria-hidden="true"
                              className="absolute inset-0 bg-gradient-to-r from-[#080927]/95 via-[#101044]/74 to-transparent"
                            />
                            <div className="relative z-10 space-y-1.5">
                              <div className="flex items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-gradient-to-r from-[#FF36E8] to-[#C000FF] border border-white/40 text-[10px] font-display font-extrabold tracking-wide text-white shadow-[0_0_12px_rgba(255,54,232,0.75)]">
                                  <Flame className="w-3 h-3 shrink-0" />
                                  ফিচার্ড · {(spotlightIndex % featuredPool.length) + 1}/{featuredPool.length}
                                </span>
                                {featuredPool.length > 1 && (
                                  <div className="inline-flex items-center gap-1 shrink-0">
                                    <button
                                      type="button"
                                      aria-label="আগের ফিচার্ড গেম"
                                      onClick={() =>
                                        setSpotlightIndex(
                                          (prev) => (prev - 1 + featuredPool.length) % featuredPool.length,
                                        )
                                      }
                                      className="w-6 h-6 rounded-md bg-[#080927]/75 hover:bg-[#8000FF]/70 border border-white/25 flex items-center justify-center text-white transition-colors"
                                    >
                                      <ChevronLeft className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      aria-label="পরের ফিচার্ড গেম"
                                      onClick={() =>
                                        setSpotlightIndex((prev) => (prev + 1) % featuredPool.length)
                                      }
                                      className="w-6 h-6 rounded-md bg-[#080927]/75 hover:bg-[#8000FF]/70 border border-white/25 flex items-center justify-center text-white transition-colors"
                                    >
                                      <ChevronRight className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                )}
                              </div>
                              <h1 className="font-display italic text-[1.45rem] sm:text-[1.75rem] xl:text-[2.05rem] font-black leading-[1.0] uppercase tracking-tight bg-gradient-to-b from-white via-[#b5f2ff] to-[#00DFFF] bg-clip-text text-transparent drop-shadow-[0_3px_10px_rgba(0,0,0,0.9)] line-clamp-2">
                                {featuredItem.title}
                              </h1>
                              <p className="text-[11px] sm:text-xs font-mono text-white/95 drop-shadow truncate">
                                v{featuredItem.version} · {featuredItem.fileSize} · {featuredItem.fileFormat}
                              </p>
                            </div>
                            <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => handleDownload(featuredItem)}
                                className={`sl-pill-gloss inline-flex items-center gap-1 px-3 xl:px-4 py-1.5 rounded-lg border text-[11px] xl:text-xs font-extrabold text-white whitespace-nowrap hover:scale-105 transition-transform ${
                                  justDownloadedId === featuredItem.id
                                    ? 'bg-emerald-600 border-emerald-200'
                                    : 'bg-gradient-to-r from-[#C000FF] via-[#8000FF] to-[#007BFF] border-white/70'
                                }`}
                              >
                                {justDownloadedId === featuredItem.id ? (
                                  <>
                                    <Check className="w-3.5 h-3.5 shrink-0" />
                                    শুরু হয়েছে
                                  </>
                                ) : (
                                  <>
                                    <Download className="w-3.5 h-3.5 shrink-0" />
                                    এখনই ডাউনলোড
                                    <ChevronsRight className="w-3.5 h-3.5 shrink-0" />
                                  </>
                                )}
                              </button>
                              {featuredPool.length > 1 && (
                                <div className="flex items-center gap-1.5 shrink-0" role="tablist" aria-label="ফিচার্ড স্লাইড">
                                  {featuredPool.map((item, idx) => {
                                    const active = idx === spotlightIndex % featuredPool.length;
                                    return (
                                      <button
                                        key={item.id}
                                        type="button"
                                        role="tab"
                                        aria-selected={active}
                                        aria-label={`স্পটলাইট ${item.title}`}
                                        onClick={() => setSpotlightIndex(idx)}
                                        className={`h-1.5 rounded-full transition-all ${
                                          active
                                            ? 'w-4 bg-[#00DFFF] shadow-[0_0_8px_rgba(0,223,255,0.9)]'
                                            : 'w-1.5 bg-white/45 hover:bg-white/80'
                                        }`}
                                      />
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* AUTO-DOWNLOAD ENGINE CARD */}
                    <div className="sl-glow-purple">
                      <div className="sl-chamfer-md p-[2px] bg-gradient-to-r from-[#00DFFF] via-[#8000FF] to-[#C000FF]">
                        <div className="sl-chamfer-md sl-panel-glass px-3 xl:px-3.5 py-2.5 sm:py-3 flex items-center gap-2.5 sm:gap-3">
                          <div className="sl-chamfer-sm w-12 h-12 xl:w-16 xl:h-16 p-[1.5px] bg-gradient-to-br from-[#00DFFF] to-[#FF36E8] shrink-0 overflow-hidden">
                            <img
                              src={CRATE_ART}
                              alt="ডাইরেক্ট অটো-ডাউনলোড ভল্ট"
                              className="sl-chamfer-sm w-full h-full object-cover"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1">
                              <PackageCheck className="w-3.5 h-3.5 xl:w-4 xl:h-4 text-amber-600 shrink-0" />
                              <h2 className="font-display text-xs xl:text-sm font-extrabold text-amber-600 leading-tight">
                                অটো-ডাউনলোড
                              </h2>
                            </div>
                            <p className="text-[10.5px] xl:text-[11px] text-slate-600 leading-snug mt-0.5 line-clamp-2">
                              ১-ক্লিক ডাইরেক্ট ফাইল ও ক্লাউড লিংক
                            </p>
                            <div className="mt-0.5 text-[9.5px] xl:text-[10px] font-mono text-sky-700 font-semibold truncate">
                              SHA-256 · GDrive · Dropbox
                            </div>
                          </div>
                          {featuredItem && (
                            <button
                              type="button"
                              onClick={() => setSelectedItem(featuredItem)}
                              className="sl-pill-gloss px-2.5 xl:px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-[#FF36E8] to-[#8000FF] border border-fuchsia-200 text-[11px] xl:text-xs font-extrabold text-white shrink-0 whitespace-nowrap hover:scale-105 transition-transform"
                            >
                              বিস্তারিত
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* ---- CENTER PORTAL SHOWCASE ON CLEAN WHITE CANVAS ---- */}
                  <div className="hidden lg:flex lg:col-span-4 h-[260px] xl:h-[330px] items-center justify-center relative">
                    <div className="sl-orbit-ring absolute w-[240px] h-[240px] xl:w-[320px] xl:h-[320px] rounded-full border-2 border-[#00DFFF]/45 border-dashed" />
                    <div className="sl-orbit-ring-reverse absolute w-[212px] h-[212px] xl:w-[286px] xl:h-[286px] rounded-full border-2 border-[#FF36E8]/45 border-dotted" />
                    <div className="relative w-[186px] h-[186px] xl:w-[254px] xl:h-[254px] rounded-full p-[3px] bg-gradient-to-br from-[#00DFFF] via-[#8000FF] to-[#FF36E8] shadow-[0_14px_36px_rgba(128,0,255,0.22)]">
                      <div className="w-full h-full rounded-full overflow-hidden bg-slate-900">
                        <img
                          src={HERO_BACKDROP}
                          alt="GameVault সাইবার এরিনা"
                          className="w-full h-full object-cover object-center"
                        />
                      </div>
                    </div>
                  </div>

                  {/* ---- RIGHT COLUMN: Total Downloads + Release Info + Latest Upload ---- */}
                  <div className="w-full lg:col-span-4 space-y-3 min-w-0">
                    {/* TOTAL DOWNLOADS */}
                    <div className="sl-glow-gold lg:max-w-[280px] lg:ml-auto">
                      <div className="sl-chamfer-md p-[2px] bg-gradient-to-r from-[#FFCC45] via-[#C000FF] to-[#00DFFF]">
                        <div className="sl-chamfer-md sl-panel-glass px-3.5 xl:px-4 py-2.5 flex items-center gap-3">
                          <div className="w-10 h-10 xl:w-11 xl:h-11 rounded-full bg-gradient-to-br from-[#ffe27a] via-[#FFCC45] to-[#e67e00] border border-yellow-200 flex items-center justify-center shadow-sm shrink-0">
                            <Download className="w-5 h-5 text-[#3d1e00]" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-[11px] font-hud font-bold tracking-wide text-amber-600 leading-none">
                              মোট ডাউনলোড
                            </div>
                            <div className="mt-1 flex items-center gap-1.5 font-display text-xl xl:text-2xl font-black text-slate-900 tabular-nums leading-none">
                              {totalDownloads.toLocaleString('bn-BD')}
                              <TrendingUp className="w-4 h-4 xl:w-5 xl:h-5 text-emerald-600 shrink-0" />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* RELEASE INFO */}
                    {featuredItem && (
                      <div className="sl-glow-cyan lg:max-w-[300px] lg:ml-auto">
                        <div className="sl-chamfer-lg p-[2px] bg-gradient-to-br from-[#00DFFF] via-[#007BFF] to-[#8000FF]">
                          <div className="sl-chamfer-lg sl-panel-glass p-3 xl:p-3.5 space-y-2.5">
                            <div className="font-display text-xs font-extrabold tracking-wide text-slate-900 border-b border-slate-200 pb-1.5">
                              রিলিজ তথ্য
                            </div>
                            <div className="flex items-center gap-3">
                              <div className="sl-chamfer-sm w-14 h-14 xl:w-16 xl:h-16 p-[2px] bg-gradient-to-br from-[#00DFFF] to-[#FF36E8] shrink-0 overflow-hidden bg-slate-900">
                                <CoverImage
                                  src={featuredItem.coverImageUrl}
                                  alt={featuredItem.title}
                                  type={featuredItem.type}
                                  className="sl-chamfer-sm w-full h-full object-cover"
                                />
                              </div>
                              <div className="flex-1 min-w-0 space-y-1 text-xs font-mono tabular-nums">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="inline-flex items-center gap-1 text-fuchsia-700 font-semibold whitespace-nowrap">
                                    <Sparkles className="w-3.5 h-3.5 shrink-0" /> ভার্সন
                                  </span>
                                  <span className="font-bold text-slate-900 truncate">v{featuredItem.version}</span>
                                </div>
                                <div className="flex items-center justify-between gap-2">
                                  <span className="inline-flex items-center gap-1 text-sky-700 font-semibold whitespace-nowrap">
                                    <HardDrive className="w-3.5 h-3.5 shrink-0" /> সাইজ
                                  </span>
                                  <span className="font-bold text-slate-900 truncate">{featuredItem.fileSize}</span>
                                </div>
                                <div className="flex items-center justify-between gap-2">
                                  <span className="inline-flex items-center gap-1 text-violet-700 font-semibold whitespace-nowrap">
                                    <FileBox className="w-3.5 h-3.5 shrink-0" /> ফরম্যাট
                                  </span>
                                  <span className="font-bold text-slate-900 truncate">{featuredItem.fileFormat}</span>
                                </div>
                              </div>
                            </div>
                            <div className="flex justify-end">
                              <button
                                type="button"
                                onClick={() => setSelectedItem(featuredItem)}
                                className="sl-pill-gloss inline-flex items-center gap-1 px-3.5 py-1 rounded-lg bg-gradient-to-r from-[#8000FF] to-[#C000FF] border border-fuchsia-200/80 text-[11px] font-extrabold text-white hover:scale-105 transition-transform"
                              >
                                বিস্তারিত দেখুন
                                <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* LATEST UPLOAD CARD */}
                    {latestSpotlightItem && (
                      <div className="sl-glow-purple">
                        <div className="sl-chamfer-lg p-[2px] bg-gradient-to-r from-[#00DFFF] via-[#007BFF] to-[#C000FF]">
                          <button
                            type="button"
                            onClick={() => setSelectedItem(latestSpotlightItem)}
                            className="sl-chamfer-lg sl-panel-glass w-full text-left p-2.5 sm:p-3 flex items-center gap-2.5 sm:gap-3 hover:brightness-98 transition-all"
                          >
                            <div className="sl-chamfer-sm w-12 h-12 sm:w-14 sm:h-14 xl:w-16 xl:h-16 p-[1.5px] bg-gradient-to-br from-[#FF36E8] to-[#00DFFF] shrink-0 overflow-hidden bg-slate-900">
                              <CoverImage
                                src={latestSpotlightItem.coverImageUrl}
                                alt={latestSpotlightItem.title}
                                type={latestSpotlightItem.type}
                                className="sl-chamfer-sm w-full h-full object-cover"
                              />
                            </div>
                            <div className="min-w-0 flex-1 pr-1">
                              <div className="inline-flex items-center gap-1 text-[10.5px] xl:text-[11px] font-display font-bold text-amber-600">
                                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                                সর্বশেষ আপলোড
                              </div>
                              <div className="font-display italic text-xs xl:text-sm font-extrabold text-slate-900 truncate pr-1 mt-0.5">
                                {latestSpotlightItem.title}
                              </div>
                              <div className="text-[10.5px] xl:text-[11px] text-sky-700 font-medium truncate">
                                {getCategoryLabelBn(latestSpotlightItem.category)} · v{latestSpotlightItem.version} · {latestSpotlightItem.fileSize}
                              </div>
                            </div>
                            <span className="w-8 h-8 xl:w-9 xl:h-9 rounded-full bg-gradient-to-br from-[#FF36E8] to-[#8000FF] border border-white/75 flex items-center justify-center text-white shadow-sm shrink-0">
                              <ChevronRight className="w-4 h-4 xl:w-5 xl:h-5" />
                            </span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* BOTTOM 4 SLANTED CATEGORY CARDS (ANDROID FIRST!) + RIGHT VERTICAL ADMIN UPLOAD CARD */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
                  <div className="lg:col-span-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 xl:gap-3">
                    {[
                      {
                        id: 'android' as NavView,
                        title: 'অ্যান্ড্রয়েড',
                        subtitle: `${androidGames.length}টি APK রিলিজ`,
                        cta: 'দেখুন',
                        art: CAT_ART.android,
                        glow: 'sl-glow-cyan',
                        border: 'from-[#00DFFF] via-[#007BFF] to-[#00DFFF]',
                        scrim: 'from-[#07183c]/95 via-[#0a2352]/50 to-transparent',
                        btn: 'from-[#00DFFF] to-[#007BFF] border-cyan-100/90',
                      },
                      {
                        id: 'pc' as NavView,
                        title: 'পিসি গেমস',
                        subtitle: `${pcGames.length}টি ফুল ইনস্টলার`,
                        cta: 'দেখুন',
                        art: CAT_ART.pc,
                        glow: 'sl-glow-purple',
                        border: 'from-[#00DFFF] via-[#C000FF] to-[#8000FF]',
                        scrim: 'from-[#120b3d]/95 via-[#18104f]/50 to-transparent',
                        btn: 'from-[#FF36E8] to-[#8000FF] border-fuchsia-200/90',
                      },
                      {
                        id: 'software' as NavView,
                        title: 'সফটওয়্যার',
                        subtitle: `${softwareAndTools.length}টি টুলস ও অ্যাপ`,
                        cta: 'খুলুন',
                        art: CAT_ART.software,
                        glow: 'sl-glow-orange',
                        border: 'from-[#FFCC45] via-[#ff8c00] to-[#ff5500]',
                        scrim: 'from-[#291003]/95 via-[#421905]/50 to-transparent',
                        btn: 'from-[#FFCC45] to-[#ff7b00] border-yellow-100/90',
                      },
                      {
                        id: 'mods' as NavView,
                        title: 'মডস ও প্যাক',
                        subtitle: 'শেডার ও প্যাচ',
                        cta: 'যান',
                        art: CAT_ART.mods,
                        glow: 'sl-glow-pink',
                        border: 'from-[#FF36E8] via-[#C000FF] to-[#00DFFF]',
                        scrim: 'from-[#240638]/95 via-[#3d0a5e]/50 to-transparent',
                        btn: 'from-[#FF36E8] to-[#9900ff] border-pink-100/90',
                      },
                    ].map((card) => (
                      <button
                        key={card.id}
                        type="button"
                        onClick={() => handleNavigate(card.id)}
                        className={`group relative h-[116px] sm:h-[132px] xl:h-[142px] text-left transition-transform duration-200 hover:-translate-y-1 ${card.glow}`}
                      >
                        <div className={`sl-slant-mode h-full w-full p-[2px] bg-gradient-to-br ${card.border}`}>
                          <div className="sl-slant-mode relative h-full w-full overflow-hidden bg-[#0e0f3d]">
                            <img
                              src={card.art}
                              alt={card.title}
                              className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
                            />
                            <div aria-hidden="true" className={`absolute inset-0 bg-gradient-to-t ${card.scrim}`} />
                            <div aria-hidden="true" className="absolute top-0 inset-x-0 h-px bg-white/75" />
                            <div className="relative h-full px-6 xl:px-7 py-2.5 sm:py-3 flex flex-col justify-end gap-1">
                              <div>
                                <div className="font-display text-sm xl:text-base font-extrabold text-white leading-tight drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
                                  {card.title}
                                </div>
                                <div className="text-[10.5px] xl:text-[11px] font-hud font-semibold text-white/85 drop-shadow">
                                  {card.subtitle}
                                </div>
                              </div>
                              <span
                                className={`sl-pill-gloss self-end inline-flex items-center gap-0.5 px-3 xl:px-3.5 py-1 rounded-lg border bg-gradient-to-r text-[11px] xl:text-xs font-extrabold text-white ${card.btn}`}
                              >
                                {card.cta}
                                <ChevronsRight className="w-3.5 h-3.5" />
                              </span>
                            </div>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>

                  {/* RIGHT VERTICAL UPLOAD HUB PANEL */}
                  <div className="lg:col-span-2 sl-glow-pink">
                    <div className="sl-chamfer-md h-full p-[2px] bg-gradient-to-b from-[#FF36E8] via-[#C000FF] to-[#00DFFF]">
                      <div className="sl-chamfer-md h-full sl-panel-glass px-3 py-2.5 lg:py-3 flex flex-row lg:flex-col items-center justify-between gap-2 text-center">
                        <div className="flex lg:flex-col items-center gap-2.5">
                          <div className="font-display text-xs font-extrabold text-slate-900 whitespace-nowrap">
                            আপলোড হাব
                          </div>
                          <div className="sl-chamfer-sm w-11 h-11 lg:w-[68px] lg:h-[54px] p-[1px] bg-gradient-to-br from-[#00DFFF] to-[#FF36E8] overflow-hidden shrink-0">
                            <img
                              src={UPLOAD_ART}
                              alt="অ্যাডমিন ফাইল আপলোড ভল্ট"
                              className="sl-chamfer-sm w-full h-full object-cover"
                            />
                          </div>
                        </div>
                        <div className="flex flex-col items-center gap-1">
                          <span className="inline-flex items-center gap-1 text-[10px] font-mono text-sky-700 font-semibold whitespace-nowrap">
                            <UploadCloud className="w-3 h-3 shrink-0" />
                            অ্যাডমিন প্যানেল
                          </span>
                          <button
                            type="button"
                            onClick={() => handleNavigate('admin')}
                            className="sl-pill-gloss inline-flex items-center gap-0.5 px-3 py-1 rounded-lg bg-gradient-to-r from-[#FF36E8] to-[#8000FF] border border-pink-200 text-[11px] font-extrabold text-white hover:scale-105 transition-transform whitespace-nowrap"
                          >
                            আপলোড
                            <ChevronRight className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* BOTTOM BAR: LIVE SEARCH BAR + GIANT BROWSE ALL >> CTA */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-end justify-between gap-3">
                  <form
                    onSubmit={handleSearchSubmit}
                    className="flex-1 sm:max-w-[520px] sl-glow-purple"
                  >
                    <div className="sl-chamfer-sm p-[1.5px] bg-gradient-to-r from-[#C000FF] via-[#8000FF] to-[#007BFF]">
                      <div className="sl-chamfer-sm flex items-center gap-2.5 px-3 py-2 bg-white/98 backdrop-blur-md">
                        <Search className="w-4 h-4 text-[#8000FF] shrink-0" />
                        <input
                          ref={searchInputRef}
                          type="search"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="গেম, APK, সফটওয়্যার বা মড খুঁজুন...  (/)"
                          aria-label="গেম ও ডিজিটাল ফাইল খুঁজুন"
                          className="flex-1 min-w-0 bg-transparent text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                        />
                        {searchQuery && (
                          <button
                            type="button"
                            onClick={() => setSearchQuery('')}
                            aria-label="সার্চ মুছুন"
                            className="text-slate-400 hover:text-slate-700 shrink-0"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          type="submit"
                          aria-label="ক্যাটালগ খুঁজুন"
                          className="text-[#007BFF] hover:text-[#8000FF] transition-colors shrink-0"
                        >
                          <Send className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </form>

                  {/* GIANT BOTTOM-RIGHT BROWSE ALL >> BUTTON */}
                  <button
                    type="button"
                    aria-label="সবগুলো ডাউনলোড দেখুন"
                    onClick={scrollToCatalog}
                    className="sl-start-glow self-stretch sm:self-end shrink-0 transition-transform duration-150 hover:scale-[1.03] active:scale-[0.98]"
                  >
                    <div className="sl-start-btn p-[3px] bg-gradient-to-r from-[#FF36E8] via-white to-[#C000FF]">
                      <div className="sl-start-btn px-6 sm:px-9 py-2.5 sm:py-3 bg-gradient-to-r from-[#C000FF] via-[#FF36E8] to-[#8000FF] flex items-center justify-center gap-2">
                        <span className="font-display text-base sm:text-xl xl:text-2xl font-black tracking-tight leading-[1.08] text-white text-center sm:text-left drop-shadow-[0_2px_8px_rgba(0,0,0,0.45)]">
                          সবগুলো
                          <br className="hidden sm:inline" />{' '}
                          দেখুন
                        </span>
                        <ChevronsRight className="w-6 h-6 sm:w-8 sm:h-8 text-white shrink-0" />
                      </div>
                    </div>
                  </button>
                </div>
              </div>
            </div>
          </>
        ) : (
          /* ======================== NON-HOME VIEWS (ANDROID / PC / SOFTWARE / MODS / LIBRARY / ADMIN) ======================== */
          <div className="flex-1 flex gap-4 lg:gap-5 items-start pt-2 pb-10">
            <aside className="hidden lg:block sticky top-4 shrink-0 sl-glow-purple">
              <div className="sl-chamfer-lg p-[2px] bg-gradient-to-b from-[#FF36E8] via-[#8000FF] to-[#00DFFF]">
                <nav
                  aria-label="প্ল্যাটফর্ম নেভিগেশন"
                  className="sl-chamfer-lg w-[92px] py-2 px-1.5 bg-white/95 backdrop-blur-lg flex flex-col gap-1"
                >
                  {SIDEBAR_NAV.map((item) => {
                    const Icon = item.icon;
                    const active = activeView === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleNavigate(item.id)}
                        aria-current={active ? 'page' : undefined}
                        className={`group flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-xl text-[11px] font-hud font-bold transition-all ${
                          active
                            ? 'bg-gradient-to-b from-[#FF36E8] via-[#C000FF] to-[#8000FF] text-white shadow-[0_4px_14px_rgba(192,0,255,0.4)]'
                            : 'text-slate-700 hover:text-slate-900 hover:bg-violet-50 border border-transparent'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span className="leading-tight text-center">{item.label}</span>
                      </button>
                    );
                  })}
                </nav>
              </div>
            </aside>

            <main className="flex-1 min-w-0 space-y-6">
              {/* Mobile Nav Pills */}
              <div className="flex lg:hidden items-center gap-2 overflow-x-auto pb-1">
                {SIDEBAR_NAV.map((item) => {
                  const Icon = item.icon;
                  const active = activeView === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNavigate(item.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 border ${
                        active
                          ? 'bg-gradient-to-r from-[#FF36E8] to-[#8000FF] border-transparent text-white'
                          : 'bg-slate-100 border-slate-300 text-slate-800'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {item.label}
                    </button>
                  );
                })}
              </div>

              {activeView === 'library' ? (
                <LibraryView
                  items={catalog}
                  favoriteIds={favorites}
                  history={history}
                  onOpenDetail={setSelectedItem}
                  onDownload={handleDownload}
                  onToggleBookmark={handleToggleBookmark}
                  onClearHistory={handleClearHistory}
                  onExplore={() => handleNavigate('home')}
                />
              ) : activeView === 'admin' ? (
                <AdminDashboard
                  user={user}
                  authReady={authReady}
                  isAdmin={isAdmin}
                  cloudItems={adminItems.length > 0 ? adminItems : cloudItems}
                  allVisibleItems={catalog}
                  seeding={seeding}
                  onSignIn={async () => {
                    await signInWithGoogle();
                  }}
                  onSignOut={async () => {
                    await signOutUser();
                  }}
                  onCreateItem={handleCreateItem}
                  onUpdateItem={handleUpdateItem}
                  onDeleteItem={handleDeleteItem}
                  onSeedStarter={handleSeedStarter}
                  onPreviewItem={setSelectedItem}
                />
              ) : activeView === 'bd' ? (
                <BdLinksDirectory />
              ) : (
                <section className="space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-4">
                    <div>
                      <h1 className="font-display text-2xl sm:text-3xl font-black text-slate-900">
                        {viewTitleMap[activeView].title}
                      </h1>
                      <p className="text-sm text-slate-600 mt-1">
                        {viewTitleMap[activeView].subtitle}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                      <button
                        type="button"
                        aria-pressed={freeOnly}
                        onClick={() => setFreeOnly((prev) => !prev)}
                        className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-xs font-bold whitespace-nowrap transition-all ${
                          freeOnly
                            ? 'bg-emerald-600 border-emerald-700 text-white shadow-sm'
                            : 'bg-emerald-50 hover:bg-emerald-100 border-emerald-300 text-emerald-800'
                        }`}
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        ফ্রি অনলি
                      </button>
                      <div className="relative flex-1 sm:flex-none min-w-[160px]">
                        <Search className="w-4 h-4 text-sky-600 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="search"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="রিলিজ ফিল্টার করুন..."
                          aria-label="রিলিজ ফিল্টার করুন"
                          className="w-full sm:w-48 pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#007BFF]/40"
                        />
                      </div>
                      <select
                        aria-label="রিলিজ সাজান"
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value as SortOption)}
                        className="px-3 py-1.5 text-xs font-semibold bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none"
                      >
                        <option value="trending">ট্রেন্ডিং</option>
                        <option value="latest">নতুন আপলোড</option>
                        <option value="downloads">বেশি ডাউনলোড</option>
                        <option value="size">ফাইল সাইজ</option>
                      </select>
                    </div>
                  </div>

                  {filteredResults.length === 0 ? (
                    <div className="gv-surface border border-slate-200 rounded-2xl p-12 text-center">
                      <Search className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                      <div className="font-display font-bold text-slate-900">কোনো মিল থাকা রিলিজ পাওয়া যায়নি</div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                      {filteredResults.map(({ item, matchReason }) => (
                        <ItemCard
                          key={item.id}
                          item={item}
                          isBookmarked={favorites.includes(item.id)}
                          justDownloaded={justDownloadedId === item.id}
                          matchReason={searchQuery.trim() ? matchReason : undefined}
                          onOpenDetail={setSelectedItem}
                          onDownload={handleDownload}
                          onToggleBookmark={handleToggleBookmark}
                        />
                      ))}
                    </div>
                  )}
                </section>
              )}
            </main>
          </div>
        )}
      </div>
      </div>

      {/* ======================== BELOW-THE-FOLD FULL CATALOG (HOME VIEW) ======================== */}
      {stageActive && (
        <section
          ref={catalogSectionRef}
          className="relative z-20 bg-white border-t border-slate-200"
        >
          <div className="max-w-[1440px] mx-auto px-3 sm:px-5 lg:px-6 py-12 space-y-10">
            {/* Category Filter & Sort Bar */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {categories.map((cat) => {
                  const active = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 border transition-all ${
                        active
                          ? 'bg-gradient-to-r from-[#FF36E8] to-[#8000FF] border-transparent text-white shadow-sm'
                          : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-700 hover:text-slate-900'
                      }`}
                    >
                      {getCategoryLabelBn(cat)}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0 self-start md:self-auto">
                <button
                  type="button"
                  aria-pressed={freeOnly}
                  onClick={() => setFreeOnly((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold whitespace-nowrap transition-all ${
                    freeOnly
                      ? 'bg-emerald-600 border-emerald-700 text-white shadow-sm'
                      : 'bg-emerald-50 hover:bg-emerald-100 border-emerald-300 text-emerald-800'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  ফ্রি অনলি
                </button>
                <button
                  type="button"
                  onClick={handleSurprisePick}
                  className="sl-pill-gloss inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#00DFFF] via-[#007BFF] to-[#8000FF] border border-cyan-200/80 text-xs font-extrabold text-white hover:scale-105 active:scale-95 transition-transform whitespace-nowrap"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  সারপ্রাইজ
                </button>
                <label htmlFor="home-catalog-sort" className="text-xs font-medium text-slate-600">
                  সাজান:
                </label>
                <select
                  id="home-catalog-sort"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="px-3 py-1.5 text-xs font-semibold bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#007BFF]/40"
                >
                  <option value="trending">ট্রেন্ডিং অ্যালগরিদম</option>
                  <option value="latest">নতুন আপলোড</option>
                  <option value="downloads">বেশি ডাউনলোড</option>
                  <option value="size">ফাইল সাইজ</option>
                </select>
              </div>
            </div>

            {isFilteringHome ? (
              <div className="space-y-5">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <h2 className="font-display text-2xl font-black text-slate-900">
                      {searchQuery.trim()
                        ? `"${searchQuery.trim()}" এর সার্চ ফলাফল`
                        : freeOnly && selectedCategory === 'All'
                          ? '১০০% ফ্রি গেম ও রিসোর্সসমূহ'
                          : `${freeOnly ? 'ফ্রি ' : ''}${getCategoryLabelBn(selectedCategory)} রিলিজসমূহ`}
                    </h2>
                    <p className="text-sm text-slate-600 mt-0.5">
                      {filteredResults.length}টি রিলিজ পাওয়া গেছে (অ্যান্ড্রয়েড গেমস সবার আগে)।
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedCategory('All');
                      setFreeOnly(false);
                    }}
                    className="text-xs font-bold text-violet-700 hover:underline"
                  >
                    ফিল্টার মুছুন
                  </button>
                </div>

                {filteredResults.length === 0 ? (
                  <div className="gv-surface border border-slate-200 rounded-2xl p-12 text-center space-y-2">
                    <Search className="w-8 h-8 text-slate-400 mx-auto" />
                    <div className="font-display text-lg font-bold text-slate-900">
                      কোনো মিল থাকা গেম বা ফাইল পাওয়া যায়নি
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {filteredResults.map(({ item, matchReason }) => (
                      <ItemCard
                        key={item.id}
                        item={item}
                        isBookmarked={favorites.includes(item.id)}
                        justDownloaded={justDownloadedId === item.id}
                        matchReason={searchQuery.trim() ? matchReason : undefined}
                        onOpenDetail={setSelectedItem}
                        onDownload={handleDownload}
                        onToggleBookmark={handleToggleBookmark}
                      />
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-12">
                {/* ANDROID GAMES FIRST! */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="font-display text-xl sm:text-2xl font-black text-slate-900 flex items-center gap-2">
                      <Smartphone className="w-5 h-5 text-sky-600" />
                      অ্যান্ড্রয়েড গেমস
                    </h2>
                    <button
                      type="button"
                      onClick={() => handleNavigate('android')}
                      className="inline-flex items-center gap-1 text-xs font-bold text-violet-700 hover:underline"
                    >
                      সব দেখুন ({androidGames.length})
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {androidGames.slice(0, 6).map((item) => (
                      <ItemCard
                        key={item.id}
                        item={item}
                        isBookmarked={favorites.includes(item.id)}
                        justDownloaded={justDownloadedId === item.id}
                        onOpenDetail={setSelectedItem}
                        onDownload={handleDownload}
                        onToggleBookmark={handleToggleBookmark}
                      />
                    ))}
                  </div>
                </div>

                {/* Trending Downloads */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="font-display text-xl sm:text-2xl font-black text-slate-900 flex items-center gap-2">
                      <Flame className="w-5 h-5 text-amber-500" />
                      ট্রেন্ডিং ডাউনলোড
                    </h2>
                    <span className="text-xs font-mono text-sky-700 font-semibold">লাইভ র‍্যাংকিং</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {trendingItems.map((item) => (
                      <ItemCard
                        key={item.id}
                        item={item}
                        compact
                        isBookmarked={favorites.includes(item.id)}
                        justDownloaded={justDownloadedId === item.id}
                        onOpenDetail={setSelectedItem}
                        onDownload={handleDownload}
                        onToggleBookmark={handleToggleBookmark}
                      />
                    ))}
                  </div>
                </div>

                {/* PC Games */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="font-display text-xl sm:text-2xl font-black text-slate-900 flex items-center gap-2">
                      <Gamepad2 className="w-5 h-5 text-[#8000FF]" />
                      পিসি গেমস
                    </h2>
                    <button
                      type="button"
                      onClick={() => handleNavigate('pc')}
                      className="inline-flex items-center gap-1 text-xs font-bold text-violet-700 hover:underline"
                    >
                      সব দেখুন
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {pcGames.slice(0, 6).map((item) => (
                      <ItemCard
                        key={item.id}
                        item={item}
                        isBookmarked={favorites.includes(item.id)}
                        justDownloaded={justDownloadedId === item.id}
                        onOpenDetail={setSelectedItem}
                        onDownload={handleDownload}
                        onToggleBookmark={handleToggleBookmark}
                      />
                    ))}
                  </div>
                </div>

                {/* Software, Tools & Mods */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="font-display text-xl sm:text-2xl font-black text-slate-900 flex items-center gap-2">
                      <Wrench className="w-5 h-5 text-fuchsia-600" />
                      সফটওয়্যার, টুলস ও মডস
                    </h2>
                    <button
                      type="button"
                      onClick={() => handleNavigate('software')}
                      className="inline-flex items-center gap-1 text-xs font-bold text-violet-700 hover:underline"
                    >
                      সব দেখুন
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {softwareAndTools.slice(0, 6).map((item) => (
                      <ItemCard
                        key={item.id}
                        item={item}
                        isBookmarked={favorites.includes(item.id)}
                        justDownloaded={justDownloadedId === item.id}
                        onOpenDetail={setSelectedItem}
                        onDownload={handleDownload}
                        onToggleBookmark={handleToggleBookmark}
                      />
                    ))}
                  </div>
                </div>

                {/* PDF Books, Study Guides & E-Book Readers */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="font-display text-xl sm:text-2xl font-black text-slate-900 flex items-center gap-2">
                      <BookOpen className="w-5 h-5 text-indigo-600" />
                      PDF বই, ই-বুক ও স্টাডি রিসোর্স
                    </h2>
                    <button
                      type="button"
                      onClick={() => handleNavigate('books')}
                      className="inline-flex items-center gap-1 text-xs font-bold text-violet-700 hover:underline"
                    >
                      সব দেখুন ({pdfBooksAndReaders.length})
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {pdfBooksAndReaders.slice(0, 6).map((item) => (
                      <ItemCard
                        key={item.id}
                        item={item}
                        isBookmarked={favorites.includes(item.id)}
                        justDownloaded={justDownloadedId === item.id}
                        onOpenDetail={setSelectedItem}
                        onDownload={handleDownload}
                        onToggleBookmark={handleToggleBookmark}
                      />
                    ))}
                  </div>
                </div>

                {/* Latest Uploads */}
                <div className="space-y-4">
                  <h2 className="font-display text-xl sm:text-2xl font-black text-slate-900 flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-sky-600" />
                    সর্বশেষ আপলোড
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {latestUploads.map((item) => (
                      <ItemCard
                        key={item.id}
                        item={item}
                        compact
                        isBookmarked={favorites.includes(item.id)}
                        justDownloaded={justDownloadedId === item.id}
                        onOpenDetail={setSelectedItem}
                        onDownload={handleDownload}
                        onToggleBookmark={handleToggleBookmark}
                      />
                    ))}
                  </div>
                </div>

                {/* Bangladesh Essential Links Directory */}
                <BdLinksDirectory
                  compactHome
                  onViewAll={() => handleNavigate('bd')}
                />
              </div>
            )}

            {/* Clean Footer */}
            <footer className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <Gamepad2 className="w-4 h-4 text-[#8000FF]" />
                <span className="font-display italic font-bold text-slate-900">GameVault</span>
                <span>— গেম ও ডিজিটাল ফাইল ডাউনলোড প্ল্যাটফর্ম</span>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                {SIDEBAR_NAV.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => handleNavigate(n.id)}
                    className="hover:text-violet-700 transition-colors"
                  >
                    {n.label}
                  </button>
                ))}
              </div>
            </footer>
          </div>
        </section>
      )}

      {/* Latest Releases Quick Notification Drawer */}
      {showUpdates && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="সর্বশেষ রিলিজসমূহ"
          onClick={() => setShowUpdates(false)}
        >
          <div
            className="w-full max-w-md sl-chamfer-lg p-[2px] bg-gradient-to-br from-[#FF36E8] via-[#8000FF] to-[#00DFFF]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sl-chamfer-lg sl-panel-glass p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                <h2 className="font-display text-base font-extrabold text-slate-900">
                  সর্বশেষ রিলিজসমূহ
                </h2>
                <button
                  type="button"
                  onClick={() => setShowUpdates(false)}
                  aria-label="সর্বশেষ রিলিজ বন্ধ করুন"
                  className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                {latestUploads.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setShowUpdates(false);
                      setSelectedItem(item);
                    }}
                    className="w-full flex items-center gap-3 p-2.5 rounded-xl bg-slate-50 hover:bg-violet-50 border border-slate-200 text-left transition-colors"
                  >
                    <div className="w-12 h-10 rounded-lg overflow-hidden shrink-0 bg-slate-900">
                      <CoverImage
                        src={item.coverImageUrl}
                        alt={item.title}
                        type={item.type}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-slate-900 truncate">{item.title}</div>
                      <div className="text-[11px] font-mono text-sky-700">
                        v{item.version} · {item.fileSize} · {item.fileFormat}
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Item Detail Modal */}
      <ItemDetailModal
        item={selectedItem}
        allItems={catalog}
        isBookmarked={selectedItem ? favorites.includes(selectedItem.id) : false}
        justDownloaded={selectedItem ? justDownloadedId === selectedItem.id : false}
        userRating={selectedItem ? userRatings[selectedItem.id] || 0 : 0}
        onClose={() => setSelectedItem(null)}
        onDownload={handleDownload}
        onToggleBookmark={handleToggleBookmark}
        onSelectItem={setSelectedItem}
        onRate={handleRate}
      />
    </div>
  );
}
