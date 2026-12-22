import React, { useEffect, useState, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import {
  ArrowLeft,
  Users,
  Copy,
  Check,
  Crown,
  Play,
  SkipForward,
  Zap,
  Trophy,
  Send,
  Loader2,
  Music,
  CheckCircle2,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { CategoryMeta, RoomState, AutocompleteItem, Song, RoomPlayer } from '../types';
import { AudioSnippetPlayer } from './AudioSnippetPlayer';
import { SongAutocompleteInput } from './SongAutocompleteInput';

const AVATARS = ['🎧', '🎤', '🎸', '🎹', '🥁', '🎷', '🔥', '⚡', '🌟', '👾'];

interface MultiplayerViewProps {
  categories: CategoryMeta[];
  featuredArtists: string[];
  initialRoomCode?: string;
  onExit: () => void;
}

interface ChatItem {
  id: string;
  system?: boolean;
  playerName?: string;
  avatar?: string;
  text: string;
}

export const MultiplayerView: React.FC<MultiplayerViewProps> = ({
  categories,
  featuredArtists,
  initialRoomCode = '',
  onExit,
}) => {
  const socketRef = useRef<Socket | null>(null);
  const [myId, setMyId] = useState<string>('');
  const [playerName, setPlayerName] = useState(() => localStorage.getItem('songarai_name') || '');
  const [avatar, setAvatar] = useState(() => localStorage.getItem('songarai_avatar') || '🎧');
  const [joinCode, setJoinCode] = useState(initialRoomCode.toUpperCase());
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const [room, setRoom] = useState<RoomState | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [autocompletePool, setAutocompletePool] = useState<AutocompleteItem[]>([]);
  const [timeLeftSec, setTimeLeftSec] = useState(0);
  const [acceleratedMsg, setAcceleratedMsg] = useState('');
  const [guessFeedback, setGuessFeedback] = useState<{ type: 'correct' | 'wrong' | 'artist'; text: string } | null>(null);
  const [wrongGuesses, setWrongGuesses] = useState<string[]>([]);
  const lastGuessRef = useRef<string>('');
  const [revealSong, setRevealSong] = useState<Song | null>(null);
  const [finalSongs, setFinalSongs] = useState<Song[]>([]);
  const [chatLog, setChatLog] = useState<ChatItem[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [artistInput, setArtistInput] = useState('');

  useEffect(() => {
    const socket = io();
    socketRef.current = socket;

    socket.on('connect', () => setMyId(socket.id || ''));
    socket.on('room:state', (state: RoomState) => setRoom(state));
    socket.on('room:error', (payload: { message: string }) => setError(payload.message));

    socket.on('room:systemMessage', (msg: { text: string; ts: number }) => {
      setChatLog((prev) => [...prev.slice(-30), { id: `${msg.ts}-${Math.random()}`, system: true, text: msg.text }]);
    });

    socket.on('room:chat', (msg: { playerName: string; avatar: string; text: string; ts: number }) => {
      setChatLog((prev) => [
        ...prev.slice(-30),
        { id: `${msg.ts}-${Math.random()}`, playerName: msg.playerName, avatar: msg.avatar, text: msg.text },
      ]);
    });

    socket.on('room:roundStart', (data: { previewUrl: string; autocompletePool: AutocompleteItem[] }) => {
      setPreviewUrl(data.previewUrl);
      setAutocompletePool(data.autocompletePool || []);
      setGuessFeedback(null);
      setWrongGuesses([]);
      setAcceleratedMsg('');
      setRevealSong(null);
    });

    socket.on('room:guessResult', (res: { correct: boolean; points?: number; isFirst?: boolean; elapsedSec?: number; matchType?: string }) => {
      if (res.correct) {
        setGuessFeedback({
          type: 'correct',
          text: `${res.isFirst ? '⚡ ตอบถูกคนแรก! ' : 'ถูกต้อง! '}+${res.points} คะแนน (${res.elapsedSec} วิ)`,
        });
      } else if (res.matchType === 'artist_only') {
        setGuessFeedback({ type: 'artist', text: 'ถูกชื่อศิลปินแล้ว! พิมพ์ชื่อเพลงเลย' });
        if (lastGuessRef.current) {
          setWrongGuesses((prev) => [...prev, `✨ ${lastGuessRef.current} (ถูกศิลปิน)`]);
        }
      } else {
        setGuessFeedback({ type: 'wrong', text: 'ยังไม่ใช่นะ ลองพิมพ์ใหม่!' });
        if (lastGuessRef.current) {
          setWrongGuesses((prev) => [...prev, lastGuessRef.current]);
        }
      }
    });

    socket.on('room:playerAnswered', (data: { playerName: string; avatar: string; isFirst: boolean; elapsedSec: number }) => {
      setChatLog((prev) => [
        ...prev.slice(-30),
        {
          id: `${Date.now()}-${Math.random()}`,
          system: true,
          text: `${data.avatar} ${data.playerName} ตอบถูก${data.isFirst ? 'คนแรก! ⚡' : '!'} (${data.elapsedSec} วิ)`,
        },
      ]);
    });

    socket.on('room:timerAccelerated', (data: { secondsLeft: number; triggeredBy: string }) => {
      setAcceleratedMsg(`⚡ ${data.triggeredBy} ตอบถูกคนแรก! เหลือเวลาอีก ${data.secondsLeft} วินาที!`);
    });

    socket.on('room:roundReveal', (data: { song: Song }) => {
      setRevealSong(data.song);
      setAcceleratedMsg('');
    });

    socket.on('room:gameFinished', (data: { songs: Song[] }) => {
      setFinalSongs(data.songs || []);
    });

    return () => {
      socket.emit('room:leave');
      socket.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!room || room.status !== 'playing' || !room.roundEndsAt) {
      setTimeLeftSec(0);
      return;
    }
    const update = () => {
      const rem = Math.max(0, Math.ceil((room.roundEndsAt! - Date.now()) / 1000));
      setTimeLeftSec(rem);
    };
    update();
    const id = window.setInterval(update, 200);
    return () => clearInterval(id);
  }, [room?.status, room?.roundEndsAt]);

  const saveProfile = () => {
    localStorage.setItem('songarai_name', playerName.trim() || 'ผู้เล่น');
    localStorage.setItem('songarai_avatar', avatar);
  };

  const handleCreateRoom = () => {
    setError('');
    saveProfile();
    socketRef.current?.emit(
      'room:create',
      { playerName: playerName.trim() || 'หัวห้อง', avatar },
      (res: { ok: boolean; error?: string }) => {
        if (!res.ok) setError(res.error || 'สร้างห้องไม่สำเร็จ');
      }
    );
  };

  const handleJoinRoom = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!joinCode.trim()) {
      setError('กรุณาใส่รหัสห้อง 4 ตัวอักษร');
      return;
    }
    saveProfile();
    socketRef.current?.emit(
      'room:join',
      { roomCode: joinCode.trim().toUpperCase(), playerName: playerName.trim() || 'ผู้เล่น', avatar },
      (res: { ok: boolean; error?: string }) => {
        if (!res.ok) setError(res.error || 'เข้าห้องไม่สำเร็จ');
      }
    );
  };

  const handleCopyInvite = () => {
    if (!room) return;
    const shareUrl = `${window.location.origin}/?room=${room.code}`;
    navigator.clipboard.writeText(shareUrl).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    socketRef.current?.emit('room:chat', { text: chatInput.trim() });
    setChatInput('');
  };

  const isHost = room?.hostId === myId;
  const me = room?.players.find((p) => p.id === myId);

  const toggleArtistInRoom = (artistName: string) => {
    if (!room || !isHost) return;
    const current = room.settings.artists || [];
    const exists = current.includes(artistName);
    const next = exists ? current.filter((a) => a !== artistName) : [...current, artistName];
    socketRef.current?.emit('room:updateSettings', { artists: next });
  };

  const addCustomArtistToRoom = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = artistInput.trim();
    if (!clean || !room || !isHost) return;
    const current = room.settings.artists || [];
    if (!current.includes(clean)) {
      socketRef.current?.emit('room:updateSettings', { artists: [...current, clean] });
    }
    setArtistInput('');
  };

  if (!room) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-[#FFF0F6] via-[#FFF6FA] to-[#FFFBFD] py-8 px-4">
        <div className="max-w-xl mx-auto">
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white hover:bg-pink-50 border border-pink-100 text-slate-700 text-sm font-medium mb-6 transition cursor-pointer shadow-sm"
          >
            <ArrowLeft className="w-4 h-4" /> กลับหน้าหลัก
          </button>

          <div className="rounded-3xl bg-white border border-pink-100 p-6 sm:p-8 shadow-sm shadow-pink-200/30 space-y-6">
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-[#F43F85] to-[#EC4899] text-white shadow-md shadow-pink-500/20 mb-3">
                <Users className="w-7 h-7" />
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#231924]">โหมดแข่งสดกับเพื่อน (2–8 คน)</h2>
              <p className="text-slate-500 text-sm mt-1">
                ฟังเพลงพร้อมกันแบบ Real-time ใครตอบถูกคนแรก เวลานับถอยหลังจะเร่งทันที!
              </p>
            </div>

            {error && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm text-center font-medium">
                {error}
              </div>
            )}

            <div className="space-y-3">
              <label className="block text-sm font-semibold text-slate-700">ชื่อเล่นของคุณ</label>
              <input
                type="text"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder="เช่น ต้น, มายด์, แชมป์..."
                maxLength={20}
                className="w-full px-4 py-3 rounded-xl bg-white border border-slate-300 focus:border-violet-500 outline-none text-slate-800"
              />

              <div className="flex flex-wrap gap-2 pt-1">
                {AVATARS.map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => setAvatar(a)}
                    className={`w-10 h-10 rounded-xl text-xl flex items-center justify-center border transition cursor-pointer ${
                      avatar === a
                        ? 'bg-violet-100 border-violet-500 scale-105'
                        : 'bg-white border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {a}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <button
                type="button"
                onClick={handleCreateRoom}
                className="py-4 px-5 rounded-2xl bg-gradient-to-r from-[#F43F85] to-[#EC4899] hover:brightness-105 text-white font-bold shadow-md shadow-pink-500/20 transition cursor-pointer flex flex-col items-center justify-center gap-1"
              >
                <span className="text-lg">สร้างห้องใหม่</span>
                <span className="text-xs font-normal text-white/90">เป็นหัวห้องเลือกหมวดเพลงเอง</span>
              </button>

              <form onSubmit={handleJoinRoom} className="rounded-2xl bg-[#FFF7FA] border border-pink-100 p-3 flex flex-col gap-2">
                <input
                  type="text"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="ใส่รหัสห้อง (4 ตัว)"
                  maxLength={6}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-pink-200 text-center font-mono text-lg tracking-widest uppercase text-slate-800 outline-none focus:border-[#EC4899]"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-[#231924] hover:bg-slate-800 text-white font-bold text-sm transition cursor-pointer"
                >
                  เข้าร่วมห้อง →
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const sortedPlayers: RoomPlayer[] = [...room.players].sort((a, b) => b.score - a.score);

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#FFF0F6] via-[#FFF6FA] to-[#FFFBFD] py-6 px-4">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <button
            type="button"
            onClick={() => {
              socketRef.current?.emit('room:leave');
              setRoom(null);
            }}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white hover:bg-pink-50 border border-pink-100 text-slate-700 text-sm font-medium transition cursor-pointer shadow-sm"
          >
            <ArrowLeft className="w-4 h-4" /> ออกจากห้อง
          </button>

          <div className="flex items-center gap-2">
            <div className="px-4 py-2 rounded-xl bg-white border border-pink-200 flex items-center gap-2.5 shadow-sm">
              <span className="text-xs text-slate-500 font-medium">รหัสห้อง</span>
              <span className="font-mono font-bold text-xl tracking-widest text-[#EC4899]">{room.code}</span>
            </div>
            <button
              type="button"
              onClick={handleCopyInvite}
              className="px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-[#F43F85] to-[#EC4899] hover:brightness-105 text-white text-sm font-semibold inline-flex items-center gap-1.5 transition cursor-pointer shadow-sm"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? 'คัดลอกลิงก์แล้ว!' : 'ชวนเพื่อน'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Column */}
          <div className="lg:col-span-2 space-y-5">
            {room.status === 'lobby' && (
              <div className="rounded-3xl bg-[#FAFBFD] border border-slate-200 p-5 sm:p-6 shadow-sm space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-bold text-slate-900">ตั้งค่าเกมในห้อง</h3>
                  {!isHost && (
                    <span className="text-xs px-2.5 py-1 rounded-full bg-slate-200/80 text-slate-600 font-medium">
                      รอหัวห้องกดเริ่มเกม...
                    </span>
                  )}
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    หมวดหมู่เพลง {room.settings.artists.length > 0 && '(กำลังใช้โหมดเลือกศิลปินเฉพาะ)'}
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {categories.map((cat) => {
                      const active = room.settings.artists.length === 0 && room.settings.category === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          disabled={!isHost}
                          onClick={() =>
                            socketRef.current?.emit('room:updateSettings', { category: cat.id, artists: [] })
                          }
                          className={`p-3 rounded-xl text-left border transition cursor-pointer disabled:cursor-default ${
                            active
                              ? 'bg-violet-50 border-violet-500 text-violet-900'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <div className="text-sm font-semibold truncate">{cat.name}</div>
                          <div className="text-[11px] text-slate-500 truncate mt-0.5">{cat.badge}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      หรือเลือกเจาะจงศิลปิน (เช่น Mirrr, Three Man Down...)
                    </label>
                    {isHost && room.settings.artists.length > 0 && (
                      <button
                        type="button"
                        onClick={() => socketRef.current?.emit('room:updateSettings', { artists: [] })}
                        className="text-xs text-rose-600 hover:underline cursor-pointer"
                      >
                        ล้างที่เลือก ({room.settings.artists.length})
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {featuredArtists.slice(0, 16).map((a) => {
                      const selected = room.settings.artists.includes(a);
                      return (
                        <button
                          key={a}
                          type="button"
                          disabled={!isHost}
                          onClick={() => toggleArtistInRoom(a)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition cursor-pointer disabled:cursor-default ${
                            selected
                              ? 'bg-violet-600 border-violet-600 text-white'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {a}
                        </button>
                      );
                    })}
                  </div>

                  {isHost && (
                    <form onSubmit={addCustomArtistToRoom} className="flex gap-2 pt-1">
                      <input
                        type="text"
                        value={artistInput}
                        onChange={(e) => setArtistInput(e.target.value)}
                        placeholder="พิมพ์ชื่อศิลปินอื่นเพิ่ม (เช่น Mirrr, Dept, Jeff Satur)..."
                        className="flex-1 px-3 py-2 rounded-xl bg-white border border-slate-300 text-sm text-slate-800 outline-none focus:border-violet-500"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold cursor-pointer"
                      >
                        + เพิ่ม
                      </button>
                    </form>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div className="p-3 rounded-xl bg-white border border-slate-200">
                    <label className="text-xs text-slate-500 block mb-1">จำนวนเพลง</label>
                    <select
                      disabled={!isHost}
                      value={room.settings.rounds}
                      onChange={(e) =>
                        socketRef.current?.emit('room:updateSettings', { rounds: Number(e.target.value) })
                      }
                      className="w-full bg-[#F8FAFC] text-slate-800 text-sm rounded-lg px-2 py-1.5 border border-slate-200 outline-none"
                    >
                      {[5, 8, 10, 15, 20].map((n) => (
                        <option key={n} value={n}>
                          {n} เพลง
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="p-3 rounded-xl bg-white border border-slate-200">
                    <label className="text-xs text-slate-500 block mb-1">เวลาต่อข้อ</label>
                    <select
                      disabled={!isHost}
                      value={room.settings.roundDurationSec}
                      onChange={(e) =>
                        socketRef.current?.emit('room:updateSettings', { roundDurationSec: Number(e.target.value) })
                      }
                      className="w-full bg-[#F8FAFC] text-slate-800 text-sm rounded-lg px-2 py-1.5 border border-slate-200 outline-none"
                    >
                      {[15, 20, 25, 30].map((n) => (
                        <option key={n} value={n}>
                          {n} วินาที
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="p-3 rounded-xl bg-white border border-slate-200 col-span-2 sm:col-span-1 flex items-center justify-between">
                    <div>
                      <div className="text-xs font-semibold text-slate-800">เร่งเวลา</div>
                      <div className="text-[11px] text-slate-500">คนแรกถูกเหลือ 6 วิ</div>
                    </div>
                    <input
                      type="checkbox"
                      disabled={!isHost}
                      checked={room.settings.accelerateOnFirstCorrect}
                      onChange={(e) =>
                        socketRef.current?.emit('room:updateSettings', {
                          accelerateOnFirstCorrect: e.target.checked,
                        })
                      }
                      className="w-5 h-5 accent-violet-600 cursor-pointer"
                    />
                  </div>
                </div>

                {isHost && (
                  <button
                    type="button"
                    onClick={() => socketRef.current?.emit('room:start')}
                    className="w-full py-4 rounded-2xl bg-gradient-to-r from-[#F43F85] via-[#EC4899] to-[#E11D74] hover:brightness-105 text-white font-bold text-lg shadow-md shadow-pink-500/25 flex items-center justify-center gap-2 transition cursor-pointer"
                  >
                    <Play className="w-5 h-5 fill-current" /> เริ่มเกมเลย! ({room.players.length} คน)
                  </button>
                )}
              </div>
            )}

            {room.status === 'loading' && (
              <div className="rounded-3xl bg-[#FAFBFD] border border-slate-200 p-12 text-center space-y-4 shadow-sm">
                <Loader2 className="w-12 h-12 text-violet-600 animate-spin mx-auto" />
                <div className="text-xl font-bold text-slate-800">กำลังสุ่มเพลงจากคลัง...</div>
                <p className="text-slate-500 text-sm">เตรียมหูให้พร้อม!</p>
              </div>
            )}

            {(room.status === 'playing' || room.status === 'reveal') && (
              <div className="rounded-3xl bg-[#FAFBFD] border border-slate-200 p-5 sm:p-6 shadow-sm space-y-5">
                <div className="flex items-center justify-between">
                  <span className="px-3 py-1 rounded-full bg-violet-100 border border-violet-200 text-violet-700 text-sm font-bold">
                    ข้อที่ {room.currentRound + 1} / {room.totalRounds}
                  </span>

                  {room.status === 'playing' && (
                    <div
                      className={`px-4 py-1.5 rounded-full font-mono font-bold text-lg tabular-nums border ${
                        timeLeftSec <= 6
                          ? 'bg-rose-50 border-rose-300 text-rose-700'
                          : 'bg-white border-slate-200 text-slate-800'
                      }`}
                    >
                      ⏱ {timeLeftSec}s
                    </div>
                  )}
                </div>

                {acceleratedMsg && (
                  <div className="px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-800 text-sm font-semibold flex items-center gap-2">
                    <Zap className="w-4 h-4 fill-amber-500 text-amber-500 shrink-0" />
                    <span>{acceleratedMsg}</span>
                  </div>
                )}

                {previewUrl && (
                  <AudioSnippetPlayer
                    previewUrl={previewUrl}
                    maxDurationSec={30}
                    autoPlay={true}
                    fullMode={true}
                  />
                )}

                {guessFeedback && (
                  <div
                    className={`px-4 py-3 rounded-xl text-sm font-medium flex items-center gap-2 border ${
                      guessFeedback.type === 'correct'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : guessFeedback.type === 'artist'
                        ? 'bg-amber-50 border-amber-200 text-amber-800'
                        : 'bg-rose-50 border-rose-200 text-rose-800'
                    }`}
                  >
                    {guessFeedback.type === 'correct' ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                    ) : guessFeedback.type === 'artist' ? (
                      <Sparkles className="w-4 h-4 shrink-0 text-amber-600" />
                    ) : (
                      <XCircle className="w-4 h-4 shrink-0 text-rose-600" />
                    )}
                    <span>{guessFeedback.text}</span>
                  </div>
                )}

                {room.status === 'playing' && (
                  <div className="space-y-3">
                    <SongAutocompleteInput
                      autocompletePool={autocompletePool}
                      disabled={Boolean(me?.answeredThisRound || me?.skippedThisRound)}
                      placeholder={
                        me?.answeredThisRound
                          ? 'ตอบถูกแล้ว! รอเพื่อน ๆ หรือหมดเวลา...'
                          : 'รีบพิมพ์ชื่อเพลงให้ไวที่สุด!'
                      }
                      onSubmitGuess={(guessText, selectedSongId) => {
                        lastGuessRef.current = guessText;
                        socketRef.current?.emit('room:guess', { guessText, selectedSongId });
                      }}
                    />

                    {wrongGuesses.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <span className="text-xs text-slate-400">ที่ทายไปแล้ว:</span>
                        {wrongGuesses.map((g, i) => (
                          <span
                            key={`${g}-${i}`}
                            className="text-xs px-2.5 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-700"
                          >
                            ✕ {g}
                          </span>
                        ))}
                      </div>
                    )}

                    {!me?.answeredThisRound && !me?.skippedThisRound && (
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => socketRef.current?.emit('room:skip')}
                          className="px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <SkipForward className="w-3.5 h-3.5" /> โหวตข้ามเพลงนี้
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {room.status === 'reveal' && revealSong && (
                  <div className="rounded-2xl bg-white border border-slate-200 p-4 flex items-center gap-4">
                    {revealSong.artworkUrl ? (
                      <img
                        src={revealSong.artworkUrl}
                        alt={revealSong.title}
                        className="w-20 h-20 rounded-xl object-cover shrink-0 shadow-sm"
                      />
                    ) : (
                      <div className="w-20 h-20 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
                        <Music className="w-8 h-8 text-slate-400" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="text-xs text-violet-600 font-bold mb-0.5">เฉลย (ข้อถัดไปใน 6 วิ...)</div>
                      <div className="text-xl font-bold text-slate-900 truncate">{revealSong.title}</div>
                      <div className="text-sm text-slate-600 truncate">{revealSong.artist}</div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {room.status === 'finished' && (
              <div className="rounded-3xl bg-[#FAFBFD] border border-slate-200 p-6 sm:p-8 text-center space-y-6 shadow-sm">
                <div>
                  <Trophy className="w-14 h-14 text-amber-500 mx-auto mb-2" />
                  <h2 className="text-3xl font-bold text-slate-900">สรุปผลการแข่งขัน!</h2>
                </div>

                <div className="space-y-2.5 text-left">
                  {sortedPlayers.map((p, idx) => (
                    <div
                      key={p.id}
                      className={`flex items-center justify-between p-4 rounded-2xl border ${
                        idx === 0
                          ? 'bg-amber-50 border-amber-300'
                          : 'bg-white border-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-xl font-bold w-7 text-center">
                          {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `${idx + 1}.`}
                        </span>
                        <span className="text-2xl">{p.avatar}</span>
                        <span className="font-bold text-slate-800">{p.name}</span>
                      </div>
                      <span className="font-mono font-bold text-xl text-violet-700">
                        {p.score.toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>

                {finalSongs.length > 0 && (
                  <div className="text-left pt-2">
                    <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                      รายชื่อเพลงในรอบนี้
                    </div>
                    <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                      {finalSongs.map((s, idx) => (
                        <div key={s.id} className="text-xs text-slate-700 flex justify-between bg-white border border-slate-200 px-3 py-2 rounded-lg">
                          <span className="truncate">
                            {idx + 1}. {s.title} — <span className="text-slate-500">{s.artist}</span>
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {isHost ? (
                  <button
                    type="button"
                    onClick={() => socketRef.current?.emit('room:backToLobby')}
                    className="w-full py-3.5 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white font-bold cursor-pointer"
                  >
                    กลับไปหน้าห้องเพื่อเล่นรอบใหม่
                  </button>
                ) : (
                  <p className="text-sm text-slate-500">รอหัวห้องเริ่มรอบใหม่...</p>
                )}
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            <div className="rounded-3xl bg-[#FAFBFD] border border-slate-200 p-4 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                  <Users className="w-4 h-4 text-violet-600" /> ผู้เล่น ({room.players.length}/8)
                </h4>
              </div>
              <div className="space-y-2">
                {sortedPlayers.map((p) => (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between p-2.5 rounded-xl border transition ${
                      p.answeredThisRound
                        ? 'bg-emerald-50 border-emerald-200'
                        : p.skippedThisRound
                        ? 'bg-rose-50 border-rose-200 opacity-65'
                        : 'bg-white border-slate-200/80'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-lg">{p.avatar}</span>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-800 truncate flex items-center gap-1">
                          {p.name}
                          {p.isHost && <Crown className="w-3.5 h-3.5 text-amber-500 shrink-0" />}
                          {p.id === myId && <span className="text-[10px] text-violet-600">(คุณ)</span>}
                        </div>
                        {p.answeredThisRound && (
                          <div className="text-[11px] text-emerald-700 font-medium">ตอบถูก! +{p.roundPoints}</div>
                        )}
                      </div>
                    </div>
                    <div className="font-mono font-bold text-sm text-violet-700 tabular-nums">
                      {p.score.toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-3xl bg-[#FAFBFD] border border-slate-200 p-4 shadow-sm flex flex-col h-72">
              <h4 className="font-bold text-slate-800 text-sm mb-2">แชทในห้อง</h4>
              <div className="flex-1 overflow-y-auto space-y-2 text-xs pr-1 mb-2">
                {chatLog.length === 0 && (
                  <div className="text-slate-400 text-center py-8">ทักทายเพื่อนในห้องได้เลย!</div>
                )}
                {chatLog.map((c) =>
                  c.system ? (
                    <div key={c.id} className="text-center text-violet-700 bg-violet-50 border border-violet-100 rounded-lg py-1 px-2">
                      {c.text}
                    </div>
                  ) : (
                    <div key={c.id} className="bg-white border border-slate-200/70 rounded-lg px-2.5 py-1.5 text-slate-700">
                      <span className="font-semibold text-slate-900">
                        {c.avatar} {c.playerName}:{' '}
                      </span>
                      <span>{c.text}</span>
                    </div>
                  )
                )}
              </div>
              <form onSubmit={handleSendChat} className="flex gap-1.5">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="พิมพ์แชท..."
                  className="flex-1 px-3 py-2 rounded-xl bg-white border border-slate-300 text-xs text-slate-800 outline-none focus:border-violet-500"
                />
                <button
                  type="submit"
                  className="p-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
