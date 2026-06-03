"use client";

import React, { useEffect, useState } from "react";

interface DeviceFrameProps {
  children: React.ReactNode;
}

export default function DeviceFrame({ children }: DeviceFrameProps) {
  const [currentTime, setCurrentTime] = useState("14:58");

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      let hours = now.getHours().toString().padStart(2, "0");
      let minutes = now.getMinutes().toString().padStart(2, "0");
      setCurrentTime(`${hours}:${minutes}`);
    };
    updateTime();
    const interval = setInterval(updateTime, 60000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#070809] p-0 sm:p-6 md:p-8 select-none overflow-hidden relative font-sans">
      {/* Immersive cinematic background meshes */}
      <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] rounded-full bg-indigo-950/15 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-rose-950/10 blur-[100px] pointer-events-none" />

      {/* Frame container */}
      <div className="relative w-full h-screen sm:h-[880px] sm:w-[410px] sm:rounded-[50px] bg-[#0c0d0e] sm:shadow-[0_25px_60px_-15px_rgba(0,0,0,0.9),0_0_0_12px_#181a1c,0_0_0_13px_#232629] overflow-hidden flex flex-col border border-white/[0.04]">
        
        {/* iOS Dynamic Island & Status Bar Mockup */}
        <div className="h-12 w-full flex items-center justify-between px-7 shrink-0 z-50 bg-[#0c0d0e]/60 backdrop-blur-md relative select-none">
          {/* Time display */}
          <span className="text-[14px] font-medium text-white/90 tracking-tight">{currentTime}</span>

          {/* Dynamic Island Pill */}
          <div className="hidden sm:block absolute left-1/2 -translate-x-1/2 top-3 w-[110px] h-[28px] rounded-full bg-[#000000] border border-white/[0.05]" />

          {/* Status Icons */}
          <div className="flex items-center gap-1.5 text-white/90">
            {/* Signal Icon */}
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
              <path d="M2 19h2v-2H2v2zm4 0h2v-4H6v2zm4 0h2v-7H10v5zm4 0h2v-11h-2v9zm4 0h2V3h-2v13z" />
            </svg>
            {/* Wifi Icon */}
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 21l-12-12c4.4-4.4 11.6-4.4 16 0l-4 4c-2.2-2.2-5.8-2.2-8 0l8 8zm0-5c-2.2 0-4-1.8-4-4s1.8-4 4-4 4 1.8 4 4-1.8 4-4 4z" />
            </svg>
            {/* Battery Icon */}
            <div className="w-[22px] h-[11px] rounded-[3px] border border-white/60 p-[1px] flex items-center">
              <div className="h-full w-4/5 bg-white/90 rounded-[1px]" />
              <div className="w-[1.5px] h-[4px] bg-white/60 rounded-r-[1px] ml-[1px]" />
            </div>
          </div>
        </div>

        {/* Content Portal */}
        <div className="flex-1 w-full overflow-hidden flex flex-col relative">
          {children}
        </div>

        {/* Bottom home indicator line (OLED style) */}
        <div className="h-[22px] w-full flex items-center justify-center shrink-0 bg-[#0c0d0e]/60 backdrop-blur-md z-50">
          <div className="w-[125px] h-[5px] rounded-full bg-white/30" />
        </div>
      </div>
    </div>
  );
}
