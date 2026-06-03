"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Award, Compass, Wind, Sunset, Edit3, CheckCircle2, ChevronRight, Settings, Camera, Shield, Clock } from "lucide-react";
import { playTabTap } from "@/utils/haptics";

interface Reflection {
  id: string;
  date: string;
  tag: string;
  note: string;
}

interface ProfileTabProps {
  userProfile: {
    screenTime: string;
    goals: string[];
    useCamera: boolean;
    initialScore: number;
  } | null;
  onProfileUpdate: (updated: {
    screenTime: string;
    goals: string[];
    useCamera: boolean;
    initialScore: number;
  }) => void;
}

export default function ProfileTab({ userProfile, onProfileUpdate }: ProfileTabProps) {
  const [moodTag, setMoodTag] = useState("Quiet");
  const [reflectionText, setReflectionText] = useState("");
  const [reflections, setReflections] = useState<Reflection[]>([
    {
      id: "1",
      date: "October 24, 2026",
      tag: "Quiet",
      note: "Finding clarity in the morning rain. The rhythm of the drops against the glass provided a metronome for thoughts that usually race. I realized that stillness isn't the absence of motion, but the presence of focus.",
    },
    {
      id: "2",
      date: "October 22, 2026",
      tag: "Fluid",
      note: "Three hours without a screen. The colors in the park seemed more vibrant than usual. Digital detox is highly restorative.",
    },
    {
      id: "3",
      date: "October 20, 2026",
      tag: "Heavy",
      note: "Writing down the things I couldn't say. The weight is lifting slowly but surely.",
    },
  ]);

  // Load reflections from localStorage if available
  useEffect(() => {
    const saved = localStorage.getItem("ether_reflections");
    if (saved) {
      try {
        setReflections(JSON.parse(saved));
      } catch (err) {
        console.warn("Failed to load reflections: ", err);
      }
    }
  }, []);

  const handleSaveReflection = () => {
    if (!reflectionText.trim()) return;

    const newReflection: Reflection = {
      id: Date.now().toString(),
      date: new Date().toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
      }),
      tag: moodTag,
      note: reflectionText.trim(),
    };

    const updated = [newReflection, ...reflections];
    setReflections(updated);
    localStorage.setItem("ether_reflections", JSON.stringify(updated));
    setReflectionText("");
    playTabTap();
  };

  const toggleCamera = () => {
    if (!userProfile) return;
    playTabTap();
    onProfileUpdate({
      ...userProfile,
      useCamera: !userProfile.useCamera,
    });
  };

  const handleScreenTimeChange = (newVal: string) => {
    if (!userProfile) return;
    playTabTap();
    onProfileUpdate({
      ...userProfile,
      screenTime: newVal,
    });
  };

  return (
    <div className="w-full h-full overflow-y-auto px-6 pb-26 pt-4 flex flex-col gap-6 text-white no-scrollbar">
      {/* Header */}
      <div className="flex items-center justify-between shrink-0">
        <div className="w-8 h-8" />
        <h2 className="text-lg font-bold tracking-[0.25em] text-white/95 uppercase">Presence</h2>
        <div className="w-8 h-8" />
      </div>

      {/* Profile Header Card */}
      <div className="bg-[#121315] border border-white/[0.05] rounded-2xl p-4.5 flex items-center gap-4 shadow-md">
        <div className="relative w-14 h-14 rounded-full overflow-hidden border border-white/10 shadow-[0_0_15px_rgba(255,255,255,0.08)] bg-gradient-to-tr from-indigo-500 to-rose-500">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80"
            alt="Avatar"
            className="w-full h-full object-cover scale-[1.05]"
          />
        </div>
        <div className="flex flex-col text-left">
          <span className="text-[10px] font-bold text-white/40 tracking-wider uppercase">MEMBER STATE</span>
          <h3 className="text-base font-bold text-white tracking-tight">Elena Rossi</h3>
          <span className="text-[10.5px] text-white/50 mt-0.5">Focus Grade: Architect</span>
        </div>
      </div>

      {/* Settings Panel */}
      {userProfile && (
        <div className="bg-[#121315] border border-white/[0.05] rounded-2xl p-4 flex flex-col gap-4 shadow-md text-left">
          <span className="text-[9px] font-bold text-white/40 uppercase tracking-widest flex items-center gap-1.5">
            <Settings className="w-3.5 h-3.5" /> APP PREFERENCES
          </span>

          <div className="space-y-3.5">
            {/* Screen time goal */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-indigo-400" />
                <div className="flex flex-col">
                  <span className="text-xs font-semibold text-white/90">Screen Target</span>
                  <span className="text-[9px] text-white/40">Adjust wellness calibrations</span>
                </div>
              </div>

              <select
                value={userProfile.screenTime}
                onChange={(e) => handleScreenTimeChange(e.target.value)}
                className="bg-[#18191c] border border-white/[0.08] text-[10.5px] font-semibold text-white/80 rounded-md px-2 py-1 focus:outline-none"
              >
                <option value="2-4 Hrs">2-4 Hours</option>
                <option value="5-8 Hrs">5-8 Hours</option>
                <option value="9+ Hours">9+ Hours</option>
              </select>
            </div>

            <div className="h-[1px] w-full bg-white/[0.04]" />

            {/* Camera switch */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Camera className="w-4 h-4 text-indigo-400" />
                <div className="flex flex-col">
                  <span className="text-xs font-semibold text-white/90">Webcam Telemetry</span>
                  <span className="text-[9px] text-white/40">Real-time posture checks</span>
                </div>
              </div>

              {/* Custom Switch toggle */}
              <button
                onClick={toggleCamera}
                className={`w-10 h-5.5 rounded-full p-0.5 transition-colors relative flex items-center ${
                  userProfile.useCamera ? "bg-indigo-600" : "bg-white/10"
                }`}
              >
                <motion.div
                  layout
                  transition={{ type: "spring", stiffness: 500, damping: 30 }}
                  className="w-4.5 h-4.5 rounded-full bg-white shadow"
                  style={{
                    marginLeft: userProfile.useCamera ? "auto" : "0",
                  }}
                />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Daily Check-In Journal Reflection */}
      <div className="bg-[#121315] border border-white/[0.05] rounded-2xl p-4.5 flex flex-col gap-4 shadow-md text-left">
        <div className="space-y-0.5">
          <span className="text-[9px] font-bold text-indigo-400 uppercase tracking-widest block">
            DAILY CHECK-IN
          </span>
          <h4 className="text-xs font-bold text-white">How does your space feel today?</h4>
        </div>

        {/* Mood select tags */}
        <div className="flex gap-2">
          {["Quiet", "Fluid", "Heavy", "Vibrant"].map((tag) => (
            <button
              key={tag}
              onClick={() => setMoodTag(tag)}
              className={`h-8 px-4 rounded-full border text-[10px] font-semibold tracking-wider transition-all uppercase ${
                moodTag === tag
                  ? "bg-indigo-500/10 border-indigo-400 text-indigo-200"
                  : "bg-white/[0.02] border-white/[0.06] text-white/70 hover:bg-white/[0.04]"
              }`}
            >
              {tag}
            </button>
          ))}
        </div>

        {/* Text Input area */}
        <div className="space-y-3">
          <textarea
            value={reflectionText}
            onChange={(e) => setReflectionText(e.target.value)}
            placeholder="Type your reflections here..."
            className="w-full min-h-[75px] bg-[#17181b] border border-white/[0.08] rounded-xl p-3 text-xs text-white/90 placeholder-white/35 focus:outline-none focus:border-indigo-500/30 resize-none font-medium leading-relaxed"
          />
          
          <button
            onClick={handleSaveReflection}
            className="w-full h-11 rounded-xl bg-white text-[#0c0d0e] font-semibold text-xs tracking-wider shadow-md hover:bg-indigo-50 active:scale-[0.98] transition-all uppercase"
          >
            SAVE REFLECTION
          </button>
        </div>
      </div>

      {/* Recent Thoughts archive */}
      <div className="space-y-4 text-left">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold text-white/40 uppercase tracking-widest">
            RECENT THOUGHTS
          </span>
          <button className="text-[9px] font-bold text-indigo-300 uppercase tracking-wider flex items-center gap-0.5">
            View All <ChevronRight className="w-3 h-3" />
          </button>
        </div>

        <div className="flex flex-col gap-4">
          {reflections.map((r) => (
            <div
              key={r.id}
              className="bg-[#121315] border border-white/[0.05] rounded-2xl p-4.5 flex flex-col gap-3.5 shadow-md"
            >
              <div className="flex items-center justify-between w-full">
                <span className="text-[9px] text-white/30 font-medium font-mono">{r.date}</span>
                <span className="text-[8px] font-bold text-indigo-300 bg-indigo-500/10 px-2 py-0.5 rounded-full uppercase tracking-wider">
                  #{r.tag}
                </span>
              </div>
              
              <h5 className="text-[13px] font-semibold tracking-tight leading-snug">
                {r.note.split(".")[0]}.
              </h5>

              <p className="text-[11px] leading-relaxed text-white/50 font-medium">
                {r.note.split(".").slice(1).join(".")}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Revelations list with XP */}
      <div className="space-y-3.5 text-left">
        <span className="text-[10px] font-bold text-white/40 uppercase tracking-widest block">
          RECENT REVELATIONS
        </span>

        <div className="flex flex-col gap-2">
          <div className="bg-[#121315] border border-white/[0.05] rounded-xl p-3.5 flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-3.5">
              <CheckCircle2 className="w-4 h-4 text-indigo-300" />
              <div className="flex flex-col">
                <span className="text-xs font-semibold text-white/90">Clarity Breakthrough</span>
                <span className="text-[9px] text-white/40 font-mono">Evening session | Aug 12</span>
              </div>
            </div>
            <span className="text-[10px] font-bold text-emerald-300 font-mono">+120 XP</span>
          </div>

          <div className="bg-[#121315] border border-white/[0.05] rounded-xl p-3.5 flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-3.5">
              <Sunset className="w-4 h-4 text-rose-300" />
              <div className="flex flex-col">
                <span className="text-xs font-semibold text-white/90">Circadian Alignment</span>
                <span className="text-[9px] text-white/40 font-mono">Morning ritual | Aug 11</span>
              </div>
            </div>
            <span className="text-[10px] font-bold text-emerald-300 font-mono">+80 XP</span>
          </div>
        </div>
      </div>
    </div>
  );
}
