import React, { lazy, Suspense } from 'react';
import { AppModel, CompetitorItem, TabType } from '../types';
import { motion } from 'motion/react';
import appStoreGlass from '../assets/images/app-store-glass.png';
import playStoreGlass from '../assets/images/play-store-glass.png';

// Everything below the first viewport (service hub, scrollytelling,
// competitors tracker, launch engine, CTA footer) is heavy and not needed
// for first paint, so it's code-split into its own chunk and streamed in
// after the hero renders — the reason this component itself can stay eager
// without regressing the initial bundle.
const OverviewBelowFold = lazy(() => import('./OverviewBelowFold'));

interface BentoDashboardProps {
  selectedApp: AppModel;
  competitors: CompetitorItem[];
  setCurrentTab: (tab: TabType) => void;
  onOpenUpgradeModal: () => void;
  onOpenMissionControl: (focusBrief?: boolean) => void;
}

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.05
    }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      type: "spring",
      stiffness: 120,
      damping: 18,
      mass: 0.8
    }
  }
};

// Mirrors the below-fold sections' rough shape so the streamed-in content
// doesn't jump the page around when its chunk finishes loading.
function BelowFoldSkeleton() {
  return (
    <div className="space-y-5 sm:space-y-8 animate-pulse mt-8" aria-hidden="true">
      <div className="glass-card rounded-3xl border-white/70 h-[460px] bg-white/50"></div>
      <div className="glass-card rounded-3xl border-white/70 h-64 bg-white/50"></div>
      <div className="glass-card rounded-3xl border-white/70 h-64 bg-white/50"></div>
    </div>
  );
}

export default function BentoDashboard({
  selectedApp,
  competitors,
  setCurrentTab,
  onOpenUpgradeModal,
  onOpenMissionControl,
}: BentoDashboardProps) {
  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-5 sm:space-y-8 animate-fade-up"
    >

      {/* High-Fidelity AppLaunch Refractive Hero Core — the first thing on Overview */}
      <motion.section
        variants={itemVariants}
        className="relative p-5 sm:p-8 md:p-10 rounded-[2rem] sm:rounded-[3rem] overflow-hidden glass-card border-[1.5px] border-white/70"
      >
        <div className="absolute top-[10%] left-[20%] w-[250px] h-[250px] bg-[rgba(94,92,230,0.18)] blur-[40px] rounded-full pointer-events-none z-0"></div>
        <div className="absolute bottom-[10%] right-[20%] w-[250px] h-[250px] bg-[rgba(135,24,186,0.12)] blur-[40px] rounded-full pointer-events-none z-0"></div>
        <div className="absolute top-[50%] left-[50%] -translate-x-1/2 -translate-y-1/2 w-[280px] h-[280px] bg-[rgba(0,238,252,0.08)] blur-[45px] rounded-full pointer-events-none z-0"></div>

        <div className="grid lg:grid-cols-2 gap-8 items-center relative z-10">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-white/60 bg-white/40 text-primary font-bold text-[10px] uppercase tracking-widest shadow-lg">
              <span className="material-symbols-outlined text-sm font-bold animate-pulse text-primary">
                auto_awesome
              </span>
              Built for App & Game Founders
            </div>

            <h1 className="font-headline text-3xl sm:text-5xl font-black text-slate-800 leading-[1.1] text-glow tracking-tight">
              Launch Your App <br />
              <span className="bg-gradient-to-r from-primary via-tertiary-container to-secondary bg-clip-text text-transparent drop-shadow-sm text-gradient-animate">
                Smarter & Faster
              </span>
            </h1>

            <p className="font-sans text-xs sm:text-sm text-slate-600 max-w-lg leading-relaxed font-semibold">
              FounderOS helps founders launch, optimize, and grow their apps and games with evidence-based intelligence across keywords, reviews, competitors, and store parameters.
            </p>

            <div className="flex flex-wrap gap-3">
              <motion.button
                whileHover={{ scale: 1.05, y: -2 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setCurrentTab('launch')}
                className="liquid-button px-6 py-3 rounded-xl text-white font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-primary/25 cursor-pointer"
              >
                Launch App Audit
                <span className="material-symbols-outlined text-sm">arrow_forward</span>
              </motion.button>
            </div>

            <div className="flex flex-wrap gap-2 pt-4 border-t border-slate-200/50">
              <motion.div
                whileHover={{ scale: 1.05, y: -2, backgroundColor: "rgba(255,255,255,0.8)", borderColor: "rgba(94,92,230,0.3)" }}
                whileTap={{ scale: 0.98 }}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-slate-200/60 bg-white/40 shadow-3xs text-slate-700 text-[10px] sm:text-[11px] font-bold cursor-pointer transition-colors duration-200"
              >
                <span className="text-sm">🧠</span>
                AI-Powered Intelligence
              </motion.div>
              <motion.div
                whileHover={{ scale: 1.05, y: -2, backgroundColor: "rgba(255,255,255,0.8)", borderColor: "rgba(94,92,230,0.3)" }}
                whileTap={{ scale: 0.98 }}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-slate-200/60 bg-white/40 shadow-3xs text-slate-700 text-[10px] sm:text-[11px] font-bold cursor-pointer transition-colors duration-200"
              >
                <span className="text-sm">✨</span>
                Built for Fast Execution
              </motion.div>
              <motion.div
                whileHover={{ scale: 1.05, y: -2, backgroundColor: "rgba(255,255,255,0.8)", borderColor: "rgba(94,92,230,0.3)" }}
                whileTap={{ scale: 0.98 }}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-slate-200/60 bg-white/40 shadow-3xs text-slate-700 text-[10px] sm:text-[11px] font-bold cursor-pointer transition-colors duration-200"
              >
                <span className="text-sm">🚀</span>
                Launch Faster
              </motion.div>
            </div>
          </div>

          {/* Floating Stores Visual Parity Canvas */}
          <div className="relative h-[210px] sm:h-[300px] lg:h-[370px] w-full flex items-center justify-center">
            <div className="absolute w-[180px] h-[180px] sm:w-[240px] sm:h-[240px] bg-white/10 backdrop-blur-[40px] border border-white/20 rounded-full opacity-35 pointer-events-none z-0"></div>

            {/* Google Play Box */}
            <div className="absolute right-[4%] sm:right-[12%] bottom-0 w-[110px] h-[110px] sm:w-[175px] sm:h-[175px] floating-google-play z-10">
              <motion.div
                whileHover={{ scale: 1.1, rotate: 6, y: -0.5 }}
                whileTap={{ scale: 0.95 }}
                transition={{ type: "spring", stiffness: 220, damping: 14 }}
                className="w-full h-full rounded-[20px] sm:rounded-[36px] flex items-center justify-center cursor-pointer overflow-hidden bg-white shadow-2xl border border-white/60"
              >
                <img
                  src={playStoreGlass}
                  alt="Google Play"
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover"
                />
              </motion.div>
            </div>

            {/* Apple App Store Box */}
            <div className="absolute left-[4%] sm:left-[12%] top-0 w-[130px] h-[130px] sm:w-[195px] sm:h-[195px] floating-app-store z-20">
              <motion.div
                whileHover={{ scale: 1.1, rotate: -6, y: -0.5 }}
                whileTap={{ scale: 0.95 }}
                transition={{ type: "spring", stiffness: 220, damping: 14 }}
                className="w-full h-full rounded-[24px] sm:rounded-[42px] flex items-center justify-center cursor-pointer overflow-hidden bg-white shadow-2xl border border-white/60"
              >
                <img
                  src={appStoreGlass}
                  alt="App Store"
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover"
                />
              </motion.div>
            </div>
          </div>
        </div>
      </motion.section>

      <Suspense fallback={<BelowFoldSkeleton />}>
        <OverviewBelowFold
          competitors={competitors}
          setCurrentTab={setCurrentTab}
          onOpenUpgradeModal={onOpenUpgradeModal}
          onOpenMissionControl={onOpenMissionControl}
        />
      </Suspense>
    </motion.div>
  );
}
