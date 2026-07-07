import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CompetitorItem, TabType } from '../types';
import PremiumAppIcon from './PremiumAppIcon';
import { 
  TrendingUp, 
  Sparkles, 
  Activity, 
  Compass, 
  Zap, 
  ArrowRight,
  Eye,
  Radio,
  BarChart2,
  RefreshCw
} from 'lucide-react';

interface PremiumCompetitorsTrackerProps {
  competitors: CompetitorItem[];
  setCurrentTab: (tab: TabType) => void;
  onOpenUpgradeModal: () => void;
}

// Root cause of the console error this replaced: motion.path animated the
// raw `d` attribute across multi-keyframe path-string arrays. Even fully
// isolated from re-renders, motion's generic complex-value string mixer is
// not reliable for multi-command SVG path morphs (it reproduced on a cold,
// non-interactive load with no re-renders at all) — it can momentarily emit
// an undefined numeric token, producing a malformed `d="...undefined..."`
// and the "Expected moveto path command" error. Fix: never animate `d`.
// Two static path shapes are layered and cross-faded by opacity (a plain
// numeric value motion always handles correctly) to keep the same "living
// wave" look without the fragile shape-morph.
const FlowWave = React.memo(function FlowWave({ isHovered }: { isHovered: boolean }) {
  const duration = isHovered ? 4 : 8;
  return (
    <div className="absolute right-0 bottom-12 left-0 h-10 pointer-events-none opacity-40 select-none">
      <svg className="w-full h-full" viewBox="0 0 100 40" preserveAspectRatio="none">
        <motion.path
          d={isHovered
            ? "M 0 20 Q 25 2 50 32 T 100 12 L 100 40 L 0 40 Z"
            : "M 0 20 Q 25 5 50 25 T 100 15 L 100 40 L 0 40 Z"}
          fill="url(#indigo-grad-spark)"
          stroke="rgba(129, 140, 248, 0.25)"
          strokeWidth="1.5"
          animate={{ opacity: [1, 0.55, 1] }}
          transition={{ repeat: Infinity, duration, ease: "easeInOut" }}
        />
        <motion.path
          d={isHovered
            ? "M 0 20 Q 25 18 50 12 T 100 28 L 100 40 L 0 40 Z"
            : "M 0 20 Q 25 12 50 18 T 100 22 L 100 40 L 0 40 Z"}
          fill="url(#indigo-grad-spark)"
          stroke="rgba(129, 140, 248, 0.25)"
          strokeWidth="1.5"
          animate={{ opacity: [0, 0.45, 0] }}
          transition={{ repeat: Infinity, duration, ease: "easeInOut" }}
        />
        <defs>
          <linearGradient id="indigo-grad-spark" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(99, 102, 241, 0.15)" />
            <stop offset="100%" stopColor="rgba(99, 102, 241, 0)" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
});

export default function PremiumCompetitorsTracker({
  competitors,
  setCurrentTab,
  onOpenUpgradeModal,
}: PremiumCompetitorsTrackerProps) {
  const [hoveredCard, setHoveredCard] = useState<string | null>(null);
  
  // Real-time fluctuating signals for premium active telemetry
  const [signals, setSignals] = useState<Record<string, { intensity: number; change: number; activePulse: boolean }>>({});

  useEffect(() => {
    // Initialize
    const initial: Record<string, { intensity: number; change: number; activePulse: boolean }> = {};
    competitors.slice(0, 3).forEach((comp) => {
      initial[comp.id] = {
        intensity: Math.floor(Math.random() * 20) + 75, // 75-95%
        change: parseFloat((Math.random() * 2 + 0.5).toFixed(1)), // +0.5% to +2.5%
        activePulse: Math.random() > 0.5
      };
    });
    setSignals(initial);

    // Minor slow fluctuations
    const interval = setInterval(() => {
      setSignals(prev => {
        const next = { ...prev };
        Object.keys(next).forEach(key => {
          next[key] = {
            intensity: Math.min(100, Math.max(65, next[key].intensity + Math.floor(Math.random() * 5 - 2))),
            change: parseFloat(Math.min(5, Math.max(0.1, next[key].change + (Math.random() * 0.4 - 0.2))).toFixed(1)),
            activePulse: Math.random() > 0.4
          };
        });
        return next;
      });
    }, 2000);

    return () => clearInterval(interval);
  }, [competitors]);

  return (
    <div className="glass-card p-6 md:p-10 rounded-3xl border-white/70 flex flex-col lg:flex-row justify-between items-stretch gap-8 bg-white/45 backdrop-blur-xl relative overflow-hidden shadow-2xl">
      
      {/* Sleek Background Radar Lines & Glow (Static, highly premium, low light & blurry) */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden select-none">
        {/* Subtle, beautiful static gradient spotlight */}
        <div 
          className="absolute -right-24 -bottom-24 w-[450px] h-[450px] rounded-full border border-indigo-400/10 opacity-20"
          style={{
            background: "radial-gradient(circle, rgba(99,102,241,0.06) 0%, transparent 70%)",
          }}
        />

        {/* Outer orbital rings for radar aesthetic */}
        <div className="absolute -right-12 -bottom-12 w-[350px] h-[350px] rounded-full border border-dashed border-indigo-200/15" />
        <div className="absolute -right-3 -bottom-3 w-[250px] h-[250px] rounded-full border border-indigo-100/5" />

        {/* Ambient background pulsing gradients replaced with static, beautiful blurry low-light blobs */}
        <div className="absolute -left-20 -top-20 w-80 h-80 rounded-full bg-indigo-500/5 blur-[100px]" />
        <div className="absolute right-10 top-10 w-96 h-96 rounded-full bg-purple-500/5 blur-[120px]" />
      </div>

      {/* Left Column: Title & Info */}
      <div className="flex-1 flex flex-col justify-between z-10 relative">
        <div>
          <div className="flex items-center gap-2 mb-3">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-indigo-600"></span>
            </span>
            <span className="text-[10px] text-indigo-600 uppercase font-mono font-black select-none tracking-widest bg-indigo-50 border border-indigo-100/50 px-2.5 py-0.5 rounded-md shadow-3xs">
              Live Intelligence Radar
            </span>
          </div>

          <h3 className="font-headline text-2xl sm:text-3xl font-black text-slate-800 tracking-tight leading-none">
            Competitor Signals
          </h3>
          
          <p className="text-[12px] text-slate-500 font-semibold mt-4 max-w-sm leading-relaxed">
            FounderOS automatically scans competitor keyword movements, App Store updates, and public sentiment indicators, mapping rival orbits to uncover high-leverage marketing openings.
          </p>

          {/* Quick Stats Grid to give a deep rich system look */}
          <div className="grid grid-cols-2 gap-3 mt-6">
            <div className="p-3 rounded-2xl bg-white/40 border border-white/60 shadow-3xs">
              <span className="text-[8.5px] font-mono text-slate-400 uppercase tracking-wider font-extrabold block">Rival Platforms</span>
              <span className="text-sm font-black text-slate-850 mt-1 block">iOS & Android</span>
            </div>
            <div className="p-3 rounded-2xl bg-white/40 border border-white/60 shadow-3xs">
              <span className="text-[8.5px] font-mono text-slate-400 uppercase tracking-wider font-extrabold block">Sweep Frequency</span>
              <span className="text-sm font-black text-slate-850 mt-1 block flex items-center gap-1.5">
                <RefreshCw className="w-3.5 h-3.5 text-indigo-500 animate-spin" style={{ animationDuration: '6s' }} />
                Real-time
              </span>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap gap-5 items-center">
          <button
            onClick={() => setCurrentTab('competitors')}
            className="group flex items-center gap-1.5 px-5 py-2.5 bg-slate-900 hover:bg-slate-950 text-white font-black text-xs rounded-xl shadow-md transition-all cursor-pointer"
          >
            <span>View Complete Radar</span>
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 group-hover:text-white transition-transform" />
          </button>
          
          <button
            onClick={onOpenUpgradeModal}
            className="text-slate-600 hover:text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Compass className="w-4 h-4 text-slate-400" />
            <span>Monitor Custom Competitor</span>
          </button>
        </div>
      </div>

      {/* Right Column: Premium Interactive Cards Row */}
      <div className="flex-[2] grid grid-cols-1 sm:grid-cols-3 gap-5 items-stretch z-10 relative">
        {competitors.length === 0 ? (
          <div className="sm:col-span-3 glass-card p-8 rounded-3xl border-white/70 text-center flex flex-col items-center justify-center gap-2 min-h-[180px]">
            <Compass className="w-7 h-7 text-slate-300" />
            <p className="font-headline font-bold text-slate-600 text-sm">No competitors tracked yet</p>
            <p className="text-xs text-slate-400 max-w-xs">Add a rival app in Competitor Intelligence to see it here.</p>
          </div>
        ) : competitors.slice(0, 3).map((comp) => {
          const stats = signals[comp.id] || { intensity: 88, change: 1.2, activePulse: true };
          const isHovered = hoveredCard === comp.id;

          return (
            <motion.div
              key={comp.id}
              onHoverStart={() => setHoveredCard(comp.id)}
              onHoverEnd={() => setHoveredCard(null)}
              onClick={() => setCurrentTab('competitors')}
              whileHover={{ 
                scale: 1.03,
                y: -6,
                boxShadow: "0 20px 40px -12px rgba(99, 102, 241, 0.25)",
              }}
              whileTap={{ scale: 0.98 }}
              className="relative p-[1px] rounded-3xl overflow-hidden cursor-pointer flex flex-col justify-between group/card transition-all duration-500 h-full"
            >
              {/* 1px Sophisticated soft metallic & indigo-lavender gradient rotating border with slow elegant loop animation */}
              <motion.div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: "conic-gradient(from 0deg, #cbd5e1 0%, #818cf8 25%, #e0e7ff 50%, #c084fc 75%, #cbd5e1 100%)",
                  transformOrigin: "center center",
                }}
                animate={{
                  rotate: [0, 360],
                  opacity: isHovered ? 0.95 : 0.38,
                }}
                transition={{
                  rotate: {
                    repeat: Infinity,
                    duration: 16,
                    ease: "linear",
                  },
                  opacity: {
                    duration: 0.5,
                    ease: "easeInOut",
                  }
                }}
              />

              {/* Inner container to clip content and house the actual card elements */}
              <div 
                className="flex-1 flex flex-col justify-between p-5 rounded-[23px] bg-white/92 hover:bg-white/96 backdrop-blur-xl relative z-10 h-full w-full transition-colors duration-500 overflow-hidden"
              >
                {/* Card Loop Animation background glow on hover */}
                <AnimatePresence>
                  {isHovered && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 0.22, scale: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.4 }}
                      className="absolute inset-0 bg-gradient-to-tr from-indigo-500/20 via-purple-500/10 to-transparent pointer-events-none"
                    />
                  )}
                </AnimatePresence>

                {/* Decorative Subtle Flow Wave (Animated SVG sparkline representing signal updates) */}
                <FlowWave isHovered={isHovered} />

                {/* Top Row: App details */}
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <PremiumAppIcon name={comp.name} iconSymbol={comp.iconSymbol} className="w-11 h-11 shadow-md shrink-0 relative z-10" />
                    
                    {/* Neon Signal Badge */}
                    <div className="flex flex-col items-end select-none">
                      <span className="flex items-center gap-1 text-[8px] font-mono font-black text-indigo-500 uppercase tracking-widest">
                        <span className={`w-1.5 h-1.5 rounded-full bg-indigo-500 ${stats.activePulse ? 'animate-ping' : ''}`} />
                        INDEXING
                      </span>
                    </div>
                  </div>

                  <div className="overflow-hidden relative z-10">
                    <h4 className="font-bold text-slate-800 text-sm sm:text-base truncate group-hover:text-indigo-600 transition-colors">
                      {comp.name}
                    </h4>
                    <p className="text-[10px] text-slate-400 font-extrabold truncate mt-0.5 uppercase tracking-wider font-mono">
                      {comp.category}
                    </p>
                  </div>
                </div>

                {/* Bottom details */}
                <div className="border-t border-slate-100/60 pt-4 mt-4 flex items-center justify-between relative z-10">
                  <div className="flex items-center gap-0.5">
                    <span className="material-symbols-outlined text-amber-500 text-sm font-fill-1">star</span>
                    <span className="font-bold text-slate-850 text-xs">{comp.rating}</span>
                  </div>
                  
                  <div className="text-right">
                    <p className="text-[9px] text-slate-400 font-extrabold tracking-wide uppercase font-mono">
                      Reach Est.
                    </p>
                    <p className="text-xs font-black text-slate-800 mt-0.5">
                      {comp.estReach}
                    </p>
                  </div>
                </div>
              </div>

            </motion.div>
          );
        })}
      </div>

    </div>
  );
}
