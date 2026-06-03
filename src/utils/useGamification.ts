"use client";

import { useState, useCallback, useEffect, useMemo } from "react";

export interface MilestoneDef {
  id: string;
  category: "streak" | "sessions" | "focus" | "wellness";
  requirement: number;
  label: string;
  description: string;
}

export const MILESTONE_DEFS: MilestoneDef[] = [
  { id: "streak_3", category: "streak", requirement: 3, label: "3-Day Streak", description: "Consistent practice for 3 consecutive days" },
  { id: "streak_7", category: "streak", requirement: 7, label: "7-Day Streak", description: "One full week of daily focus" },
  { id: "streak_14", category: "streak", requirement: 14, label: "14-Day Streak", description: "Two weeks of unwavering commitment" },
  { id: "streak_30", category: "streak", requirement: 30, label: "30-Day Streak", description: "A full month of daily practice" },
  { id: "streak_60", category: "streak", requirement: 60, label: "60-Day Streak", description: "Two months of consistent focus" },
  { id: "streak_90", category: "streak", requirement: 90, label: "90-Day Streak", description: "A season of dedication" },
  { id: "streak_180", category: "streak", requirement: 180, label: "180-Day Streak", description: "Half a year of daily practice" },
  { id: "streak_365", category: "streak", requirement: 365, label: "365-Day Streak", description: "An entire year of daily focus" },
  { id: "sessions_5", category: "sessions", requirement: 5, label: "5 Sessions", description: "Completed 5 focus sessions" },
  { id: "sessions_10", category: "sessions", requirement: 10, label: "10 Sessions", description: "Completed 10 focus sessions" },
  { id: "sessions_25", category: "sessions", requirement: 25, label: "25 Sessions", description: "Completed 25 focus sessions" },
  { id: "sessions_50", category: "sessions", requirement: 50, label: "50 Sessions", description: "Completed 50 focus sessions" },
  { id: "sessions_100", category: "sessions", requirement: 100, label: "100 Sessions", description: "A century of focus sessions" },
  { id: "focus_5", category: "focus", requirement: 300, label: "5 Hours", description: "Accumulated 5 hours of deep focus" },
  { id: "focus_10", category: "focus", requirement: 600, label: "10 Hours", description: "Accumulated 10 hours of deep focus" },
  { id: "focus_25", category: "focus", requirement: 1500, label: "25 Hours", description: "Accumulated 25 hours of deep focus" },
  { id: "focus_50", category: "focus", requirement: 3000, label: "50 Hours", description: "Accumulated 50 hours of deep focus" },
  { id: "focus_100", category: "focus", requirement: 6000, label: "100 Hours", description: "Accumulated 100 hours of deep focus" },
  { id: "wellness_7", category: "wellness", requirement: 7, label: "7 Days Consistent", description: "Wellness score above 70 for 7 days" },
  { id: "wellness_14", category: "wellness", requirement: 14, label: "14 Days Consistent", description: "Wellness score above 70 for 14 days" },
  { id: "wellness_30", category: "wellness", requirement: 30, label: "30 Days Consistent", description: "Wellness score above 70 for 30 days" },
  { id: "wellness_60", category: "wellness", requirement: 60, label: "60 Days Consistent", description: "Wellness score above 70 for 60 days" },
  { id: "wellness_90", category: "wellness", requirement: 90, label: "90 Days Consistent", description: "Wellness score above 70 for 90 days" },
];

interface GamificationState {
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string | null;
  totalSessions: number;
  totalFocusMinutes: number;
  wellnessHistory: { date: string; score: number }[];
  unlockedMilestones: string[];
  totalBreaks: number;
}

const STORAGE_KEY = "ether_gamification";
const MAX_HISTORY_DAYS = 90;

function getTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function getYesterdayKey(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function loadState(): GamificationState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && "currentStreak" in parsed) {
        return parsed;
      }
    }
  } catch {}
  return {
    currentStreak: 0,
    longestStreak: 0,
    lastActiveDate: null,
    totalSessions: 0,
    totalFocusMinutes: 0,
    wellnessHistory: [],
    unlockedMilestones: [],
    totalBreaks: 0,
  };
}

export interface GamificationAPI {
  currentStreak: number;
  longestStreak: number;
  totalSessions: number;
  totalFocusMinutes: number;
  wellnessHistory: { date: string; score: number }[];
  unlockedMilestones: string[];
  totalBreaks: number;
  isCheckedInToday: boolean;
  consistencyScore: number;
  milestoneDefs: MilestoneDef[];
  checkIn: () => void;
  recordSession: (minutes: number) => void;
  recordWellness: (score: number) => void;
  recordBreak: () => void;
}

export function useGamification(): GamificationAPI {
  const [data, setData] = useState<GamificationState>(loadState);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }, [data]);

  useEffect(() => {
    const newly: string[] = [];
    for (const m of MILESTONE_DEFS) {
      if (data.unlockedMilestones.includes(m.id)) continue;
      let earned = false;
      switch (m.category) {
        case "streak":
          earned = data.longestStreak >= m.requirement;
          break;
        case "sessions":
          earned = data.totalSessions >= m.requirement;
          break;
        case "focus":
          earned = data.totalFocusMinutes >= m.requirement;
          break;
        case "wellness": {
          const cutoff = new Date();
          cutoff.setDate(cutoff.getDate() - 90);
          const cutoffStr = cutoff.toISOString().slice(0, 10);
          const count = data.wellnessHistory.filter(h => h.date >= cutoffStr && h.score > 70).length;
          earned = count >= m.requirement;
          break;
        }
      }
      if (earned) newly.push(m.id);
    }
    if (newly.length > 0) {
      setData(prev => ({
        ...prev,
        unlockedMilestones: [...prev.unlockedMilestones, ...newly],
      }));
    }
  }, [data.longestStreak, data.totalSessions, data.totalFocusMinutes, data.wellnessHistory, data.unlockedMilestones]);

  const isCheckedInToday = data.lastActiveDate === getTodayKey();

  const consistencyScore = useMemo(() => {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 90);
    const cutoffStr = cutoff.toISOString().slice(0, 10);
    const recent = data.wellnessHistory.filter(h => h.date >= cutoffStr);
    if (recent.length === 0) return 0;
    const above70 = recent.filter(h => h.score > 70).length;
    return Math.round((above70 / recent.length) * 100);
  }, [data.wellnessHistory]);

  const checkIn = useCallback(() => {
    setData(prev => {
      const today = getTodayKey();
      if (prev.lastActiveDate === today) return prev;

      let newStreak = 1;
      const yesterday = getYesterdayKey();
      if (prev.lastActiveDate === yesterday) {
        newStreak = prev.currentStreak + 1;
      }

      return {
        ...prev,
        currentStreak: newStreak,
        longestStreak: Math.max(prev.longestStreak, newStreak),
        lastActiveDate: today,
      };
    });
  }, []);

  const recordSession = useCallback((minutes: number) => {
    setData(prev => {
      const today = getTodayKey();
      const yesterday = getYesterdayKey();

      let newStreak = prev.currentStreak;
      if (prev.lastActiveDate !== today) {
        if (prev.lastActiveDate === yesterday) {
          newStreak = prev.currentStreak + 1;
        } else if (prev.lastActiveDate === null) {
          newStreak = 1;
        } else {
          newStreak = 1;
        }
      }

      return {
        ...prev,
        currentStreak: newStreak,
        longestStreak: Math.max(prev.longestStreak, newStreak),
        lastActiveDate: today,
        totalSessions: prev.totalSessions + 1,
        totalFocusMinutes: prev.totalFocusMinutes + minutes,
      };
    });
  }, []);

  const recordWellness = useCallback((score: number) => {
    setData(prev => {
      const today = getTodayKey();
      const filtered = prev.wellnessHistory.filter(h => h.date !== today);
      const updated = [...filtered, { date: today, score }];
      if (updated.length > MAX_HISTORY_DAYS) {
        updated.sort((a, b) => a.date.localeCompare(b.date));
        updated.splice(0, updated.length - MAX_HISTORY_DAYS);
      }
      return { ...prev, wellnessHistory: updated };
    });
  }, []);

  const recordBreak = useCallback(() => {
    setData(prev => ({ ...prev, totalBreaks: prev.totalBreaks + 1 }));
  }, []);

  return {
    currentStreak: data.currentStreak,
    longestStreak: data.longestStreak,
    totalSessions: data.totalSessions,
    totalFocusMinutes: data.totalFocusMinutes,
    wellnessHistory: data.wellnessHistory,
    unlockedMilestones: data.unlockedMilestones,
    totalBreaks: data.totalBreaks,
    isCheckedInToday,
    consistencyScore,
    milestoneDefs: MILESTONE_DEFS,
    checkIn,
    recordSession,
    recordWellness,
    recordBreak,
  };
}
