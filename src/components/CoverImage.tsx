import { useState } from 'react';
import { BookOpen, FileBox, FileCode2, Gamepad2 } from 'lucide-react';
import type { CatalogItemType } from '../types';

interface CoverImageProps {
  src: string;
  alt: string;
  type: CatalogItemType;
  className?: string;
}

export function CoverImage({ src, alt, type, className = '' }: CoverImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    const isDoc = /manual|guide|doc|pdf|book/i.test(alt);
    const isNote = /note|cloud|sdk|code|utility/i.test(alt);

    const palette = isDoc
      ? 'from-indigo-950 via-slate-900 to-cyan-950 text-cyan-200'
      : isNote
        ? 'from-violet-950 via-slate-900 to-indigo-950 text-violet-200'
        : 'from-slate-900 via-indigo-950 to-violet-950 text-indigo-100';

    const Icon =
      type === 'game' ? Gamepad2 : isDoc ? BookOpen : isNote ? FileCode2 : FileBox;

    return (
      <div
        className={`relative flex flex-col items-center justify-center bg-gradient-to-br ${palette} p-6 select-none overflow-hidden ${className}`}
        role="img"
        aria-label={alt}
      >
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-[0.07] bg-[radial-gradient(#64748b_1px,transparent_1px)] [background-size:18px_18px]"
        />
        <div className="relative flex flex-col items-center text-center">
          <div className="w-12 h-12 rounded-xl border border-current/20 bg-white/10 backdrop-blur-xs flex items-center justify-center mb-3">
            <Icon className="w-6 h-6 stroke-[1.6]" aria-hidden="true" />
          </div>
          <span className="font-display text-sm sm:text-base font-bold tracking-tight line-clamp-2">
            {alt}
          </span>
        </div>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
      loading="lazy"
    />
  );
}
