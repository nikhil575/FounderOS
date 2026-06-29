import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { 
  Sparkles, Scan, ShieldCheck, Globe, FileText, 
  Rocket, ArrowRight
} from 'lucide-react';

interface AiLaunchEngineProps {
  setCurrentTab: (tab: any) => void;
}

export default function AiLaunchEngine({ setCurrentTab }: AiLaunchEngineProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const cards = [
    { 
      id: 0,
      title: 'Improving Metadata', 
      desc: 'Optimizing title, subtitle and description', 
      icon: Sparkles, 
      status: 'In progress', 
      dotColor: 'bg-violet-400',
      iconColor: 'text-violet-600',
      sphereBg: 'from-violet-500/20 via-white/50 to-violet-100/10',
      sphereBorder: 'border-violet-300/50',
      accentGlow: 'shadow-[inset_0_2px_6px_rgba(255,255,255,0.7),0_8px_16px_rgba(139,92,246,0.06)]'
    },
    { 
      id: 1,
      title: 'Generating Screenshots', 
      desc: 'Creating store ready screenshots', 
      icon: Scan, 
      status: 'In progress', 
      dotColor: 'bg-blue-400',
      iconColor: 'text-blue-600',
      sphereBg: 'from-blue-500/20 via-white/50 to-blue-100/10',
      sphereBorder: 'border-blue-300/50',
      accentGlow: 'shadow-[inset_0_2px_6px_rgba(255,255,255,0.7),0_8px_16px_rgba(59,130,246,0.06)]'
    },
    { 
      id: 2,
      title: 'Updating Policy Guidelines', 
      desc: 'Checking compliance and updating policy', 
      icon: ShieldCheck, 
      status: 'In progress', 
      dotColor: 'bg-violet-400',
      iconColor: 'text-violet-700 filter drop-shadow-[0_0_4px_rgba(139,92,246,0.2)]',
      sphereBg: 'from-violet-600/30 via-white/60 to-violet-100/10',
      sphereBorder: 'border-violet-400/60',
      accentGlow: 'shadow-[inset_0_2px_8px_rgba(255,255,255,0.8),0_10px_20px_rgba(139,92,246,0.12)]',
      highlight: true 
    },
    { 
      id: 3,
      title: 'Localizing Content', 
      desc: 'Translating store listing for global markets', 
      icon: Globe, 
      status: 'Queued', 
      dotColor: 'bg-emerald-400',
      iconColor: 'text-emerald-600',
      sphereBg: 'from-emerald-500/20 via-white/50 to-emerald-100/10',
      sphereBorder: 'border-emerald-300/50',
      accentGlow: 'shadow-[inset_0_2px_6px_rgba(255,255,255,0.7),0_8px_16px_rgba(16,185,129,0.04)]'
    },
    { 
      id: 4,
      title: 'Preparing Release', 
      desc: 'Generating release notes and version details', 
      icon: FileText, 
      status: 'Queued', 
      dotColor: 'bg-amber-400',
      iconColor: 'text-amber-600',
      sphereBg: 'from-amber-500/20 via-white/50 to-amber-100/10',
      sphereBorder: 'border-amber-300/50',
      accentGlow: 'shadow-[inset_0_2px_6px_rgba(255,255,255,0.7),0_8px_16px_rgba(245,158,11,0.04)]'
    }
  ];

  return (
    <section 
      ref={containerRef}
      className="relative p-6 md:p-12 rounded-[2.5rem] glass-card border-[1.5px] border-white/70 shadow-2xl shadow-violet-950/5 overflow-hidden mt-8 transition-all duration-500"
    >
      {/* 1. Deep backdrop ambient aura glow - premium looping gradient fields like the first card */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
        <div 
          className="absolute -top-[10%] left-[5%] w-[60%] h-[60%] rounded-full bg-gradient-to-tr from-indigo-500/12 via-purple-500/15 to-pink-500/12 blur-3xl transform-gpu animate-premium-aura-1"
        />
        <div 
          className="absolute -bottom-[15%] right-[5%] w-[65%] h-[65%] rounded-full bg-gradient-to-br from-violet-500/10 via-fuchsia-500/12 to-cyan-500/10 blur-3xl transform-gpu animate-premium-aura-2"
        />
        <div 
          className="absolute top-[20%] left-[25%] w-[55%] h-[55%] rounded-full bg-gradient-to-tr from-indigo-500/08 via-rose-500/10 to-violet-500/08 blur-3xl transform-gpu animate-premium-aura-3"
        />

        {/* Cinematic Concentric Vector Orbital Lines (Ultra-Smooth Seamless Rotation) */}
        <div className="absolute inset-0 flex items-center justify-center opacity-25">
          <svg 
            className="w-[120%] h-[120%] absolute animate-premium-rotate" 
            viewBox="0 0 800 800" 
            fill="none"
          >
            <circle cx="400" cy="400" r="320" stroke="url(#premium-ring-grad)" strokeWidth="1" strokeDasharray="4, 16" />
            <circle cx="400" cy="400" r="220" stroke="url(#premium-ring-grad)" strokeWidth="0.75" strokeDasharray="2, 8" />
            <defs>
              <linearGradient id="premium-ring-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#818cf8" stopOpacity="0.4" />
                <stop offset="50%" stopColor="#c084fc" stopOpacity="0.1" />
                <stop offset="100%" stopColor="#fb7185" stopOpacity="0.4" />
              </linearGradient>
            </defs>
          </svg>
          <svg 
            className="w-[120%] h-[120%] absolute animate-premium-rotate-reverse" 
            viewBox="0 0 800 800" 
            fill="none"
          >
            <circle cx="400" cy="400" r="270" stroke="url(#premium-ring-grad-rev)" strokeWidth="0.75" strokeDasharray="3, 12" />
            <circle cx="400" cy="400" r="170" stroke="url(#premium-ring-grad-rev)" strokeWidth="0.5" strokeDasharray="1, 6" />
            <defs>
              <linearGradient id="premium-ring-grad-rev" x1="100%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#ec4899" stopOpacity="0.3" />
                <stop offset="50%" stopColor="#38bdf8" stopOpacity="0.1" />
                <stop offset="100%" stopColor="#818cf8" stopOpacity="0.3" />
              </linearGradient>
            </defs>
          </svg>
        </div>

        {/* Ambient floating point elements (Zero-CPU drifting dust) */}
        <div className="absolute top-[20%] left-[15%] w-3 h-3 rounded-full bg-indigo-400 blur-xs animate-premium-drift-1" />
        <div className="absolute bottom-[30%] right-[20%] w-2.5 h-2.5 rounded-full bg-pink-400 blur-xs animate-premium-drift-2" />
        <div className="absolute top-[45%] right-[10%] w-2 h-2 rounded-full bg-violet-400 blur-2xs animate-premium-drift-1" style={{ animationDelay: '-4s' }} />
        <div className="absolute bottom-[15%] left-[30%] w-3 h-3 rounded-full bg-fuchsia-400 blur-xs animate-premium-drift-2" style={{ animationDelay: '-8s' }} />
      </div>

      {/* Soft gradient bottom layer overlay to ensure top readability */}
      <div className="absolute inset-0 bg-gradient-to-b from-white/10 via-white/30 to-white/60 pointer-events-none z-0" />

      <div className="relative z-10 flex flex-col gap-10">
        
        {/* Cinematic Header Block using Montserrat */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-50 text-violet-600 border border-violet-100 shadow-3xs select-none">
              <span className="w-1.5 h-1.5 rounded-full bg-violet-500 animate-pulse" />
              <span className="text-[10px] font-bold font-montserrat tracking-widest uppercase font-black">LIVE AI ENGINE</span>
            </div>
            <h2 className="font-montserrat font-black text-3xl md:text-5xl text-slate-800 mt-3 tracking-tight">
              AI Launch Engine
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 font-semibold mt-2 max-w-xl leading-relaxed">
              FounderOS is analyzing, optimizing and preparing everything for your perfect launch.
            </p>
          </div>

          {/* Active Work State pill */}
          <div className="flex items-center gap-3 px-4 py-2 rounded-2xl bg-white/60 backdrop-blur-md border border-slate-200/60 shadow-3xs select-none">
            <span className="w-1.5 h-1.5 rounded-full bg-violet-500 animate-pulse" />
            <span className="text-xs font-bold text-slate-700">AI is actively working</span>
            <div className="flex items-center gap-0.5 h-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <motion.div
                  key={i}
                  animate={{ height: ["20%", "100%", "20%"] }}
                  transition={{ duration: 0.5 + i * 0.08, repeat: Infinity, ease: "easeInOut" }}
                  className="w-0.75 bg-violet-500 rounded-full"
                />
              ))}
            </div>
          </div>
        </div>

        {/* 5 Glass Cards with elegant arrows */}
        <div className="flex flex-col lg:flex-row items-stretch justify-between gap-4 relative">
          {cards.map((card, idx, arr) => (
            <React.Fragment key={card.id}>
              <motion.div
                whileHover={{ 
                  y: -8, 
                  scale: card.highlight ? 1.05 : 1.02,
                  boxShadow: card.highlight
                    ? "0 30px 60px -12px rgba(139, 92, 241, 0.15), inset 0 1px 3px rgba(255, 255, 255, 0.9)"
                    : "0 20px 40px -15px rgba(0, 0, 0, 0.03), inset 0 1px 2px rgba(255, 255, 255, 0.8)"
                }}
                transition={{ type: 'spring', stiffness: 350, damping: 22 }}
                className={`w-full lg:w-[18%] p-5 rounded-[2.2rem] flex flex-col justify-between min-h-[19rem] relative transition-all duration-500 border overflow-hidden group ${
                  card.highlight 
                    ? 'border-violet-300 bg-violet-500/10 shadow-[0_20px_40px_-12px_rgba(139,92,246,0.15),inset_0_1.5px_2.5px_rgba(255,255,255,0.9)] ring-1 ring-violet-300/30 backdrop-blur-lg z-10' 
                    : 'border-white/75 bg-white/45 hover:bg-white/70 hover:border-white/95 shadow-[0_12px_30px_rgba(77,74,213,0.04),inset_0_1.5px_2px_rgba(255,255,255,0.85)] backdrop-blur-md'
                }`}
              >
                {/* Dynamic Ambient Moving Soft Aura (Frosted Premium Loop) */}
                <div className="absolute inset-0 rounded-[2.2rem] overflow-hidden pointer-events-none z-0">
                  <motion.div
                    animate={{
                      scale: [1, 1.25, 0.9, 1.1, 1],
                      x: [0, 15, -10, 8, 0],
                      y: [0, -10, 15, -8, 0],
                    }}
                    transition={{
                      duration: 12 + idx * 3,
                      repeat: Infinity,
                      ease: "easeInOut"
                    }}
                    className={`absolute -top-10 -left-10 w-32 h-32 rounded-full blur-2xl opacity-[0.18] ${
                      card.id === 0 ? 'bg-violet-400' :
                      card.id === 1 ? 'bg-blue-400' :
                      card.id === 2 ? 'bg-fuchsia-400' :
                      card.id === 3 ? 'bg-emerald-400' :
                      'bg-amber-400'
                    }`}
                  />
                  <motion.div
                    animate={{
                      scale: [1, 0.85, 1.2, 0.95, 1],
                      x: [0, -12, 12, -6, 0],
                      y: [0, 12, -8, 10, 0],
                    }}
                    transition={{
                      duration: 15 + idx * 2.5,
                      repeat: Infinity,
                      ease: "easeInOut"
                    }}
                    className={`absolute -bottom-12 -right-12 w-36 h-36 rounded-full blur-2xl opacity-[0.18] ${
                      card.id === 0 ? 'bg-indigo-300' :
                      card.id === 1 ? 'bg-sky-300' :
                      card.id === 2 ? 'bg-violet-400' :
                      card.id === 3 ? 'bg-teal-300' :
                      'bg-rose-300'
                    }`}
                  />
                </div>

                {/* Diagonal Glass Sheen Hover Effect */}
                <div className="absolute inset-0 w-[200%] h-full bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-[150%] skew-x-[-20deg] group-hover:animate-sweep-ray pointer-events-none z-10" />

                {/* Active pulsating shadow aura inside highlighted card */}
                {card.highlight && (
                  <motion.div
                    animate={{
                      opacity: [0.15, 0.35, 0.15]
                    }}
                    transition={{
                      duration: 3,
                      repeat: Infinity,
                      ease: "easeInOut"
                    }}
                    className="absolute inset-0 rounded-[2.2rem] bg-violet-500/[0.04] pointer-events-none"
                  />
                )}

                {/* Floating internal specular gloss effect */}
                <div className="absolute top-0 inset-x-0 h-[45%] bg-gradient-to-b from-white/12 to-transparent rounded-t-[2.2rem] pointer-events-none" />

                {/* Top status indicator dot inside card */}
                <div className="flex justify-between items-center mb-2 z-10">
                  <div className={`w-2.5 h-2.5 rounded-full ${card.dotColor} shadow-3xs`} />
                </div>

                {/* Double Glass Lens / Bubble Orb containing the icon */}
                <div className="flex justify-center my-3.5 z-10">
                  <div className="relative w-20 h-20 rounded-full flex items-center justify-center transition-all duration-500">
                    
                    {/* Pulsing colored glow behind orb */}
                    <div className={`absolute inset-2 rounded-full blur-md opacity-30 group-hover:opacity-50 transition-opacity duration-300 bg-gradient-to-tr ${
                      card.id === 0 ? 'from-violet-400 to-indigo-400' :
                      card.id === 1 ? 'from-blue-400 to-sky-400' :
                      card.id === 2 ? 'from-fuchsia-500 to-violet-500' :
                      card.id === 3 ? 'from-emerald-400 to-teal-400' :
                      'from-amber-400 to-rose-400'
                    }`} />
                    
                    {/* Outer glass ring lens with light refraction */}
                    <div className="absolute inset-0 rounded-full bg-white/10 border border-white/20 shadow-[inset_0_1px_4px_rgba(255,255,255,0.3)] backdrop-blur-[4px] pointer-events-none" />
                    
                    {/* Inner glowing core sphere with high transparency and light reflection */}
                    <div className={`relative w-15 h-15 rounded-full flex items-center justify-center border bg-gradient-to-tr ${card.sphereBg} shadow-[inset_0_2px_6px_rgba(255,255,255,0.55),inset_0_-2px_6px_rgba(255,255,255,0.05)] backdrop-blur-[6px] transition-all duration-300 ${card.sphereBorder} ${card.accentGlow}`}>
                      {/* Inner bubble gloss light reflection accents */}
                      <div className="absolute top-1 left-2 w-3.5 h-1.5 rounded-full bg-white/50 blur-[0.2px] transform -rotate-12" />
                      <div className="absolute bottom-1 right-2 w-1.5 h-1 rounded-full bg-white/20 blur-[0.2px]" />
                      
                      <card.icon className={`w-5.5 h-5.5 ${card.iconColor}`} />
                    </div>
                  </div>
                </div>

                {/* Card description text */}
                <div className="text-center flex-1 flex flex-col justify-center z-10">
                  <h3 className={`font-montserrat font-black text-[13px] leading-tight ${
                    card.highlight ? 'text-violet-900 font-black' : 'text-slate-800 font-bold'
                  }`}>
                    {card.title
                  }</h3>
                  <p className="text-[10px] text-slate-500 font-semibold leading-normal mt-1.5 max-w-[130px] mx-auto">
                    {card.desc}
                  </p>
                </div>

                {/* Bottom status indicator text */}
                <div className="flex items-center justify-center gap-1.5 mt-4 text-[9px] font-black uppercase tracking-wider text-slate-500 z-10">
                  <span className={`w-1 h-1 rounded-full ${
                    card.status === 'In progress' 
                      ? 'bg-violet-500 animate-pulse' 
                      : card.status === 'Completed'
                        ? 'bg-emerald-500' 
                        : 'bg-slate-400'
                  }`} />
                  {card.status}
                </div>
              </motion.div>

              {/* Connected Arrow Indicator in between */}
              {idx < arr.length - 1 && (
                <div className="hidden lg:flex items-center justify-center shrink-0 w-8 z-10">
                  <motion.div 
                    animate={{ x: [-1.5, 1.5, -1.5] }}
                    transition={{ repeat: Infinity, duration: 2.5, ease: "easeInOut" }}
                    className="w-7 h-7 rounded-full bg-white/70 border border-white/90 backdrop-blur-md flex items-center justify-center shadow-[0_4px_12px_rgba(77,74,213,0.05),inset_0_1px_1px_rgba(255,255,255,0.9)] text-slate-500 hover:text-violet-600 transition-colors"
                  >
                    <ArrowRight className="w-3.5 h-3.5 text-violet-500" />
                  </motion.div>
                </div>
              )}
            </React.Fragment>
          ))}
        </div>

        {/* Bottom Progress Block */}
        <div className="w-full bg-white/45 backdrop-blur-md border border-white/80 rounded-[2rem] p-4 md:p-6 flex flex-col md:flex-row items-center justify-between gap-4 shadow-[0_12px_30px_rgba(77,74,213,0.03),inset_0_1px_2px_rgba(255,255,255,0.85)] relative z-10 overflow-hidden">
          <div className="flex items-center gap-3">
            <motion.div 
              animate={{ rotate: [0, 3, -3, 0] }}
              transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
              className="w-10 h-10 rounded-full bg-violet-50 border border-violet-100 flex items-center justify-center text-violet-600 shrink-0"
            >
              <Rocket className="w-5 h-5" />
            </motion.div>
            <div>
              <p className="text-xs sm:text-sm font-black text-slate-800 leading-tight">Launch Readiness</p>
              <p className="text-[10px] sm:text-xs text-slate-500 font-semibold mt-0.5">We'll notify you when everything is ready.</p>
            </div>
          </div>

          <div className="flex items-center gap-4 w-full md:w-auto justify-end">
            <span className="text-sm font-black font-mono text-violet-600">68%</span>
            <div className="w-full md:w-56 h-2 bg-slate-100 rounded-full overflow-hidden border border-slate-200/60">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: "68%" }}
                transition={{ duration: 1.2, ease: "easeOut" }}
                className="h-full rounded-full bg-gradient-to-r from-violet-500 to-indigo-500 shadow-[0_0_10px_rgba(139,92,246,0.2)]"
              />
            </div>
          </div>
        </div>

      </div>
    </section>
  );
}
