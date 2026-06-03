"use client";

import React from "react";
import { motion } from "framer-motion";
import { Flame, Eye, Moon, Sparkles, ArrowRight } from "lucide-react";

interface HomeTabProps {
  onNavigate: (tabId: string) => void;
  onStartSession: () => void;
  wellnessScore: number;
  tensionLevel: number;
  streakCount: number;
}

const CHART_POINTS = [38, 42, 35, 48, 44, 55, 52, 58, 54, 62, 58, 65, 70, 66, 72];

const CHART_PATH = CHART_POINTS.map((p, i) => {
  const x = (i / (CHART_POINTS.length - 1)) * 200;
  const y = 48 - (p / 80) * 44;
  return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
}).join(" ");

function scoreGradient(score: number): [string, string] {
  if (score >= 80) return ["#34d399", "#2dd4bf"];
  if (score >= 60) return ["#34d399", "#4ade80"];
  if (score >= 40) return ["#fbbf24", "#34d399"];
  return ["#fb7185", "#fbbf24"];
}

export default function HomeTab({
  onNavigate,
  onStartSession,
  wellnessScore,
  tensionLevel,
  streakCount,
}: HomeTabProps) {
  const circumference = 2 * Math.PI * 54;
  const offset = circumference - (wellnessScore / 100) * circumference;
  const [fromColor, toColor] = scoreGradient(wellnessScore);

  const fatigueCirc = 2 * Math.PI * 20;
  const fatigueOffset = fatigueCirc * (tensionLevel / 20);

  const fatigueLabel =
    tensionLevel <= 10 ? "Low" : tensionLevel <= 16 ? "Moderate" : "Elevated";

  return (
    <div className="w-full h-full overflow-y-auto px-5 pb-26 pt-5 flex flex-col gap-5 text-white no-scrollbar relative">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[300px] h-[300px] rounded-full bg-emerald-500/3 blur-[100px] pointer-events-none" />
      <div className="absolute top-1/3 -right-20 w-[200px] h-[200px] rounded-full bg-indigo-500/2 blur-[80px] pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-[250px] h-[250px] rounded-full bg-rose-500/1.5 blur-[90px] pointer-events-none" />

      {/* Header */}
      <div className="flex items-center justify-between shrink-0 relative z-10">
        <div className="flex items-center gap-3">
          <div className="relative w-9 h-9 rounded-full overflow-hidden border border-white/10 shadow-[0_0_15px_rgba(255,255,255,0.04)]">
            <img
              src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80"
              alt=""
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] font-medium text-white/40 tracking-wider uppercase leading-none">
              Welcome back
            </span>
            <span className="text-sm font-semibold text-white/80 -mt-0.5">
              Elena
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/15">
            <Flame className="w-3 h-3 text-amber-400" />
            <span className="text-xs font-bold text-amber-300">{streakCount}</span>
          </div>
          <button
            onClick={() => onNavigate("profile")}
            className="w-8 h-8 flex items-center justify-center rounded-full border border-white/[0.06] bg-white/[0.01] hover:bg-white/[0.04] transition-colors"
          >
            <svg className="w-4 h-4 text-white/60" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h.01M12 12h.01M19 12h.01" />
            </svg>
          </button>
        </div>
      </div>

      {/* Hero: Wellness ring + overlapping streak badge */}
      <div className="relative flex items-start justify-between mt-1 z-10">
        <div className="relative w-[184px] h-[184px] -ml-1 shrink-0">
          <div
            className="absolute inset-0 rounded-full"
            style={{
              background: `radial-gradient(circle, ${fromColor}15 0%, transparent 70%)`,
              filter: "blur(25px)",
            }}
          />

          <div className="absolute inset-2 rounded-full border border-white/[0.03]" />
          <motion.div
            animate={{ scale: [1, 1.04, 1] }}
            transition={{ repeat: Infinity, duration: 8, ease: "easeInOut" }}
            className="absolute inset-3 rounded-full border border-white/[0.04]"
          />
          <motion.div
            animate={{ scale: [1, 1.06, 1] }}
            transition={{ repeat: Infinity, duration: 6, ease: "easeInOut", delay: 1 }}
            className="absolute inset-5 rounded-full border border-white/[0.05]"
          />

          <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 120 120">
            <circle cx="60" cy="60" r="54" fill="none" stroke="rgba(255,255,255,0.03)" strokeWidth="4.5" />
            <motion.circle
              cx="60"
              cy="60"
              r="54"
              fill="none"
              stroke={`url(#scoreGrad)`}
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeDasharray={`${circumference}`}
              initial={{ strokeDashoffset: circumference }}
              animate={{ strokeDashoffset: offset }}
              transition={{ duration: 1.8, ease: [0.32, 0.72, 0, 1] }}
            />
            <defs>
              <linearGradient id="scoreGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={fromColor} />
                <stop offset="100%" stopColor={toColor} />
              </linearGradient>
            </defs>
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-[8px] font-semibold tracking-[0.25em] text-white/35 uppercase">
              Wellness
            </span>
            <motion.span
              key={wellnessScore}
              initial={{ scale: 1.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 300, damping: 18 }}
              className="text-[40px] font-extrabold tracking-tight mt-0.5 leading-none bg-gradient-to-b from-white via-white to-white/60 bg-clip-text text-transparent"
            >
              {wellnessScore}
            </motion.span>
            <span className="text-[9px] text-white/30 font-mono mt-0.5">/ 100</span>
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, x: 15 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.35, type: "spring", stiffness: 200, damping: 20 }}
          className="relative -mt-2 mr-1 z-20"
        >
          <div className="relative">
            <div className="absolute -inset-4 bg-amber-500/5 rounded-2xl blur-[20px]" />
            <div className="relative bg-[#16171a] border border-amber-500/20 rounded-2xl px-3.5 py-3 flex flex-col items-center shadow-[0_8px_30px_rgba(0,0,0,0.6)]">
              <motion.div
                animate={{ scale: [1, 1.08, 1] }}
                transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
              >
                <Flame className="w-5 h-5 text-amber-400 mb-0.5" />
              </motion.div>
              <span className="text-xl font-extrabold text-amber-300 leading-none">{streakCount}</span>
              <span className="text-[7px] font-semibold text-amber-500/60 uppercase tracking-[0.15em] mt-0.5">
                Day streak
              </span>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Quick Insight */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.25 }}
        className="relative z-10"
      >
        <div className="bg-white/[0.02] border border-white/[0.03] rounded-xl px-4 py-3">
          <p className="text-sm text-white/50 leading-relaxed flex items-start gap-2.5">
            <Sparkles className="w-4 h-4 text-emerald-400/60 mt-0.5 shrink-0" />
            Your eyes feel rested.{" "}
            <span className="text-white/70">A great recovery cycle is underway.</span>
          </p>
        </div>
      </motion.div>

      {/* Focus Session Summary */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.32, type: "spring", stiffness: 200, damping: 22 }}
        className="relative z-10"
      >
        <div className="bg-[#121315] border border-white/[0.05] rounded-2xl p-5 shadow-[0_8px_30px_rgba(0,0,0,0.4)] relative overflow-hidden">
          <div className="absolute top-0 right-0 w-36 h-36 bg-indigo-500/2 rounded-full blur-3xl pointer-events-none" />
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[10px] font-bold text-indigo-300/90 uppercase tracking-widest flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5" />
                Today&apos;s Focus
              </span>
              <span className="text-[9px] text-white/25 font-mono">2 sessions</span>
            </div>
            <div className="flex items-end justify-between">
              <div className="flex items-baseline gap-1.5">
                <span className="text-3xl font-extrabold tracking-tight text-white">46</span>
                <span className="text-sm text-white/40 font-medium">min</span>
              </div>
              <span className="text-[11px] text-indigo-300/50 font-medium">+12% vs yesterday</span>
            </div>
            <div className="mt-3 h-1 w-full bg-white/[0.04] rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: "62%" }}
                transition={{ duration: 1.4, delay: 0.5, ease: "easeOut" }}
                className="h-full rounded-full bg-gradient-to-r from-indigo-400 to-indigo-300"
              />
            </div>
          </div>
        </div>
      </motion.div>

      {/* Fatigue Meter */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4, type: "spring", stiffness: 200, damping: 22 }}
        className="relative z-10"
      >
        <div className="bg-[#121315] border border-white/[0.05] rounded-2xl p-5 shadow-[0_8px_30px_rgba(0,0,0,0.4)] relative overflow-hidden">
          <div className="absolute top-0 left-0 w-36 h-36 bg-rose-500/2 rounded-full blur-3xl pointer-events-none" />
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[10px] font-bold text-rose-300/90 uppercase tracking-widest flex items-center gap-1.5">
                <Moon className="w-3.5 h-3.5" />
                Fatigue
              </span>
              <span className="text-[9px] text-rose-300/50 font-medium">{fatigueLabel}</span>
            </div>
            <div className="flex items-center gap-4">
              <div className="relative w-12 h-12 shrink-0">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 48 48">
                  <circle cx="24" cy="24" r="20" fill="none" stroke="rgba(255,255,255,0.03)" strokeWidth="3.5" />
                  <motion.circle
                    cx="24"
                    cy="24"
                    r="20"
                    fill="none"
                    stroke="url(#fatigueGrad)"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeDasharray={`${fatigueCirc}`}
                    initial={{ strokeDashoffset: fatigueCirc }}
                    animate={{ strokeDashoffset: fatigueOffset }}
                    transition={{ duration: 1.5, delay: 0.4 }}
                  />
                  <defs>
                    <linearGradient id="fatigueGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#fb7185" />
                      <stop offset="100%" stopColor="#fbbf24" />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-xs font-bold text-rose-200">{tensionLevel}</span>
                </div>
              </div>
              <div className="flex-1">
                <div className="flex justify-between text-[9px] text-white/25 font-medium mb-1.5">
                  <span>Rested</span>
                  <span>Strained</span>
                </div>
                <div className="h-[3px] w-full bg-white/[0.04] rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${(1 - tensionLevel / 20) * 100}%` }}
                    transition={{ duration: 1.2, delay: 0.5 }}
                    className="h-full rounded-full bg-gradient-to-r from-rose-400 to-amber-300"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Chart + CTA */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.48, type: "spring", stiffness: 200, damping: 22 }}
        className="relative z-10"
      >
        <div className="bg-[#121315] border border-white/[0.05] rounded-2xl p-5 shadow-[0_8px_30px_rgba(0,0,0,0.4)] relative overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <span className="text-[10px] font-bold text-emerald-300/90 uppercase tracking-widest">
              Weekly Trend
            </span>
            <button
              onClick={() => onNavigate("insights")}
              className="text-[9px] text-white/25 hover:text-white/50 transition-colors"
            >
              All insights &rarr;
            </button>
          </div>

          <div className="w-full h-12 mb-5">
            <svg className="w-full h-full" viewBox="0 0 200 48" preserveAspectRatio="none">
              <defs>
                <linearGradient id="chartArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#34d399" stopOpacity="0.2" />
                  <stop offset="100%" stopColor="#34d399" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d={`${CHART_PATH} L200,48 L0,48 Z`} fill="url(#chartArea)" />
              <motion.path
                d={CHART_PATH}
                fill="none"
                stroke="#34d399"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 2, delay: 0.6, ease: "easeInOut" }}
              />
            </svg>
          </div>

          <button
            onClick={onStartSession}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-semibold text-xs tracking-wider shadow-[0_4px_25px_rgba(52,211,153,0.2)] hover:shadow-[0_4px_30px_rgba(52,211,153,0.35)] active:scale-[0.97] transition-all duration-200 uppercase flex items-center justify-center gap-2 cursor-pointer"
          >
            Start Focus Session
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </motion.div>
    </div>
  );
}
