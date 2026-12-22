import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  ArrowLeft,
  Flame,
  Trophy,
  SkipForward,
  FastForward,
  CheckCircle2,
  XCircle,
  Sparkles,
  Clock,
  RotateCcw,
  Music,
  Volume2,
  Disc3,
  History,
  Target,
} from 'lucide-react';
import { Song, AutocompleteItem, GameMode } from '../types';
import { AudioSnippetPlayer } from './AudioSnippetPlayer';
import { SongAutocompleteInput } from './SongAutocompleteInput';

const CLASSIC_STEPS = [1, 2, 4, 8, 15];
const STEP_POINTS = [10, 8, 6, 4, 2]; // เต็ม 10 คะแนนต่อข้อ
const FLASH01_STEPS = [0.1, 0.3, 0.6, 1, 2]; // โหมดเทพ 0.1 วิ เพิ่มวิได้หลายขั้น
const FLASH01_POINTS = [10, 8, 6, 4, 2];
const CHOICE_LABELS = ['A', 'B', 'C', 'D'];

interface SoloGameProps {
  mode: GameMode;
  title: string;
  songs: Song[];
  autocompletePool: AutocompleteItem[];
  onExit: () => void;
  onPlayAgain: () => void;
}

interface RoundHistoryItem {
  song: Song;
  correct: boolean;
  points: number;
  usedStepSec?: number;
}

interface AttemptEntry {
  id: string;
  type: 'wrong' | 'artist' | 'unlock' | 'correct';
  text: string;
  stepSec: number;
}

export const SoloGame: React.FC<SoloGameProps> = ({
  mode,
  title,
  songs,
  autocompletePool,
  onExit,
  onPlayAgain,
}) => {
  const [roundIdx, setRoundIdx] = useState(0);
  const [stepIdx, setStepIdx] = useState(0);
  const [phase, setPhase] = useState<'playing' | 'reveal' | 'finished'>('playing');
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [feedback, setFeedback] = useState<{ type: 'correct' | 'wrong' | 'artist'; text: string } | null>(null);
  const [attempts, setAttempts] = useState<AttemptEntry[]>([]);
  const [history, setHistory] = useState<RoundHistoryItem[]>([]);
  const [playsExhausted, setPlaysExhausted] = useState(false);
  const [selectedChoiceId, setSelectedChoiceId] = useState<string | null>(null);
  const [roundStartTs, setRoundStartTs] = useState(() => Date.now());

  const [rushTimeLeft, setRushTimeLeft] = useState(60);
  const rushIntervalRef = useRef<number | null>(null);

  const currentSong = songs[roundIdx];
  const isRush = mode === 'rush60';
  const isFlash01 = mode === 'flash01';

  // Generate 4 shuffled multiple-choice options (1 correct + 3 distractors) for flash01 mode
  const choices = useMemo<AutocompleteItem[]>(() => {
    if (!isFlash01 || !currentSong) return [];
    const correctItem: AutocompleteItem = {
      id: currentSong.id,
      title: currentSong.title,
      cleanTitle: currentSong.cleanTitle || currentSong.title,
      artist: currentSong.artist,
    };

    const candidatePool: AutocompleteItem[] = [
      ...autocompletePool,
      ...songs.map((s) => ({
        id: s.id,
        title: s.title,
        cleanTitle: s.cleanTitle || s.title,
        artist: s.artist,
      })),
    ];

    const seen = new Set<string>([
      `${(correctItem.cleanTitle || correctItem.title).toLowerCase()}::${correctItem.artist.toLowerCase()}`,
    ]);
    const distractors: AutocompleteItem[] = [];
    for (const item of candidatePool) {
      if (String(item.id) === String(currentSong.id)) continue;
      const key = `${(item.cleanTitle || item.title).toLowerCase()}::${item.artist.toLowerCase()}`;
      if (seen.has(key)) continue;
      seen.add(key);
      distractors.push(item);
    }

    // Shuffle distractors and pick 3
    for (let i = distractors.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [distractors[i], distractors[j]] = [distractors[j], distractors[i]];
    }

    const four = [correctItem, ...distractors.slice(0, 3)];
    for (let i = four.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [four[i], four[j]] = [four[j], four[i]];
    }
    return four;
  }, [isFlash01, currentSong?.id, roundIdx, autocompletePool, songs]);

  useEffect(() => {
    if (!isRush || phase === 'finished') return;
    rushIntervalRef.current = window.setInterval(() => {
      setRushTimeLeft((prev) => {
        if (prev <= 1) {
          if (rushIntervalRef.current) clearInterval(rushIntervalRef.current);
          setPhase('finished');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
      if (rushIntervalRef.current) clearInterval(rushIntervalRef.current);
    };
  }, [isRush, phase]);

  const advanceToNextSong = () => {
    if (roundIdx + 1 >= songs.length) {
      setPhase('finished');
    } else {
      setRoundIdx((i) => i + 1);
      setStepIdx(0);
      setPhase('playing');
      setFeedback(null);
      setAttempts([]);
      setSelectedChoiceId(null);
      setRoundStartTs(Date.now());
    }
  };

  const handleSelectChoice = (choice: AutocompleteItem) => {
    if (!currentSong || phase !== 'playing') return;
    setSelectedChoiceId(choice.id);
    const isCorrect = String(choice.id) === String(currentSong.id);
    const currentSec = FLASH01_STEPS[stepIdx] ?? 0.1;

    if (isCorrect) {
      const earned = FLASH01_POINTS[stepIdx] ?? 5;
      const newStreak = streak + 1;
      setScore((s) => s + earned);
      setStreak(newStreak);
      setBestStreak((b) => Math.max(b, newStreak));
      setHistory((h) => [
        ...h,
        { song: currentSong, correct: true, points: earned, usedStepSec: currentSec },
      ]);
      setAttempts((prev) => [
        ...prev,
        { id: `${Date.now()}-${Math.random()}`, type: 'correct', text: choice.cleanTitle || choice.title, stepSec: currentSec },
      ]);
      setFeedback({ type: 'correct', text: `หูเทพมาก! ตอบถูกใน ${currentSec} วิ (+${earned} / 10 คะแนน)` });
      setPhase('reveal');
    } else {
      setStreak(0);
      setHistory((h) => [...h, { song: currentSong, correct: false, points: 0, usedStepSec: currentSec }]);
      setAttempts((prev) => [
        ...prev,
        { id: `${Date.now()}-${Math.random()}`, type: 'wrong', text: choice.cleanTitle || choice.title, stepSec: currentSec },
      ]);
      setFeedback({ type: 'wrong', text: `เสียดาย! ตอบ "${choice.cleanTitle || choice.title}" ยังไม่ใช่นะ` });
      setPhase('reveal');
    }
  };

  const handleGuess = async (guessText: string, selectedSongId?: string) => {
    if (!currentSong || phase !== 'playing') return;

    try {
      const res = await fetch('/api/check-guess', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ guessText, targetSong: currentSong, selectedSongId }),
      });
      const result = await res.json();
      const currentSec = isRush ? 30 : CLASSIC_STEPS[stepIdx];

      if (result.correct) {
        const earned = isRush ? 10 : STEP_POINTS[stepIdx] ?? 2;

        const newStreak = streak + 1;
        setScore((s) => s + earned);
        setStreak(newStreak);
        setBestStreak((b) => Math.max(b, newStreak));
        setHistory((h) => [
          ...h,
          { song: currentSong, correct: true, points: earned, usedStepSec: currentSec },
        ]);
        setAttempts((prev) => [
          ...prev,
          { id: `${Date.now()}-${Math.random()}`, type: 'correct', text: guessText, stepSec: currentSec },
        ]);
        setFeedback({ type: 'correct', text: `ถูกต้อง! +${earned} / 10 คะแนน` });

        if (isRush) {
          setTimeout(() => {
            if (roundIdx + 1 >= songs.length) {
              setPhase('finished');
            } else {
              setRoundIdx((i) => i + 1);
              setFeedback(null);
              setAttempts([]);
              setRoundStartTs(Date.now());
            }
          }, 550);
        } else {
          setPhase('reveal');
        }
      } else if (result.matchType === 'artist_only') {
        setAttempts((prev) => [
          ...prev,
          { id: `${Date.now()}-${Math.random()}`, type: 'artist', text: guessText, stepSec: currentSec },
        ]);
        setFeedback({ type: 'artist', text: `ถูกชื่อศิลปินแล้ว! ลองทายชื่อเพลงของ "${guessText}" ดูนะ` });
      } else {
        setAttempts((prev) => [
          ...prev,
          { id: `${Date.now()}-${Math.random()}`, type: 'wrong', text: guessText, stepSec: currentSec },
        ]);
        setFeedback({ type: 'wrong', text: `ยังไม่ใช่นะ "${guessText}" — ลองฟังเพิ่มหรือพิมพ์ใหม่` });
        if (!isRush && stepIdx < CLASSIC_STEPS.length - 1) {
          setStepIdx((s) => s + 1);
        }
      }
    } catch {
      setFeedback({ type: 'wrong', text: 'ตรวจคำตอบไม่สำเร็จ ลองอีกครั้ง' });
    }
  };

  const activeSteps = isFlash01 ? FLASH01_STEPS : CLASSIC_STEPS;

  const handleUnlockMore = () => {
    if (stepIdx < activeSteps.length - 1) {
      const nextSec = activeSteps[stepIdx + 1];
      setAttempts((prev) => [
        ...prev,
        {
          id: `${Date.now()}-${Math.random()}`,
          type: 'unlock',
          text: `ขอฟังเพิ่มเป็น ${nextSec} วินาที`,
          stepSec: activeSteps[stepIdx],
        },
      ]);
      setStepIdx((s) => s + 1);
      setFeedback(null);
    } else {
      handleGiveUp();
    }
  };

  const handleGiveUp = () => {
    if (!currentSong) return;
    setStreak(0);
    setHistory((h) => [...h, { song: currentSong, correct: false, points: 0 }]);
    setFeedback({ type: 'wrong', text: 'ข้ามเพลงนี้' });
    if (isRush) {
      advanceToNextSong();
    } else {
      setPhase('reveal');
    }
  };

  if (phase === 'finished') {
    const correctCount = history.filter((h) => h.correct).length;
    return (
      <div className="min-h-screen bg-gradient-to-b from-[#FFF0F6] via-[#FFF6FA] to-[#FFFBFD] py-8 px-4">
        <div className="max-w-3xl mx-auto rounded-3xl bg-white border border-pink-100 p-6 sm:p-8 shadow-sm shadow-pink-200/30">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-tr from-[#F43F85] to-[#EC4899] text-white shadow-md shadow-pink-500/25 mb-4">
              <Trophy className="w-8 h-8" />
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold text-[#231924] mb-1">จบเกมแล้ว!</h2>
            <p className="text-slate-500">{title}</p>

            <div className="grid grid-cols-3 gap-3 mt-6">
              <div className="rounded-2xl bg-[#FFF7FA] border border-pink-100 p-4">
                <div className="text-xs text-slate-500 mb-1">คะแนนรวม</div>
                <div className="text-2xl sm:text-3xl font-bold text-[#EC4899]">
                  {score.toLocaleString()}
                  {!isRush && <span className="text-base font-medium text-slate-400"> / {history.length * 10}</span>}
                </div>
              </div>
              <div className="rounded-2xl bg-[#FFF7FA] border border-pink-100 p-4">
                <div className="text-xs text-slate-500 mb-1">ตอบถูก</div>
                <div className="text-2xl sm:text-3xl font-bold text-emerald-600">
                  {correctCount} / {history.length}
                </div>
              </div>
              <div className="rounded-2xl bg-[#FFF7FA] border border-pink-100 p-4">
                <div className="text-xs text-slate-500 mb-1">สตรีคสูงสุด</div>
                <div className="text-2xl sm:text-3xl font-bold text-amber-500">{bestStreak} 🔥</div>
              </div>
            </div>
          </div>

          <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1 mb-6">
            {history.map((item, idx) => (
              <div
                key={`${item.song.id}-${idx}`}
                className="flex items-center gap-3 p-3 rounded-2xl bg-[#FFF9FC] border border-pink-100/80"
              >
                <span className="text-xs font-mono text-slate-400 w-5">{idx + 1}.</span>
                {item.song.artworkUrl ? (
                  <img
                    src={item.song.artworkUrl}
                    alt={item.song.title}
                    className="w-12 h-12 rounded-xl object-cover shrink-0 shadow-sm"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-xl bg-pink-50 flex items-center justify-center shrink-0">
                    <Music className="w-5 h-5 text-pink-400" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-[#231924] truncate">{item.song.title}</div>
                  <div className="text-xs text-slate-500 truncate">
                    {item.song.artist} {item.song.releaseYear ? `• ${item.song.releaseYear}` : ''}
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  {item.correct ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
                      <CheckCircle2 className="w-3.5 h-3.5" /> +{item.points}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-1 rounded-full">
                      <XCircle className="w-3.5 h-3.5" /> ข้าม
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={onPlayAgain}
              className="flex-1 py-3.5 px-6 rounded-2xl bg-gradient-to-r from-[#F43F85] to-[#EC4899] hover:brightness-105 text-white font-semibold flex items-center justify-center gap-2 shadow-md shadow-pink-500/20 transition cursor-pointer"
            >
              <RotateCcw className="w-5 h-5" /> เล่นอีกรอบ (สุ่มเพลงใหม่)
            </button>
            <button
              type="button"
              onClick={onExit}
              className="py-3.5 px-6 rounded-2xl bg-white hover:bg-pink-50 border border-pink-200 text-slate-700 font-medium transition cursor-pointer"
            >
              กลับหน้าหลัก
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!currentSong) return null;

  const potentialPoints = isRush ? 10 : isFlash01 ? (FLASH01_POINTS[stepIdx] ?? 5) : (STEP_POINTS[stepIdx] ?? 2);
  const currentMaxSec = isRush ? 30 : activeSteps[stepIdx] ?? activeSteps[activeSteps.length - 1];
  const correctSoFar = history.filter((h) => h.correct).length;

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#FFF0F6] via-[#FFF6FA] to-[#FFFBFD] py-6 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-3 bg-white border border-pink-100 rounded-2xl px-4 py-3 shadow-sm shadow-pink-200/20">
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#FFF6FA] hover:bg-pink-100/70 border border-pink-100 text-slate-700 text-sm font-medium transition cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-[#EC4899]" /> ออก
          </button>

          <div className="text-center min-w-0">
            <div className="text-xs text-slate-500 truncate">{title}</div>
            <div className="font-bold text-[#231924] text-base sm:text-lg">
              {isRush ? `เพลงที่ ${roundIdx + 1}` : `ข้อที่ ${roundIdx + 1} / ${songs.length}`}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {streak > 0 && (
              <div className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 text-sm font-bold">
                <Flame className="w-4 h-4 fill-amber-500 text-amber-500" /> {streak}
              </div>
            )}
            <div className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-[#FFF0F6] to-pink-50 border border-pink-200 text-[#BE185D] font-bold text-base tabular-nums">
              {score.toLocaleString()}
            </div>
          </div>
        </div>

        {/* 60-Second Rush Banner */}
        {isRush && (
          <div
            className={`rounded-2xl p-4 border flex items-center justify-between transition ${
              rushTimeLeft <= 10
                ? 'bg-rose-50 border-rose-300 text-rose-700'
                : 'bg-white border-pink-200 text-[#BE185D] shadow-sm'
            }`}
          >
            <div className="flex items-center gap-2.5 font-semibold text-sm sm:text-base">
              <Clock className="w-5 h-5 text-[#EC4899]" />
              <span>โหมดรัวท่อนฮุก 60 วิ — ตอบให้ไวที่สุด!</span>
            </div>
            <span className="text-3xl font-extrabold font-mono tabular-nums">{rushTimeLeft}s</span>
          </div>
        )}

        {/* 2-Column Spacious Desktop Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT MAIN STAGE (8 cols) */}
          <div className="lg:col-span-8 rounded-3xl bg-white border border-pink-100 p-6 sm:p-8 shadow-sm shadow-pink-200/30 space-y-6">
            {/* Mystery Disc / Reveal Stage */}
            <div className="flex flex-col sm:flex-row items-center gap-5 p-5 rounded-2xl bg-gradient-to-r from-[#FFF5F9] via-[#FFF9FC] to-white border border-pink-100">
              {phase === 'reveal' && currentSong.artworkUrl ? (
                <img
                  src={currentSong.artworkUrl}
                  alt={currentSong.title}
                  className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl object-cover shadow-md shrink-0"
                />
              ) : (
                <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-gradient-to-tr from-[#F43F85] via-[#EC4899] to-[#F9A8D4] flex items-center justify-center shadow-lg shadow-pink-500/20 shrink-0">
                  <Disc3 className="w-12 h-12 text-white/95" />
                </div>
              )}

              <div className="flex-1 min-w-0 text-center sm:text-left">
                {phase === 'reveal' ? (
                  <>
                    <div className="inline-block text-[11px] uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-pink-100 text-[#BE185D] font-bold mb-1.5">
                      เฉลยเพลง
                    </div>
                    <h3 className="text-2xl sm:text-3xl font-extrabold text-[#231924] leading-tight truncate">
                      {currentSong.title}
                    </h3>
                    <p className="text-slate-600 text-base mt-0.5 truncate">{currentSong.artist}</p>
                    <div className="flex flex-wrap justify-center sm:justify-start gap-2 mt-2.5">
                      {currentSong.releaseYear && (
                        <span className="text-xs px-2.5 py-0.5 rounded-full bg-white border border-pink-100 text-slate-600">
                          ปี {currentSong.releaseYear}
                        </span>
                      )}
                      {currentSong.genre && (
                        <span className="text-xs px-2.5 py-0.5 rounded-full bg-pink-50 text-[#BE185D] border border-pink-200">
                          {currentSong.genre}
                        </span>
                      )}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-white border border-pink-200 text-[#BE185D] mb-2">
                      <Target className="w-3.5 h-3.5 text-[#EC4899]" />
                      ตอบถูกตอนนี้ได้ {potentialPoints} / 10 คะแนน
                    </div>
                    <h3 className="text-xl sm:text-2xl font-bold text-[#231924]">
                      เพลงนี้คือเพลงอะไร?
                    </h3>
                    <p className="text-sm text-slate-500 mt-1">
                      {isFlash01
                        ? 'ฟังเสี้ยววินาที 0.1 วิ แล้วเลือกคำตอบที่ใช่จาก 4 ช้อยส์ด้านล่าง!'
                        : 'กดฟังอินโทรแล้วพิมพ์ชื่อเพลงลงในช่องด้านล่าง (มีระบบช่วยแนะนำชื่อเพลง)'}
                    </p>
                  </>
                )}
              </div>
            </div>

            {/* Step Indicator */}
            {!isRush && phase === 'playing' && (
              <div className="grid grid-cols-5 gap-2.5">
                {activeSteps.map((sec, idx) => (
                  <div
                    key={sec}
                    className={`py-2.5 rounded-xl text-center text-xs sm:text-sm font-bold border transition ${
                      idx < stepIdx
                        ? 'bg-pink-50 border-pink-200 text-[#BE185D]'
                        : idx === stepIdx
                        ? 'bg-gradient-to-r from-[#F43F85] to-[#EC4899] border-transparent text-white shadow-md shadow-pink-500/20'
                        : 'bg-[#FFFBFD] border-pink-100 text-slate-400'
                    }`}
                  >
                    {sec} วิ
                  </div>
                ))}
              </div>
            )}

            {/* Audio Player */}
            <AudioSnippetPlayer
              previewUrl={currentSong.previewUrl}
              maxDurationSec={currentMaxSec}
              autoPlay={true}
              fullMode={isRush || phase === 'reveal'}
              maxPlaysPerStep={isRush || isFlash01 ? undefined : 3}
              onPlaysExhaustedChange={setPlaysExhausted}
            />

            {/* Feedback Toast */}
            {feedback && (
              <div
                className={`px-4 py-3.5 rounded-2xl text-sm font-medium flex items-center gap-2.5 border ${
                  feedback.type === 'correct'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : feedback.type === 'artist'
                    ? 'bg-amber-50 border-amber-200 text-amber-800'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}
              >
                {feedback.type === 'correct' ? (
                  <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" />
                ) : feedback.type === 'artist' ? (
                  <Sparkles className="w-5 h-5 shrink-0 text-amber-600" />
                ) : (
                  <XCircle className="w-5 h-5 shrink-0 text-rose-600" />
                )}
                <span>{feedback.text}</span>
              </div>
            )}

            {/* Multiple-Choice Grid for 0.1s Mode (visible both during playing & reveal to highlight right/wrong) */}
            {isFlash01 && choices.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {choices.map((choice, idx) => {
                  const isCorrectChoice = String(choice.id) === String(currentSong.id);
                  const isPicked = selectedChoiceId === choice.id;
                  let cardStyle =
                    'bg-[#FFF9FC] hover:bg-pink-50 border-pink-200/80 hover:border-[#EC4899] text-[#231924] cursor-pointer';
                  if (phase === 'reveal') {
                    if (isCorrectChoice) {
                      cardStyle = 'bg-emerald-50 border-2 border-emerald-500 text-emerald-900 shadow-sm';
                    } else if (isPicked && !isCorrectChoice) {
                      cardStyle = 'bg-rose-50 border-2 border-rose-400 text-rose-900';
                    } else {
                      cardStyle = 'bg-slate-50/70 border-slate-200 text-slate-400 opacity-60';
                    }
                  }
                  return (
                    <button
                      key={`${choice.id}-${idx}`}
                      type="button"
                      disabled={phase !== 'playing'}
                      onClick={() => handleSelectChoice(choice)}
                      className={`p-4 rounded-2xl border text-left flex items-center gap-3.5 transition-all ${cardStyle}`}
                    >
                      <span
                        className={`w-9 h-9 rounded-xl font-display font-extrabold text-sm flex items-center justify-center shrink-0 ${
                          phase === 'reveal' && isCorrectChoice
                            ? 'bg-emerald-500 text-white'
                            : phase === 'reveal' && isPicked && !isCorrectChoice
                            ? 'bg-rose-500 text-white'
                            : 'bg-pink-100 text-[#BE185D]'
                        }`}
                      >
                        {CHOICE_LABELS[idx]}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="font-bold text-sm sm:text-base truncate">
                          {choice.cleanTitle || choice.title}
                        </div>
                        <div className="text-xs opacity-70 truncate">{choice.artist}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Input & Controls */}
            {phase === 'playing' ? (
              <div className="space-y-3.5">
                {!isFlash01 && (
                  <SongAutocompleteInput
                    autocompletePool={autocompletePool}
                    onSubmitGuess={handleGuess}
                    placeholder="พิมพ์ชื่อเพลง (เช่น นิโคติน, ไม่ได้ตั้งตัว) หรือชื่อศิลปิน..."
                  />
                )}

                <div className="flex items-center justify-between gap-3 pt-1">
                  {!isRush ? (
                    <button
                      type="button"
                      onClick={handleUnlockMore}
                      className={`flex-1 py-3 px-4 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition cursor-pointer ${
                        playsExhausted
                          ? 'bg-gradient-to-r from-[#F43F85] to-[#EC4899] text-white shadow-md shadow-pink-500/25 border border-transparent'
                          : 'bg-[#FFF6FA] hover:bg-pink-100/70 border border-pink-200 text-[#BE185D]'
                      }`}
                    >
                      <FastForward className={`w-4 h-4 ${playsExhausted ? 'text-white' : 'text-[#EC4899]'}`} />
                      {stepIdx < activeSteps.length - 1
                        ? `ฟังเพิ่ม (+เป็น ${activeSteps[stepIdx + 1]} วิ)`
                        : 'ยอมแพ้ / ดูเฉลย'}
                    </button>
                  ) : (
                    <div className="text-xs text-slate-500 flex items-center gap-1.5">
                      <Volume2 className="w-4 h-4 text-[#EC4899]" /> ตอบถูกข้ามไปเพลงถัดไปอัตโนมัติ
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleGiveUp}
                    className="py-3 px-5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-sm font-semibold flex items-center gap-1.5 transition cursor-pointer"
                  >
                    <SkipForward className="w-4 h-4" /> ข้าม
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={advanceToNextSong}
                className="w-full py-4 rounded-2xl bg-gradient-to-r from-[#F43F85] via-[#EC4899] to-[#E11D74] hover:brightness-105 text-white font-bold text-base shadow-lg shadow-pink-500/25 transition cursor-pointer"
              >
                {roundIdx + 1 >= songs.length ? 'ดูสรุปคะแนน 🏆' : 'เพลงถัดไป →'}
              </button>
            )}
          </div>

          {/* RIGHT SIDEBAR: WRONG GUESSES LOG + ROUND PROGRESS (4 cols) */}
          <div className="lg:col-span-4 space-y-5">
            {/* Attempt History Card */}
            <div className="rounded-3xl bg-white border border-pink-100 p-5 shadow-sm shadow-pink-200/25 space-y-3.5">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-[#231924] text-base flex items-center gap-2">
                  <History className="w-4 h-4 text-[#EC4899]" />
                  ประวัติการทายข้อนี้
                </h4>
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-pink-50 text-[#BE185D]">
                  {attempts.length} ครั้ง
                </span>
              </div>

              {attempts.length === 0 ? (
                <div className="rounded-2xl bg-[#FFF8FB] border border-dashed border-pink-200 p-6 text-center text-xs text-slate-400">
                  ยังไม่มีประวัติการทายในข้อนี้
                  <br />
                  คำตอบที่ทายผิดจะแสดงไว้ตรงนี้ให้ดูย้อนหลังได้
                </div>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {attempts.map((a, idx) => (
                    <div
                      key={a.id}
                      className={`flex items-center gap-2.5 p-3 rounded-xl border text-sm ${
                        a.type === 'correct'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : a.type === 'artist'
                          ? 'bg-amber-50 border-amber-200 text-amber-800'
                          : a.type === 'unlock'
                          ? 'bg-pink-50/60 border-pink-100 text-slate-600'
                          : 'bg-rose-50/70 border-rose-200 text-rose-800'
                      }`}
                    >
                      <span className="text-[11px] font-mono opacity-60 w-5 shrink-0">#{idx + 1}</span>
                      {a.type === 'correct' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : a.type === 'artist' ? (
                        <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
                      ) : a.type === 'unlock' ? (
                        <FastForward className="w-4 h-4 text-[#EC4899] shrink-0" />
                      ) : (
                        <XCircle className="w-4 h-4 text-rose-500 shrink-0" />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="font-medium truncate">{a.text}</div>
                      </div>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/80 shrink-0">
                        {a.type === 'correct'
                          ? 'ถูก!'
                          : a.type === 'artist'
                          ? 'ถูกศิลปิน'
                          : a.type === 'unlock'
                          ? 'ฟังเพิ่ม'
                          : 'ผิด'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Progress Overview Card */}
            {!isRush && (
              <div className="rounded-3xl bg-white border border-pink-100 p-5 shadow-sm shadow-pink-200/25 space-y-3.5">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-[#231924] text-sm">ความคืบหน้าในรอบนี้</h4>
                  <span className="text-xs font-semibold text-emerald-600">
                    ถูก {correctSoFar} / {history.length} ข้อ
                  </span>
                </div>

                <div className="grid grid-cols-5 gap-2">
                  {songs.map((s, idx) => {
                    const past = history[idx];
                    const isCurrent = idx === roundIdx;
                    return (
                      <div
                        key={`${s.id}-${idx}`}
                        className={`h-9 rounded-xl flex items-center justify-center text-xs font-bold border transition ${
                          past
                            ? past.correct
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                              : 'bg-rose-50 border-rose-200 text-rose-600'
                            : isCurrent
                            ? 'bg-[#EC4899] border-[#EC4899] text-white shadow-sm shadow-pink-500/30'
                            : 'bg-[#FFF8FB] border-pink-100 text-slate-400'
                        }`}
                      >
                        {past ? (past.correct ? '✓' : '✕') : idx + 1}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
