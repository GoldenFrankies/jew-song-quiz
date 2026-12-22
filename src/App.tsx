import React, { useEffect, useState } from 'react';
import {
  Headphones,
  Users,
  Zap,
  Calendar,
  Sparkles,
  Search,
  ListMusic,
  Play,
  Loader2,
  X,
  Plus,
  Music2,
  Star,
  SlidersHorizontal,
} from 'lucide-react';
import { CategoryMeta, Song, AutocompleteItem, GameMode } from './types';
import { SoloGame } from './components/SoloGame';
import { MultiplayerView } from './components/MultiplayerView';

type AppScreen = 'home' | 'solo' | 'multiplayer';

interface ActiveSoloSession {
  sessionId: number;
  mode: GameMode;
  title: string;
  songs: Song[];
  autocompletePool: AutocompleteItem[];
  reloadArgs: {
    mode: GameMode;
    category?: string;
    artists?: string[];
    customQueries?: string[];
    era?: string;
    count?: number;
  };
}

export default function App() {
  const [screen, setScreen] = useState<AppScreen>('home');
  const [categories, setCategories] = useState<CategoryMeta[]>([]);
  const [featuredArtists, setFeaturedArtists] = useState<string[]>([]);
  const [cacheStats, setCacheStats] = useState({ cachedArtists: 0, cachedSongs: 0 });

  const [selectedCategory, setSelectedCategory] = useState('mega-hits');
  const [selectedEra, setSelectedEra] = useState('all');
  const [selectedCount, setSelectedCount] = useState(10);
  const [selectedArtists, setSelectedArtists] = useState<string[]>([]);
  const [customArtistInput, setCustomArtistInput] = useState('');
  const [artistPreviewInfo, setArtistPreviewInfo] = useState<{ artist: string; count: number } | null>(null);

  const [showImportModal, setShowImportModal] = useState(false);
  const [importText, setImportText] = useState('');

  const [loadingMsg, setLoadingMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [soloSession, setSoloSession] = useState<ActiveSoloSession | null>(null);
  const [initialRoomCode, setInitialRoomCode] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const roomParam = params.get('room');
    if (roomParam) {
      setInitialRoomCode(roomParam.toUpperCase());
      setScreen('multiplayer');
    }

    fetch('/api/meta')
      .then((r) => r.json())
      .then((data) => {
        setCategories(data.categories || []);
        setFeaturedArtists(data.featuredArtists || []);
        if (data.stats) setCacheStats(data.stats);
      })
      .catch(() => {});
  }, []);

  const toggleArtist = (artist: string) => {
    setSelectedArtists((prev) =>
      prev.includes(artist) ? prev.filter((a) => a !== artist) : [...prev, artist]
    );
  };

  const handleAddCustomArtist = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = customArtistInput.trim();
    if (!clean) return;
    if (!selectedArtists.includes(clean)) {
      setSelectedArtists((prev) => [...prev, clean]);
    }
    setCustomArtistInput('');
    try {
      const res = await fetch(`/api/artist-preview?name=${encodeURIComponent(clean)}`);
      if (res.ok) {
        const data = await res.json();
        setArtistPreviewInfo({ artist: clean, count: data.count });
      }
    } catch {
      // ignore
    }
  };

  const startSoloGame = async (args: ActiveSoloSession['reloadArgs']) => {
    setErrorMsg('');
    setLoadingMsg(
      args.mode === 'daily'
        ? 'กำลังโหลดเพลงประจำวันนี้...'
        : args.artists && args.artists.length > 0
        ? `กำลังดึงเพลงของ ${args.artists.join(', ')}...`
        : 'กำลังสุ่มคลังเพลง...'
    );

    try {
      if (args.mode === 'daily') {
        const res = await fetch('/api/daily');
        const data = await res.json();
        if (!res.ok || !data.songs?.length) throw new Error(data.error || 'โหลดเพลงประจำวันไม่สำเร็จ');
        setSoloSession({
          sessionId: Date.now(),
          mode: 'daily',
          title: `เพลงประจำวัน (${data.date})`,
          songs: data.songs,
          autocompletePool: data.autocompletePool || [],
          reloadArgs: args,
        });
        setScreen('solo');
      } else {
        const effCategory = args.category || selectedCategory;
        const effArtists = args.artists ?? selectedArtists;
        const effEra = args.era || selectedEra;
        const bucketKey =
          args.customQueries && args.customQueries.length > 0
            ? 'custom'
            : effArtists.length > 0
            ? `artists:${[...effArtists].sort().join(',')}:${effEra}`
            : `cat:${effCategory}:${effEra}`;

        let prevPlayedIds: string[] = [];
        try {
          const raw = localStorage.getItem('jew_played_songs_v1');
          const store = raw ? JSON.parse(raw) : {};
          if (Array.isArray(store[bucketKey])) {
            prevPlayedIds = store[bucketKey];
          }
        } catch {
          // ignore storage errors
        }

        const res = await fetch('/api/deck', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            category: effCategory,
            artists: effArtists,
            customQueries: args.customQueries || [],
            era: effEra,
            count: args.mode === 'rush60' ? 25 : args.count || selectedCount,
            excludeIds: prevPlayedIds,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.songs?.length) {
          throw new Error(data.error || 'ไม่พบเพลงในเงื่อนไขที่เลือก ลองเปลี่ยนหมวดหรือศิลปินดูนะ');
        }

        try {
          const raw = localStorage.getItem('jew_played_songs_v1');
          const store = raw ? JSON.parse(raw) : {};
          const newIds = data.songs.map((s: Song) => String(s.id));
          store[bucketKey] = data.historyReset
            ? newIds
            : Array.from(new Set([...prevPlayedIds, ...newIds])).slice(-1000);
          localStorage.setItem('jew_played_songs_v1', JSON.stringify(store));
        } catch {
          // ignore storage errors
        }

        const catName = categories.find((c) => c.id === (args.category || selectedCategory))?.name || 'ทายเพลง';
        const titleLabel =
          args.customQueries && args.customQueries.length > 0
            ? 'เพลย์ลิสต์ที่นำเข้าเอง'
            : args.artists && args.artists.length > 0
            ? `${args.mode === 'flash01' ? 'โหมด 0.1 วิ • ' : ''}ศิลปิน: ${args.artists.slice(0, 3).join(', ')}${args.artists.length > 3 ? '...' : ''}`
            : args.mode === 'rush60'
            ? `รัวท่อนฮุก 60 วิ • ${catName}`
            : args.mode === 'flash01'
            ? `โหมดเทพ 0.1 วิ (ช้อยส์) • ${catName}`
            : catName;

        setSoloSession({
          sessionId: Date.now(),
          mode: args.mode,
          title: titleLabel,
          songs: data.songs,
          autocompletePool: data.autocompletePool || [],
          reloadArgs: args,
        });
        setScreen('solo');
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'เกิดข้อผิดพลาดในการโหลดเพลง');
    } finally {
      setLoadingMsg('');
    }
  };

  const handleStartImportPlaylist = () => {
    const lines = importText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return;
    setShowImportModal(false);
    startSoloGame({
      mode: 'classic',
      customQueries: lines,
      count: Math.min(20, Math.max(5, lines.length)),
    });
  };

  if (screen === 'solo' && soloSession) {
    return (
      <>
        {loadingMsg && (
          <div className="fixed inset-0 z-50 bg-slate-900/35 flex items-center justify-center p-4">
            <div className="rounded-3xl bg-white border border-pink-100 p-7 max-w-xs w-full text-center space-y-3 shadow-2xl shadow-pink-500/15">
              <Loader2 className="w-10 h-10 text-[#EC4899] animate-spin mx-auto" />
              <div className="text-base font-bold text-[#231924]">{loadingMsg}</div>
              <p className="text-xs text-slate-500">รอสักครู่ กำลังสุ่มเพลงใหม่...</p>
            </div>
          </div>
        )}
        <SoloGame
          key={soloSession.sessionId}
          mode={soloSession.mode}
          title={soloSession.title}
          songs={soloSession.songs}
          autocompletePool={soloSession.autocompletePool}
          onExit={() => setScreen('home')}
          onPlayAgain={() => startSoloGame(soloSession.reloadArgs)}
        />
      </>
    );
  }

  if (screen === 'multiplayer') {
    return (
      <MultiplayerView
        categories={categories}
        featuredArtists={featuredArtists}
        initialRoomCode={initialRoomCode}
        onExit={() => {
          setInitialRoomCode('');
          window.history.replaceState({}, '', '/');
          setScreen('home');
        }}
      />
    );
  }

  const activeCategoryObj = categories.find((c) => c.id === selectedCategory);

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#FFF0F6] via-[#FFF6FA] to-[#FFFBFD] text-[#231924] pb-20">
      {/* Loading Overlay */}
      {loadingMsg && (
        <div className="fixed inset-0 z-50 bg-slate-900/35 flex items-center justify-center p-4">
          <div className="rounded-3xl bg-white border border-pink-100 p-7 max-w-xs w-full text-center space-y-3 shadow-2xl shadow-pink-500/15">
            <Loader2 className="w-10 h-10 text-[#EC4899] animate-spin mx-auto" />
            <div className="text-base font-bold text-[#231924]">{loadingMsg}</div>
            <p className="text-xs text-slate-500">รอสักครู่ กำลังเตรียมคลิปเสียง...</p>
          </div>
        </div>
      )}

      {/* Import Playlist Modal */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/35 flex items-center justify-center p-4">
          <div className="rounded-3xl bg-white border border-pink-100 p-6 max-w-lg w-full space-y-4 shadow-2xl shadow-pink-500/15">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#231924] flex items-center gap-2">
                <ListMusic className="w-5 h-5 text-[#EC4899]" /> นำเข้าเพลย์ลิสต์ / รายชื่อเพลงเอง
              </h3>
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                className="p-1.5 rounded-lg hover:bg-pink-50 text-slate-500 hover:text-pink-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-500">
              วางชื่อเพลงหรือชื่อศิลปินทีละบรรทัด ระบบจะไปค้นหาเพลงพร้อมคลิปเสียงพรีวิวมาสร้างด่านให้ทันที
            </p>
            <textarea
              rows={6}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder={`ตัวอย่าง:\nนิโคติน Mirrr\nไม่ได้ตั้งตัว BLVCKHEART\nฝนตกไหม Three Man Down\nคิดแต่ไม่ถึง Tilly Birds\nลืมไปแล้วว่าลืมยังไง Jeff Satur`}
              className="w-full p-3.5 rounded-2xl bg-[#FFF7FA] border border-pink-200 focus:bg-white focus:border-[#EC4899] outline-none text-sm text-slate-800 placeholder-slate-400"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                className="px-4 py-2 rounded-xl bg-pink-50 hover:bg-pink-100 text-pink-700 text-sm font-medium cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={handleStartImportPlaylist}
                disabled={!importText.trim()}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#F43F85] to-[#EC4899] hover:brightness-105 disabled:opacity-40 text-white font-semibold text-sm cursor-pointer"
              >
                สร้างด่านและเริ่มเล่น
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Navbar */}
      <header className="sticky top-0 z-30 border-b border-pink-100/90 bg-white/95">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#EC4899] to-[#F43F7E] flex items-center justify-center shadow-md shadow-pink-500/25">
              <Music2 className="w-5 h-5 text-white" />
            </div>
            <div className="flex items-center gap-2">
              <span className="font-display font-extrabold text-2xl tracking-tight text-[#EC4899]">
                jew
              </span>
              <span className="hidden sm:inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-pink-50 text-[#BE185D] border border-pink-100">
                THAI & INTER
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {cacheStats.cachedSongs > 0 && (
              <span className="hidden md:inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 bg-[#F8FAFC] px-3.5 py-2 rounded-full border border-slate-100">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                พร้อมเล่น {cacheStats.cachedSongs.toLocaleString()}+ เพลง
              </span>
            )}
            <button
              type="button"
              onClick={() => setScreen('multiplayer')}
              className="px-4 py-2 rounded-full bg-gradient-to-r from-[#EC4899] to-[#F43F7E] hover:brightness-105 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer shadow-md shadow-pink-500/25"
            >
              <Users className="w-4 h-4" /> แข่งกับเพื่อน
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 pt-9 space-y-8">
        {/* Hero Section */}
        <section className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-pink-100 shadow-sm shadow-pink-200/30 text-[#BE185D] text-xs font-medium">
              <Star className="w-3.5 h-3.5 fill-[#EC4899] text-[#EC4899]" />
              อัปเดตเพลงฮิตยุคนี้ครบ • Mirrr, BLVCKHEART, Three Man Down, Jeff Satur, BUS, 4EVE
            </div>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-[#231924] tracking-tight leading-tight">
              ฟังอินโทรแล้วทายเพลงกับ{' '}
              <span className="text-[#EC4899]">jew</span>
            </h1>
            <p className="text-slate-500 text-sm sm:text-base max-w-xl leading-relaxed">
              เล่นฟรีไม่ต้องสมัครสมาชิก ทายเพลงคนเดียว รัวท่อนฮุก 60 วิ หรือสร้างห้องแข่งสดกับเพื่อนสูงสุด 8 คน
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              startSoloGame({
                mode: 'classic',
                category: selectedCategory,
                artists: selectedArtists,
                era: selectedEra,
                count: selectedCount,
              })
            }
            className="shrink-0 py-4 px-7 rounded-2xl bg-gradient-to-r from-[#F43F85] via-[#EC4899] to-[#E11D74] hover:brightness-105 text-white font-bold text-base shadow-xl shadow-pink-500/30 inline-flex items-center justify-center gap-3 transition-all cursor-pointer"
          >
            <span className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center">
              <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
            </span>
            <span>เล่นเลยตอนนี้</span>
          </button>
        </section>

        {errorMsg && (
          <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm text-center font-medium">
            {errorMsg}
          </div>
        )}

        {/* 5 Soft White Mode Cards */}
        <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
          <button
            type="button"
            onClick={() =>
              startSoloGame({
                mode: 'classic',
                category: selectedCategory,
                artists: selectedArtists,
                era: selectedEra,
                count: selectedCount,
              })
            }
            className="group rounded-3xl p-4 sm:p-5 text-left bg-white border border-pink-100/80 hover:border-pink-300 shadow-sm shadow-pink-200/25 hover:shadow-md hover:shadow-pink-200/40 transition-all cursor-pointer"
          >
            <div className="w-11 h-11 rounded-2xl bg-[#FFF0F6] text-[#EC4899] flex items-center justify-center mb-3.5 group-hover:bg-[#EC4899] group-hover:text-white transition-colors">
              <Headphones className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-[#231924]">ทายจากอินโทร</h3>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">เริ่มฟัง 1 วิ ยิ่งตอบไวยิ่งได้แต้มเยอะ</p>
          </button>

          <button
            type="button"
            onClick={() =>
              startSoloGame({
                mode: 'flash01',
                category: selectedCategory,
                artists: selectedArtists,
                era: selectedEra,
                count: selectedCount,
              })
            }
            className="group rounded-3xl p-4 sm:p-5 text-left bg-white border border-pink-200 hover:border-[#EC4899] shadow-sm shadow-pink-200/30 hover:shadow-md hover:shadow-pink-200/50 transition-all cursor-pointer relative overflow-hidden"
          >
            <span className="absolute top-3 right-3 text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#EC4899] text-white">
              ใหม่!
            </span>
            <div className="w-11 h-11 rounded-2xl bg-[#FCE7F3] text-[#DB2777] flex items-center justify-center mb-3.5 group-hover:bg-[#DB2777] group-hover:text-white transition-colors">
              <Sparkles className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-[#231924]">โหมดเทพ 0.1 วิ</h3>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">ฟังเสี้ยววิ 0.1 วิ แล้วเลือกช้อยส์ 4 ตัวเลือก!</p>
          </button>

          <button
            type="button"
            onClick={() => setScreen('multiplayer')}
            className="group rounded-3xl p-4 sm:p-5 text-left bg-white border border-pink-100/80 hover:border-rose-300 shadow-sm shadow-pink-200/25 hover:shadow-md hover:shadow-pink-200/40 transition-all cursor-pointer"
          >
            <div className="w-11 h-11 rounded-2xl bg-[#FFF1F2] text-[#F43F5E] flex items-center justify-center mb-3.5 group-hover:bg-[#F43F5E] group-hover:text-white transition-colors">
              <Users className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-[#231924]">แข่งสดกับเพื่อน</h3>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">สร้างห้อง 2–8 คน ตอบถูกเร่งเวลาทันที</p>
          </button>

          <button
            type="button"
            onClick={() =>
              startSoloGame({
                mode: 'rush60',
                category: selectedCategory,
                artists: selectedArtists,
                era: selectedEra,
                count: 25,
              })
            }
            className="group rounded-3xl p-4 sm:p-5 text-left bg-white border border-pink-100/80 hover:border-amber-300 shadow-sm shadow-pink-200/25 hover:shadow-md hover:shadow-pink-200/40 transition-all cursor-pointer"
          >
            <div className="w-11 h-11 rounded-2xl bg-[#FFFBEB] text-amber-500 flex items-center justify-center mb-3.5 group-hover:bg-amber-500 group-hover:text-white transition-colors">
              <Zap className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-[#231924]">รัวท่อนฮุก 60 วิ</h3>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">แข่งกับเวลา ตอบให้ได้มากที่สุด!</p>
          </button>

          <button
            type="button"
            onClick={() => startSoloGame({ mode: 'daily' })}
            className="group rounded-3xl p-4 sm:p-5 text-left bg-white border border-pink-100/80 hover:border-fuchsia-300 shadow-sm shadow-pink-200/25 hover:shadow-md hover:shadow-pink-200/40 transition-all cursor-pointer col-span-2 sm:col-span-1"
          >
            <div className="w-11 h-11 rounded-2xl bg-[#FDF4FF] text-fuchsia-500 flex items-center justify-center mb-3.5 group-hover:bg-fuchsia-500 group-hover:text-white transition-colors">
              <Calendar className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-[#231924]">เพลงประจำวัน</h3>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">5 เพลงท้าทายประจำวัน สุ่มตรงกันทุกคน</p>
          </button>
        </section>

        {/* Main Studio Panel */}
        <section className="rounded-3xl bg-white border border-pink-100/90 shadow-sm shadow-pink-200/30 p-5 sm:p-7 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-pink-50 text-[#EC4899] flex items-center justify-center">
                <SlidersHorizontal className="w-4 h-4" />
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-[#231924]">เลือกหมวดหมู่ & ปรับแต่งด่าน</h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={selectedEra}
                onChange={(e) => setSelectedEra(e.target.value)}
                className="px-3.5 py-2 rounded-xl bg-white border border-pink-100 text-xs sm:text-sm text-slate-700 outline-none focus:border-[#EC4899]"
              >
                <option value="all">ทุกยุคสมัย</option>
                <option value="2020s">ยุค 2020s–ปัจจุบัน</option>
                <option value="2010s">ยุค 2010s</option>
                <option value="2000s">ยุค 2000s</option>
                <option value="90s">ยุค 90s</option>
              </select>

              <select
                value={selectedCount}
                onChange={(e) => setSelectedCount(Number(e.target.value))}
                className="px-3.5 py-2 rounded-xl bg-white border border-pink-100 text-xs sm:text-sm text-slate-700 outline-none focus:border-[#EC4899]"
              >
                <option value={5}>5 เพลง</option>
                <option value={10}>10 เพลง</option>
                <option value={15}>15 เพลง</option>
                <option value={20}>20 เพลง</option>
              </select>

              <button
                type="button"
                onClick={() => setShowImportModal(true)}
                className="px-3.5 py-2 rounded-xl bg-white hover:bg-pink-50 border border-pink-200/80 text-xs sm:text-sm text-[#BE185D] font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <ListMusic className="w-4 h-4 text-[#EC4899]" /> นำเข้าเพลย์ลิสต์
              </button>
            </div>
          </div>

          {/* Categories Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {categories.map((cat) => {
              const isSelected = selectedArtists.length === 0 && selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat.id);
                    setSelectedArtists([]);
                  }}
                  className={`rounded-2xl p-4 text-left border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#FFF5F9] border-2 border-[#EC4899] shadow-sm shadow-pink-200/50'
                      : 'bg-white border-pink-100/80 hover:bg-[#FFF9FC] hover:border-pink-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <span
                      className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                        isSelected
                          ? 'bg-[#EC4899] text-white'
                          : 'bg-pink-50 text-[#BE185D]'
                      }`}
                    >
                      {cat.badge}
                    </span>
                    <span
                      className={`w-2.5 h-2.5 rounded-full ${
                        isSelected ? 'bg-[#EC4899]' : 'bg-pink-100'
                      }`}
                    />
                  </div>
                  <div className="font-bold text-[#231924] text-sm sm:text-base leading-snug">{cat.name}</div>
                  <div className="text-xs text-slate-500 mt-1 line-clamp-2">{cat.subtitle}</div>
                </button>
              );
            })}
          </div>

          {/* Artist Focus */}
          <div className="pt-5 border-t border-pink-100 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-[#231924] flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#EC4899]" />
                  เจาะจงศิลปินที่ชอบ (เลือกเดี่ยวหรือมิกซ์หลายวงได้)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  กดเลือกศิลปินด้านล่าง (เช่น <strong className="text-[#231924]">Mirrr</strong>, <strong className="text-[#231924]">BLVCKHEART</strong>) หรือพิมพ์ค้นหาศิลปินอื่นเพิ่มเองได้เลย
                </p>
              </div>
              {selectedArtists.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedArtists([])}
                  className="text-xs text-rose-600 hover:text-rose-700 font-medium cursor-pointer"
                >
                  ล้างที่เลือก ({selectedArtists.length})
                </button>
              )}
            </div>

            <form onSubmit={handleAddCustomArtist} className="flex gap-2 max-w-md">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-pink-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={customArtistInput}
                  onChange={(e) => setCustomArtistInput(e.target.value)}
                  placeholder="พิมพ์ชื่อศิลปินเพิ่มเอง (เช่น Mirrr, BLVCKHEART, PUN)..."
                  className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-[#FFF7FA] border border-pink-200 focus:bg-white focus:border-[#EC4899] outline-none text-sm text-slate-800 placeholder-slate-400"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-[#EC4899] hover:bg-[#DB2777] text-white text-sm font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" /> เพิ่ม
              </button>
            </form>

            {artistPreviewInfo && (
              <div className="text-xs text-emerald-700 font-medium">
                ✓ พบเพลงของ <strong>{artistPreviewInfo.artist}</strong> พร้อมเล่น {artistPreviewInfo.count} เพลง
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              {Array.from(new Set([...selectedArtists, ...featuredArtists])).map((artist) => {
                const active = selectedArtists.includes(artist);
                return (
                  <button
                    key={artist}
                    type="button"
                    onClick={() => toggleArtist(artist)}
                    className={`px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-medium border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#EC4899] border-[#EC4899] text-white shadow-sm shadow-pink-500/25'
                        : 'bg-[#FFF9FC] border-pink-100 text-slate-700 hover:bg-pink-50 hover:border-pink-300'
                    }`}
                  >
                    {artist === 'Mirrr' || artist === 'BLVCKHEART' ? `${artist} 🔥` : artist}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Primary Play CTA */}
          <div className="pt-2">
            <button
              type="button"
              onClick={() =>
                startSoloGame({
                  mode: 'classic',
                  category: selectedCategory,
                  artists: selectedArtists,
                  era: selectedEra,
                  count: selectedCount,
                })
              }
              className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-[#F43F85] via-[#EC4899] to-[#E11D74] hover:brightness-105 text-white font-bold text-base sm:text-lg shadow-lg shadow-pink-500/25 flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <Play className="w-5 h-5 fill-current" />
              {selectedArtists.length > 0
                ? `เริ่มทายเพลงของ ${selectedArtists.slice(0, 2).join(' + ')}${selectedArtists.length > 2 ? ` (+${selectedArtists.length - 2})` : ''}`
                : `เริ่มเล่นหมวด "${activeCategoryObj?.name || 'ทายเพลง'}"`}
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
