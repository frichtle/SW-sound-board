import { Loader2, Repeat, Volume2 } from 'lucide-react';
import { PHOSPHOR_HEX, type PhosphorColor, type SoundPadItem } from '../data/sounds';
import { PadArtwork } from './PadArtwork';

interface SoundPadProps {
  sound: SoundPadItem;
  isActive: boolean;
  isLoading: boolean;
  isLooping: boolean;
  isPressed: boolean;
  onTrigger: (sound: SoundPadItem) => void;
}

const ACCENT_STYLES: Record<
  PhosphorColor,
  {
    borderActive: string;
    bgActive: string;
    barColor: string;
    labelActive: string;
  }
> = {
  cyan: {
    borderActive: 'border-sky-400/85',
    bgActive: 'bg-sky-950/40',
    barColor: 'bg-sky-400',
    labelActive: 'text-sky-300',
  },
  emerald: {
    borderActive: 'border-emerald-400/85',
    bgActive: 'bg-emerald-950/40',
    barColor: 'bg-emerald-400',
    labelActive: 'text-emerald-300',
  },
  crimson: {
    borderActive: 'border-red-400/85',
    bgActive: 'bg-red-950/40',
    barColor: 'bg-red-400',
    labelActive: 'text-red-300',
  },
  amber: {
    borderActive: 'border-amber-400/85',
    bgActive: 'bg-amber-950/40',
    barColor: 'bg-amber-400',
    labelActive: 'text-amber-300',
  },
};

export function SoundPad({
  sound,
  isActive,
  isLoading,
  isLooping,
  isPressed,
  onTrigger,
}: SoundPadProps) {
  const styles = ACCENT_STYLES[sound.color];
  const glowHex = PHOSPHOR_HEX[sound.color];

  return (
    <button
      type="button"
      onClick={() => onTrigger(sound)}
      data-pressed={isPressed ? 'true' : 'false'}
      aria-pressed={isActive}
      aria-label={`Play ${sound.title}: ${sound.subtitle} (Shortcut key ${sound.hotkey})`}
      style={
        isActive
          ? {
              boxShadow: `0 0 24px -4px ${glowHex}77, inset 0 0 18px -6px ${glowHex}44, 0 2px 0 #07090D`,
            }
          : undefined
      }
      className={`console-pad group relative flex w-full flex-col overflow-hidden rounded-xl border text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A0D12] cursor-pointer select-none ${
        isActive
          ? `${styles.borderActive} ${styles.bgActive}`
          : 'border-[#253042] bg-[#141A24] hover:bg-[#18202D]'
      }`}
    >
      {/* Top Picture Viewport */}
      <div className="relative w-full">
        <PadArtwork sound={sound} isActive={isActive} />

        {/* Overlay Hotkey + Active State (measured dark backdrop for WCAG AA contrast) */}
        <div className="pointer-events-none absolute inset-x-2.5 top-2 flex items-center justify-between gap-2">
          <div className="min-h-[20px]">
            {isLoading ? (
              <span className="inline-flex items-center gap-1 rounded bg-black/75 px-2 py-0.5 font-sans text-[11px] font-semibold text-amber-300">
                <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                Loading
              </span>
            ) : isActive ? (
              <span
                className={`inline-flex items-center gap-1 rounded bg-black/80 px-2 py-0.5 font-sans text-[11px] font-semibold ${styles.labelActive}`}
              >
                {isLooping ? (
                  <>
                    <Repeat className="h-3 w-3" aria-hidden="true" />
                    Looping
                  </>
                ) : (
                  <>
                    <Volume2 className="h-3 w-3" aria-hidden="true" />
                    Playing
                  </>
                )}
              </span>
            ) : null}
          </div>

          <span
            className="rounded bg-black/70 px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-[#E5E2D7]"
            title={`Keyboard shortcut: ${sound.hotkey}`}
          >
            {sound.hotkey}
          </span>
        </div>
      </div>

      {/* Bottom Title & Subtitle Deck */}
      <div className="flex flex-1 flex-col justify-center gap-0.5 px-3.5 py-3">
        <h3 className="font-[var(--font-display)] text-base font-bold leading-tight tracking-wide text-[#F3F0E7] sm:text-[17px] truncate">
          {sound.title}
        </h3>
        <p className="text-xs leading-snug text-[#9AA6BA] truncate">
          {sound.subtitle}
        </p>
      </div>

      {/* Bottom Illuminated Phosphor Strip */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 bottom-0 h-1 transition-opacity duration-150 ${
          styles.barColor
        } ${isActive ? 'opacity-100' : 'opacity-25 group-hover:opacity-55'}`}
      />
    </button>
  );
}
