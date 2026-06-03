"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Play, Pause, Volume2, VolumeX, RefreshCw,
  Moon, Camera, CameraOff, Lock
} from "lucide-react";
import { audioInstance } from "@/utils/AudioEngine";
import { useFaceMesh } from "@/utils/useFaceMesh";
import { useWellnessEngine } from "@/utils/useWellnessEngine";
import confetti from "canvas-confetti";

interface FocusTabProps {
  onSessionComplete: (durationMinutes: number) => void;
  useCameraSetting: boolean;
}

const PROMPTS = [
  "Gently soften your gaze.",
  "Feel the natural rhythm of your breath.",
  "Let your shoulders release any tension.",
  "Notice the space between your thoughts.",
  "You are exactly where you need to be.",
  "Allow your eyes to rest, deeply and completely.",
  "Each exhale is a moment of renewal.",
  "Your focus is a gentle flame.",
  "The present moment is enough.",
  "Rest in the stillness within.",
];

const SESSION_DURATION = 1500;

type CameraStatus = "prompt" | "loading" | "active" | "denied" | "unavailable" | "error";

export default function FocusTab({ onSessionComplete, useCameraSetting }: FocusTabProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [timeLeft, setTimeLeft] = useState(SESSION_DURATION);
  const [isRunning, setIsRunning] = useState(false);
  const [hasEnded, setHasEnded] = useState(false);
  const [cameraStatus, setCameraStatus] = useState<CameraStatus>("prompt");
  const [blinkRate, setBlinkRate] = useState(14);
  const [postureScore, setPostureScore] = useState(92);
  const [fatigueLevel, setFatigueLevel] = useState(3);
  const [currentPrompt, setCurrentPrompt] = useState(0);
  const [soundSelected, setSoundSelected] = useState<'mute' | 'rain' | 'static' | 'theta'>('mute');
  const [volume, setVolume] = useState(0.5);
  const [breakActive, setBreakActive] = useState(false);

  useEffect(() => {
    let timer: NodeJS.Timeout | null = null;
    if (isRunning && timeLeft > 0) {
      timer = setInterval(() => setTimeLeft((p) => p - 1), 1000);
    } else if (timeLeft === 0 && isRunning) {
      setIsRunning(false);
      setHasEnded(true);
      const end = Date.now() + 2500;
      const ival = setInterval(() => {
        if (Date.now() > end) { clearInterval(ival); return; }
        confetti({ particleCount: 40, spread: 80, origin: { y: 0.5 }, colors: ["#818cf8", "#34d399", "#c084fc"] });
      }, 200);
      onSessionComplete(25);
    }
    return () => { if (timer) clearInterval(timer); };
  }, [isRunning, timeLeft, onSessionComplete]);

  useEffect(() => {
    if (!isRunning) return;
    const interval = setInterval(() => {
      setCurrentPrompt((p) => (p + 1) % PROMPTS.length);
    }, 8000);
    return () => clearInterval(interval);
  }, [isRunning]);

  const faceMesh = useFaceMesh(videoRef, cameraStatus === "active");

  const wellness = useWellnessEngine({
    blinkRate,
    postureQuality: postureScore,
    sessionActive: cameraStatus === "active",
    breakActive,
    isRunning,
  });

  useEffect(() => {
    if (!breakActive) return;
    const timer = setTimeout(() => setBreakActive(false), 20000);
    return () => clearTimeout(timer);
  }, [breakActive]);

  useEffect(() => {
    if (faceMesh.isLoaded) {
      setBlinkRate(faceMesh.blinkRate);
      setPostureScore(faceMesh.postureQuality);
    }
  }, [faceMesh.blinkRate, faceMesh.postureQuality, faceMesh.isLoaded]);

  useEffect(() => {
    if (faceMesh.isLoaded) return;
    if (!isRunning) {
      setBlinkRate(14);
      setPostureScore(92);
      return;
    }
    const interval = setInterval(() => {
      setBlinkRate((p) => Math.max(8, Math.min(18, p + (Math.random() > 0.5 ? 1 : -1))));
      setPostureScore((p) => Math.max(70, Math.min(100, p + (Math.random() > 0.6 ? 2 : -2))));
    }, 4000);
    return () => clearInterval(interval);
  }, [isRunning, faceMesh.isLoaded]);

  useEffect(() => {
    setFatigueLevel(wellness.fatigueLevel);
  }, [wellness.fatigueLevel]);

  const requestCamera = useCallback(async (signal: AbortSignal) => {
    if (signal.aborted) return;

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraStatus("unavailable");
      return;
    }

    if (!useCameraSetting) {
      setCameraStatus("unavailable");
      return;
    }

    setCameraStatus("loading");

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
      });

      if (signal.aborted) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.onloadedmetadata = () => {
          videoRef.current?.play().catch(() => {});
        };
      }
      setCameraStatus("active");
    } catch (err: unknown) {
      if (signal.aborted) return;
      const domErr = err as DOMException;
      if (domErr.name === "NotAllowedError" || domErr.name === "PermissionDeniedError") {
        setCameraStatus("denied");
      } else if (domErr.name === "NotFoundError" || domErr.name === "DevicesNotFoundError") {
        setCameraStatus("unavailable");
      } else {
        setCameraStatus("error");
      }
    }
  }, [useCameraSetting]);

  useEffect(() => {
    const controller = new AbortController();
    requestCamera(controller.signal);
    return () => {
      controller.abort();
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
    };
  }, [requestCamera]);

  useEffect(() => {
    if (!audioInstance) return;
    if (soundSelected === "mute" || !isRunning) {
      audioInstance.stop();
    } else {
      audioInstance.start(soundSelected);
      audioInstance.setVolume(volume);
    }
  }, [soundSelected, isRunning, volume]);

  const toggleTimer = () => {
    if (!isRunning && hasEnded) setHasEnded(false);
    setIsRunning((p) => !p);
  };

  const resetSession = () => {
    setIsRunning(false);
    setHasEnded(false);
    setTimeLeft(SESSION_DURATION);
    setFatigueLevel(3);
    if (audioInstance) audioInstance.stop();
    setSoundSelected("mute");
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60).toString().padStart(2, "0");
    const s = (secs % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  const progress = 1 - timeLeft / SESSION_DURATION;

  return (
    <div className="w-full h-full overflow-y-auto pb-26 flex flex-col text-white no-scrollbar relative">
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-[300px] h-[300px] rounded-full bg-indigo-500/3 blur-[100px] pointer-events-none" />
      <div className="fixed bottom-0 right-0 w-[200px] h-[200px] rounded-full bg-emerald-500/2 blur-[80px] pointer-events-none" />

      {/* Header */}
      <div className="flex items-center justify-between px-5 pt-5 pb-4 shrink-0 relative z-10">
        <button
          onClick={resetSession}
          className="w-8 h-8 flex items-center justify-center rounded-full border border-white/[0.06] bg-white/[0.01] hover:bg-white/[0.04] transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5 text-white/50" />
        </button>
        <span className="text-xs font-semibold tracking-[0.2em] text-white/60 uppercase">
          Focus
        </span>
        <div className="w-8 h-8" />
      </div>

      <div className="flex-1 flex flex-col gap-4 px-5 relative z-10">
        {/* Camera preview */}
        <div className="relative w-full aspect-[4/3] rounded-2xl overflow-hidden border border-white/[0.05] bg-[#121315] shadow-[0_8px_30px_rgba(0,0,0,0.5)]">
          {/* Background base layer */}
          <div className="absolute inset-0 bg-gradient-to-br from-[#121315] via-[#16171a] to-[#0c0d0e]" />

          {/* Ambient morphing background for non-active states */}
          {cameraStatus !== "active" && (
            <motion.div
              animate={{
                background: [
                  "radial-gradient(circle at 30% 40%, rgba(129,140,248,0.08) 0%, transparent 60%)",
                  "radial-gradient(circle at 70% 60%, rgba(52,211,153,0.06) 0%, transparent 60%)",
                  "radial-gradient(circle at 50% 30%, rgba(129,140,248,0.07) 0%, transparent 60%)",
                  "radial-gradient(circle at 30% 40%, rgba(129,140,248,0.08) 0%, transparent 60%)",
                ],
              }}
              transition={{ repeat: Infinity, duration: 10, ease: "easeInOut" }}
              className="absolute inset-0"
            />
          )}

          {/* Video feed */}
          {cameraStatus === "active" && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.8 }}
              className="absolute inset-0"
            >
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="absolute inset-0 w-full h-full object-cover scale-105"
              />
            </motion.div>
          )}

          {/* Status overlays for non-active states */}
          {cameraStatus !== "active" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center z-10">
              {cameraStatus === "loading" && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex flex-col items-center gap-3"
                >
                  <motion.div
                    animate={{ scale: [1, 1.15, 1], opacity: [0.4, 0.8, 0.4] }}
                    transition={{ repeat: Infinity, duration: 2.5, ease: "easeInOut" }}
                    className="w-14 h-14 rounded-full border-2 border-indigo-400/30 flex items-center justify-center"
                  >
                    <Camera className="w-6 h-6 text-indigo-300/60" />
                  </motion.div>
                  <span className="text-[10px] font-medium text-white/35 tracking-wider">
                    Awakening camera
                  </span>
                </motion.div>
              )}

              {cameraStatus === "denied" && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex flex-col items-center gap-3"
                >
                  <div className="w-14 h-14 rounded-full bg-rose-500/10 border border-rose-500/15 flex items-center justify-center">
                    <Lock className="w-6 h-6 text-rose-300/70" />
                  </div>
                  <div className="text-center">
                    <p className="text-[10px] font-semibold text-white/40 tracking-wider mb-1">
                      Camera access off
                    </p>
                    <p className="text-[8px] text-white/25 max-w-[180px] leading-relaxed">
                      Camera permission was denied. Enable it in your browser settings to use live preview.
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      if (streamRef.current) {
                        streamRef.current.getTracks().forEach((t) => t.stop());
                        streamRef.current = null;
                      }
                      setCameraStatus("prompt");
                    }}
                    className="px-4 py-1.5 rounded-full bg-white/[0.04] border border-white/[0.08] text-[9px] font-semibold text-white/50 hover:text-white/70 hover:bg-white/[0.06] transition-colors tracking-wider mt-0.5"
                  >
                    Try again
                  </button>
                </motion.div>
              )}

              {cameraStatus === "unavailable" && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex flex-col items-center gap-3"
                >
                  <div className="w-14 h-14 rounded-full bg-white/[0.03] border border-white/[0.06] flex items-center justify-center">
                    <CameraOff className="w-6 h-6 text-white/30" />
                  </div>
                  <div className="text-center">
                    <p className="text-[10px] font-semibold text-white/40 tracking-wider mb-1">
                      No camera detected
                    </p>
                    <p className="text-[8px] text-white/25 max-w-[180px] leading-relaxed">
                      Connect a camera to enable live posture preview during your session.
                    </p>
                  </div>
                </motion.div>
              )}

              {cameraStatus === "error" && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex flex-col items-center gap-3"
                >
                  <div className="w-14 h-14 rounded-full bg-amber-500/10 border border-amber-500/15 flex items-center justify-center">
                    <CameraOff className="w-6 h-6 text-amber-300/70" />
                  </div>
                  <div className="text-center">
                    <p className="text-[10px] font-semibold text-white/40 tracking-wider mb-1">
                      Camera unavailable
                    </p>
                    <p className="text-[8px] text-white/25 max-w-[180px] leading-relaxed">
                      Another app may be using your camera. Close it and try again.
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setCameraStatus("prompt");
                    }}
                    className="px-4 py-1.5 rounded-full bg-white/[0.04] border border-white/[0.08] text-[9px] font-semibold text-white/50 hover:text-white/70 hover:bg-white/[0.06] transition-colors tracking-wider mt-0.5"
                  >
                    Retry
                  </button>
                </motion.div>
              )}
            </div>
          )}

          {/* Live indicator (always on top) */}
          {cameraStatus === "active" && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="absolute top-3 left-3 z-20 flex items-center gap-1.5"
            >
              <motion.span
                animate={{ opacity: [1, 0.3, 1] }}
                transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
                className="w-[5px] h-[5px] rounded-full bg-emerald-400"
              />
              <span className="text-[7px] font-semibold text-white/35 uppercase tracking-[0.15em]">
                Live
              </span>
            </motion.div>
          )}

          <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/20 via-emerald-500/5 to-rose-500/10 mix-blend-soft-light" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0c0d0e]/90 via-transparent to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0c0d0e]/30 via-transparent to-[#0c0d0e]/60" />

          <div className="absolute inset-0 shadow-[inset_0_0_60px_rgba(0,0,0,0.5)] pointer-events-none rounded-2xl" />

          <motion.div
            animate={isRunning ? {
              boxShadow: [
                "inset 0 0 40px rgba(129,140,248,0.05)",
                "inset 0 0 60px rgba(129,140,248,0.1)",
                "inset 0 0 40px rgba(129,140,248,0.05)",
              ],
            } : {}}
            transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
            className="absolute inset-0 rounded-2xl pointer-events-none"
          />

          {/* Timer */}
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center"
            >
              <span className="text-[9px] font-semibold tracking-[0.25em] text-white/40 uppercase mb-1.5">
                {hasEnded ? "Session complete" : isRunning ? "In session" : "Ready to begin"}
              </span>
              <motion.span
                key={timeLeft}
                initial={{ opacity: 0.6 }}
                animate={{ opacity: 1 }}
                className="text-[56px] font-extrabold tracking-tight text-white/95 font-mono leading-none"
              >
                {formatTime(timeLeft)}
              </motion.span>
            </motion.div>
          </div>

          {/* Prompt */}
          <AnimatePresence mode="wait">
            {isRunning && (
              <motion.div
                key={currentPrompt}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.8, ease: "easeInOut" }}
                className="absolute bottom-5 left-6 right-6"
              >
                <p className="text-sm text-white/60 font-light tracking-wide text-center leading-relaxed">
                  {PROMPTS[currentPrompt]}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Progress bar */}
        {isRunning && (
          <div className="h-[2px] w-full bg-white/[0.04] rounded-full overflow-hidden">
            <motion.div
              animate={{ width: `${progress * 100}%` }}
              transition={{ duration: 1 }}
              className="h-full bg-gradient-to-r from-indigo-400 to-emerald-400 rounded-full"
            />
          </div>
        )}

        {/* Wellness metrics */}
        <div className="grid grid-cols-3 gap-2.5">
          {/* Wellness */}
          <div className="bg-[#121315] border border-white/[0.04] rounded-xl px-3 py-3 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-16 h-16 bg-emerald-500/[0.02] rounded-full blur-2xl pointer-events-none" />
            <div className="flex items-center gap-1.5 mb-2 relative z-10">
              <span className="text-[7px] font-semibold text-white/30 uppercase tracking-widest">
                Wellness
              </span>
            </div>
            <div className="flex items-center gap-2 relative z-10">
              <motion.div
                key={wellness.wellnessScore}
                initial={{ scale: 1.3, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 250, damping: 16 }}
                className="text-xl font-extrabold tracking-tight text-white"
              >
                {wellness.wellnessScore}
              </motion.div>
            </div>
            <div className="mt-1.5 h-[2px] w-full bg-white/[0.04] rounded-full overflow-hidden relative z-10">
              <motion.div
                animate={{ width: `${(wellness.wellnessScore / 92) * 100}%` }}
                transition={{ duration: 1 }}
                className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-300"
              />
            </div>
          </div>

          {/* Focus */}
          <div className="bg-[#121315] border border-white/[0.04] rounded-xl px-3 py-3 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-16 h-16 bg-indigo-500/[0.02] rounded-full blur-2xl pointer-events-none" />
            <div className="flex items-center gap-1.5 mb-2 relative z-10">
              <span className="text-[7px] font-semibold text-white/30 uppercase tracking-widest">
                Focus
              </span>
            </div>
            <div className="flex items-center gap-2 relative z-10">
              <span className="text-xl font-extrabold tracking-tight text-white">
                {wellness.focusQuality}
              </span>
              <span className="text-[10px] text-white/30 font-medium">%</span>
            </div>
            <div className="mt-1.5 h-[2px] w-full bg-white/[0.04] rounded-full overflow-hidden relative z-10">
              <motion.div
                animate={{ width: `${wellness.focusQuality}%` }}
                transition={{ duration: 1 }}
                className="h-full rounded-full bg-gradient-to-r from-indigo-400 to-indigo-300"
              />
            </div>
          </div>

          {/* Fatigue */}
          <div className="bg-[#121315] border border-white/[0.04] rounded-xl px-3 py-3 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-16 h-16 bg-rose-500/[0.02] rounded-full blur-2xl pointer-events-none" />
            <div className="flex items-center gap-1.5 mb-2 relative z-10">
              <Moon className="w-[14px] h-[14px] text-rose-300/60" />
              <span className="text-[7px] font-semibold text-white/30 uppercase tracking-widest">
                Fatigue
              </span>
            </div>
            <div className="flex items-baseline gap-1 relative z-10 mb-2">
              <span className="text-xl font-extrabold tracking-tight text-white">
                {Math.round(fatigueLevel)}
              </span>
              <span className="text-[7px] text-white/25 font-medium">/10</span>
            </div>
            <div className="h-1 w-full bg-white/[0.04] rounded-full overflow-hidden relative z-10">
              <motion.div
                animate={{ width: `${(fatigueLevel / 10) * 100}%` }}
                transition={{ duration: 1 }}
                className="h-full rounded-full bg-gradient-to-r from-rose-400 to-amber-300"
              />
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="flex flex-col items-center gap-4 mt-1">
          <motion.button
            onClick={toggleTimer}
            whileTap={{ scale: 0.94 }}
            className="w-[68px] h-[68px] rounded-full bg-white/[0.04] border border-white/[0.08] hover:bg-white/[0.06] hover:border-white/[0.12] flex items-center justify-center transition-all duration-200 shadow-[0_0_30px_rgba(255,255,255,0.02)]"
          >
            {isRunning ? (
              <Pause className="w-7 h-7 text-white/80 fill-white/80" />
            ) : (
              <Play className="w-7 h-7 text-white/80 fill-white/80 ml-0.5" />
            )}
          </motion.button>

          {isRunning && !breakActive && (
            <motion.button
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              onClick={() => setBreakActive(true)}
              className="px-4 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/15 text-[9px] font-semibold text-emerald-300/80 hover:bg-emerald-500/15 transition-colors tracking-wider"
            >
              Take a break
            </motion.button>
          )}
          {isRunning && breakActive && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-[9px] font-semibold text-emerald-300/60 tracking-wider"
            >
              Eyes at rest
            </motion.div>
          )}

          <div className="flex items-center gap-3 w-full max-w-[280px]">
            <select
              value={soundSelected}
              onChange={(e) => setSoundSelected(e.target.value as any)}
              disabled={!isRunning}
              className="flex-1 bg-[#18191c] border border-white/[0.06] text-[10px] font-semibold text-white/60 rounded-lg px-2.5 py-2 focus:outline-none disabled:opacity-25 appearance-none cursor-pointer transition-opacity"
              style={{
                backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%236b7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e")`,
                backgroundPosition: `right 8px center`,
                backgroundSize: `14px`,
                backgroundRepeat: `no-repeat`,
                paddingRight: `30px`,
              }}
            >
              <option value="mute">Silent</option>
              <option value="rain">Rain</option>
              <option value="static">Soft Haze</option>
              <option value="theta">Theta Waves</option>
            </select>

            {soundSelected !== "mute" && isRunning && (
              <div className="flex items-center gap-2 flex-1">
                <VolumeX className="w-3 h-3 text-white/25 shrink-0" />
                <input
                  type="range"
                  min="0" max="1" step="0.05"
                  value={volume}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    setVolume(v);
                    if (audioInstance) audioInstance.setVolume(v);
                  }}
                  className="w-full h-1 bg-white/10 rounded-full appearance-none accent-indigo-400 cursor-pointer"
                />
                <Volume2 className="w-3 h-3 text-white/25 shrink-0" />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
