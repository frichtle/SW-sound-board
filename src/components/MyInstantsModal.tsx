import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Check, Loader2, Play, Plus, Search, Square, X } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import type { PhosphorColor, SoundCategory, SoundPadItem } from '../data/sounds';

interface SearchResultItem {
  title: string;
  mediaPath: string;
}

interface MyInstantsModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingPaths: Set<string>;
  onImport: (pad: SoundPadItem) => void;
}

const QUICK_SEARCHES = [
  'star wars',
  'lightsaber',
  'darth vader',
  'r2d2',
  'chewbacca',
  'cantina',
  'imperial march',
  'yoda',
];

function guessCategoryAndColor(title: string): {
  category: SoundCategory;
  color: PhosphorColor;
} {
  const lower = title.toLowerCase();
  if (
    lower.includes('saber') ||
    lower.includes('blaster') ||
    lower.includes('laser') ||
    lower.includes('seismic') ||
    lower.includes('cannon') ||
    lower.includes('gun')
  ) {
    return { category: 'weapons', color: 'crimson' };
  }
  if (
    lower.includes('tie') ||
    lower.includes('x-wing') ||
    lower.includes('xwing') ||
    lower.includes('falcon') ||
    lower.includes('hyperdrive') ||
    lower.includes('ship') ||
    lower.includes('siren') ||
    lower.includes('alert')
  ) {
    return { category: 'starships', color: 'emerald' };
  }
  if (
    lower.includes('r2') ||
    lower.includes('c3po') ||
    lower.includes('c-3po') ||
    lower.includes('droid') ||
    lower.includes('roger') ||
    lower.includes('gonk')
  ) {
    return { category: 'droids', color: 'cyan' };
  }
  return { category: 'characters', color: 'amber' };
}

export function MyInstantsModal({
  isOpen,
  onClose,
  existingPaths,
  onImport,
}: MyInstantsModalProps) {
  const [query, setQuery] = useState('star wars');
  const [items, setItems] = useState<SearchResultItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewingPath, setPreviewingPath] = useState<string | null>(null);
  const [loadingPath, setLoadingPath] = useState<string | null>(null);

  const runSearch = useCallback(async (searchTerm: string) => {
    const trimmed = searchTerm.trim() || 'star wars';
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/myinstants/search?q=${encodeURIComponent(trimmed)}`);
      if (!res.ok) {
        throw new Error('Could not reach MyInstants right now.');
      }
      const data = (await res.json()) as { items?: SearchResultItem[] };
      setItems(Array.isArray(data.items) ? data.items : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to search MyInstants.');
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen && items.length === 0 && !loading) {
      void runSearch('star wars');
    }
  }, [isOpen, items.length, loading, runSearch]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        soundEngine.stopSound('__preview__');
        setPreviewingPath(null);
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runSearch(query);
  };

  const handlePreview = async (item: SearchResultItem) => {
    if (previewingPath === item.mediaPath) {
      soundEngine.stopSound('__preview__');
      setPreviewingPath(null);
      return;
    }

    soundEngine.stopSound('__preview__');
    setLoadingPath(item.mediaPath);
    try {
      await soundEngine.playPad('__preview__', item.mediaPath, {
        onStarted: () => {
          setLoadingPath(null);
          setPreviewingPath(item.mediaPath);
        },
        onEnd: () => {
          setPreviewingPath((curr) => (curr === item.mediaPath ? null : curr));
        },
      });
    } catch {
      setLoadingPath(null);
      setPreviewingPath(null);
    }
  };

  const handleAdd = (item: SearchResultItem) => {
    if (existingPaths.has(item.mediaPath)) return;
    const { category, color } = guessCategoryAndColor(item.title);
    const newPad: SoundPadItem = {
      id: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      title: item.title,
      subtitle: 'Imported from MyInstants',
      category,
      color,
      durationMs: 2500,
      icon: 'custom-sound',
      mediaPath: item.mediaPath,
      isCustom: true,
    };
    onImport(newPad);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      onClick={() => {
        soundEngine.stopSound('__preview__');
        setPreviewingPath(null);
        onClose();
      }}
    >
      <div
        className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#2A364B] bg-[#10151F] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-[#222C3E] px-5 py-4">
          <div>
            <h2
              id="import-modal-title"
              className="font-[var(--font-display)] text-xl font-bold tracking-wide text-[#F3F0E7]"
            >
              Import Star Wars Sounds
            </h2>
            <p className="mt-0.5 text-xs text-[#94A3B8]">
              Search MyInstants, preview clips, and add favorites to your board
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.stopSound('__preview__');
              setPreviewingPath(null);
              onClose();
            }}
            aria-label="Close importer"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#263144] bg-[#161D2A] text-[#CBD5E1] hover:border-amber-400/60 hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Search Bar + Quick Queries */}
        <div className="border-b border-[#222C3E] px-5 py-4 space-y-3">
          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7C889E]"
                aria-hidden="true"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search Star Wars sounds (e.g. Yoda, Cantina, Vader)..."
                aria-label="Search MyInstants sounds"
                className="w-full rounded-lg border border-[#293549] bg-[#0A0E15] py-2.5 pl-10 pr-4 text-sm text-[#F3F0E7] placeholder:text-[#6E7A91] focus:border-amber-400 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-xs font-semibold text-[#0A0D12] hover:bg-amber-400 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                'Search'
              )}
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-1.5">
            {QUICK_SEARCHES.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => {
                  setQuery(term);
                  void runSearch(term);
                }}
                className="rounded-md border border-[#242F42] bg-[#151C28] px-2.5 py-1 text-xs font-medium text-[#CBD5E1] hover:border-amber-400/60 hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {term}
              </button>
            ))}
          </div>
        </div>

        {/* Results List */}
        <div className="flex-1 overflow-y-auto divide-y divide-[#1D2636] px-5">
          {loading ? (
            <div className="flex flex-col items-center justify-center gap-3 py-14 text-sm text-[#94A3B8]">
              <Loader2 className="h-6 w-6 animate-spin text-amber-400" aria-hidden="true" />
              <span>Searching MyInstants catalog...</span>
            </div>
          ) : error ? (
            <div className="py-12 text-center space-y-3">
              <p className="text-sm text-red-400">{error}</p>
              <button
                type="button"
                onClick={() => void runSearch(query)}
                className="rounded-lg border border-[#2B374C] bg-[#161E2B] px-4 py-2 text-xs font-semibold text-[#ECE9DF] hover:border-amber-400/60 cursor-pointer"
              >
                Try Again
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#94A3B8]">
              No sounds found for &ldquo;{query}&rdquo;. Try another Star Wars keyword.
            </div>
          ) : (
            items.map((item) => {
              const isAdded = existingPaths.has(item.mediaPath);
              const isPreviewing = previewingPath === item.mediaPath;
              const isClipLoading = loadingPath === item.mediaPath;

              return (
                <div
                  key={item.mediaPath}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[#F3F0E7]">
                      {item.title}
                    </p>
                    <p className="truncate text-xs text-[#7C889E]">
                      MyInstants clip
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handlePreview(item)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        isPreviewing
                          ? 'border-sky-400/80 bg-sky-500/20 text-sky-300'
                          : 'border-[#283448] bg-[#161E2B] text-[#CBD5E1] hover:border-sky-400/60 hover:text-white'
                      }`}
                    >
                      {isClipLoading ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : isPreviewing ? (
                        <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                      ) : (
                        <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                      )}
                      {isPreviewing ? 'Stop' : 'Preview'}
                    </button>

                    <button
                      type="button"
                      disabled={isAdded}
                      onClick={() => handleAdd(item)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                        isAdded
                          ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-300 cursor-default'
                          : 'border-amber-500/70 bg-amber-500 text-[#0A0D12] hover:bg-amber-400 cursor-pointer'
                      }`}
                    >
                      {isAdded ? (
                        <>
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          On Board
                        </>
                      ) : (
                        <>
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          Add Pad
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
