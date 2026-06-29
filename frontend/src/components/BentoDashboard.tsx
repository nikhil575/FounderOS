import React, { useState } from 'react';
import { AppModel, CompetitorItem, TabType, getEstimatedRange } from '../types';
import PremiumAppIcon from './PremiumAppIcon';
import UnifiedServiceHub from './UnifiedServiceHub';
import BrandScrollytelling from './BrandScrollytelling';
import PremiumCompetitorsTracker from './PremiumCompetitorsTracker';
import AiLaunchEngine from './AiLaunchEngine';
import { motion, AnimatePresence } from 'motion/react';
import appStoreGlass from '../assets/images/app-store-glass.png';
import playStoreGlass from '../assets/images/play-store-glass.png';
import { 
  Sparkles, 
  AlertTriangle, 
  Lightbulb, 
  Star, 
  Cpu, 
  Activity, 
  CheckCircle, 
  ArrowRight, 
  ShieldAlert, 
  Compass, 
  Award,
  Zap,
  TrendingUp,
  BrainCircuit,
  MessageSquare,
  Sparkle,
  Smile,
  ShieldCheck,
  PieChart,
  Clock,
  Check,
  Loader2,
  Search,
  Image,
  FileText,
  ArrowUpRight,
  Globe,
  Scan,
  Rocket
} from 'lucide-react';

const AestheticLiquidLoader = ({ size = "md", isHovered = false }: { size?: "sm" | "md" | "lg"; isHovered?: boolean }) => {
  const dimensions = {
    sm: "w-3.5 h-3.5",
    md: "w-4.5 h-4.5",
    lg: "w-9 h-9"
  };

  const ringStroke = {
    sm: "border-[1px]",
    md: "border-[1.5px]",
    lg: "border-[2.5px]"
  };

  const dim = dimensions[size];
  const stroke = ringStroke[size];

  return (
    <div className={`relative ${dim} flex items-center justify-center shrink-0 select-none`}>
      {/* Liquid Cyan Ring (GPU Accelerated CSS keyframe) */}
      <div
        className={`absolute inset-0 ${stroke} border-transparent border-t-cyan-400 border-l-teal-400 rounded-full opacity-80 liquid-animate-ring-1`}
      />

      {/* Liquid Violet Ring (GPU Accelerated CSS keyframe) */}
      <div
        className={`absolute inset-0 ${stroke} border-transparent border-b-violet-500 border-r-fuchsia-400 rounded-full opacity-85 liquid-animate-ring-2`}
      />

      {/* Liquid Emerald Ring (GPU Accelerated CSS keyframe) */}
      <div
        className={`absolute inset-0 ${stroke} border-transparent border-t-emerald-400 border-r-lime-400 rounded-full opacity-70 liquid-animate-ring-3`}
      />

      {/* Main Crisp White Core Ring (GPU Accelerated CSS keyframe) */}
      <div
        className={`absolute inset-0.5 ${stroke} ${isHovered ? 'border-white' : 'border-violet-600/90'} border-t-transparent rounded-full liquid-animate-core`}
      />
    </div>
  );
};



interface BentoDashboardProps {
  selectedApp: AppModel;
  competitors: CompetitorItem[];
  setCurrentTab: (tab: TabType) => void;
  onOpenUpgradeModal: () => void;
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

export default function BentoDashboard({
  selectedApp,
  competitors,
  setCurrentTab,
  onOpenUpgradeModal,
}: BentoDashboardProps) {
  // Qualitative states computed by safe logic
  const isHealthy = selectedApp.rating >= 4.5;
  const reviewHealthValue = isHealthy ? 'Positive' : 'Neutral';
  const launchScoreValue = selectedApp.keywords && selectedApp.keywords.length > 4 ? 'High' : 'Medium';
  const rejectionRiskValue = 'Low';

  const [selectedReviewTheme, setSelectedReviewTheme] = useState<{
    text: string;
    evidence: string;
    category: 'complaint' | 'feature' | 'positive';
    action: string;
    quote: string;
    impact: string;
  } | null>(null);

  const [hoveredGalaxyModule, setHoveredGalaxyModule] = useState<string | null>(null);

  // Specific evidence-based complaints, requested features, and positive themes with high-fidelity analytical dimensions
  const reviewThemesData = {
    complaints: [
      { 
        text: 'Apple Watch calories logging is delayed on initial launch sync', 
        evidence: 'Mentioned by 3 active store reviews',
        category: 'complaint' as const,
        action: 'Force-refresh background session token on watch initialization handshakes.',
        quote: '"Really slick application, but the active calories delay from Apple Watch is quite annoying during my morning workout. It takes a solid 5 minutes or an app relaunch to sync properly."',
        impact: 'High Rejection Risk'
      },
      { 
        text: 'Onboarding slider screens lag slightly on older device chipsets', 
        evidence: 'Identified in 2 user feedback inputs',
        category: 'complaint' as const,
        action: 'Rasterize SVG graphics dynamically and pre-warm image memory caches during splash.',
        quote: '"On my older test model (iPhone 11), the initial screens where you select topics lagged slightly. But once inside, everything runs extremely smooth!"',
        impact: 'Medium Performance Leak'
      }
    ],
    requestedFeatures: [
      { 
        text: 'Implement a permanent system-wide soft dark mode preset choice', 
        evidence: 'Requested by 37 user reviews',
        category: 'feature' as const,
        action: 'Create a local theme provider with CSS custom properties mapping to off-black colors.',
        quote: '"Absolutely love the design language! Please add a dark theme option for late night workout logs, that would make this app literally perfect."',
        impact: 'High Satisfaction Booster'
      },
      { 
        text: 'Allow premium multi-member workout sharing profiles in cloud', 
        evidence: 'Mentioned in 18 competitor reviews positively',
        category: 'feature' as const,
        action: 'Extend Firestore client queries or enable local storage index sharing filters.',
        quote: '"I want to sync and share schedules with my training partner natively in the app. All other apps gatekeep it under huge paywalls. Please add simple team circles!"',
        impact: 'Core Retention Anchor'
      }
    ],
    positiveThemes: [
      { 
        text: 'Outstanding visual layout pairing white liquid glass and Inter typography', 
        evidence: 'Highlighted in 74 store reviews',
        category: 'positive' as const,
        action: 'Retain current glassmorphic overlays and Inter/Space Grotesk typography hierarchy.',
        quote: '"By far the most gorgeous, professional developer dashboard I have ever seen. The custom layout looks incredibly clean and pairing with standard typography makes reading data effortless."',
        impact: 'Sublime Design Value'
      },
      { 
        text: 'Highly accurate and precise local habit tracking database controls', 
        evidence: 'Noted across 83% of positive feedback',
        category: 'positive' as const,
        action: 'Strengthen local SQL indexes and enforce immediate query debounce safeguards.',
        quote: '"I highly appreciate that the database lives in memory and loads everything instantly. Zero sync delays, super precise and lightning fast."',
        impact: 'Best-in-class Reliability'
      }
    ],
    overallSentiment: 'Positive' as const
  };

  return (
    <motion.div 
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-5 sm:space-y-8 animate-fade-up"
    >


      {/* High-Fidelity AppLaunch Refractive Hero Core */}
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
                  className="w-full h-full object-cover"
                />
              </motion.div>
            </div>
          </div>
        </div>
      </motion.section>

      {/* AI Mission Control Section */}
      <section className="space-y-4">
        <div>
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
            <div>
              <h2 className="font-headline text-lg sm:text-2xl font-extrabold text-slate-800 tracking-tight flex items-center gap-2">
                <Cpu className="w-5 h-5 text-primary animate-pulse" />
                AI Mission Control
              </h2>
              <p className="text-xs text-slate-500 font-semibold mt-0.5">
                Your AI agents are continuously analyzing, optimizing and preparing your app for launch.
              </p>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-50 text-violet-600 border border-violet-100 text-[10px] font-bold shadow-xs select-none">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              FounderOS AI Core Live
            </div>
          </div>
        </div>

        {/* Core Layout Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Workstation (AI Core + Modules + Bottom Progress) */}
          <div className="lg:col-span-2 flex flex-col gap-6">
            <div 
              className="glass-card p-6 md:p-8 rounded-3xl border-white/70 flex flex-col justify-between relative overflow-hidden transition-all duration-300 min-h-[460px]"
            >
              {/* Premium Glow elements inside */}
              <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full bg-purple-200/20 blur-[80px] pointer-events-none" />
              <div className="absolute bottom-1/4 right-1/4 translate-x-1/2 translate-y-1/2 w-80 h-80 rounded-full bg-indigo-200/20 blur-[80px] pointer-events-none" />

              <div className="relative z-10 flex flex-col h-full justify-between gap-8">
                {/* Visual Workstation Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center min-h-[300px] relative">
                  
                  {/* Left Side Modules (1, 2, 3) */}
                  <div className="flex flex-col gap-4 z-10 order-2 md:order-1">
                    {[
                      { id: 'meta', title: 'Metadata Analysis', status: 'Completed', icon: FileText, color: 'emerald' },
                      { id: 'comp', title: 'Competitor Scan', status: 'Completed', icon: Compass, color: 'emerald' },
                      { id: 'rev', title: 'Review Intelligence', status: 'Completed', icon: BrainCircuit, color: 'emerald' },
                    ].map((mod, idx) => (
                      <motion.div
                        key={mod.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.1 }}
                        whileHover={{ y: -2, scale: 1.03 }}
                        onMouseEnter={() => setHoveredGalaxyModule(mod.id)}
                        onMouseLeave={() => setHoveredGalaxyModule(null)}
                        className={`glass-card p-3 rounded-xl flex items-center gap-3 border-white/90 shadow-[0_4px_16px_rgba(77,74,213,0.03)] transition-all cursor-pointer relative ${
                          hoveredGalaxyModule === mod.id 
                            ? 'bg-emerald-50/30 border-emerald-300 ring-1 ring-emerald-300/20 scale-[1.03] shadow-[0_8px_24px_rgba(16,185,129,0.08)]' 
                            : 'bg-white/40 hover:border-violet-300'
                        }`}
                      >
                        <div className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 shadow-3xs transition-all ${
                          hoveredGalaxyModule === mod.id
                            ? 'bg-emerald-500 border-emerald-400 text-white scale-105'
                            : 'bg-emerald-50 border-emerald-100 text-emerald-600'
                        }`}>
                          <mod.icon className="w-4.5 h-4.5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] font-black text-slate-800 leading-tight truncate">{mod.title}</p>
                          <span className="text-[9px] font-bold text-emerald-600 flex items-center gap-1 mt-0.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            Completed
                          </span>
                        </div>
                      </motion.div>
                    ))}
                  </div>

                  {/* Center Column: Animated AI Core Sphere */}
                  <div className="flex flex-col items-center justify-center relative min-h-[220px] md:min-h-[280px] z-20 order-1 md:order-2">
                    
                    {/* Dynamic background rings & pulses to eliminate too much empty space */}
                    <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                      <div
                        className="absolute w-72 h-72 rounded-full bg-violet-300/10 blur-[50px] transform-gpu animate-energy-glow-1"
                      />
                      <div
                        className="absolute w-80 h-80 rounded-full bg-indigo-300/10 blur-[60px] transform-gpu animate-energy-glow-2"
                      />
                      
                      {/* 3 faint ambient orbit rings with glowing orbiting nodes */}
                      <div className="absolute w-[220px] h-[220px] border border-violet-400/5 rounded-full animate-[spin_40s_linear_infinite] pointer-events-none flex items-center justify-center transform-gpu will-change-transform">
                        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-violet-400/40 shadow-[0_0_8px_rgba(139,92,246,0.5)]" />
                      </div>
                      <div className="absolute w-[280px] h-[110px] border border-indigo-400/5 rounded-full rotate-[-15deg] animate-[spin_60s_linear_reverse_infinite] pointer-events-none flex items-center justify-center transform-gpu will-change-transform">
                        <div className="absolute right-0 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-indigo-400/50 shadow-[0_0_10px_rgba(99,102,241,0.6)]" />
                      </div>
                      <div className="absolute w-[330px] h-[170px] border border-purple-400/5 rounded-full rotate-[30deg] animate-[spin_50s_linear_infinite] pointer-events-none flex items-center justify-center transform-gpu will-change-transform">
                        <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-purple-400/40 shadow-[0_0_8px_rgba(168,85,247,0.5)]" />
                      </div>
                    </div>

                    {/* SVG connection lines spanning across left to center and center to right */}
                    <div className="absolute inset-0 pointer-events-none hidden md:block">
                      <svg className="w-full h-full" viewBox="0 0 300 300" preserveAspectRatio="none" fill="none" xmlns="http://www.w3.org/2000/svg">
                        {/* Line 1: 'meta' (top-left to core) */}
                        <path 
                          d="M 40,80 Q 95,80 150,150" 
                          stroke={hoveredGalaxyModule === 'meta' ? "rgba(16, 185, 129, 0.5)" : "rgba(16, 185, 129, 0.08)"} 
                          strokeWidth={hoveredGalaxyModule === 'meta' ? "6" : "3"} 
                          className="transition-all duration-300 opacity-60"
                        />
                        <path 
                          d="M 40,80 Q 95,80 150,150" 
                          stroke={hoveredGalaxyModule === 'meta' ? "rgba(16, 185, 129, 0.95)" : "rgba(16, 185, 129, 0.35)"} 
                          strokeWidth="1.5" 
                          strokeDasharray="6 12" 
                          className={hoveredGalaxyModule === 'meta' ? "animate-[dash_0.6s_linear_infinite]" : "animate-[dash_3.5s_linear_infinite]"} 
                        />

                        {/* Line 2: 'comp' (mid-left to core) */}
                        <path 
                          d="M 40,150 L 150,150" 
                          stroke={hoveredGalaxyModule === 'comp' ? "rgba(16, 185, 129, 0.5)" : "rgba(16, 185, 129, 0.08)"} 
                          strokeWidth={hoveredGalaxyModule === 'comp' ? "6" : "3"} 
                          className="transition-all duration-300 opacity-60"
                        />
                        <path 
                          d="M 40,150 L 150,150" 
                          stroke={hoveredGalaxyModule === 'comp' ? "rgba(16, 185, 129, 0.95)" : "rgba(16, 185, 129, 0.35)"} 
                          strokeWidth="1.5" 
                          strokeDasharray="6 12" 
                          className={hoveredGalaxyModule === 'comp' ? "animate-[dash_0.6s_linear_infinite]" : "animate-[dash_3.5s_linear_infinite]"} 
                        />

                        {/* Line 3: 'rev' (bottom-left to core) */}
                        <path 
                          d="M 40,220 Q 95,220 150,150" 
                          stroke={hoveredGalaxyModule === 'rev' ? "rgba(16, 185, 129, 0.5)" : "rgba(16, 185, 129, 0.08)"} 
                          strokeWidth={hoveredGalaxyModule === 'rev' ? "6" : "3"} 
                          className="transition-all duration-300 opacity-60"
                        />
                        <path 
                          d="M 40,220 Q 95,220 150,150" 
                          stroke={hoveredGalaxyModule === 'rev' ? "rgba(16, 185, 129, 0.95)" : "rgba(16, 185, 129, 0.35)"} 
                          strokeWidth="1.5" 
                          strokeDasharray="6 12" 
                          className={hoveredGalaxyModule === 'rev' ? "animate-[dash_0.6s_linear_infinite]" : "animate-[dash_3.5s_linear_infinite]"} 
                        />

                        {/* Line 4: 'key' (top-right to core) */}
                        <path 
                          d="M 260,80 Q 205,80 150,150" 
                          stroke={hoveredGalaxyModule === 'key' ? "rgba(139, 92, 246, 0.5)" : "rgba(139, 92, 246, 0.08)"} 
                          strokeWidth={hoveredGalaxyModule === 'key' ? "6" : "3"} 
                          className="transition-all duration-300 opacity-60"
                        />
                        <path 
                          d="M 260,80 Q 205,80 150,150" 
                          stroke={hoveredGalaxyModule === 'key' ? "rgba(139, 92, 246, 0.95)" : "rgba(139, 92, 246, 0.35)"} 
                          strokeWidth="1.5" 
                          strokeDasharray="6 12" 
                          className={hoveredGalaxyModule === 'key' ? "animate-[dash_0.6s_linear_infinite]" : "animate-[dash_3.5s_linear_infinite]"} 
                        />

                        {/* Line 5: 'scr' (mid-right to core) */}
                        <path 
                          d="M 260,150 L 150,150" 
                          stroke={hoveredGalaxyModule === 'scr' ? "rgba(139, 92, 246, 0.5)" : "rgba(139, 92, 246, 0.08)"} 
                          strokeWidth={hoveredGalaxyModule === 'scr' ? "6" : "3"} 
                          className="transition-all duration-300 opacity-60"
                        />
                        <path 
                          d="M 260,150 L 150,150" 
                          stroke={hoveredGalaxyModule === 'scr' ? "rgba(139, 92, 246, 0.95)" : "rgba(139, 92, 246, 0.35)"} 
                          strokeWidth="1.5" 
                          strokeDasharray="6 12" 
                          className={hoveredGalaxyModule === 'scr' ? "animate-[dash_0.6s_linear_infinite]" : "animate-[dash_3.5s_linear_infinite]"} 
                        />

                        {/* Line 6: 'store' (bottom-right to core) */}
                        <path 
                          d="M 260,220 Q 205,220 150,150" 
                          stroke={hoveredGalaxyModule === 'store' ? "rgba(139, 92, 246, 0.5)" : "rgba(148, 163, 184, 0.08)"} 
                          strokeWidth={hoveredGalaxyModule === 'store' ? "6" : "3"} 
                          className="transition-all duration-300 opacity-60"
                        />
                        <path 
                          d="M 260,220 Q 205,220 150,150" 
                          stroke={hoveredGalaxyModule === 'store' ? "rgba(139, 92, 246, 0.95)" : "rgba(148, 163, 184, 0.45)"} 
                          strokeWidth="1.5" 
                          strokeDasharray="6 12" 
                          className={hoveredGalaxyModule === 'store' ? "animate-[dash_0.6s_linear_infinite]" : "animate-[dash_3.5s_linear_infinite]"} 
                        />
                      </svg>
                    </div>

                    {/* Sphere Elements nested with high-end premium floating animations */}
                    <div className="relative w-44 h-44 flex items-center justify-center">
                      
                      {/* Interactive floating / breathing outer frame */}
                      <div
                        className="absolute inset-0 flex items-center justify-center cursor-pointer transform-gpu animate-breath-vessel"
                      >
                        {/* 1. Deep backdrop ambient aura glow */}
                        <div 
                          className="absolute w-48 h-48 rounded-full bg-gradient-to-tr from-indigo-500/12 via-purple-500/18 to-pink-500/12 blur-2xl pointer-events-none transform-gpu animate-energy-glow-1"
                        />

                        {/* 2. Concentric Micro-Etched Glass Rings (VisionOS mechanical look) */}
                        <div className="absolute w-[156%] h-[47%] border-[0.75px] border-violet-500/8 rounded-full rotate-[15deg] pointer-events-none transform-gpu will-change-transform" />
                        <div className="absolute w-[156%] h-[47%] border-[0.75px] border-indigo-500/10 rounded-full rotate-[15deg] animate-[spin_40s_linear_infinite] pointer-events-none transform-gpu will-change-transform" />
                        <div className="absolute w-[148%] h-[43%] border-[0.5px] border-white/8 rounded-full rotate-[-25deg] animate-[spin_55s_linear_reverse_infinite] pointer-events-none transform-gpu will-change-transform" />
                        
                        {/* 3. Orbit Rings with glowing nodes */}
                        <div className="absolute w-[140%] h-[40%] border border-violet-400/15 rounded-full rotate-[22deg] animate-[spin_25s_linear_infinite] pointer-events-none transform-gpu will-change-transform" />
                        <div className="absolute w-[140%] h-[40%] border border-indigo-400/20 rounded-full rotate-[-35deg] animate-[spin_32s_linear_reverse_infinite] pointer-events-none transform-gpu will-change-transform" />

                        {/* 4. MAIN VESSEL: Premium Thick Liquid-Glass Container */}
                        <div className="w-35 h-35 rounded-full relative overflow-hidden flex flex-col items-center justify-center select-none shadow-[0_20px_50px_rgba(124,58,237,0.32),inset_0_2px_18px_rgba(255,255,255,0.9),inset_0_-8px_24px_rgba(99,102,241,0.25),0_0_30px_rgba(168,85,247,0.12)] border-[2px] border-white/75 bg-gradient-to-b from-white/45 to-white/10 backdrop-blur-[40px] saturate-[180%] transition-shadow duration-300 transform-gpu will-change-transform">
                          
                          {/* 4a. Under-Glass Liquid Chamber (Rotating colorful mesh) */}
                          <div
                            className="absolute inset-1 rounded-full bg-[radial-gradient(circle_at_30%_30%,#818cf8_0%,#c084fc_25%,#f472b6_50%,#818cf8_100%)] opacity-35 blur-[10px] transform-gpu animate-rotate-mesh"
                          />

                          {/* 4b. Frosted Glass Separation Shield */}
                          <div className="absolute inset-2.5 rounded-full bg-white/15 border border-white/20 shadow-[inset_0_1px_4px_rgba(255,255,255,0.25)] pointer-events-none transform-gpu" />

                          {/* 4c. Suspended Holographic Alignment Grid */}
                          <div className="absolute inset-3 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.15)_0.75px,transparent_0.75px)] bg-[size:5px_5px] pointer-events-none opacity-60" />

                          {/* 4d. Inner Soft Pulsing Energy Drop */}
                          <div
                            className={`absolute inset-4 rounded-full bg-gradient-to-tr from-violet-600/30 via-indigo-600/40 to-fuchsia-500/25 blur-sm transform-gpu animate-energy-drop-pulse transition-all duration-300 ${
                              hoveredGalaxyModule ? 'scale-110 opacity-90' : ''
                            }`}
                          />

                          {/* 4e. Top Specular High-Intensity Glass Crescent Reflection */}
                          <div className="absolute top-0.5 left-2 right-2 h-[35%] rounded-full bg-gradient-to-b from-white/70 via-white/20 to-transparent opacity-90 pointer-events-none" />
                          
                          {/* 4f. Bottom Warm Ground Reflex Accent */}
                          <div className="absolute bottom-1 left-4 right-4 h-3.5 rounded-full bg-indigo-300/15 blur-[1.5px] pointer-events-none" />

                          {/* 4g. Beautiful Central suspended brand UI Pane */}
                          <div className="relative z-10 flex flex-col items-center text-center select-none">
                            {/* Sparkling brand node */}
                            <div className="relative mb-1">
                              <div className="absolute -inset-1.5 bg-violet-400/30 rounded-full blur-[2px] animate-pulse" />
                              <Sparkles className="relative w-5 h-5 text-violet-700 filter drop-shadow-[0_1px_3px_rgba(255,255,255,0.8)]" />
                            </div>
                            <span className="text-[10px] font-mono tracking-[0.18em] uppercase font-black text-slate-800 opacity-90 leading-none drop-shadow-[0_1px_2px_rgba(255,255,255,0.7)]">FounderOS</span>
                            <span className="text-[13px] font-headline font-black bg-gradient-to-r from-violet-800 to-indigo-800 bg-clip-text text-transparent mt-1 tracking-tight drop-shadow-[0_1px_2px_rgba(255,255,255,0.7)]">AI Core</span>
                          </div>

                          {/* 4h. Premium Light Sweep Ray */}
                          <div 
                            className="absolute top-0 bottom-0 left-0 w-12 bg-gradient-to-r from-transparent via-white/35 to-transparent pointer-events-none transform-gpu animate-sweep-ray"
                          />
                        </div>

                        {/* 5. High-end drifting micro-sparkles and environmental dust */}
                        <div
                          className="absolute w-2 h-2 rounded-full bg-emerald-400/75 blur-[0.75px] -top-2 left-12 shadow-[0_0_6px_rgba(52,211,153,0.6)] transform-gpu animate-sparkle-1"
                        />
                        <div
                          className="absolute w-1.5 h-1.5 rounded-full bg-indigo-400/85 blur-[0.75px] bottom-1 right-12 shadow-[0_0_6px_rgba(99,102,241,0.6)] transform-gpu animate-sparkle-2"
                        />
                        <div
                          className="absolute w-1.5 h-1.5 rounded-full bg-purple-400/90 blur-[0.5px] top-1/2 -right-3 shadow-[0_0_6px_rgba(168,85,247,0.6)] transform-gpu animate-sparkle-3"
                        />
                        <div
                          className="absolute w-1.5 h-1.5 rounded-full bg-pink-400/70 blur-[0.5px] top-4 right-4 shadow-[0_0_5px_rgba(244,63,94,0.4)] transform-gpu animate-sparkle-4"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Right Side Modules (4, 5, 6) */}
                  <div className="flex flex-col gap-4 z-10 order-3">
                    {[
                      { id: 'key', title: 'Keyword Discovery', status: 'Running', icon: Search, color: 'violet' },
                      { id: 'scr', title: 'Screenshot Audit', status: 'Running', icon: Image, color: 'violet' },
                      { id: 'store', title: 'Listing Optimization', status: 'Queued', icon: Zap, color: 'slate' },
                    ].map((mod, idx) => (
                      <motion.div
                        key={mod.id}
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: (idx + 3) * 0.1 }}
                        whileHover={{ y: -2, scale: 1.03 }}
                        onMouseEnter={() => setHoveredGalaxyModule(mod.id)}
                        onMouseLeave={() => setHoveredGalaxyModule(null)}
                        className={`glass-card p-3 rounded-xl flex items-center gap-3 border-white/90 shadow-[0_4px_16px_rgba(77,74,213,0.03)] transition-all cursor-pointer relative ${
                          hoveredGalaxyModule === mod.id 
                            ? 'bg-violet-50/30 border-violet-300 ring-1 ring-violet-300/20 scale-[1.03] shadow-[0_8px_24px_rgba(139,92,246,0.08)]' 
                            : 'bg-white/40 hover:border-violet-300'
                        }`}
                      >
                        <div className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 shadow-3xs transition-all ${
                          hoveredGalaxyModule === mod.id
                            ? 'bg-violet-500 border-violet-400 text-white scale-105'
                            : mod.status === 'Running' 
                              ? 'bg-violet-50 border border-violet-100 text-violet-600' 
                              : 'bg-slate-50 border border-slate-100 text-slate-400'
                        }`}>
                          {mod.status === 'Running' ? (
                            <AestheticLiquidLoader size="md" isHovered={hoveredGalaxyModule === mod.id} />
                          ) : (
                            <mod.icon className="w-4.5 h-4.5" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] font-black text-slate-800 leading-tight truncate">{mod.title}</p>
                          <span className={`text-[9px] font-bold flex items-center gap-1 mt-0.5 ${
                            mod.status === 'Running' ? 'text-violet-600' : 'text-slate-400'
                          }`}>
                            <span className={`w-1 h-1 rounded-full ${mod.status === 'Running' ? 'bg-violet-500 animate-pulse' : 'bg-slate-300'}`} />
                            {mod.status}
                          </span>
                        </div>
                      </motion.div>
                    ))}
                  </div>

                </div>

                {/* Bottom Progress Area */}
                <div className="border-t border-slate-100/70 pt-5 mt-auto">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 mb-3">
                    <div>
                      <h4 className="font-headline text-xs font-black text-slate-800 tracking-tight flex items-center gap-1.5">
                        <Activity className="w-4 h-4 text-violet-600 animate-pulse" />
                        AI Workflow Progress
                      </h4>
                      <p className="text-[10px] text-slate-400 font-bold">FounderOS is processing your launch</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black font-mono text-violet-600 bg-violet-50 px-2 py-0.5 rounded-md border border-violet-100/50">92%</span>
                    </div>
                  </div>

                  <div className="w-full flex gap-1.5 items-center my-3 bg-violet-50/10 border border-violet-100/30 p-1.5 rounded-xl shadow-inner select-none shadow-[0_0_12px_rgba(139,92,246,0.03)] backdrop-blur-xs">
                    {Array.from({ length: 12 }).map((_, index) => {
                      const isCompleted = index < 11;
                      const isActive = index === 11;
                      return (
                        <motion.div 
                          key={index} 
                          whileHover={{ 
                            scaleY: 1.1,
                            backgroundColor: "rgba(139, 92, 246, 0.25)"
                          }}
                          transition={{ type: "spring", stiffness: 300, damping: 15 }}
                          className="flex-1 h-3 rounded-md bg-violet-100/15 relative overflow-hidden shadow-[inset_0_1px_2px_rgba(0,0,0,0.06)] border border-violet-200/5 cursor-pointer"
                        >
                          <div className="absolute top-0 left-0 right-0 h-[35%] bg-white/25 z-10 rounded-t-sm pointer-events-none" />

                          {isCompleted && (
                            <motion.div
                              initial={{ scaleX: 0 }}
                              animate={{ scaleX: 1 }}
                              transition={{ 
                                type: "spring", 
                                stiffness: 80, 
                                damping: 15, 
                                delay: index * 0.06 
                              }}
                              className="absolute inset-0 bg-gradient-to-b from-violet-300 via-violet-400 to-indigo-500 origin-left"
                            >
                              <div className="absolute inset-0 bg-[linear-gradient(90deg,transparent_0%,rgba(255,255,255,0.45)_50%,transparent_100%)] animate-[shimmer_2s_infinite] bg-[length:200%_100%]" />
                            </motion.div>
                          )}
                          {isActive && (
                            <div
                              className="absolute inset-0 bg-gradient-to-b from-violet-400 to-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.6)] animate-pulse transform-gpu"
                            >
                              <div className="absolute inset-0 bg-white/35" />
                            </div>
                          )}
                        </motion.div>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4 text-[10px]">
                    <div className="bg-slate-50/40 border border-slate-100/50 p-2.5 rounded-xl">
                      <p className="font-mono uppercase font-black tracking-wider text-emerald-600 mb-1.5 flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        Completed
                      </p>
                      <ul className="space-y-1 text-slate-500 font-bold">
                        <li className="flex items-center gap-1">✓ Metadata Analysis</li>
                        <li className="flex items-center gap-1">✓ Competitor Intelligence</li>
                        <li className="flex items-center gap-1">✓ Review Intelligence</li>
                        <li className="flex items-center gap-1">✓ Keyword Mapping</li>
                      </ul>
                    </div>

                    <div className="bg-slate-50/40 border border-slate-100/50 p-2.5 rounded-xl">
                      <p className="font-mono uppercase font-black tracking-wider text-violet-600 mb-1.5 flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-violet-500 animate-pulse" />
                        Running
                      </p>
                      <ul className="space-y-1 text-slate-600 font-bold">
                        <li className="flex items-center gap-1.5">
                          <AestheticLiquidLoader size="sm" />
                          Screenshot Analysis
                        </li>
                        <li className="flex items-center gap-1.5">
                          <AestheticLiquidLoader size="sm" />
                          Store Asset Validation
                        </li>
                      </ul>
                    </div>

                    <div className="bg-slate-50/40 border border-slate-100/50 p-2.5 rounded-xl">
                      <p className="font-mono uppercase font-black tracking-wider text-slate-500 mb-1.5 flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
                        Queued
                      </p>
                      <ul className="space-y-1 text-slate-400 font-bold">
                        <li className="flex items-center gap-1.5">
                          <Clock className="w-3 h-3" />
                          Launch Report Generation
                        </li>
                      </ul>
                    </div>
                  </div>
                </div>

              </div>
            </div>
          </div>

          <div className="flex flex-col h-full justify-between">
            <div className="glass-card p-6 md:p-8 rounded-3xl border-white/70 relative overflow-hidden transition-all duration-300 h-full flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                  <div>
                    <h3 className="font-headline text-sm sm:text-base font-black text-slate-800 tracking-tight flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-violet-600" />
                      AI Discoveries
                    </h3>
                    <p className="text-[10px] text-slate-400 font-bold">Real-time intelligent diagnostic timeline</p>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-violet-50 text-violet-600 text-[9px] font-black border border-violet-100">Live Feed</span>
                </div>

                <div className="relative pl-4 border-l-2 border-slate-100/80 space-y-4">
                  {[
                    {
                      title: '+ 14 new keyword opportunities',
                      badge: 'High confidence',
                      badgeColor: 'bg-emerald-50 text-emerald-600 border-emerald-100',
                      desc: 'FounderOS identified high-volume terms matching core features.',
                      accent: 'border-l-4 border-l-emerald-400 bg-white/30',
                      dimmed: true,
                      icon: Sparkles,
                      iconBg: 'bg-emerald-50 text-emerald-500'
                    },
                    {
                      title: '3 critical review themes detected',
                      badge: 'Requires attention',
                      badgeColor: 'bg-rose-100 text-rose-700 border-rose-200 font-extrabold animate-pulse',
                      desc: 'Performance complaints and onboarding dropoffs extracted from competitor reviews.',
                      accent: 'border-l-4 border-l-rose-500 bg-rose-50/20 shadow-[0_4px_20px_rgba(244,63,94,0.06)] scale-[1.03] border-red-200/50',
                      critical: true,
                      icon: ShieldAlert,
                      iconBg: 'bg-rose-500 text-white'
                    },
                    {
                      title: 'Competitor updated screenshots',
                      badge: 'Detected today',
                      badgeColor: 'bg-violet-50 text-violet-600 border-violet-100',
                      desc: 'Rivals introduced new feature highlights. Scan triggered automatically.',
                      accent: 'border-l-4 border-l-violet-400 bg-white/30',
                      pulse: true,
                      icon: Image,
                      iconBg: 'bg-violet-50 text-violet-600'
                    },
                    {
                      title: 'Estimated visibility improvement +18%',
                      badge: 'Ready to Deploy',
                      badgeColor: 'bg-gradient-to-r from-indigo-500 to-violet-600 text-white border-transparent font-bold',
                      desc: 'Deploy recommended keyword mappings to unlock store index boosts.',
                      accent: 'border-l-4 border-l-indigo-500 bg-gradient-to-br from-indigo-50/10 to-violet-50/10 shadow-[0_4px_20px_rgba(99,102,241,0.08)] border-indigo-200/40',
                      premium: true,
                      icon: TrendingUp,
                      iconBg: 'bg-indigo-50 text-indigo-600'
                    }
                  ].map((disc, idx) => (
                    <motion.div
                      key={idx}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.12 }}
                      whileHover={{ x: 4, scale: disc.critical ? 1.04 : 1.02 }}
                      className={`glass-card p-3.5 rounded-2xl border-white/95 shadow-2xs hover:border-violet-300 transition-all relative ${disc.accent} ${disc.dimmed ? 'opacity-70 hover:opacity-100' : ''}`}
                    >
                      <div className={`absolute -left-[21px] top-6 w-2.5 h-2.5 rounded-full border border-white shadow-xs ${disc.critical ? 'bg-rose-500 animate-ping' : disc.pulse ? 'bg-violet-500 animate-pulse' : 'bg-slate-300'}`} />
                      {disc.critical && <div className="absolute -left-[21px] top-6 w-2.5 h-2.5 rounded-full bg-rose-500 border border-white" />}
                      
                      <div className="flex gap-3">
                        <div className={`w-8.5 h-8.5 rounded-xl flex items-center justify-center shrink-0 border border-white/40 shadow-xs ${disc.iconBg}`}>
                          <disc.icon className="w-4 h-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2 flex-wrap mb-1">
                            <p className={`text-[11px] font-black text-slate-800 tracking-tight leading-tight ${disc.critical ? 'text-[11.5px] font-extrabold text-slate-900' : ''}`}>{disc.title}</p>
                            <span className={`text-[8px] font-black px-1.5 py-0.5 rounded-full border shadow-3xs shrink-0 select-none ${disc.badgeColor}`}>
                              {disc.badge}
                            </span>
                          </div>
                          <p className="text-[9px] text-slate-500 font-semibold leading-relaxed">{disc.desc}</p>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* AI Launch Engine Section */}
      <AiLaunchEngine setCurrentTab={setCurrentTab} />

      {/* Brand Scrollytelling Section */}
      <section className="mt-8">
        <BrandScrollytelling />
      </section>

      {/* Competitors Standings Section */}
      <section className="mt-8">
        <PremiumCompetitorsTracker 
          competitors={competitors}
          setCurrentTab={setCurrentTab}
          onOpenUpgradeModal={onOpenUpgradeModal}
        />
      </section>

      {/* Unified App Workspace & 3D Interactive Hub */}
      <motion.section
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-40px" }}
        transition={{ type: "spring", stiffness: 90, damping: 15 }}
        className="mt-8"
      >
        <UnifiedServiceHub />
      </motion.section>

      {/* Dynamic CTA Footer Section */}
      <motion.section 
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-40px" }}
        transition={{ type: "spring", stiffness: 90, damping: 15 }}
        className="mt-8"
      >
        <div className="glass-card p-8 md:p-14 rounded-[3.5rem] bg-gradient-to-br from-white/60 to-primary/10 text-center border-white/70 relative">
          <div className="absolute top-0 left-0 w-44 h-44 bg-[rgba(94,92,230,0.14)] blur-[50px] rounded-full pointer-events-none"></div>
          <div className="absolute bottom-0 right-0 w-44 h-44 bg-[rgba(0,238,252,0.1)] blur-[50px] rounded-full pointer-events-none"></div>

          <h2 className="font-headline text-2xl sm:text-4xl text-on-surface leading-tight font-black tracking-tight text-slate-800">
            Your App. Their Next Favorite.
          </h2>
          <p className="font-sans text-xs sm:text-base text-slate-600/90 max-w-2xl mx-auto mt-4 mb-8 font-semibold leading-relaxed">
            Optimize your App Store listing, monitor competitor rankings, translate metadata with an AI copywriter, and build a compliant launch roadmap.
          </p>

          <div className="flex flex-wrap justify-center items-center gap-6 sm:gap-10 mb-8 max-w-fit mx-auto">
            <motion.div 
              whileHover={{ scale: 1.08, rotate: 1.5 }}
              className="flex items-center gap-2 cursor-pointer"
            >
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary border border-primary/10">
                <span className="material-symbols-outlined text-sm font-bold">auto_awesome</span>
              </div>
              <span className="font-bold text-xs text-slate-700">AI-Powered ASO</span>
            </motion.div>
            <motion.div 
              whileHover={{ scale: 1.08, rotate: -1.5 }}
              className="flex items-center gap-2 cursor-pointer"
            >
              <div className="w-10 h-10 rounded-full bg-indigo-500/10 flex items-center justify-center text-indigo-500 border border-indigo-500/10">
                <span className="material-symbols-outlined text-sm font-bold">radar</span>
              </div>
              <span className="font-bold text-xs text-slate-700">Competitors Radar</span>
            </motion.div>
            <motion.div 
              whileHover={{ scale: 1.08, rotate: 1.5 }}
              className="flex items-center gap-2 cursor-pointer"
            >
              <div className="w-10 h-10 rounded-full bg-secondary/10 flex items-center justify-center text-secondary border border-secondary/10">
                <span className="material-symbols-outlined text-sm font-bold">insights</span>
              </div>
              <span className="font-bold text-xs text-slate-700">Review Analytics</span>
            </motion.div>
          </div>

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setCurrentTab('launch')}
            className="liquid-button px-8 py-4 rounded-xl text-white font-extrabold text-sm shadow-[0_15px_30px_-5px_rgba(68,65,204,0.35)] cursor-pointer"
          >
            Start Launch Analysis
          </motion.button>
        </div>
      </motion.section>
    </motion.div>
  );
}
