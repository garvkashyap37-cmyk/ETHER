"use client";

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Eye, Sparkles, ShieldCheck, Camera, CheckCircle2, Laptop, Moon, Coffee, Users, Headphones, Leaf, Wind, Heart, Star, Zap, ArrowRight } from "lucide-react";

interface OnboardingProps {
  onComplete: (data: {
    screenTime: string;
    workStyle: string;
    goals: string[];
    useCamera: boolean;
    initialScore: number;
  }) => void;
}

// ─── Motion Variants ────────────────────────────────────────────────────────
const pageVariants = {
  enter: (dir: number) => ({
    x: dir > 0 ? 40 : -40,
    opacity: 0,
    scale: 0.98,
  }),
  center: {
    x: 0,
    opacity: 1,
    scale: 1,
  },
  exit: (dir: number) => ({
    x: dir > 0 ? -40 : 40,
    opacity: 0,
    scale: 0.98,
  }),
};

const pageTransition = {
  type: "spring" as const,
  stiffness: 280,
  damping: 30,
};

// ─── Step Progress Bar ────────────────────────────────────────────────────────
function ProgressBar({ current, total }: { current: number; total: number }) {
  return (
    <div className="flex items-center gap-1.5 px-6 pt-4 pb-2 shrink-0">
      {Array.from({ length: total }).map((_, i) => (
        <motion.div
          key={i}
          className="h-[3px] rounded-full flex-1 overflow-hidden bg-white/[0.06]"
        >
          <motion.div
            initial={{ width: i < current ? "100%" : "0%" }}
            animate={{ width: i < current ? "100%" : "0%" }}
            transition={{ duration: 0.5, ease: "easeOut", delay: i < current ? 0 : 0 }}
            className="h-full bg-indigo-400 rounded-full"
          />
        </motion.div>
      ))}
    </div>
  );
}

// ─── Animated Orbiting Rings ──────────────────────────────────────────────────
function OrbitRings({ color = "indigo", size = 160 }: { color?: string; size?: number }) {
  const colors: Record<string, string> = {
    indigo: "border-indigo-500/20",
    emerald: "border-emerald-500/20",
    rose: "border-rose-500/20",
    amber: "border-amber-500/20",
    violet: "border-violet-500/20",
  };

  return (
    <div
      className="relative flex items-center justify-center"
      style={{ width: size, height: size }}
    >
      {/* Outer halo glow */}
      <div
        className={`absolute inset-0 rounded-full blur-[40px] opacity-10`}
        style={{ background: `var(--tw-${color}-500, #818cf8)` }}
      />
      {/* Rings */}
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ repeat: Infinity, duration: 35, ease: "linear" }}
        className={`absolute inset-0 rounded-full border border-dashed ${colors[color]} opacity-60`}
      />
      <motion.div
        animate={{ rotate: -360 }}
        transition={{ repeat: Infinity, duration: 22, ease: "linear" }}
        className={`absolute inset-5 rounded-full border ${colors[color]}`}
      />
      <div className={`absolute inset-10 rounded-full border ${colors[color]} opacity-40`} />
    </div>
  );
}

// ─── Score Reveal Ring ────────────────────────────────────────────────────────
function ScoreRing({ score, label }: { score: number; label: string }) {
  const [displayScore, setDisplayScore] = useState(0);
  const circumference = 2 * Math.PI * 58;
  const strokeDashoffset = circumference - (circumference * displayScore) / 100;

  useEffect(() => {
    const timer = setTimeout(() => {
      let count = 0;
      const increment = setInterval(() => {
        count += 2;
        setDisplayScore(Math.min(count, score));
        if (count >= score) clearInterval(increment);
      }, 25);
    }, 600);
    return () => clearTimeout(timer);
  }, [score]);

  return (
    <div className="relative w-40 h-40 flex items-center justify-center">
      <svg className="w-full h-full transform -rotate-90" viewBox="0 0 140 140">
        <circle cx="70" cy="70" r="58" fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="6" />
        <motion.circle
          cx="70"
          cy="70"
          r="58"
          fill="none"
          stroke="url(#scoreGradient)"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset }}
          transition={{ duration: 2, delay: 0.5, ease: "easeOut" }}
        />
        <defs>
          <linearGradient id="scoreGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#818cf8" />
            <stop offset="100%" stopColor="#34d399" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute flex flex-col items-center justify-center text-center">
        <motion.span
          className="text-4xl font-extrabold text-white tracking-tight tabular-nums"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
        >
          {displayScore}
        </motion.span>
        <span className="text-[10px] text-white/40 font-semibold uppercase tracking-widest mt-0.5">
          {label}
        </span>
      </div>
    </div>
  );
}

// ─── Main Onboarding Component ────────────────────────────────────────────────
export default function Onboarding({ onComplete }: OnboardingProps) {
  const [step, setStep] = useState(0); // 0-indexed: 0=Welcome, 1=Screen, 2=WorkStyle, 3=Goals, 4=Camera, 5=Score
  const [direction, setDirection] = useState(1);

  const [screenTime, setScreenTime] = useState("");
  const [workStyle, setWorkStyle] = useState("");
  const [goals, setGoals] = useState<string[]>([]);
  const [useCamera, setUseCamera] = useState<boolean | null>(null);
  const [isCameraLoading, setIsCameraLoading] = useState(false);
  const [scoreReady, setScoreReady] = useState(false);
  const [computedScore, setComputedScore] = useState(74);

  const TOTAL_STEPS = 6;

  const goNext = () => {
    setDirection(1);
    setStep((s) => Math.min(s + 1, TOTAL_STEPS - 1));
  };

  const goPrev = () => {
    setDirection(-1);
    setStep((s) => Math.max(s - 1, 0));
  };

  const toggleGoal = (g: string) => {
    setGoals((prev) =>
      prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g]
    );
  };

  const handleCameraApprove = async () => {
    setIsCameraLoading(true);
    setUseCamera(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      stream.getTracks().forEach((t) => t.stop());
    } catch {
      setUseCamera(false);
    }
    await new Promise((r) => setTimeout(r, 800));
    setIsCameraLoading(false);
    advanceToScore();
  };

  const handleCameraSkip = async () => {
    setIsCameraLoading(true);
    setUseCamera(false);
    await new Promise((r) => setTimeout(r, 600));
    setIsCameraLoading(false);
    advanceToScore();
  };

  const advanceToScore = () => {
    // Compute a wellness score based on user inputs
    let base = 70;
    if (screenTime === "Under 4 hours") base += 8;
    else if (screenTime === "4–8 hours") base += 4;
    if (workStyle === "Deep Focus") base += 4;
    base += Math.min(goals.length * 2, 8);
    if (useCamera) base += 4;
    setComputedScore(Math.min(base, 96));
    setDirection(1);
    setStep(5);
    setTimeout(() => setScoreReady(true), 400);
  };

  const screenTimeOptions = [
    { label: "Under 4 hours", sublabel: "Light usage", icon: "🌿" },
    { label: "4–8 hours", sublabel: "Moderate load", icon: "⚡" },
    { label: "8–12 hours", sublabel: "Heavy session", icon: "🔥" },
    { label: "12+ hours", sublabel: "Deep work mode", icon: "🌙" },
  ];

  const workStyleOptions = [
    { label: "Deep Focus", sublabel: "Long uninterrupted blocks", icon: Laptop },
    { label: "Meetings & Calls", sublabel: "High social engagement", icon: Users },
    { label: "Creative Flow", sublabel: "Visual & artistic work", icon: Sparkles },
    { label: "Flexible Rhythm", sublabel: "Task switching & sprints", icon: Wind },
  ];

  const goalOptions = [
    { label: "Ease eye tension", icon: Eye, color: "text-indigo-300" },
    { label: "Better posture", icon: Leaf, color: "text-emerald-300" },
    { label: "Deeper focus", icon: Zap, color: "text-amber-300" },
    { label: "Sleep restoration", icon: Moon, color: "text-violet-300" },
    { label: "Mindful breaks", icon: Coffee, color: "text-rose-300" },
    { label: "Daily presence", icon: Heart, color: "text-pink-300" },
  ];

  const scoreInsights: Record<string, string> = {
    low: "You're carrying a lot right now. Ether will help you find balance, one breath at a time.",
    mid: "You've got good habits forming. A little consistency and you'll feel the shift.",
    high: "You're already in tune. Let's refine your rhythm and deepen your clarity.",
  };
  const insight =
    computedScore >= 85
      ? scoreInsights.high
      : computedScore >= 75
      ? scoreInsights.mid
      : scoreInsights.low;

  return (
    <div className="w-full h-full flex flex-col bg-[#0c0d0e] text-white relative overflow-hidden">
      {/* Ambient glow blobs — positioned absolutely, non-interactive */}
      <motion.div
        key={`glow-${step}`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1 }}
        className="absolute inset-0 pointer-events-none"
      >
        {step === 0 && (
          <>
            <div className="absolute top-[15%] left-1/2 -translate-x-1/2 w-72 h-72 rounded-full bg-indigo-600/8 blur-[90px]" />
            <div className="absolute bottom-[20%] left-1/4 w-40 h-40 rounded-full bg-violet-600/6 blur-[70px]" />
          </>
        )}
        {step === 1 && (
          <div className="absolute top-[20%] right-0 w-56 h-56 rounded-full bg-amber-600/6 blur-[80px]" />
        )}
        {step === 2 && (
          <div className="absolute bottom-[30%] left-0 w-56 h-56 rounded-full bg-emerald-600/6 blur-[80px]" />
        )}
        {step === 3 && (
          <div className="absolute top-[10%] right-0 w-48 h-48 rounded-full bg-rose-600/6 blur-[70px]" />
        )}
        {step === 5 && (
          <>
            <div className="absolute top-[10%] left-1/2 -translate-x-1/2 w-80 h-80 rounded-full bg-emerald-600/8 blur-[90px]" />
            <div className="absolute bottom-[15%] left-1/2 -translate-x-1/2 w-60 h-60 rounded-full bg-indigo-600/6 blur-[80px]" />
          </>
        )}
      </motion.div>

      {/* Progress indicator (hidden on step 0 welcome) */}
      {step > 0 && step < 5 && (
        <ProgressBar current={step} total={TOTAL_STEPS - 1} />
      )}
      {step === 0 && <div className="h-4 shrink-0" />}

      {/* Main content area */}
      <div className="flex-1 overflow-hidden relative">
        <AnimatePresence custom={direction} mode="wait">

          {/* ─── STEP 0: Welcome ─────────────────────────────────────── */}
          {step === 0 && (
            <motion.div
              key="step-welcome"
              custom={direction}
              variants={pageVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={pageTransition}
              className="absolute inset-0 flex flex-col items-center justify-between px-8 py-6 text-center"
            >
              {/* Hero orbital icon */}
              <div className="flex-1 flex flex-col items-center justify-center gap-6">
                <div className="relative">
                  <OrbitRings color="indigo" size={180} />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <motion.div
                      animate={{ scale: [1, 1.06, 1] }}
                      transition={{ repeat: Infinity, duration: 5, ease: "easeInOut" }}
                      className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500/20 to-violet-500/10 border border-indigo-400/20 flex items-center justify-center shadow-[0_0_30px_rgba(99,102,241,0.12)]"
                    >
                      <Sparkles className="w-7 h-7 text-indigo-300" />
                    </motion.div>
                  </div>
                </div>

                <div className="space-y-3">
                  <motion.h1
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="text-5xl font-extrabold tracking-tight bg-gradient-to-b from-white via-white/90 to-indigo-200 bg-clip-text text-transparent leading-none"
                  >
                    Ether
                  </motion.h1>
                  <motion.p
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.35 }}
                    className="text-[11px] font-bold tracking-[0.3em] text-indigo-400/80 uppercase"
                  >
                    Your Digital Sanctuary
                  </motion.p>
                </div>

                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.5 }}
                  className="text-white/55 text-[13px] leading-[1.8] max-w-[260px]"
                >
                  A calm space to protect your eyes, restore your focus, and bring you back to yourself — without the noise.
                </motion.p>
              </div>

              {/* CTA */}
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.65 }}
                className="w-full space-y-3"
              >
                <button
                  onClick={goNext}
                  className="w-full h-[52px] rounded-2xl bg-white text-[#0c0d0e] font-bold text-sm tracking-wide shadow-[0_4px_24px_rgba(255,255,255,0.12)] active:scale-[0.97] transition-transform duration-150 flex items-center justify-center gap-2"
                >
                  Begin your journey
                  <ArrowRight className="w-4 h-4" />
                </button>
                <p className="text-[10px] text-white/25 tracking-wider uppercase text-center">
                  Takes about 90 seconds
                </p>
              </motion.div>
            </motion.div>
          )}

          {/* ─── STEP 1: Screen Time ─────────────────────────────────── */}
          {step === 1 && (
            <motion.div
              key="step-screen"
              custom={direction}
              variants={pageVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={pageTransition}
              className="absolute inset-0 flex flex-col px-6 py-4 overflow-y-auto no-scrollbar"
            >
              {/* Back nav */}
              <button onClick={goPrev} className="self-start text-white/40 text-xs mb-6 hover:text-white/70 transition-colors">
                ← Back
              </button>

              <div className="space-y-2 mb-7">
                <span className="text-[10px] font-bold text-indigo-400 tracking-[0.25em] uppercase block">
                  Step 1 of 5
                </span>
                <h2 className="text-2xl font-extrabold tracking-tight leading-snug">
                  How much time do you spend on screens each day?
                </h2>
                <p className="text-white/45 text-xs leading-relaxed mt-1">
                  No judgment here — just helps us understand your rhythm.
                </p>
              </div>

              <div className="flex flex-col gap-3 flex-1">
                {screenTimeOptions.map((opt, i) => {
                  const active = screenTime === opt.label;
                  return (
                    <motion.button
                      key={opt.label}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.07, type: "spring", stiffness: 300, damping: 28 }}
                      onClick={() => setScreenTime(opt.label)}
                      className={`w-full h-[62px] rounded-2xl border flex items-center gap-4 px-4 text-left transition-all duration-200 relative overflow-hidden ${
                        active
                          ? "bg-indigo-500/10 border-indigo-400/50 shadow-[0_0_20px_rgba(99,102,241,0.08)]"
                          : "bg-white/[0.02] border-white/[0.06] hover:bg-white/[0.04] hover:border-white/10"
                      }`}
                    >
                      {active && (
                        <motion.div
                          layoutId="screen-active"
                          className="absolute inset-0 bg-indigo-500/5 rounded-2xl"
                        />
                      )}
                      <span className="text-2xl relative z-10">{opt.icon}</span>
                      <div className="flex-1 relative z-10">
                        <span className={`text-sm font-semibold block ${active ? "text-indigo-100" : "text-white/85"}`}>
                          {opt.label}
                        </span>
                        <span className="text-[10px] text-white/40 font-medium">{opt.sublabel}</span>
                      </div>
                      {active && (
                        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}>
                          <CheckCircle2 className="w-4 h-4 text-indigo-400 shrink-0 relative z-10" />
                        </motion.div>
                      )}
                    </motion.button>
                  );
                })}
              </div>

              <div className="mt-6 pb-4">
                <button
                  onClick={goNext}
                  disabled={!screenTime}
                  className={`w-full h-[52px] rounded-2xl font-bold text-sm tracking-wide transition-all duration-200 ${
                    screenTime
                      ? "bg-white text-[#0c0d0e] shadow-[0_4px_24px_rgba(255,255,255,0.1)] active:scale-[0.97]"
                      : "bg-white/10 text-white/30 cursor-not-allowed"
                  }`}
                >
                  Continue
                </button>
              </div>
            </motion.div>
          )}

          {/* ─── STEP 2: Work Style ──────────────────────────────────── */}
          {step === 2 && (
            <motion.div
              key="step-work"
              custom={direction}
              variants={pageVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={pageTransition}
              className="absolute inset-0 flex flex-col px-6 py-4 overflow-y-auto no-scrollbar"
            >
              <button onClick={goPrev} className="self-start text-white/40 text-xs mb-6 hover:text-white/70 transition-colors">
                ← Back
              </button>

              <div className="space-y-2 mb-7">
                <span className="text-[10px] font-bold text-indigo-400 tracking-[0.25em] uppercase block">
                  Step 2 of 5
                </span>
                <h2 className="text-2xl font-extrabold tracking-tight leading-snug">
                  What does a typical work session look like for you?
                </h2>
                <p className="text-white/45 text-xs leading-relaxed">
                  Your work style shapes how we support your focus.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 flex-1">
                {workStyleOptions.map((opt, i) => {
                  const Icon = opt.icon;
                  const active = workStyle === opt.label;
                  return (
                    <motion.button
                      key={opt.label}
                      initial={{ opacity: 0, scale: 0.94 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: i * 0.07, type: "spring", stiffness: 300, damping: 28 }}
                      onClick={() => setWorkStyle(opt.label)}
                      className={`h-[120px] rounded-2xl border flex flex-col items-start justify-between p-4 text-left transition-all duration-200 relative overflow-hidden ${
                        active
                          ? "bg-indigo-500/10 border-indigo-400/50 shadow-[0_0_20px_rgba(99,102,241,0.08)]"
                          : "bg-white/[0.02] border-white/[0.06] hover:bg-white/[0.04]"
                      }`}
                    >
                      {active && (
                        <motion.div
                          layoutId="work-active"
                          className="absolute inset-0 bg-indigo-500/5 rounded-2xl"
                        />
                      )}
                      <div className={`relative z-10 p-2 rounded-xl ${active ? "bg-indigo-500/15" : "bg-white/5"}`}>
                        <Icon className={`w-4 h-4 ${active ? "text-indigo-300" : "text-white/60"}`} />
                      </div>
                      <div className="relative z-10">
                        <span className={`text-[11px] font-bold block ${active ? "text-indigo-100" : "text-white/85"}`}>
                          {opt.label}
                        </span>
                        <span className="text-[9px] text-white/40 font-medium block mt-0.5 leading-tight">
                          {opt.sublabel}
                        </span>
                      </div>
                    </motion.button>
                  );
                })}
              </div>

              <div className="mt-6 pb-4">
                <button
                  onClick={goNext}
                  disabled={!workStyle}
                  className={`w-full h-[52px] rounded-2xl font-bold text-sm tracking-wide transition-all duration-200 ${
                    workStyle
                      ? "bg-white text-[#0c0d0e] shadow-[0_4px_24px_rgba(255,255,255,0.1)] active:scale-[0.97]"
                      : "bg-white/10 text-white/30 cursor-not-allowed"
                  }`}
                >
                  Continue
                </button>
              </div>
            </motion.div>
          )}

          {/* ─── STEP 3: Wellness Goals ──────────────────────────────── */}
          {step === 3 && (
            <motion.div
              key="step-goals"
              custom={direction}
              variants={pageVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={pageTransition}
              className="absolute inset-0 flex flex-col px-6 py-4 overflow-y-auto no-scrollbar"
            >
              <button onClick={goPrev} className="self-start text-white/40 text-xs mb-6 hover:text-white/70 transition-colors">
                ← Back
              </button>

              <div className="space-y-2 mb-7">
                <span className="text-[10px] font-bold text-indigo-400 tracking-[0.25em] uppercase block">
                  Step 3 of 5
                </span>
                <h2 className="text-2xl font-extrabold tracking-tight leading-snug">
                  What matters most to you right now?
                </h2>
                <p className="text-white/45 text-xs leading-relaxed">
                  Choose as many as feel right. You can always adjust later.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {goalOptions.map((g, i) => {
                  const Icon = g.icon;
                  const active = goals.includes(g.label);
                  return (
                    <motion.button
                      key={g.label}
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.06, type: "spring", stiffness: 300, damping: 28 }}
                      onClick={() => toggleGoal(g.label)}
                      className={`h-[80px] rounded-2xl border flex items-center gap-3 px-4 text-left transition-all duration-200 relative overflow-hidden ${
                        active
                          ? "bg-white/[0.05] border-white/20 shadow-[0_0_16px_rgba(255,255,255,0.04)]"
                          : "bg-white/[0.02] border-white/[0.06] hover:bg-white/[0.04]"
                      }`}
                    >
                      <div className={`shrink-0 p-1.5 rounded-xl ${active ? "bg-white/8" : "bg-white/4"}`}>
                        <Icon className={`w-4 h-4 ${active ? g.color : "text-white/40"}`} />
                      </div>
                      <div className="min-w-0">
                        <span className={`text-[11px] font-semibold block leading-tight ${active ? "text-white/95" : "text-white/65"}`}>
                          {g.label}
                        </span>
                      </div>
                      {active && (
                        <motion.div
                          initial={{ scale: 0, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          className="absolute top-2 right-2"
                        >
                          <div className="w-2 h-2 rounded-full bg-indigo-400" />
                        </motion.div>
                      )}
                    </motion.button>
                  );
                })}
              </div>

              <div className="mt-6 pb-4">
                <button
                  onClick={goNext}
                  disabled={goals.length === 0}
                  className={`w-full h-[52px] rounded-2xl font-bold text-sm tracking-wide transition-all duration-200 ${
                    goals.length > 0
                      ? "bg-white text-[#0c0d0e] shadow-[0_4px_24px_rgba(255,255,255,0.1)] active:scale-[0.97]"
                      : "bg-white/10 text-white/30 cursor-not-allowed"
                  }`}
                >
                  {goals.length > 0 ? `Looks good  ·  ${goals.length} selected` : "Select at least one"}
                </button>
              </div>
            </motion.div>
          )}

          {/* ─── STEP 4: Camera Permission ──────────────────────────── */}
          {step === 4 && (
            <motion.div
              key="step-camera"
              custom={direction}
              variants={pageVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={pageTransition}
              className="absolute inset-0 flex flex-col px-6 py-4"
            >
              <button onClick={goPrev} className="self-start text-white/40 text-xs mb-6 hover:text-white/70 transition-colors">
                ← Back
              </button>

              <div className="space-y-2 mb-6">
                <span className="text-[10px] font-bold text-indigo-400 tracking-[0.25em] uppercase block">
                  Step 4 of 5
                </span>
                <h2 className="text-2xl font-extrabold tracking-tight leading-snug">
                  Want us to gently watch out for you?
                </h2>
                <p className="text-white/45 text-xs leading-relaxed">
                  With your camera, Ether can notice when your eyes get tired or your posture starts to drift — and quietly remind you to reset.
                </p>
              </div>

              {/* Camera viewport illustration */}
              <div className="relative aspect-[4/3] rounded-3xl border border-white/[0.07] bg-white/[0.015] overflow-hidden flex items-center justify-center mb-6">
                {/* Simulated scan lines */}
                <div className="absolute inset-0 bg-[repeating-linear-gradient(0deg,transparent,transparent_3px,rgba(255,255,255,0.009)_3px,rgba(255,255,255,0.009)_4px)] pointer-events-none" />
                {/* Corner brackets */}
                <div className="absolute top-4 left-4 w-6 h-6 border-t-2 border-l-2 border-indigo-400/50 rounded-tl-lg" />
                <div className="absolute top-4 right-4 w-6 h-6 border-t-2 border-r-2 border-indigo-400/50 rounded-tr-lg" />
                <div className="absolute bottom-4 left-4 w-6 h-6 border-b-2 border-l-2 border-indigo-400/50 rounded-bl-lg" />
                <div className="absolute bottom-4 right-4 w-6 h-6 border-b-2 border-r-2 border-indigo-400/50 rounded-br-lg" />

                {/* Animated scan dot */}
                <motion.div
                  animate={{ y: ["-40%", "40%", "-40%"] }}
                  transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
                  className="absolute left-1/2 -translate-x-1/2 w-[1px] h-12 bg-gradient-to-b from-transparent via-indigo-400/40 to-transparent"
                />

                <Camera className="w-9 h-9 text-white/12 relative z-10" />
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 bg-black/40 border border-white/[0.08] rounded-full px-3 py-1 backdrop-blur-md">
                  <motion.div
                    animate={{ opacity: [1, 0.3, 1] }}
                    transition={{ repeat: Infinity, duration: 2 }}
                    className="w-1.5 h-1.5 rounded-full bg-indigo-400"
                  />
                  <span className="text-[9px] font-bold text-white/60 tracking-wider uppercase">
                    Stays on your device
                  </span>
                </div>
              </div>

              {/* Privacy reassurance */}
              <div className="bg-[#131416] border border-white/[0.05] rounded-2xl p-4 flex gap-3 mb-6">
                <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <p className="text-[11px] text-white/55 leading-relaxed">
                  Everything stays on your device. Nothing is recorded, stored, or sent anywhere. Ever.
                </p>
              </div>

              {/* Action buttons */}
              <div className="space-y-2.5 mt-auto">
                <button
                  onClick={handleCameraApprove}
                  disabled={isCameraLoading}
                  className="w-full h-[52px] rounded-2xl bg-white text-[#0c0d0e] font-bold text-sm shadow-[0_4px_24px_rgba(255,255,255,0.1)] active:scale-[0.97] transition-all flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {isCameraLoading ? (
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                      className="w-4 h-4 rounded-full border-2 border-black/20 border-t-black"
                    />
                  ) : (
                    <>
                      <Camera className="w-4 h-4" />
                      Yes, watch over me
                    </>
                  )}
                </button>
                <button
                  onClick={handleCameraSkip}
                  disabled={isCameraLoading}
                  className="w-full h-[42px] rounded-2xl border border-white/[0.08] text-white/50 hover:text-white/80 hover:border-white/15 text-xs font-medium transition-all disabled:opacity-40"
                >
                  I'll skip this for now
                </button>
              </div>
            </motion.div>
          )}

          {/* ─── STEP 5: Score Reveal ─────────────────────────────────── */}
          {step === 5 && (
            <motion.div
              key="step-score"
              custom={direction}
              variants={pageVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={pageTransition}
              className="absolute inset-0 flex flex-col items-center justify-between px-8 py-6 text-center"
            >
              {/* Top label */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="space-y-1"
              >
                <span className="text-[10px] font-bold text-indigo-400 tracking-[0.25em] uppercase block">
                  Your Wellness Portrait
                </span>
                <h2 className="text-2xl font-extrabold tracking-tight">
                  Here's where you stand
                </h2>
              </motion.div>

              {/* Score visualization */}
              <div className="flex flex-col items-center gap-5">
                <ScoreRing score={computedScore} label="Baseline Score" />

                <motion.p
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 1.2 }}
                  className="text-white/55 text-[12px] leading-[1.8] max-w-[250px]"
                >
                  {insight}
                </motion.p>
              </div>

              {/* Goal chips preview */}
              {goals.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 1.5 }}
                  className="flex flex-wrap gap-2 justify-center max-w-[280px]"
                >
                  {goals.map((g) => (
                    <span
                      key={g}
                      className="text-[9px] font-bold uppercase tracking-wider text-indigo-300 bg-indigo-500/10 border border-indigo-500/20 px-3 py-1 rounded-full"
                    >
                      {g}
                    </span>
                  ))}
                </motion.div>
              )}

              {/* Final CTA */}
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.8 }}
                className="w-full space-y-3"
              >
                <button
                  onClick={() =>
                    onComplete({
                      screenTime,
                      workStyle,
                      goals,
                      useCamera: useCamera ?? false,
                      initialScore: computedScore,
                    })
                  }
                  className="w-full h-[52px] rounded-2xl bg-gradient-to-r from-indigo-500 to-violet-500 text-white font-bold text-sm tracking-wide shadow-[0_4px_30px_rgba(99,102,241,0.35)] active:scale-[0.97] transition-transform duration-150 flex items-center justify-center gap-2"
                >
                  Enter your sanctuary
                  <ArrowRight className="w-4 h-4" />
                </button>
                <p className="text-[10px] text-white/25 tracking-wide">
                  Your score improves as you build habits
                </p>
              </motion.div>
            </motion.div>
          )}

        </AnimatePresence>
      </div>
    </div>
  );
}
