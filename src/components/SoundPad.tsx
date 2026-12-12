import { Loader2, Repeat, Trash2, Volume2 } from 'lucide-react';
import { PHOSPHOR_HEX, type PhosphorColor, type SoundPadItem } from '../data/sounds';
import { PadIcon } from './PadIcon';

interface SoundPadProps {
  sound: SoundPadItem;
  isActive: boolean;
  isLoading: boolean;
  isLooping: boolean;
  isPressed: boolean;
  onTrigger: (sound: SoundPadItem) => void;
  onRemove?: (id: string) => void;
}

const ACCENT_STYLES: Record<
  PhosphorColor,
  {
    iconIdle: string;
    iconActive: string;
    borderActive: string;
    bgActive: string;
    barColor: string;
    labelActive: string;
  }
> = {
  cyan: {
    iconIdle: 'text-sky-400/90 group-hover:text-sky-300',
    iconActive: 'text-sky-300',
    borderActive: 'border-sky-400/80',
    bgActive: 'bg-sky-950/45',
    barColor: 'bg-sky-400',
    labelActive: 'text-sky-300',
  },
  emerald: {
    iconIdle: 'text-emerald-400/90 group-hover:text-emerald-300',
    iconActive: 'text-emerald-300',
    borderActive: 'border-emerald-400/80',
    bgActive: 'bg-emerald-950/45',
    barColor: 'bg-emerald-400',
    labelActive: 'text-emerald-300',
  },
  crimson: {
    iconIdle: 'text-red-400/90 group-hover:text-red-300',
    iconActive: 'text-red-300',
    borderActive: 'border-red-400/80',
    bgActive: 'bg-red-950/45',
    barColor: 'bg-red-400',
    labelActive: 'text-red-300',
  },
  amber: {
    iconIdle: 'text-amber-400/90 group-hover:text-amber-300',
    iconActive: 'text-amber-300',
    borderActive: 'border-amber-400/80',
    bgActive: 'bg-amber-950/45',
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
  onRemove,
}: SoundPadProps) {
  const styles = ACCENT_STYLES[sound.color];
  const glowHex = PHOSPHOR_HEX[sound.color];

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => onTrigger(sound)}
        data-pressed={isPressed ? 'true' : 'false'}
        aria-pressed={isActive}
        aria-label={`Play ${sound.title}: ${sound.subtitle}${
          sound.hotkey ? ` (Shortcut key ${sound.hotkey})` : ''
        }`}
        style={
          isActive
            ? {
                boxShadow: `0 0 22px -4px ${glowHex}66, inset 0 0 18px -6px ${glowHex}44, 0 2px 0 #07090D`,
              }
            : undefined
        }
        className={`console-pad group relative flex min-h-[144px] w-full flex-col justify-between overflow-hidden rounded-xl border p-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A0D12] cursor-pointer select-none ${
          isActive
            ? `${styles.borderActive} ${styles.bgActive}`
            : 'border-[#253042] bg-[#141A24] hover:bg-[#18202D]'
        }`}
      >
        {/* Top Row: Crisp Retro Schematic Icon + Status / Hotkey */}
        <div className="flex w-full items-start justify-between gap-2">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border transition-colors ${
              isActive
                ? `${styles.borderActive} bg-[#0A0E15]/80 ${styles.iconActive}`
                : `border-[#263144] bg-[#0D1119] ${styles.iconIdle}`
            }`}
          >
            <PadIcon id={sound.icon} className="h-7 w-7" />
          </div>

          <div className={`flex items-center gap-2 text-xs font-mono tabular-nums text-[#8F9BB0] ${sound.isCustom ? 'pr-7' : ''}`}>
            {isLoading ? (
              <span className="inline-flex items-center gap-1 font-sans text-xs font-medium text-amber-300">
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                Loading
              </span>
            ) : isActive ? (
              <span className={`inline-flex items-center gap-1 font-sans text-xs font-semibold ${styles.labelActive}`}>
                {isLooping ? (
                  <>
                    <Repeat className="h-3.5 w-3.5" aria-hidden="true" />
                    Looping
                  </>
                ) : (
                  <>
                    <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Playing
                  </>
                )}
              </span>
            ) : null}
            {sound.hotkey && (
              <span
                className="text-xs font-mono text-[#7C889E]"
                title={`Keyboard shortcut: ${sound.hotkey}`}
              >
                [{sound.hotkey}]
              </span>
            )}
          </div>
        </div>

        {/* Bottom Row: Big Kid-Friendly Title & Short Subtitle */}
        <div className="mt-4 space-y-1">
          <h3 className="font-[var(--font-display)] text-lg font-bold leading-tight tracking-wide text-[#F3F0E7] sm:text-[19px] line-clamp-2">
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
          } ${isActive ? 'opacity-100' : 'opacity-20 group-hover:opacity-45'}`}
        />
      </button>

      {/* Clean Remove Button strictly for user-imported custom pads */}
      {sound.isCustom && onRemove && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRemove(sound.id);
          }}
          aria-label={`Remove ${sound.title}`}
          title="Remove imported sound"
          className="absolute top-3 right-3 z-10 flex h-7 w-7 items-center justify-center rounded-md border border-[#2A3548] bg-[#0D121B]/90 text-[#8F9BB0] hover:border-red-500/70 hover:text-red-400 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
