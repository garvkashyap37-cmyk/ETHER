"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Home, Activity, BarChart3, Flame, User } from "lucide-react";
import DeviceFrame from "@/components/DeviceFrame";
import Onboarding from "@/components/Onboarding";
import HomeTab from "@/components/HomeTab";
import FocusTab from "@/components/FocusTab";
import InsightsTab from "@/components/InsightsTab";
import StreaksTab from "@/components/StreaksTab";
import ProfileTab from "@/components/ProfileTab";
import { useGamification } from "@/utils/useGamification";
import { playTabTap } from "@/utils/haptics";

type TabId = "home" | "focus" | "insights" | "streaks" | "profile";

const TAB_INDICES: Record<TabId, number> = {
  home: 0,
  focus: 1,
  insights: 2,
  streaks: 3,
  profile: 4,
};

export default function AppRoot() {
  const [isOnboarded, setIsOnboarded] = useState<boolean | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>("home");
  const [direction, setDirection] = useState<-1 | 1>(1); // 1 = forward/right, -1 = backward/left
  
  const [userProfile, setUserProfile] = useState<{
    screenTime: string;
    goals: string[];
    useCamera: boolean;
    initialScore: number;
  } | null>(null);

  // Stored active telemetry variables
  const [wellnessScore, setWellnessScore] = useState(78);
  const [tensionLevel, setTensionLevel] = useState(14);

  const gamification = useGamification();

  // Load state from localStorage on mount
  useEffect(() => {
    const onboardStatus = localStorage.getItem("ether_onboarded");
    const profile = localStorage.getItem("ether_profile");
    
    if (onboardStatus === "true" && profile) {
      setIsOnboarded(true);
      try {
        setUserProfile(JSON.parse(profile));
      } catch (_) {}
    } else {
      setIsOnboarded(false);
    }
  }, []);

  const handleOnboardingComplete = (data: {
    screenTime: string;
    goals: string[];
    useCamera: boolean;
    initialScore: number;
  }) => {
    localStorage.setItem("ether_onboarded", "true");
    localStorage.setItem("ether_profile", JSON.stringify(data));
    setUserProfile(data);
    setWellnessScore(data.initialScore);
    setIsOnboarded(true);
  };

  const handleSessionComplete = (minutes: number) => {
    const newWellness = Math.min(100, wellnessScore + 4);
    const newTension = Math.max(5, tensionLevel - 3);
    setWellnessScore(newWellness);
    setTensionLevel(newTension);
    gamification.recordSession(minutes);
    gamification.recordWellness(newWellness);
  };

  const handleTabChange = (targetTab: TabId) => {
    if (targetTab === activeTab) return;
    
    // Play tactile click sound contextually
    playTabTap();

    // Determine slide transition direction
    const currentIndex = TAB_INDICES[activeTab];
    const targetIndex = TAB_INDICES[targetTab];
    setDirection(targetIndex > currentIndex ? 1 : -1);
    
    setActiveTab(targetTab);
  };

  if (isOnboarded === null) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-[#070809]">
        <div className="w-8 h-8 rounded-full border border-indigo-500/10 border-t-indigo-400 animate-spin" />
      </div>
    );
  }

  // Slide Animation Variants for direction-aware tab swapping
  const pageVariants = {
    enter: (dir: number) => ({
      x: dir > 0 ? 32 : -32,
      opacity: 0,
    }),
    center: {
      x: 0,
      opacity: 1,
    },
    exit: (dir: number) => ({
      x: dir > 0 ? -32 : 32,
      opacity: 0,
    }),
  };

  const tabsConfig = [
    { id: "home", label: "Home", icon: Home, activeColor: "text-emerald-400", dotColor: "bg-emerald-400", glow: "rgba(52,211,153,0.12)" },
    { id: "focus", label: "Focus", icon: Activity, activeColor: "text-indigo-400", dotColor: "bg-indigo-400", glow: "rgba(129,140,248,0.12)" },
    { id: "insights", label: "Insights", icon: BarChart3, activeColor: "text-sky-400", dotColor: "bg-sky-400", glow: "rgba(56,189,248,0.12)" },
    { id: "streaks", label: "Streaks", icon: Flame, activeColor: "text-amber-400", dotColor: "bg-amber-400", glow: "rgba(245,158,11,0.12)" },
    { id: "profile", label: "Profile", icon: User, activeColor: "text-rose-400", dotColor: "bg-rose-400", glow: "rgba(251,113,133,0.12)" },
  ] as const;

  return (
    <DeviceFrame>
      <AnimatePresence mode="wait">
        {!isOnboarded ? (
          <motion.div
            key="onboarding"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="w-full h-full"
          >
            <Onboarding onComplete={handleOnboardingComplete} />
          </motion.div>
        ) : (
          <motion.div
            key="dashboard"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="w-full h-full flex flex-col justify-between bg-[#0c0d0e] relative"
          >
            {/* Ambient subtle state mesh */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(99,102,241,0.03)_0%,rgba(12,13,14,0)_70%)] pointer-events-none" />

            {/* Main view container with slide transitions */}
            <div className="flex-1 w-full overflow-hidden relative">
              <AnimatePresence mode="wait" custom={direction}>
                <motion.div
                  key={activeTab}
                  custom={direction}
                  variants={pageVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                  className="w-full h-full"
                >
                  {activeTab === "home" && (
                    <HomeTab
                      onNavigate={(tab) => handleTabChange(tab as TabId)}
                      onStartSession={() => handleTabChange("focus")}
                      wellnessScore={wellnessScore}
                      tensionLevel={tensionLevel}
                      streakCount={gamification.currentStreak}
                    />
                  )}
                  {activeTab === "focus" && (
                    <FocusTab 
                      onSessionComplete={handleSessionComplete} 
                      useCameraSetting={userProfile?.useCamera ?? false}
                    />
                  )}
                  {activeTab === "insights" && (
                    <InsightsTab
                      wellnessHistory={gamification.wellnessHistory}
                      totalSessions={gamification.totalSessions}
                      totalFocusMinutes={gamification.totalFocusMinutes}
                      consistencyScore={gamification.consistencyScore}
                      wellnessScore={wellnessScore}
                      tensionLevel={tensionLevel}
                    />
                  )}
                  {activeTab === "streaks" && (
                    <StreaksTab
                      currentStreak={gamification.currentStreak}
                      totalSessions={gamification.totalSessions}
                      totalFocusMinutes={gamification.totalFocusMinutes}
                      consistencyScore={gamification.consistencyScore}
                      unlockedMilestones={gamification.unlockedMilestones}
                      milestoneDefs={gamification.milestoneDefs}
                      isCheckedInToday={gamification.isCheckedInToday}
                      onCheckIn={gamification.checkIn}
                    />
                  )}
                  {activeTab === "profile" && (
                    <ProfileTab 
                      userProfile={userProfile}
                      onProfileUpdate={(updated) => {
                        setUserProfile(updated);
                        localStorage.setItem("ether_profile", JSON.stringify(updated));
                      }}
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Bottom Tab Navigation Dock (Floating Capsule Layout) */}
            <div className="px-4 pb-3.5 shrink-0 z-50 select-none w-full bg-gradient-to-t from-[#0c0d0e] via-[#0c0d0e]/85 to-[#0c0d0e]/0">
              <div className="h-[62px] w-full rounded-2xl border border-white/[0.06] bg-[#121315]/85 backdrop-blur-xl flex items-center justify-around px-1 shadow-[0_12px_35px_rgba(0,0,0,0.6)] relative">
                {tabsConfig.map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.id;
                  
                  return (
                    <motion.button
                      key={tab.id}
                      onClick={() => handleTabChange(tab.id as TabId)}
                      whileTap={{ scale: 0.90 }}
                      className="flex flex-col items-center justify-center w-14 h-full relative group cursor-pointer"
                    >
                      {/* Active sliding backdrop bubble */}
                      {active && (
                        <motion.div
                          layoutId="activeBubbleBackdrop"
                          className="absolute inset-x-0.5 inset-y-1.5 rounded-xl bg-white/[0.03] border border-white/[0.04]"
                          transition={{ type: "spring", stiffness: 360, damping: 28 }}
                        />
                      )}

                      <div className="relative z-10 flex flex-col items-center gap-1">
                        {/* Glowing backdrop shadow */}
                        {active && (
                          <div 
                            className="absolute -inset-1 blur-md rounded-full pointer-events-none transition-all duration-300 opacity-70"
                            style={{ backgroundColor: tab.glow }}
                          />
                        )}

                        {/* Icon with micro-animations */}
                        <motion.div
                          animate={active ? {
                            scale: 1.1,
                            y: -1,
                          } : {
                            scale: 1,
                            y: 0,
                          }}
                          transition={{ type: "spring", stiffness: 380, damping: 20 }}
                        >
                          <Icon
                            className={`w-[19px] h-[19px] transition-colors duration-200 ${
                              active ? tab.activeColor : "text-white/45 group-hover:text-white/70"
                            }`}
                          />
                        </motion.div>

                        <span
                          className={`text-[8px] font-bold tracking-wide uppercase transition-colors duration-200 ${
                            active ? "text-white/90" : "text-white/35"
                          }`}
                        >
                          {tab.label}
                        </span>

                        {/* Gliding accent dot indicator */}
                        {active && (
                          <motion.div
                            layoutId="activeIndicatorDot"
                            className={`absolute -bottom-1.5 w-1 h-1 rounded-full ${tab.dotColor}`}
                            transition={{ type: "spring", stiffness: 380, damping: 28 }}
                          />
                        )}
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </DeviceFrame>
  );
}
