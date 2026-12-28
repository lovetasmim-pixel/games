import { useState } from 'react';
import {
  Bookmark,
  Gamepad2,
  Home,
  Menu,
  Search,
  ShieldCheck,
  Smartphone,
  Wrench,
  X,
} from 'lucide-react';

export type AppView = 'home' | 'pc' | 'android' | 'software' | 'library' | 'admin';

interface HeaderProps {
  activeView: AppView;
  searchQuery: string;
  savedCount: number;
  onSearchChange: (q: string) => void;
  onNavigate: (view: AppView) => void;
}

const NAV_ITEMS: { id: AppView; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'pc', label: 'PC Games', icon: Gamepad2 },
  { id: 'android', label: 'Android', icon: Smartphone },
  { id: 'software', label: 'Software', icon: Wrench },
  { id: 'library', label: 'Library', icon: Bookmark },
];

export function Header({
  activeView,
  searchQuery,
  savedCount,
  onSearchChange,
  onNavigate,
}: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSelect = (view: AppView) => {
    onNavigate(view);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#140834]/85 backdrop-blur-xl border-b border-violet-300/15">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 sm:gap-6">
        {/* Zone 1: Brand mark */}
        <button
          type="button"
          onClick={() => handleSelect('home')}
          className="inline-flex items-center gap-2.5 font-display text-xl font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400 rounded-lg"
        >
          <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-fuchsia-500 via-violet-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-violet-600/40">
            <Gamepad2 className="w-4 h-4 text-white" aria-hidden="true" />
          </span>
          <span className="bg-gradient-to-r from-white via-violet-200 to-cyan-300 bg-clip-text text-transparent">
            GameVault
          </span>
        </button>

        {/* Zone 2: Integrated live search bar matching the reference topbar */}
        <div className="hidden md:flex flex-1 max-w-md lg:max-w-xl relative">
          <Search
            className="w-4 h-4 text-violet-300/80 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => {
              onSearchChange(e.target.value);
              if (activeView === 'library' || activeView === 'admin') {
                onNavigate('home');
              }
            }}
            placeholder="Search games, APKs, software, mods..."
            aria-label="Search games and digital files"
            className="w-full pl-11 pr-4 py-2 text-sm bg-white/8 hover:bg-white/12 focus:bg-[#190B3F] border border-violet-300/20 rounded-full text-white placeholder:text-violet-200/55 focus:outline-none focus:ring-2 focus:ring-cyan-400/60 transition-all"
          />
        </div>

        {/* Zone 3: Quick library icon + Admin action */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => handleSelect('library')}
            aria-label="Saved library"
            className={`hidden md:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-full border transition-colors whitespace-nowrap shrink-0 ${
              activeView === 'library'
                ? 'bg-violet-500/30 border-cyan-400/60 text-white'
                : 'bg-white/8 hover:bg-white/15 border-violet-300/15 text-violet-100'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Library</span>
            {savedCount > 0 && (
              <span className="font-mono text-[11px] text-cyan-300 tabular-nums">
                {savedCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => handleSelect('admin')}
            className={`hidden md:inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-full whitespace-nowrap shrink-0 transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400 ${
              activeView === 'admin'
                ? 'bg-white text-[#140834]'
                : 'bg-gradient-to-r from-fuchsia-600 via-violet-600 to-cyan-500 hover:brightness-110 text-white shadow-lg shadow-violet-700/35'
            }`}
          >
            <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            Admin Panel
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl text-violet-100 bg-white/8 hover:bg-white/15 transition-colors"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-violet-300/15 bg-[#160A3A]/98 backdrop-blur-xl px-4 py-3 space-y-2"
        >
          <div className="relative mb-2">
            <Search
              className="w-4 h-4 text-violet-300 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                onSearchChange(e.target.value);
                if (activeView === 'library' || activeView === 'admin') {
                  onNavigate('home');
                }
              }}
              placeholder="Search games or files..."
              aria-label="Search games and files"
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-white/8 border border-violet-300/20 rounded-xl text-white placeholder:text-violet-200/55 focus:outline-none focus:ring-2 focus:ring-cyan-400/60"
            />
          </div>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`w-full flex items-center gap-3 text-left px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-violet-500/30 text-white'
                    : 'text-violet-100/80 hover:bg-white/8 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
                {item.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => handleSelect('admin')}
            className="w-full mt-2 flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-fuchsia-600 via-violet-600 to-cyan-500"
          >
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            Admin Panel
          </button>
        </nav>
      )}
    </header>
  );
}
