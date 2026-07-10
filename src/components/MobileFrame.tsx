import React, { useState, useEffect } from "react";
import { Wifi, Battery, ShieldAlert, Smartphone } from "lucide-react";

interface MobileFrameProps {
  children: React.ReactNode;
}

export default function MobileFrame({ children }: MobileFrameProps) {
  const [time, setTime] = useState("");

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      let hours = now.getHours();
      const minutes = now.getMinutes().toString().padStart(2, "0");
      const ampm = hours >= 12 ? "PM" : "AM";
      hours = hours % 12;
      hours = hours ? hours : 12; // the hour '0' should be '12'
      setTime(`${hours}:${minutes} ${ampm}`);
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-0 md:p-6 overflow-hidden relative">
      {/* Outer Mesh Gradient Background Elements for Desktop view */}
      <div className="absolute top-[-100px] left-[-100px] w-[500px] h-[500px] bg-purple-600/15 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-100px] right-[-100px] w-[600px] h-[600px] bg-cyan-500/15 rounded-full blur-[140px] pointer-events-none"></div>
      <div className="absolute top-[200px] right-[100px] w-[300px] h-[300px] bg-pink-500/10 rounded-full blur-[100px] pointer-events-none"></div>

      {/* Outer Phone container on Desktop with slight frosted vibe */}
      <div className="relative w-full max-w-md h-screen md:h-[840px] bg-slate-900/60 md:rounded-[48px] shadow-2xl md:border-8 md:border-white/10 flex flex-col overflow-hidden select-none backdrop-blur-xl">
        
        {/* Desktop phone speaker/notch simulation */}
        <div className="hidden md:flex absolute top-0 left-1/2 -translate-x-1/2 w-40 h-7 bg-slate-800 rounded-b-2xl z-50 items-center justify-center border-b border-l border-r border-white/5">
          <div className="w-16 h-1 bg-slate-900 rounded-full mb-1"></div>
          <div className="absolute right-6 w-2 h-2 bg-slate-950 rounded-full mb-1"></div>
        </div>

        {/* Simulated Mobile OS Status Bar (Frosted) */}
        <div className="w-full h-11 bg-white/[0.04] backdrop-blur-md flex items-center justify-between px-6 pt-2 text-xs font-medium text-slate-300 z-40 shrink-0 border-b border-white/10 select-none">
          {/* Left: Time */}
          <div className="font-display tracking-tight text-[13px] text-white/90">{time || "12:00 PM"}</div>
          
          {/* Middle Spacer for Notch */}
          <div className="w-24 hidden md:block"></div>

          {/* Right: Indicators */}
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono tracking-widest text-cyan-300 font-bold bg-cyan-500/10 px-1.5 py-0.5 rounded-sm">5G</span>
            <Wifi size={14} className="text-white/80" />
            <div className="flex items-center gap-1">
              <span className="text-[10px] text-white/60 font-mono">88%</span>
              <Battery size={16} className="text-cyan-400 fill-cyan-400/20" />
            </div>
          </div>
        </div>

        {/* Real Content Body of App with internal mesh nodes */}
        <div className="flex-1 w-full bg-slate-950/80 flex flex-col overflow-hidden relative">
          {/* Internal Mesh layers for high-contrast glass effect inside the screen */}
          <div className="absolute top-10 left-[-80px] w-56 h-56 bg-purple-600/25 rounded-full blur-[60px] pointer-events-none"></div>
          <div className="absolute bottom-20 right-[-80px] w-64 h-64 bg-cyan-500/20 rounded-full blur-[70px] pointer-events-none"></div>
          <div className="absolute top-1/2 left-1/3 -translate-y-1/2 w-40 h-40 bg-pink-500/15 rounded-full blur-[50px] pointer-events-none"></div>
          
          {/* Content layered above mesh */}
          <div className="absolute inset-0 flex flex-col z-10">
            {children}
          </div>
        </div>

        {/* Desktop home indicator line */}
        <div className="hidden md:flex w-full h-5 bg-slate-950/90 items-center justify-center pb-2 shrink-0 z-40 border-t border-white/5">
          <div className="w-32 h-1 bg-slate-750 rounded-full hover:bg-slate-600 transition-colors cursor-pointer"></div>
        </div>
      </div>
    </div>
  );
}
