import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Globe,
  PhoneCall,
  Search,
} from 'lucide-react';
import {
  BD_CATEGORY_LABELS_BN,
  BD_EMERGENCY_HOTLINES,
  BD_ESSENTIAL_LINKS,
  BD_LINK_CATEGORIES,
  type BdLinkCategory,
  filterBdLinks,
} from '../data/bdLinks';
import { BdLinkImage } from './BdLinkImage';
import { BdUtilityTools } from './BdUtilityTools';

interface BdLinksDirectoryProps {
  compactHome?: boolean;
  onViewAll?: () => void;
}

const CATEGORY_BADGE_STYLE: Record<BdLinkCategory, string> = {
  Emergency: 'bg-rose-50 text-rose-700 border-rose-200',
  'Govt & NID': 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Education: 'bg-sky-50 text-sky-700 border-sky-200',
  Jobs: 'bg-violet-50 text-violet-700 border-violet-200',
  Transport: 'bg-amber-50 text-amber-800 border-amber-200',
  'Banking & Utility': 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200',
  'News & Health': 'bg-cyan-50 text-cyan-800 border-cyan-200',
  'Daily & Bangla Tools': 'bg-teal-50 text-teal-800 border-teal-200',
  'PDF Books & Study': 'bg-indigo-50 text-indigo-800 border-indigo-200',
};

export function BdLinksDirectory({
  compactHome = false,
  onViewAll,
}: BdLinksDirectoryProps) {
  const [selectedCategory, setSelectedCategory] = useState<'All' | BdLinkCategory>('All');
  const [query, setQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filteredLinks = useMemo(
    () => filterBdLinks(BD_ESSENTIAL_LINKS, selectedCategory, query),
    [selectedCategory, query],
  );

  const displayedLinks =
    compactHome && selectedCategory === 'All' && !query.trim()
      ? filteredLinks.slice(0, 12)
      : filteredLinks;

  const handleCopy = async (id: string, url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Clipboard may be restricted
    }
  };

  return (
    <section className="space-y-6" aria-labelledby="bd-links-heading">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2
            id="bd-links-heading"
            className="font-display text-xl sm:text-2xl font-black text-slate-900 flex items-center gap-2"
          >
            <Globe className="w-5 h-5 text-emerald-600 shrink-0" />
            বাংলাদেশের জরুরি লিংকসমূহ
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            এনআইডি, ই-পাসপোর্ট, সুরক্ষা, বোর্ড রেজাল্ট, পাঠ্যবই, রেলওয়ে, গ্যাস-বিদ্যুৎ বিল, বিকাশ/নগদ ও বাংলা টুলস ({BD_ESSENTIAL_LINKS.length}টি যাচাইকৃত পোর্টাল)।
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          <div className="relative flex-1 sm:flex-none min-w-0">
            <Search className="w-4 h-4 text-emerald-700 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="এনআইডি, পাসপোর্ট, রেজাল্ট বা ট্রেন খুঁজুন..."
              aria-label="বাংলাদেশের জরুরি লিংক খুঁজুন"
              className="pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 w-full sm:w-64"
            />
          </div>
          {compactHome && onViewAll && (
            <button
              type="button"
              onClick={onViewAll}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-xs font-bold text-emerald-800 whitespace-nowrap transition-colors shrink-0"
            >
              সব দেখুন ({BD_ESSENTIAL_LINKS.length})
            </button>
          )}
        </div>
      </div>

      {/* Emergency Helplines Quick Strip */}
      <div className="rounded-2xl border border-rose-200 bg-rose-50/60 p-3.5 sm:p-4">
        <div className="flex items-center gap-2 text-xs font-display font-bold tracking-wide text-rose-700 mb-2.5">
          <PhoneCall className="w-4 h-4" aria-hidden="true" />
          বাংলাদেশ ২৪/৭ জরুরি ও হেল্পলাইন নম্বর
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
          {BD_EMERGENCY_HOTLINES.map((item) => (
            <a
              key={item.code}
              href={`tel:${item.code}`}
              className="flex flex-col justify-between rounded-xl bg-white border border-rose-200/80 hover:border-rose-400 px-3 py-2 transition-colors"
            >
              <span className="font-mono text-base font-extrabold text-rose-700 tabular-nums">
                {item.code}
              </span>
              <span className="text-[11px] text-slate-600 leading-tight mt-0.5 line-clamp-2">
                {item.label}
              </span>
            </a>
          ))}
        </div>
      </div>

      {/* Essential Daily Bangla Utilities (Full View) */}
      {!compactHome && <BdUtilityTools />}

      {/* Category Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {BD_LINK_CATEGORIES.map((cat) => {
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 border transition-all ${
                active
                  ? 'bg-emerald-600 border-emerald-700 text-white shadow-sm'
                  : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-700 hover:text-slate-900'
              }`}
            >
              {BD_CATEGORY_LABELS_BN[cat]}
            </button>
          );
        })}
      </div>

      {/* Directory Grid */}
      {displayedLinks.length === 0 ? (
        <div className="gv-surface border border-slate-200 rounded-2xl p-10 text-center">
          <Search className="w-7 h-7 text-slate-400 mx-auto mb-2" />
          <div className="font-display font-bold text-slate-900">
            এই নামে কোনো জরুরি লিংক পাওয়া যায়নি
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {displayedLinks.map((link) => (
            <article
              key={link.id}
              className="group gv-surface border border-slate-200 hover:border-emerald-400 rounded-2xl overflow-hidden flex flex-col justify-between transition-all hover:-translate-y-0.5 shadow-sm hover:shadow-md"
            >
              <div>
                <BdLinkImage link={link} />

                <div className="p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[10px] font-bold tracking-wide shrink-0 ${CATEGORY_BADGE_STYLE[link.category]}`}
                    >
                      {BD_CATEGORY_LABELS_BN[link.category]}
                    </span>
                    <span className="text-[11px] font-mono text-slate-500 truncate">
                      {link.badge}
                    </span>
                  </div>

                  <h3 className="font-display text-sm font-bold text-slate-900 leading-snug">
                    {link.title}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                    {link.description}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 px-4 pb-4 pt-2 border-t border-slate-100">
                <a
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold whitespace-nowrap transition-colors"
                >
                  লিংক খুলুন
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>

                <button
                  type="button"
                  onClick={() => handleCopy(link.id, link.url)}
                  aria-label={`${link.title} এর লিংক কপি করুন`}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium whitespace-nowrap transition-colors"
                >
                  {copiedId === link.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      কপি হয়েছে
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      কপি
                    </>
                  )}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {compactHome &&
        selectedCategory === 'All' &&
        !query.trim() &&
        filteredLinks.length > displayedLinks.length &&
        onViewAll && (
          <div className="flex justify-center pt-1">
            <button
              type="button"
              onClick={onViewAll}
              className="px-5 py-2 rounded-xl bg-slate-100 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 text-xs font-bold text-slate-800 hover:text-emerald-800 transition-colors"
            >
              বাংলাদেশের সবগুলো ({filteredLinks.length}টি) লিংক ও বাংলা টুলস দেখুন
            </button>
          </div>
        )}
    </section>
  );
}
