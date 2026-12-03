import { useState } from 'react';
import { Disc3, Gamepad2, Smartphone } from 'lucide-react';
import type { Game, Platform } from '../types/launcher';

interface CoverArtworkProps {
  game: Game;
  platform?: Platform;
  coverBlobMap: Record<string, string>;
  className?: string;
}

export function CoverArtwork({
  game,
  platform,
  coverBlobMap,
  className = '',
}: CoverArtworkProps) {
  const [imgError, setImgError] = useState(false);

  const resolvedSrc =
    game.coverSource === 'local_blob' && game.coverBlobId
      ? coverBlobMap[game.coverBlobId]
      : game.coverUrl;

  const showImage =
    Boolean(resolvedSrc) &&
    game.coverSource !== 'generated_typographic' &&
    !imgError;

  const accent = platform?.accentHex || '#3B82F6';

  if (showImage) {
    return (
      <div className={`relative overflow-hidden bg-[#12161F] ${className}`}>
        <img
          src={resolvedSrc}
          alt={`${game.title} cover art`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden bg-[#151A24] p-4 ${className}`}
      style={{
        backgroundImage: `radial-gradient(circle at 85% 15%, ${accent}24 0%, transparent 55%), linear-gradient(165deg, #1A2130 0%, #10141D 100%)`,
      }}
    >
      <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
        <span className="font-mono text-[11px] font-medium tracking-wider text-slate-300">
          {platform?.shortName || 'ROM'}
        </span>
        {game.sourceType === 'native_android' ? (
          <Smartphone className="h-4 w-4 text-slate-400" aria-hidden="true" />
        ) : platform?.shortName === 'PS2' || platform?.shortName === 'NGC' ? (
          <Disc3 className="h-4 w-4 text-slate-400" aria-hidden="true" />
        ) : (
          <Gamepad2 className="h-4 w-4 text-slate-400" aria-hidden="true" />
        )}
      </div>

      <div className="my-auto py-3">
        <p className="font-display text-lg font-semibold leading-snug text-white text-balance line-clamp-4">
          {game.title}
        </p>
      </div>

      <div className="border-t border-white/10 pt-2.5 text-xs text-slate-400 truncate">
        {game.developer || platform?.manufacturer || 'Custom Entry'}
      </div>
    </div>
  );
}
