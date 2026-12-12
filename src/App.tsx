import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  Play,
  Repeat,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { soundEngine } from './audio/soundEngine';
import { MyInstantsModal } from './components/MyInstantsModal';
import { Oscilloscope } from './components/Oscilloscope';
import { SoundPad } from './components/SoundPad';
import {
  CATEGORY_LABELS,
  SOUND_PADS,
  type PhosphorColor,
  type SoundCategory,
  type SoundPadItem,
} from './data/sounds';

type FilterTab = 'all' | SoundCategory;
type PlayMode = 'mix' | 'single';

const FILTER_TABS: FilterTab[] = ['all', 'weapons', 'starships', 'droids', 'characters'];

const BATTLE_SEQUENCE: Array<{ delayMs: number; padId: string }> = [
  { delayMs: 0, padId: 'tie-fighter' },
  { delayMs: 420, padId: 'blaster-pew' },
  { delayMs: 680, padId: 'blaster-pew' },
  { delayMs: 1100, padId: 'xwing-flyby' },
  { delayMs: 1750, padId: 'r2d2-scream' },
  { delayMs: 2550, padId: 'saber-ignite' },
  { delayMs: 3150, padId: 'chewbacca-roar' },
];

const VOLUME_STORAGE_KEY = 'galactic_soundboard_volume';
const CUSTOM_PADS_STORAGE_KEY = 'galactic_soundboard_custom_pads';

function loadSavedCustomPads(): SoundPadItem[] {
  try {
    const raw = window.localStorage.getItem(CUSTOM_PADS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SoundPadItem =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as SoundPadItem).id === 'string' &&
        typeof (item as SoundPadItem).title === 'string' &&
        typeof (item as SoundPadItem).mediaPath === 'string' &&
        /^\/media\/sounds\/[A-Za-z0-9._-]+\.(mp3|wav|ogg)$/i.test(
          (item as SoundPadItem).mediaPath,
        ),
    );
  } catch {
    return [];
  }
}

export default function App() {
  const [activeCategory, setActiveCategory] = useState<FilterTab>('all');
  const [playMode, setPlayMode] = useState<PlayMode>('mix');
  const [loopEnabled, setLoopEnabled] = useState(false);
  const [volume, setVolume] = useState<number>(() => {
    try {
      const saved = window.localStorage.getItem(VOLUME_STORAGE_KEY);
      if (saved !== null) {
        const parsed = Number(saved);
        if (!Number.isNaN(parsed) && parsed >= 0 && parsed <= 1) return parsed;
      }
    } catch {
      // Ignore storage errors
    }
    return 0.85;
  });
  const [isMuted, setIsMuted] = useState(false);
  const [customPads, setCustomPads] = useState<SoundPadItem[]>(loadSavedCustomPads);
  const [isImporterOpen, setIsImporterOpen] = useState(false);

  const [activeCounts, setActiveCounts] = useState<Record<string, number>>({});
  const [loadingIds, setLoadingIds] = useState<Record<string, boolean>>({});
  const [loopingIds, setLoopingIds] = useState<Record<string, boolean>>({});
  const [pressedId, setPressedId] = useState<string | null>(null);
  const [lastPlayed, setLastPlayed] = useState<SoundPadItem | null>(null);
  const [isBattleRunning, setIsBattleRunning] = useState(false);

  const battleTimersRef = useRef<number[]>([]);
  const pressTimerRef = useRef<number | null>(null);

  const allPads = useMemo(() => [...SOUND_PADS, ...customPads], [customPads]);
  const existingPaths = useMemo(
    () => new Set(allPads.map((p) => p.mediaPath)),
    [allPads],
  );

  useEffect(() => {
    soundEngine.setVolume(volume);
    try {
      window.localStorage.setItem(VOLUME_STORAGE_KEY, String(volume));
    } catch {
      // Ignore storage errors
    }
  }, [volume]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CUSTOM_PADS_STORAGE_KEY, JSON.stringify(customPads));
    } catch {
      // Ignore storage errors
    }
  }, [customPads]);

  useEffect(() => {
    soundEngine.setMuted(isMuted);
  }, [isMuted]);

  const clearBattleTimers = useCallback(() => {
    for (const id of battleTimersRef.current) {
      window.clearTimeout(id);
    }
    battleTimersRef.current = [];
    setIsBattleRunning(false);
  }, []);

  const stopAllSounds = useCallback(() => {
    clearBattleTimers();
    soundEngine.stopAll();
    setActiveCounts({});
    setLoopingIds({});
    setLoadingIds({});
  }, [clearBattleTimers]);

  const stopSinglePad = useCallback((padId: string) => {
    soundEngine.stopSound(padId);
    setLoopingIds((prev) => {
      const next = { ...prev };
      delete next[padId];
      return next;
    });
    setActiveCounts((prev) => {
      const next = { ...prev };
      delete next[padId];
      return next;
    });
  }, []);

  const playPadOnce = useCallback(
    (sound: SoundPadItem, options?: { forceSingle?: boolean; loop?: boolean }) => {
      const useSingle = options?.forceSingle ?? playMode === 'single';
      const shouldLoop = Boolean(options?.loop);

      if (useSingle) {
        setActiveCounts({});
        setLoopingIds({});
      }

      setLastPlayed(sound);
      if (!soundEngine.isBufferCached(sound.mediaPath)) {
        setLoadingIds((prev) => ({ ...prev, [sound.id]: true }));
      }

      if (shouldLoop) {
        setLoopingIds((prev) => ({
          ...(useSingle ? {} : prev),
          [sound.id]: true,
        }));
      }

      void soundEngine
        .playPad(sound.id, sound.mediaPath, {
          singleMode: useSingle,
          loop: shouldLoop,
          fallbackSynthId: sound.fallbackSynthId,
          onStarted: () => {
            setLoadingIds((prev) => {
              const next = { ...prev };
              delete next[sound.id];
              return next;
            });
            setActiveCounts((prev) => ({
              ...(useSingle ? {} : prev),
              [sound.id]: ((useSingle ? 0 : prev[sound.id]) ?? 0) + 1,
            }));
          },
          onEnd: () => {
            setActiveCounts((prev) => {
              const current = prev[sound.id] ?? 0;
              if (current <= 1) {
                const next = { ...prev };
                delete next[sound.id];
                return next;
              }
              return { ...prev, [sound.id]: current - 1 };
            });
          },
        })
        .catch(() => {
          setLoadingIds((prev) => {
            const next = { ...prev };
            delete next[sound.id];
            return next;
          });
          setLoopingIds((prev) => {
            const next = { ...prev };
            delete next[sound.id];
            return next;
          });
        });
    },
    [playMode],
  );

  const triggerSound = useCallback(
    (sound: SoundPadItem) => {
      setPressedId(sound.id);
      if (pressTimerRef.current !== null) {
        window.clearTimeout(pressTimerRef.current);
      }
      pressTimerRef.current = window.setTimeout(() => setPressedId(null), 130);

      // If this pad is already looping, clicking it again toggles it off cleanly
      if (loopingIds[sound.id]) {
        stopSinglePad(sound.id);
        return;
      }

      playPadOnce(sound, { loop: loopEnabled });
    },
    [loopEnabled, loopingIds, playPadOnce, stopSinglePad],
  );

  const handleImportPad = useCallback((newPad: SoundPadItem) => {
    setCustomPads((prev) => [...prev, newPad]);
  }, []);

  const handleRemovePad = useCallback(
    (padId: string) => {
      stopSinglePad(padId);
      setCustomPads((prev) => prev.filter((p) => p.id !== padId));
    },
    [stopSinglePad],
  );

  const runBattleMix = useCallback(() => {
    if (isBattleRunning) {
      stopAllSounds();
      return;
    }

    stopAllSounds();
    setIsBattleRunning(true);

    const padMap = new Map(allPads.map((p) => [p.id, p]));
    let maxEnd = 0;

    for (const step of BATTLE_SEQUENCE) {
      const pad = padMap.get(step.padId);
      if (!pad) continue;
      maxEnd = Math.max(maxEnd, step.delayMs + pad.durationMs);
      const timerId = window.setTimeout(() => {
        playPadOnce(pad, { forceSingle: false, loop: false });
      }, step.delayMs);
      battleTimersRef.current.push(timerId);
    }

    const doneTimer = window.setTimeout(() => {
      setIsBattleRunning(false);
      battleTimersRef.current = [];
    }, maxEnd + 150);
    battleTimersRef.current.push(doneTimer);
  }, [allPads, isBattleRunning, playPadOnce, stopAllSounds]);

  // Global keyboard shortcuts (1-8, Q-R, A-F, Space/Escape to stop)
  useEffect(() => {
    if (isImporterOpen) return;

    const hotkeyMap = new Map<string, SoundPadItem>();
    for (const pad of allPads) {
      if (pad.hotkey) {
        hotkeyMap.set(pad.hotkey.toUpperCase(), pad);
      }
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }

      if (e.code === 'Space' || e.key === 'Escape') {
        e.preventDefault();
        stopAllSounds();
        return;
      }

      const match = hotkeyMap.get(e.key.toUpperCase());
      if (match) {
        e.preventDefault();
        triggerSound(match);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [allPads, isImporterOpen, stopAllSounds, triggerSound]);

  useEffect(() => {
    return () => {
      stopAllSounds();
    };
  }, [stopAllSounds]);

  const filteredPads = useMemo(() => {
    if (activeCategory === 'all') return allPads;
    return allPads.filter((pad) => pad.category === activeCategory);
  }, [activeCategory, allPads]);

  const activeSoundCount = Object.keys(activeCounts).length;
  const isAnyPlaying = activeSoundCount > 0;
  const scopeColor: PhosphorColor = lastPlayed?.color ?? 'amber';

  return (
    <div className="min-h-screen bg-[#0A0D12] text-[#ECE9DF] flex flex-col">
      {/* Top Bar: Strict 3-zone single-row layout */}
      <header className="sticky top-0 z-20 border-b border-[#222B3B] bg-[#0B0F16]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveCategory('all');
            }}
            className="font-[var(--font-display)] text-xl font-bold tracking-wide text-[#F3F0E7] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded"
          >
            Galactic Soundboard
          </a>

          {/* Zone 2: Clean Single-Line Category Navigation */}
          <nav
            aria-label="Sound categories"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            {FILTER_TABS.map((tab) => {
              const selected = activeCategory === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveCategory(tab)}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded ${
                    selected
                      ? 'text-amber-400'
                      : 'text-[#9BA6BA] hover:text-[#ECE9DF]'
                  }`}
                >
                  {CATEGORY_LABELS[tab]}
                  {selected && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-[15px] h-0.5 bg-amber-400"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action (Stop All) */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={stopAllSounds}
              className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-xs font-semibold tracking-wide transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 ${
                isAnyPlaying
                  ? 'border-red-500/80 bg-red-600 text-white hover:bg-red-500'
                  : 'border-[#2D384B] bg-[#161D29] text-[#CBD5E1] hover:border-red-500/50 hover:text-white'
              }`}
            >
              <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              Stop All
            </button>
          </div>
        </div>
      </header>

      <main
        id="top"
        className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8"
      >
        {/* Mobile Category Filter Bar */}
        <div className="flex md:hidden items-center gap-1.5 overflow-x-auto pb-1">
          {FILTER_TABS.map((tab) => {
            const selected = activeCategory === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveCategory(tab)}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  selected
                    ? 'bg-amber-500 text-[#0A0D12]'
                    : 'bg-[#141A24] text-[#9BA6BA] border border-[#242F42]'
                }`}
              >
                {CATEGORY_LABELS[tab]}
              </button>
            );
          })}
        </div>

        {/* Focal Anchor: Retro CRT Oscilloscope & Master Control Console */}
        <section
          aria-label="Audio monitor and console controls"
          className="rounded-2xl border border-[#253042] bg-[#111620] p-4 sm:p-6"
        >
          <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
            {/* Left: Live CRT Waveform Oscilloscope & Active Sound Readout */}
            <div className="lg:col-span-7 flex flex-col gap-3">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <h1 className="font-[var(--font-display)] text-2xl font-bold tracking-wide text-[#F3F0E7] sm:text-3xl text-balance">
                  {lastPlayed ? lastPlayed.title : 'Starship Audio Deck'}
                </h1>
                <div className="flex items-center gap-2 text-xs text-[#94A3B8]">
                  <span>
                    {isAnyPlaying
                      ? `${activeSoundCount} ${activeSoundCount === 1 ? 'sound' : 'sounds'} active`
                      : 'Ready to play'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {lastPlayed ? lastPlayed.subtitle : 'Classic clips powered by MyInstants'}
                  </span>
                </div>
              </div>

              <Oscilloscope accentColor={scopeColor} isPlaying={isAnyPlaying} />
            </div>

            {/* Right: Master Volume, Mix/Single Toggle, Loop Toggle, Space Battle, Import */}
            <div className="lg:col-span-5 flex flex-col gap-4 border-t border-[#222C3D] pt-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
              {/* Volume Row */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs font-medium text-[#9BA6BA]">
                  <label htmlFor="master-volume">Master Volume</label>
                  <span className="font-mono tabular-nums text-[#ECE9DF]">
                    {isMuted ? 'Muted' : `${Math.round(volume * 100)}%`}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setIsMuted((prev) => !prev)}
                    aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
                    aria-pressed={isMuted}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#263144] bg-[#161D29] text-[#ECE9DF] hover:border-amber-400/60 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                  >
                    {isMuted || volume === 0 ? (
                      <VolumeX className="h-4 w-4 text-red-400" aria-hidden="true" />
                    ) : (
                      <Volume2 className="h-4 w-4 text-amber-400" aria-hidden="true" />
                    )}
                  </button>
                  <input
                    id="master-volume"
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={isMuted ? 0 : volume}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (isMuted && val > 0) setIsMuted(false);
                      setVolume(val);
                    }}
                    className="console-fader w-full cursor-pointer"
                  />
                </div>
              </div>

              {/* Controls Row */}
              <div className="flex flex-wrap items-center gap-2">
                {/* Mix vs Single Mode */}
                <div
                  role="group"
                  aria-label="Sound playback mode"
                  className="inline-flex rounded-lg border border-[#253042] bg-[#0B0F16] p-1"
                >
                  <button
                    type="button"
                    onClick={() => setPlayMode('mix')}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      playMode === 'mix'
                        ? 'bg-[#202A3A] text-[#F3F0E7]'
                        : 'text-[#8E9AB0] hover:text-[#ECE9DF]'
                    }`}
                  >
                    Mix Sounds
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlayMode('single')}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      playMode === 'single'
                        ? 'bg-[#202A3A] text-[#F3F0E7]'
                        : 'text-[#8E9AB0] hover:text-[#ECE9DF]'
                    }`}
                  >
                    One at a Time
                  </button>
                </div>

                {/* Loop Mode Toggle */}
                <button
                  type="button"
                  onClick={() => {
                    if (loopEnabled) {
                      for (const padId of Object.keys(loopingIds)) {
                        stopSinglePad(padId);
                      }
                    }
                    setLoopEnabled((prev) => !prev);
                  }}
                  aria-pressed={loopEnabled}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                    loopEnabled
                      ? 'border-amber-400/80 bg-amber-500/20 text-amber-300'
                      : 'border-[#253042] bg-[#161D29] text-[#CBD5E1] hover:border-[#3A4860]'
                  }`}
                >
                  <Repeat className="h-3.5 w-3.5" aria-hidden="true" />
                  {loopEnabled ? 'Loop On' : 'Loop Off'}
                </button>

                {/* Space Battle Preset */}
                <button
                  type="button"
                  onClick={runBattleMix}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                    isBattleRunning
                      ? 'border-sky-400/80 bg-sky-500/20 text-sky-300'
                      : 'border-amber-500/70 bg-amber-500 text-[#0A0D12] hover:bg-amber-400'
                  }`}
                >
                  <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  {isBattleRunning ? 'Stop Battle' : 'Space Battle'}
                </button>

                {/* Import more clips from MyInstants */}
                <button
                  type="button"
                  onClick={() => setIsImporterOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A364B] bg-[#161E2C] px-3 py-2 text-xs font-semibold text-[#E5E2D7] hover:border-sky-400/70 hover:text-sky-300 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Import Sounds
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Tactile Backlit Soundboard Grid */}
        <section aria-label="Sound effect pads" className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-[var(--font-display)] text-lg font-bold tracking-wide text-[#E5E2D7]">
              {CATEGORY_LABELS[activeCategory]}
            </h2>
            <p className="text-xs text-[#8F9BB0]">
              {filteredPads.length} {filteredPads.length === 1 ? 'pad' : 'pads'}
              <span className="mx-2" aria-hidden="true">·</span>
              Press Space to silence all
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {filteredPads.map((sound) => (
              <SoundPad
                key={sound.id}
                sound={sound}
                isActive={(activeCounts[sound.id] ?? 0) > 0 || Boolean(loopingIds[sound.id])}
                isLoading={Boolean(loadingIds[sound.id])}
                isLooping={Boolean(loopingIds[sound.id])}
                isPressed={pressedId === sound.id}
                onTrigger={triggerSound}
                onRemove={sound.isCustom ? handleRemovePad : undefined}
              />
            ))}
          </div>
        </section>
      </main>

      {/* Quiet Hardware Footer */}
      <footer className="mt-8 border-t border-[#1C2432] py-5">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 text-xs text-[#7C889E] sm:px-6">
          <span>Galactic Soundboard — Retro Sci-Fi Audio Deck</span>
          <span className="font-mono">Keys 1–8 · Q–U · A–H · Z–N · Space to Stop</span>
        </div>
      </footer>

      <MyInstantsModal
        isOpen={isImporterOpen}
        onClose={() => setIsImporterOpen(false)}
        existingPaths={existingPaths}
        onImport={handleImportPad}
      />
    </div>
  );
}
