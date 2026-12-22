import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Search, Send, Music2 } from 'lucide-react';
import { AutocompleteItem } from '../types';

interface SongAutocompleteInputProps {
  autocompletePool: AutocompleteItem[];
  disabled?: boolean;
  placeholder?: string;
  onSubmitGuess: (guessText: string, selectedSongId?: string) => void;
  autoFocus?: boolean;
}

export const SongAutocompleteInput: React.FC<SongAutocompleteInputProps> = ({
  autocompletePool,
  disabled = false,
  placeholder = 'พิมพ์ชื่อเพลง หรือชื่อศิลปินเพื่อค้นหา...',
  onSubmitGuess,
  autoFocus = true,
}) => {
  const [query, setQuery] = useState('');
  const [remoteSuggestions, setRemoteSuggestions] = useState<AutocompleteItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const stripPunct = (str: string) =>
    str
      .toLowerCase()
      .replace(/[()\[\]{}?!.,'"\-_/\\&+~@#$%^*:;<>]/g, '')
      .replace(/\s+/g, '')
      .trim();

  const scoreItem = (s: AutocompleteItem, qLower: string, qCompact: string, isLocal: boolean) => {
    const title = (s.cleanTitle || s.title || '').toLowerCase();
    const fullTitle = (s.title || '').toLowerCase();
    const artist = (s.artist || '').toLowerCase();
    const titleClean = stripPunct(title);
    const fullTitleClean = stripPunct(fullTitle);
    const artistClean = stripPunct(artist);

    let sc = 0;
    if (title.startsWith(qLower) || titleClean.startsWith(qCompact) || fullTitleClean.startsWith(qCompact)) sc = 100;
    else if (artist.startsWith(qLower) || artistClean.startsWith(qCompact)) sc = 85;
    else if (title.includes(qLower) || fullTitle.includes(qLower) || titleClean.includes(qCompact) || fullTitleClean.includes(qCompact)) sc = 65;
    else if (artist.includes(qLower) || artistClean.includes(qCompact)) sc = 45;

    if (sc > 0 && isLocal) sc += 15;
    return sc;
  };

  // Local fast filter with relevance sorting
  const localSuggestions = useMemo(() => {
    const qLower = query.trim().toLowerCase();
    if (qLower.length < 1) return [];
    const qCompact = stripPunct(qLower);
    if (!qCompact) return [];
    return autocompletePool
      .map((s) => ({ item: s, score: scoreItem(s, qLower, qCompact, true) }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 8)
      .map((x) => x.item);
  }, [query, autocompletePool]);

  // Debounced live iTunes TH search only when local pool has < 5 matches, with AbortController
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2 || localSuggestions.length >= 5) {
      setRemoteSuggestions([]);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, {
          signal: controller.signal,
        });
        if (res.ok) {
          const data = await res.json();
          setRemoteSuggestions(data.results || []);
        }
      } catch {
        // ignore abort/network hiccup
      }
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, localSuggestions.length]);

  // Merge local + remote strictly scored & deduplicated
  const suggestions = useMemo(() => {
    const qLower = query.trim().toLowerCase();
    if (!qLower) return [];
    const qCompact = qLower.replace(/\s+/g, '');
    const seen = new Set<string>();
    const scored: { item: AutocompleteItem; score: number }[] = [];

    for (const item of localSuggestions) {
      const key = `${(item.cleanTitle || item.title).toLowerCase()}::${item.artist.toLowerCase()}`;
      if (seen.has(key)) continue;
      seen.add(key);
      scored.push({ item, score: scoreItem(item, qLower, qCompact, true) });
    }
    for (const item of remoteSuggestions) {
      const key = `${(item.cleanTitle || item.title).toLowerCase()}::${item.artist.toLowerCase()}`;
      if (seen.has(key)) continue;
      const sc = scoreItem(item, qLower, qCompact, false);
      // Backend already strictly validated Thai<->English aliases (e.g. โลโซ -> Loso), so keep remote hits with fallback score 55
      seen.add(key);
      scored.push({ item, score: sc > 0 ? sc : 55 });
    }

    return scored
      .sort((a, b) => b.score - a.score)
      .slice(0, 8)
      .map((x) => x.item);
  }, [query, localSuggestions, remoteSuggestions]);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    if (autoFocus && !disabled) {
      inputRef.current?.focus();
    }
  }, [autoFocus, disabled]);

  const handleSelect = (item: AutocompleteItem) => {
    onSubmitGuess(item.cleanTitle || item.title, item.id);
    setQuery('');
    setIsOpen(false);
    setActiveIndex(-1);
    inputRef.current?.focus();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (disabled) return;
    if (activeIndex >= 0 && suggestions[activeIndex]) {
      handleSelect(suggestions[activeIndex]);
      return;
    }
    const trimmed = query.trim();
    if (!trimmed) return;
    onSubmitGuess(trimmed);
    setQuery('');
    setIsOpen(false);
    setActiveIndex(-1);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen || suggestions.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <form onSubmit={handleSubmit} className="relative flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            disabled={disabled}
            onChange={(e) => {
              setQuery(e.target.value);
              setIsOpen(true);
              setActiveIndex(-1);
            }}
            onFocus={() => setIsOpen(true)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            className="w-full pl-11 pr-4 py-3.5 rounded-xl bg-white border border-pink-200 focus:border-pink-500 focus:ring-2 focus:ring-pink-400/20 text-slate-800 placeholder-slate-400 outline-none transition-colors text-base disabled:opacity-50"
          />
        </div>
        <button
          type="submit"
          disabled={disabled || !query.trim()}
          className="px-5 py-3.5 rounded-xl bg-gradient-to-r from-[#F43F85] to-[#EC4899] hover:brightness-105 disabled:opacity-40 text-white font-semibold flex items-center gap-2 transition-all cursor-pointer shrink-0 shadow-sm shadow-pink-500/20"
        >
          <Send className="w-4 h-4" />
          <span className="hidden sm:inline">ทายเลย</span>
        </button>
      </form>

      {/* Dropdown Suggestions */}
      {isOpen && suggestions.length > 0 && !disabled && (
        <div className="absolute z-40 left-0 right-0 mt-2 rounded-xl bg-white border border-pink-100 shadow-xl shadow-pink-900/10 overflow-hidden max-h-72 overflow-y-auto">
          {suggestions.map((item, idx) => (
            <button
              key={`${item.id}-${idx}`}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                handleSelect(item);
              }}
              className={`w-full px-4 py-3 text-left flex items-center gap-3 transition-colors cursor-pointer border-b border-pink-50 last:border-b-0 ${
                idx === activeIndex ? 'bg-pink-50 text-pink-900' : 'hover:bg-[#FFF6FA] text-slate-800'
              }`}
            >
              <Music2 className="w-4 h-4 text-pink-500 shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="font-medium truncate">{item.cleanTitle || item.title}</div>
                <div className="text-xs text-slate-500 truncate">{item.artist}</div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
