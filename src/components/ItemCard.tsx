import { Bookmark, Check, ChevronsRight, Info, Star } from 'lucide-react';
import { type CatalogItem, getCategoryLabelBn } from '../types';
import { formatCompactNumber, getAverageRating } from '../lib/algorithms';
import { CoverImage } from './CoverImage';

export type NeonAccent = 'violet' | 'cyan' | 'amber' | 'magenta';

interface ItemCardProps {
  item: CatalogItem;
  isBookmarked: boolean;
  justDownloaded: boolean;
  matchReason?: string;
  compact?: boolean;
  accent?: NeonAccent;
  onOpenDetail: (item: CatalogItem) => void;
  onDownload: (item: CatalogItem) => void;
  onToggleBookmark: (itemId: string) => void;
}

const NEON_THEMES: Record<
  NeonAccent,
  {
    frameClass: string;
    borderGradient: string;
    scrimGradient: string;
    btnGradient: string;
    btnBorder: string;
    btnText: string;
    chipText: string;
  }
> = {
  violet: {
    frameClass: 'gv-neon-frame-violet',
    borderGradient: 'from-cyan-300 via-violet-500 to-fuchsia-500',
    scrimGradient: 'from-[#120731]/95 via-[#1c0b49]/58 to-transparent',
    btnGradient: 'from-fuchsia-500 via-violet-600 to-indigo-600',
    btnBorder: 'border-fuchsia-200/75',
    btnText: 'text-white',
    chipText: 'text-violet-200',
  },
  cyan: {
    frameClass: 'gv-neon-frame-cyan',
    borderGradient: 'from-cyan-200 via-sky-400 to-blue-600',
    scrimGradient: 'from-[#061533]/95 via-[#0a2350]/58 to-transparent',
    btnGradient: 'from-cyan-400 via-sky-500 to-blue-600',
    btnBorder: 'border-cyan-100/80',
    btnText: 'text-white',
    chipText: 'text-cyan-200',
  },
  amber: {
    frameClass: 'gv-neon-frame-amber',
    borderGradient: 'from-yellow-200 via-amber-400 to-orange-600',
    scrimGradient: 'from-[#210d04]/95 via-[#381808]/58 to-transparent',
    btnGradient: 'from-amber-400 via-orange-500 to-amber-600',
    btnBorder: 'border-yellow-100/85',
    btnText: 'text-white',
    chipText: 'text-amber-200',
  },
  magenta: {
    frameClass: 'gv-neon-frame-magenta',
    borderGradient: 'from-pink-200 via-fuchsia-500 to-purple-700',
    scrimGradient: 'from-[#1f0633]/95 via-[#320c4e]/58 to-transparent',
    btnGradient: 'from-pink-500 via-fuchsia-600 to-purple-600',
    btnBorder: 'border-pink-100/80',
    btnText: 'text-white',
    chipText: 'text-pink-200',
  },
};

function pickAccent(item: CatalogItem, explicit?: NeonAccent): NeonAccent {
  if (explicit) return explicit;
  const cat = item.category.toLowerCase();
  if (/fighting|action/.test(cat)) return 'amber';
  if (/racing|adventure|android/.test(cat) || /android/i.test(item.platform)) return 'cyan';
  if (/mod|tool|software/.test(cat) || item.type === 'file') return 'magenta';
  return 'violet';
}

export function ItemCard({
  item,
  isBookmarked,
  justDownloaded,
  matchReason,
  compact = false,
  accent,
  onOpenDetail,
  onDownload,
  onToggleBookmark,
}: ItemCardProps) {
  const avgRating = getAverageRating(item.ratingSum, item.ratingCount);
  const theme = NEON_THEMES[pickAccent(item, accent)];

  if (compact) {
    return (
      <article className={`group relative h-[188px] sm:h-[200px] transition-transform duration-200 hover:-translate-y-1 ${theme.frameClass}`}>
        {/* Outer glowing neon beveled border */}
        <div
          className={`gv-chamfer h-full w-full p-[2px] bg-gradient-to-br ${theme.borderGradient}`}
        >
          <div className="gv-chamfer gv-card-sheen relative h-full w-full overflow-hidden bg-[#120731]">
            <button
              type="button"
              onClick={() => onOpenDetail(item)}
              aria-label={`${item.title} এর বিস্তারিত দেখুন`}
              className="absolute inset-0 w-full h-full focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-cyan-300"
            >
              <CoverImage
                src={item.coverImageUrl}
                alt={item.title}
                type={item.type}
                className="w-full h-full transition-transform duration-300 group-hover:scale-110"
              />
            </button>

            {/* Smooth dark overlay matching the reference cards */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 bg-gradient-to-t ${theme.scrimGradient}`}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 inset-x-0 h-px bg-white/60"
            />

            {/* Top HUD row: compact rating + bookmark */}
            <div className="relative z-10 flex items-center justify-between gap-2 px-3 pt-2.5">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#0b0520]/70 backdrop-blur-sm border border-white/15 text-[10px] font-mono tabular-nums text-amber-300">
                <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                {avgRating > 0 ? avgRating.toFixed(1) : 'নতুন'}
                <span className="text-white/40">·</span>
                <span className="text-white/85">{item.fileSize}</span>
              </span>

              <button
                type="button"
                onClick={() => onToggleBookmark(item.id)}
                aria-label={
                  isBookmarked
                    ? `${item.title} লাইব্রেরি থেকে সরান`
                    : `${item.title} লাইব্রেরিতে সেভ করুন`
                }
                aria-pressed={isBookmarked}
                className={`p-1.5 rounded-md bg-[#0b0520]/70 backdrop-blur-sm border border-white/15 transition-colors ${
                  isBookmarked ? 'text-cyan-300 border-cyan-300/60' : 'text-white/75 hover:text-white'
                }`}
              >
                <Bookmark className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-current' : ''}`} />
              </button>
            </div>

            {/* Bottom info & glossy neon double-chevron button matching Story Mode/Arena/Events */}
            <div className="absolute inset-x-0 bottom-0 z-10 p-3.5 flex flex-col justify-end gap-2 pointer-events-none">
              <div className="min-w-0">
                <button
                  type="button"
                  onClick={() => onOpenDetail(item)}
                  className="pointer-events-auto text-left block max-w-full"
                >
                  <h3 className="pr-1.5 font-display italic text-base font-extrabold tracking-tight text-white leading-tight line-clamp-1 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] group-hover:text-cyan-200 transition-colors">
                    {item.title}
                  </h3>
                </button>
                <p className={`text-[11px] font-medium ${theme.chipText} line-clamp-1 drop-shadow`}>
                  {getCategoryLabelBn(item.category)} · v{item.version}
                </p>
              </div>

              <div className="flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => onDownload(item)}
                  className={`pointer-events-auto gv-pill-gloss inline-flex items-center gap-1 px-3.5 py-1 rounded-lg border text-xs font-extrabold tracking-wide whitespace-nowrap transition-transform hover:scale-105 active:scale-95 ${
                    justDownloaded
                      ? 'bg-emerald-500 border-emerald-200 text-white'
                      : `bg-gradient-to-r ${theme.btnGradient} ${theme.btnBorder} ${theme.btnText}`
                  }`}
                >
                  {justDownloaded ? (
                    <>
                      <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      শুরু হয়েছে
                    </>
                  ) : (
                    <>
                      <span>নিন</span>
                      <ChevronsRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className={`group relative h-[250px] sm:h-[268px] transition-transform duration-200 hover:-translate-y-1 ${theme.frameClass}`}>
      {/* Outer glowing chamfered neon frame */}
      <div
        className={`gv-chamfer h-full w-full p-[2px] bg-gradient-to-br ${theme.borderGradient}`}
      >
        <div className="gv-chamfer gv-card-sheen relative h-full w-full overflow-hidden bg-[#120731]">
          <button
            type="button"
            onClick={() => onOpenDetail(item)}
            aria-label={`${item.title} এর বিস্তারিত দেখুন`}
            className="absolute inset-0 w-full h-full focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-cyan-300"
          >
            <CoverImage
              src={item.coverImageUrl}
              alt={item.title}
              type={item.type}
              className="w-full h-full transition-transform duration-300 group-hover:scale-108"
            />
          </button>

          {/* Diagonal dark scrim so foreground title & neon button stay razor-sharp */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 bg-gradient-to-t ${theme.scrimGradient}`}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 inset-x-0 h-px bg-white/65"
          />

          {/* Top HUD bar */}
          <div className="relative z-10 flex items-center justify-between gap-2 px-4 pt-3">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#0b0520]/75 backdrop-blur-sm border border-white/15 text-[11px] font-mono tabular-nums text-white/90">
              <span
                className={
                  item.fileFormat === 'FREE' || item.fileFormat === 'GITHUB'
                    ? 'text-emerald-300 font-bold'
                    : theme.chipText
                }
              >
                {item.fileFormat}
              </span>
              <span className="text-white/35">·</span>
              <span>{item.fileSize}</span>
              {avgRating > 0 && (
                <>
                  <span className="text-white/35">·</span>
                  <span className="inline-flex items-center gap-0.5 text-amber-300">
                    <Star className="w-3 h-3 fill-amber-400 text-amber-400" aria-hidden="true" />
                    {avgRating.toFixed(1)}
                  </span>
                </>
              )}
            </span>

            <button
              type="button"
              onClick={() => onToggleBookmark(item.id)}
              aria-label={
                isBookmarked
                  ? `${item.title} লাইব্রেরি থেকে সরান`
                  : `${item.title} লাইব্রেরিতে সেভ করুন`
              }
              aria-pressed={isBookmarked}
              className={`p-1.5 rounded-md bg-[#0b0520]/75 backdrop-blur-sm border border-white/15 transition-colors ${
                isBookmarked ? 'text-cyan-300 border-cyan-300/60' : 'text-white/80 hover:text-white'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
            </button>
          </div>

          {/* Bottom-aligned italic sci-fi title, subtitle & glowing action button */}
          <div className="absolute inset-x-0 bottom-0 z-10 p-3.5 sm:p-5 flex flex-col justify-end gap-2 sm:gap-2.5 pointer-events-none">
            <div className="min-w-0">
              {matchReason && (
                <p className="text-[11px] text-cyan-300 font-semibold mb-0.5 drop-shadow">
                  স্মার্ট ম্যাচ: {matchReason}
                </p>
              )}
              <button
                type="button"
                onClick={() => onOpenDetail(item)}
                className="pointer-events-auto text-left block max-w-full"
              >
                <h3 className="pr-1.5 font-display italic text-lg sm:text-xl font-extrabold tracking-tight text-white leading-tight line-clamp-1 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] group-hover:text-cyan-200 transition-colors">
                  {item.title}
                </h3>
              </button>
              <p className="mt-1 text-xs text-white/85 line-clamp-1 drop-shadow">
                {item.description}
              </p>
            </div>

            <div className="flex items-center justify-between gap-2 pt-0.5">
              <div className="text-[10.5px] sm:text-[11px] font-mono text-white/80 tabular-nums whitespace-nowrap truncate drop-shadow">
                v{item.version}
                <span className="mx-1 text-white/40">·</span>
                {formatCompactNumber(item.downloads)}
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 pointer-events-auto shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenDetail(item)}
                  aria-label={`${item.title} এর বিস্তারিত`}
                  className="p-1.5 rounded-lg bg-[#0b0520]/75 hover:bg-[#190b44] border border-white/25 text-white/90 hover:text-white transition-colors"
                >
                  <Info className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onDownload(item)}
                  className={`gv-pill-gloss inline-flex items-center gap-1 px-3 sm:px-4 py-1.5 rounded-lg border text-xs sm:text-sm font-extrabold tracking-wide whitespace-nowrap transition-transform hover:scale-105 active:scale-95 ${
                    justDownloaded
                      ? 'bg-emerald-500 border-emerald-200 text-white'
                      : `bg-gradient-to-r ${theme.btnGradient} ${theme.btnBorder} ${theme.btnText}`
                  }`}
                >
                  {justDownloaded ? (
                    <>
                      <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                      শুরু হয়েছে
                    </>
                  ) : (
                    <>
                      <span>ডাউনলোড</span>
                      <ChevronsRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
