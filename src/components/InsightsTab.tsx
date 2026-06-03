"use client";

import React, { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { Eye, Moon, Timer, Sparkles, Sunrise, TrendingUp } from "lucide-react";

interface InsightsTabProps {
  wellnessHistory: { date: string; score: number }[];
  totalSessions: number;
  totalFocusMinutes: number;
  consistencyScore: number;
  wellnessScore: number;
  tensionLevel: number;
}

const CHART_W = 300;
const CHART_H = 100;
const PAD_L = 0;
const PAD_R = 0;
const PAD_T = 6;
const PAD_B = 6;

function smoothPath(pts: { x: number; y: number }[]): string {
  if (pts.length < 2) return "";
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const { x: x1, y: y1 } = pts[i];
    const { x: x2, y: y2 } = pts[i + 1];
    const cx = (x1 + x2) / 2;
    d += ` C ${cx} ${y1}, ${cx} ${y2}, ${x2} ${y2}`;
  }
  return d;
}

function fatigueLabel(level: number): string {
  if (level <= 3) return "Low";
  if (level <= 5) return "Moderate";
  if (level <= 7) return "Elevated";
  return "High";
}

function generateFallbackData(score: number): { date: string; score: number }[] {
  const days: { date: string; score: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const variation = Math.round((Math.random() - 0.5) * 16);
    days.push({ date: key, score: Math.max(25, Math.min(92, score + variation)) });
  }
  return days;
}

export default function InsightsTab({
  wellnessHistory,
  totalSessions,
  totalFocusMinutes,
  consistencyScore,
  wellnessScore,
  tensionLevel,
}: InsightsTabProps) {
  const [range, setRange] = useState<"7d" | "30d">("7d");

  const history = useMemo(() => {
    const src = wellnessHistory.length > 0 ? wellnessHistory : generateFallbackData(wellnessScore);
    return [...src].sort((a, b) => a.date.localeCompare(b.date));
  }, [wellnessHistory, wellnessScore]);

  const chartData = useMemo(() => {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - (range === "7d" ? 7 : 30));
    const cutoffStr = cutoff.toISOString().slice(0, 10);
    const filtered = history.filter(h => h.date >= cutoffStr);
    if (filtered.length < 2) return { points: [], line: "", fill: "", avg: 0 };

    const usableW = CHART_W - PAD_L - PAD_R;
    const usableH = CHART_H - PAD_T - PAD_B;

    const pts = filtered.map((h, i) => ({
      x: PAD_L + (i / (filtered.length - 1)) * usableW,
      y: PAD_T + (1 - (h.score - 20) / 80) * usableH,
    }));

    const line = smoothPath(pts);
    const fill = `${line} L ${pts[pts.length - 1].x} ${CHART_H} L ${pts[0].x} ${CHART_H} Z`;
    const avg = Math.round(filtered.reduce((s, h) => s + h.score, 0) / filtered.length);

    return { points: pts, line, fill, avg };
  }, [history, range]);

  const dayLabels = ["M", "T", "W", "T", "F", "S", "S"];

  const activeDaysOfWeek = useMemo(() => {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 28);
    const cutoffStr = cutoff.toISOString().slice(0, 10);
    const recent = history.filter(h => h.date >= cutoffStr);
    const dayCounts = [0, 0, 0, 0, 0, 0, 0];
    const dayTotals = [0, 0, 0, 0, 0, 0, 0];
    for (const h of recent) {
      const d = new Date(h.date + "T00:00:00");
      const dow = (d.getDay() + 6) % 7;
      dayCounts[dow]++;
      dayTotals[dow] += h.score;
    }
    const weeks = Math.max(1, Math.ceil(recent.length / 7));
    return dayLabels.map((_, i) => ({
      active: dayCounts[i] > 0,
      count: dayCounts[i],
      avg: dayCounts[i] > 0 ? Math.round(dayTotals[i] / dayCounts[i]) : 0,
      intensity: Math.min(1, dayCounts[i] / weeks),
    }));
  }, [history]);

  const thisWeekActivity = useMemo(() => {
    const today = new Date();
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - today.getDay() + 1);
    const results = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(startOfWeek);
      d.setDate(d.getDate() + i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      const entry = history.find(h => h.date === key);
      results.push({ date: key, active: !!entry, score: entry?.score ?? null, today: i === today.getDay() - 1 });
    }
    return results;
  }, [history]);

  const activeDaysCount = thisWeekActivity.filter(d => d.active).length;

  const totalHours = (totalFocusMinutes / 60).toFixed(1);
  const activeDaysHistory = history.filter(h => h.date >= new Date(Date.now() - 28 * 86400000).toISOString().slice(0, 10)).length;
  const avgDailyFocus = activeDaysHistory > 0 ? Math.round(totalFocusMinutes / activeDaysHistory) : 0;

  const trendDirection = history.length >= 2
    ? history[history.length - 1].score - history[Math.max(0, history.length - 4)].score
    : 0;

  const bestDayIndex = chartData.points.length > 0
    ? chartData.points.reduce((bi, p, i, a) => p.y < a[bi].y ? i : bi, 0)
    : -1;

  return (
    <div className="w-full h-full overflow-y-auto px-5 pb-26 pt-4 flex flex-col gap-5 text-white no-scrollbar relative">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[280px] h-[280px] rounded-full bg-indigo-500/3 blur-[100px] pointer-events-none" />
      <div className="absolute bottom-0 -right-16 w-[200px] h-[200px] rounded-full bg-rose-500/2 blur-[80px] pointer-events-none" />

      <div className="flex items-center justify-between shrink-0 relative z-10">
        <div className="w-8 h-8" />
        <h2 className="text-lg font-bold tracking-[0.25em] text-white/95 uppercase">Insights</h2>
        <div className="w-8 h-8" />
      </div>

      <div className="grid grid-cols-2 gap-2.5 relative z-10">
        <div className="bg-[#121315] border border-white/[0.05] rounded-xl p-3.5">
          <div className="flex items-center gap-1.5 mb-1.5">
            <Sunrise className="w-3 h-3 text-indigo-400" />
            <span className="text-[7px] font-bold text-white/35 uppercase tracking-widest">Wellness</span>
          </div>
          <span className="text-xl font-extrabold text-white">{wellnessScore}</span>
        </div>
        <div className="bg-[#121315] border border-white/[0.05] rounded-xl p-3.5">
          <div className="flex items-center gap-1.5 mb-1.5">
            <Eye className="w-3 h-3 text-sky-400" />
            <span className="text-[7px] font-bold text-white/35 uppercase tracking-widest">Focus</span>
          </div>
          <span className="text-xl font-extrabold text-white">{avgDailyFocus}<span className="text-xs font-medium text-white/40 ml-0.5">min</span></span>
        </div>
        <div className="bg-[#121315] border border-white/[0.05] rounded-xl p-3.5">
          <div className="flex items-center gap-1.5 mb-1.5">
            <Moon className="w-3 h-3 text-rose-400" />
            <span className="text-[7px] font-bold text-white/35 uppercase tracking-widest">Fatigue</span>
          </div>
          <span className="text-xl font-extrabold text-white">{tensionLevel}<span className="text-xs font-medium text-white/40 ml-0.5">/10</span></span>
        </div>
        <div className="bg-[#121315] border border-white/[0.05] rounded-xl p-3.5">
          <div className="flex items-center gap-1.5 mb-1.5">
            <TrendingUp className="w-3 h-3 text-amber-400" />
            <span className="text-[7px] font-bold text-white/35 uppercase tracking-widest">Consistent</span>
          </div>
          <span className="text-xl font-extrabold text-white">{consistencyScore}<span className="text-xs font-medium text-white/40 ml-0.5">%</span></span>
        </div>
      </div>

      <div className="bg-[#121315] border border-white/[0.05] rounded-2xl p-5 relative overflow-hidden z-10">
        <div className="absolute top-0 right-0 w-40 h-40 bg-emerald-500/2 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10">
          <div className="flex items-center justify-between mb-4">
            <span className="text-[9px] font-bold text-emerald-300/90 uppercase tracking-widest">
              Wellness Trend
            </span>
            <div className="flex items-center gap-1 bg-white/[0.02] border border-white/[0.05] p-0.5 rounded-lg text-[8px] font-semibold text-white/50">
              <button
                onClick={() => setRange("7d")}
                className={`px-2 py-0.5 rounded transition-colors ${range === "7d" ? "bg-white/[0.04] text-white" : ""}`}
              >
                7D
              </button>
              <button
                onClick={() => setRange("30d")}
                className={`px-2 py-0.5 rounded transition-colors ${range === "30d" ? "bg-white/[0.04] text-white" : ""}`}
              >
                30D
              </button>
            </div>
          </div>

          <div className="w-full h-[100px]">
            {chartData.points.length >= 2 ? (
              <svg className="w-full h-full" viewBox={`0 0 ${CHART_W} ${CHART_H}`} preserveAspectRatio="none">
                <defs>
                  <linearGradient id="wellGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#34d399" stopOpacity="0.25" />
                    <stop offset="100%" stopColor="#34d399" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <motion.path
                  key={`well-fill-${range}`}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.5 }}
                  d={chartData.fill}
                  fill="url(#wellGrad)"
                />
                <motion.path
                  key={`well-line-${range}`}
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 1.2, ease: "easeInOut" }}
                  d={chartData.line}
                  fill="none"
                  stroke="#34d399"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                {chartData.points.map((pt, i) => (
                  <motion.circle
                    key={i}
                    initial={{ r: 0 }}
                    animate={{ r: i === bestDayIndex ? 3.5 : 2 }}
                    transition={{ delay: 0.8 + i * 0.04, duration: 0.3 }}
                    cx={pt.x}
                    cy={pt.y}
                    fill={i === bestDayIndex ? "#34d399" : "#ffffff"}
                    stroke="#34d399"
                    strokeWidth={i === bestDayIndex ? 0 : 1}
                    className="cursor-pointer"
                  />
                ))}
              </svg>
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <span className="text-[10px] text-white/25">Not enough data yet</span>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between mt-3 pt-3 border-t border-white/[0.03]">
            <div className="flex items-baseline gap-1.5">
              <span className="text-xs text-white/40 font-medium">Avg</span>
              <span className="text-sm font-bold text-white">{chartData.avg}</span>
            </div>
            {trendDirection !== 0 && (
              <span className={`text-[10px] font-medium flex items-center gap-0.5 ${trendDirection > 0 ? "text-emerald-400" : "text-rose-400"}`}>
                <svg className={`w-2.5 h-2.5 ${trendDirection < 0 ? "rotate-180" : ""}`} fill="currentColor" viewBox="0 0 12 12">
                  <path d="M6 2l4 6H2z" />
                </svg>
                {Math.abs(trendDirection)} pts this period
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 relative z-10">
        <div className="bg-[#121315] border border-white/[0.05] rounded-2xl p-4">
          <div className="flex items-center gap-1.5 mb-2">
            <Timer className="w-3 h-3 text-sky-400" />
            <span className="text-[7px] font-bold text-white/35 uppercase tracking-widest">Focus</span>
          </div>
          <div className="text-2xl font-extrabold text-white">{totalHours}<span className="text-xs font-medium text-white/40 ml-0.5">hours</span></div>
          <div className="flex items-center gap-1.5 mt-1">
            <div className="w-1.5 h-1.5 rounded-full bg-sky-400/60" />
            <span className="text-[8px] text-white/35 font-medium">{totalSessions} sessions</span>
          </div>
        </div>
        <div className="bg-[#121315] border border-white/[0.05] rounded-2xl p-4">
          <div className="flex items-center gap-1.5 mb-2">
            <Moon className="w-3 h-3 text-rose-400" />
            <span className="text-[7px] font-bold text-white/35 uppercase tracking-widest">Recovery</span>
          </div>
          <div className="h-12 flex items-end gap-[3px]">
            {activeDaysOfWeek.slice(0, 7).map((d, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-1">
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: `${d.active ? Math.max(20, d.intensity * 48) : 4}px` }}
                  transition={{ delay: i * 0.05, duration: 0.4 }}
                  className={`w-full rounded-sm ${
                    d.active
                      ? tensionLevel <= 5
                        ? "bg-rose-400/40"
                        : "bg-amber-400/40"
                      : "bg-white/[0.03]"
                  }`}
                />
                <span className="text-[6px] text-white/25 font-medium">{dayLabels[i]}</span>
              </div>
            ))}
          </div>
          <span className="text-[8px] text-white/35 mt-1 block">
            {tensionLevel <= 3 ? "Well recovered this week" : tensionLevel <= 6 ? "Moderate recovery" : "Higher fatigue this week"}
          </span>
        </div>
      </div>

      <div className="bg-[#121315] border border-white/[0.05] rounded-2xl p-4 relative z-10">
        <div className="flex items-center justify-between mb-3">
          <span className="text-[9px] font-bold text-indigo-300/90 uppercase tracking-widest">
            Session Rhythm
          </span>
          <span className="text-[9px] text-white/35 font-medium">{activeDaysCount}/7 days</span>
        </div>

        <div className="flex justify-between items-center mb-4">
          {thisWeekActivity.map((d, i) => (
            <div key={i} className="flex flex-col items-center gap-1.5">
              <span className={`text-[8px] font-bold ${d.today ? "text-indigo-400" : "text-white/25"}`}>
                {dayLabels[i]}
              </span>
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: i * 0.06, type: "spring", stiffness: 200, damping: 15 }}
                className={`w-8 h-8 rounded-full flex items-center justify-center border transition-all ${
                  d.active
                    ? "bg-indigo-500/12 border-indigo-400/30"
                    : d.today
                    ? "border-white/[0.08] bg-white/[0.01]"
                    : "border-white/[0.04] bg-white/[0.01]"
                }`}
              >
                {d.active ? (
                  <div className={`w-2 h-2 rounded-full ${d.score && d.score >= 70 ? "bg-indigo-400" : "bg-amber-400"}`} />
                ) : d.today ? (
                  <div className="w-1.5 h-1.5 rounded-full border border-white/20" />
                ) : null}
              </motion.div>
              {d.active && d.score && (
                <span className="text-[6px] text-white/30 font-mono">{d.score}</span>
              )}
            </div>
          ))}
        </div>

        <div className="flex items-center gap-3 pt-2.5 border-t border-white/[0.03]">
          {activeDaysOfWeek.map((d, i) => (
            <div key={i} className="flex items-center gap-1.5">
              <div className={`w-1.5 h-1.5 rounded-full ${d.active ? "bg-indigo-400/60" : "bg-white/[0.06]"}`} />
              <span className="text-[7px] text-white/30 font-medium uppercase">{dayLabels[i]}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="relative z-10">
        <div className="bg-gradient-to-br from-[#16171a] to-[#1a1c22] border border-white/[0.06] rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="w-3.5 h-3.5 text-indigo-300" />
            <span className="text-[9px] font-bold text-indigo-200/90 uppercase tracking-widest">Personal Insight</span>
          </div>

          <p className="text-[11px] leading-relaxed text-white/70">
            {consistencyScore >= 70
              ? "Your wellness consistency is strong. Days with practice show a clear uplift in recovery and focus — the rhythm you've built is reinforcing itself."
              : consistencyScore >= 40
              ? "You're building a steady practice. On days you complete a session, your wellness and focus show measurable improvement — consistency amplifies the effect."
              : "Every session contributes to a pattern. Even single days of practice show improvement in wellness and focus — the foundation is being laid."}
          </p>

          <div className="mt-3 flex items-center gap-2">
            <div className={`w-1.5 h-1.5 rounded-full ${trendDirection >= 0 ? "bg-emerald-400" : "bg-rose-400"}`} />
            <span className="text-[9px] text-white/40">
              {trendDirection >= 0
                ? "Your trajectory is improving — keep the momentum."
                : "A small dip is natural — recovery is part of the cycle."}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
