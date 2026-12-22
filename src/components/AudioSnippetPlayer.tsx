import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Play, Pause, Volume2, VolumeX, RotateCcw, Lock } from 'lucide-react';

interface AudioSnippetPlayerProps {
  previewUrl: string;
  maxDurationSec: number;
  autoPlay?: boolean;
  fullMode?: boolean;
  maxPlaysPerStep?: number; // e.g., 3 listens per unlocked duration step
  accentClass?: string;
  onAudioError?: () => void;
  onPlaysExhaustedChange?: (exhausted: boolean) => void;
}

export const AudioSnippetPlayer: React.FC<AudioSnippetPlayerProps> = ({
  previewUrl,
  maxDurationSec,
  autoPlay = false,
  fullMode = false,
  maxPlaysPerStep,
  accentClass = 'from-[#F43F85] to-[#EC4899]',
  onAudioError,
  onPlaysExhaustedChange,
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const barFillRef = useRef<HTMLDivElement | null>(null);
  const timeTextRef = useRef<HTMLSpanElement | null>(null);
  const prevLimitRef = useRef<number>(maxDurationSec);
  const prevUrlRef = useRef<string>(previewUrl);

  const [isPlaying, setIsPlaying] = useState(false);
  const [playsUsed, setPlaysUsed] = useState(0);
  const [volume, setVolume] = useState(() => {
    const saved = localStorage.getItem('songarai_volume');
    return saved ? Math.min(1, Math.max(0, Number(saved))) : 0.75;
  });
  const [muted, setMuted] = useState(false);
  const [isReady, setIsReady] = useState(false);

  const stopTimerRef = useRef<number | null>(null);
  const effectiveLimit = fullMode ? 30 : maxDurationSec;
  const totalBarPct = Math.min(100, Math.max(4, (effectiveLimit / 30) * 100));
  const hasLimit = !fullMode && typeof maxPlaysPerStep === 'number' && maxPlaysPerStep > 0;
  const playsLeft = hasLimit ? Math.max(0, maxPlaysPerStep! - playsUsed) : Infinity;
  const isExhausted = hasLimit && playsLeft <= 0 && !isPlaying;

  const formatTime = useCallback(
    (t: number) => (effectiveLimit < 1 ? t.toFixed(2) : t.toFixed(1)),
    [effectiveLimit]
  );

  useEffect(() => {
    onPlaysExhaustedChange?.(isExhausted);
  }, [isExhausted, onPlaysExhaustedChange]);

  const updateDomProgress = useCallback(
    (t: number) => {
      const pct = Math.min(100, (t / Math.max(0.05, effectiveLimit)) * 100);
      if (barFillRef.current) {
        const widthPct = fullMode ? pct : (pct * totalBarPct) / 100;
        barFillRef.current.style.width = `${widthPct}%`;
      }
      if (timeTextRef.current) {
        timeTextRef.current.textContent = `${formatTime(t)}s / ${effectiveLimit}s`;
      }
    },
    [effectiveLimit, fullMode, totalBarPct, formatTime]
  );

  const stopPlayback = useCallback(() => {
    const audio = audioRef.current;
    if (audio) audio.pause();
    setIsPlaying(false);
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (stopTimerRef.current) {
      clearTimeout(stopTimerRef.current);
      stopTimerRef.current = null;
    }
  }, []);

  const startFromBeginning = useCallback(
    (consumePlay = true) => {
      const audio = audioRef.current;
      if (!audio) return;
      if (consumePlay && hasLimit && playsUsed >= maxPlaysPerStep!) return;
      audio.currentTime = 0;
      audio.volume = muted ? 0 : volume;
      updateDomProgress(0);
      audio
        .play()
        .then(() => {
          setIsPlaying(true);
          if (consumePlay && hasLimit) {
            setPlaysUsed((c) => c + 1);
          }
        })
        .catch(() => setIsPlaying(false));
    },
    [muted, volume, updateDomProgress, hasLimit, playsUsed, maxPlaysPerStep]
  );

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = muted ? 0 : volume;
    localStorage.setItem('songarai_volume', String(volume));
  }, [volume, muted]);

  // Reset when previewUrl changes
  useEffect(() => {
    stopPlayback();
    updateDomProgress(0);
    setIsReady(false);
    setPlaysUsed(0);
    const audio = audioRef.current;
    if (!audio) return;
    audio.src = previewUrl;
    audio.load();

    if (autoPlay) {
      const tryPlay = () => {
        audio.currentTime = 0;
        audio.volume = muted ? 0 : volume;
        audio
          .play()
          .then(() => {
            setIsPlaying(true);
            if (!fullMode && typeof maxPlaysPerStep === 'number' && maxPlaysPerStep > 0) {
              setPlaysUsed(1);
            }
          })
          .catch(() => setIsPlaying(false));
      };
      audio.addEventListener('canplay', tryPlay, { once: true });
      return () => audio.removeEventListener('canplay', tryPlay);
    }
  }, [previewUrl, autoPlay]);

  // Monitor playback time without React re-renders (+ precise timeout for sub-second clips like 0.1s)
  useEffect(() => {
    if (!isPlaying) return;

    if (!fullMode && effectiveLimit <= 1) {
      stopTimerRef.current = window.setTimeout(() => {
        const audio = audioRef.current;
        if (audio) {
          audio.pause();
          audio.currentTime = 0;
        }
        updateDomProgress(0);
        setIsPlaying(false);
      }, Math.round(effectiveLimit * 1000));
    }

    const tick = () => {
      const audio = audioRef.current;
      if (!audio) return;
      const t = audio.currentTime;
      if (t >= effectiveLimit || audio.ended) {
        audio.pause();
        audio.currentTime = 0;
        updateDomProgress(0);
        setIsPlaying(false);
        return;
      }
      updateDomProgress(t);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (stopTimerRef.current) {
        clearTimeout(stopTimerRef.current);
        stopTimerRef.current = null;
      }
    };
  }, [isPlaying, effectiveLimit, fullMode, updateDomProgress]);

  // Auto-play & reset 3-play counter immediately when unlocking more seconds on the same song!
  useEffect(() => {
    const sameSong = prevUrlRef.current === previewUrl;
    const expanded = maxDurationSec > prevLimitRef.current;
    prevUrlRef.current = previewUrl;
    prevLimitRef.current = maxDurationSec;

    if (sameSong && expanded && !fullMode) {
      setPlaysUsed(0);
      const audio = audioRef.current;
      if (audio) {
        audio.currentTime = 0;
        audio.volume = muted ? 0 : volume;
        updateDomProgress(0);
        audio
          .play()
          .then(() => {
            setIsPlaying(true);
            if (typeof maxPlaysPerStep === 'number' && maxPlaysPerStep > 0) {
              setPlaysUsed(1);
            }
          })
          .catch(() => setIsPlaying(false));
      }
    } else {
      const t = audioRef.current?.currentTime || 0;
      updateDomProgress(t);
    }
  }, [maxDurationSec, previewUrl, fullMode, muted, volume, maxPlaysPerStep, updateDomProgress]);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      stopPlayback();
    } else {
      if (isExhausted) return;
      startFromBeginning(true);
    }
  };

  return (
    <div className="w-full rounded-2xl bg-[#FFF6FA] border border-pink-100 p-4 sm:p-5">
      <audio
        ref={audioRef}
        preload="auto"
        onCanPlay={() => setIsReady(true)}
        onError={() => onAudioError?.()}
      />

      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={togglePlay}
          disabled={isExhausted}
          className={`shrink-0 w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center transition-all ${
            isExhausted
              ? 'bg-pink-200/80 text-pink-400 cursor-not-allowed'
              : `bg-gradient-to-tr ${accentClass} text-white shadow-md shadow-pink-500/25 hover:brightness-105 active:scale-95 cursor-pointer`
          }`}
          title={
            isExhausted
              ? 'ฟังครบ 3 ครั้งแล้ว กด "ฟังเพิ่ม" เพื่อปลดล็อกเวลาเพิ่ม'
              : isPlaying
              ? 'หยุดชั่วคราว'
              : 'เล่นเพลง'
          }
        >
          {isExhausted ? (
            <Lock className="w-6 h-6" />
          ) : isPlaying ? (
            <Pause className="w-6 h-6 fill-current" />
          ) : (
            <Play className="w-6 h-6 fill-current ml-0.5" />
          )}
        </button>

        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
            <div className="flex items-center gap-2.5">
              <div className="flex items-end gap-[3px] h-4">
                {[1, 2, 3, 4, 5].map((i) => (
                  <span
                    key={i}
                    className={`w-[3px] rounded-full bg-gradient-to-t ${accentClass} origin-bottom ${
                      isPlaying ? `h-4 animate-eq-${i}` : 'h-1.5 opacity-35'
                    }`}
                  />
                ))}
              </div>
              <span className={`text-xs sm:text-sm font-medium ${isExhausted ? 'text-rose-600' : 'text-slate-700'}`}>
                {isExhausted
                  ? 'ครบ 3 ครั้งแล้ว — กด "ฟังเพิ่ม" เพื่อฟังต่อ'
                  : isPlaying
                  ? fullMode
                    ? 'กำลังเล่นเพลง...'
                    : `กำลังเล่นอินโทร ${effectiveLimit} วิ`
                  : isReady
                  ? fullMode
                    ? 'กดเพื่อฟังเพลง'
                    : `ปลดล็อกแล้ว ${effectiveLimit} วินาที`
                  : 'กำลังโหลดเสียง...'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {hasLimit && (
                <span
                  className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                    playsLeft === 0
                      ? 'bg-rose-50 border-rose-200 text-rose-600'
                      : 'bg-white border-pink-200 text-[#BE185D]'
                  }`}
                >
                  เหลือ {playsLeft} / {maxPlaysPerStep} ครั้ง
                </span>
              )}
              <button
                type="button"
                disabled={isExhausted}
                onClick={() => startFromBeginning(true)}
                className="p-1.5 rounded-lg text-pink-400 hover:text-pink-600 hover:bg-pink-100/70 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                title="เล่นใหม่ตั้งแต่ต้น"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <span ref={timeTextRef} className="text-xs font-mono text-slate-500 tabular-nums">
                0.0s / {effectiveLimit}s
              </span>
            </div>
          </div>

          <div className="relative h-2.5 rounded-full bg-pink-100 overflow-hidden">
            {!fullMode && (
              <div
                className="absolute inset-y-0 left-0 bg-pink-200 transition-all duration-200"
                style={{ width: `${totalBarPct}%` }}
              />
            )}
            <div
              ref={barFillRef}
              className={`absolute inset-y-0 left-0 bg-gradient-to-r ${accentClass} rounded-full`}
              style={{ width: '0%' }}
            />
          </div>

          <div className="flex items-center justify-end gap-2 mt-2.5">
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              className="text-pink-400 hover:text-pink-600 transition-colors cursor-pointer"
            >
              {muted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={muted ? 0 : volume}
              onChange={(e) => {
                setMuted(false);
                setVolume(Number(e.target.value));
              }}
              className="w-24 accent-pink-500 h-1 bg-pink-200 rounded-lg cursor-pointer"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
