"use client";

import React, { useMemo } from "react";
import { motion } from "framer-motion";
import { Flame, CheckCircle2, Circle } from "lucide-react";
import { playChime } from "@/utils/haptics";
import type { MilestoneDef } from "@/utils/useGamification";

interface StreaksTabProps {
  currentStreak: number;
  totalSessions: number;
  totalFocusMinutes: number;
  consistencyScore: number;
  unlockedMilestones: string[];
  milestoneDefs: MilestoneDef[];
  isCheckedInToday: boolean;
  onCheckIn: () => void;
}

export default function StreaksTab({
  currentStreak,
  totalSessions,
  totalFocusMinutes,
  consistencyScore,
  unlockedMilestones,
  milestoneDefs,
  isCheckedInToday,
  onCheckIn,
}: StreaksTabProps) {
  const totalHours = (totalFocusMinutes / 60).toFixed(1);

  const handleCheckIn = () => {
    if (isCheckedInToday) return;
    playChime();
    onCheckIn();
  };

  const ringRadius = 42;
  const circumference = 2 * Math.PI * ringRadius;
  const offset = circumference - (consistencyScore / 100) * circumference;

  const shownMilestones = useMemo(() => {
    const categories = [...new Set(milestoneDefs.map(m => m.category))] as MilestoneDef["category"][];
    const result: MilestoneDef[] = [];

    for (const cat of categories) {
      const catMs = milestoneDefs.filter(m => m.category === cat);
      let foundUnearned = false;
      for (const m of catMs) {
        if (unlockedMilestones.includes(m.id)) {
          result.push(m);
        } else if (!foundUnearned) {
          result.push(m);
          foundUnearned = true;
        }
      }
    }

    return result;
  }, [milestoneDefs, unlockedMilestones]);

  return (
    <div className="w-full h-full overflow-y-auto px-6 pb-26 pt-4 flex flex-col gap-5 text-white no-scrollbar">
      <div className="flex items-center justify-between shrink-0">
        <div className="w-8 h-8" />
        <h2 className="text-lg font-bold tracking-[0.25em] text-white/95 uppercase">Streaks</h2>
        <div className="w-8 h-8" />
      </div>

      <div className="bg-[#121315] border border-white/[0.05] rounded-2xl p-6 flex flex-col items-center text-center gap-4 relative overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 rounded-full bg-amber-500/3 blur-[60px]" />

        <motion.div
          animate={{ y: [0, -2, 0] }}
          transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
        >
          <Flame
            className={`w-10 h-10 ${
              isCheckedInToday
                ? "text-amber-400 drop-shadow-[0_0_12px_rgba(245,158,11,0.4)]"
                : "text-white/20"
            }`}
            fill={isCheckedInToday ? "currentColor" : "none"}
          />
        </motion.div>

        <div className="space-y-1">
          <div className="text-5xl font-extrabold tracking-tight text-white">
            {currentStreak}
          </div>
          <div className="text-[10px] font-bold text-white/40 uppercase tracking-widest">
            Day Streak
          </div>
          <p className="text-[10px] text-white/50 max-w-xs leading-relaxed">
            {isCheckedInToday
              ? "Your practice is building momentum."
              : "Complete a session or check in to continue your streak."}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="bg-[#121315] border border-white/[0.05] rounded-2xl p-4 text-center">
          <div className="text-2xl font-bold text-white">{totalSessions}</div>
          <div className="text-[9px] font-bold text-white/40 uppercase tracking-widest mt-1">
            Sessions
          </div>
        </div>
        <div className="bg-[#121315] border border-white/[0.05] rounded-2xl p-4 text-center">
          <div className="text-2xl font-bold text-white">{totalHours}</div>
          <div className="text-[9px] font-bold text-white/40 uppercase tracking-widest mt-1">
            Hours
          </div>
        </div>
      </div>

      <div className="bg-[#121315] border border-white/[0.05] rounded-2xl p-5 flex items-center gap-5">
        <div className="relative w-24 h-24 shrink-0">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
            <circle
              cx="50" cy="50" r={ringRadius}
              fill="none"
              stroke="rgba(255,255,255,0.05)"
              strokeWidth="6"
            />
            <motion.circle
              cx="50" cy="50" r={ringRadius}
              fill="none"
              stroke="currentColor"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={circumference}
              initial={{ strokeDashoffset: circumference }}
              animate={{ strokeDashoffset: offset }}
              transition={{ duration: 1, ease: "easeOut" }}
              className="text-amber-400"
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-xl font-bold text-white">{consistencyScore}%</span>
          </div>
        </div>
        <div className="space-y-0.5">
          <div className="text-xs font-bold text-white">Wellness Consistency</div>
          <p className="text-[9px] text-white/40 leading-relaxed">
            Days your wellness score stayed above 70 over the last 90 days.
          </p>
        </div>
      </div>

      <button
        onClick={handleCheckIn}
        disabled={isCheckedInToday}
        className={`w-full h-11 rounded-xl font-bold text-xs tracking-wider uppercase transition-all duration-200 active:scale-[0.98] ${
          isCheckedInToday
            ? "bg-white/[0.02] border border-white/[0.08] text-white/40 cursor-default"
            : "bg-gradient-to-r from-amber-500 to-amber-600 text-[#0c0d0e] shadow-[0_4px_20px_rgba(245,158,11,0.22)] hover:from-amber-400 hover:to-amber-500"
        }`}
      >
        {isCheckedInToday ? "Checked In Today" : "Check In"}
      </button>

      <div className="bg-[#121315] border border-white/[0.05] rounded-2xl p-4 flex flex-col gap-2">
        <span className="text-[9px] font-bold text-white/40 uppercase tracking-widest">
          Milestones
        </span>

        <div className="space-y-0">
          {shownMilestones.map(m => {
            const unlocked = unlockedMilestones.includes(m.id);
            return (
              <div key={m.id} className={`flex items-center gap-3 py-2.5 border-b border-white/[0.03] last:border-b-0 ${unlocked ? "" : "opacity-35"}`}>
                <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                  unlocked
                    ? "bg-amber-500/15 text-amber-400"
                    : "bg-white/[0.03] text-white/20"
                }`}>
                  {unlocked ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : (
                    <div className="w-1.5 h-1.5 rounded-full bg-white/20" />
                  )}
                </div>
                <div>
                  <div className="text-xs font-semibold text-white">{m.label}</div>
                  <div className="text-[8px] text-white/40">{m.description}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
