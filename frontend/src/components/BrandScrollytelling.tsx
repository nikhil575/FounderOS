import React, { useRef, useState, useEffect } from 'react';
import { motion, AnimatePresence, useSpring } from 'motion/react';
import { 
  Radio, 
  Cpu, 
  Zap, 
  Sparkles, 
  ArrowDown, 
  ArrowRight, 
  ShieldCheck, 
  TrendingUp, 
  MessageSquare,
  Activity,
  CheckCircle,
  Eye,
  RefreshCw,
  Search
} from 'lucide-react';

interface ScrollyStep {
  id: number;
  phase: string;
  title: string;
  headline: string;
  desc: string;
  metricLabel: string;
  metricValue: string;
  metricUnit: string;
  icon: React.ComponentType<any>;
  themeColor: string; 
  gradient: string;
  imageUrl: string;
}

const STEPS: ScrollyStep[] = [
  {
    id: 0,
    phase: "Phase 01",
    title: "AI Review Analysis",
    headline: "Competitor Monitoring.",
    desc: "Continuous automated ingestion of reviews, forum topics, and developer channels. FounderOS translates chaotic user feedback into structured actionable themes instantly.",
    metricLabel: "Connected Store Sources",
    metricValue: "Active",
    metricUnit: "iOS & Android",
    icon: Radio,
    themeColor: "violet",
    gradient: "from-violet-500 via-indigo-600 to-purple-600",
    imageUrl: "https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?q=80&w=600&auto=format&fit=crop"
  },
  {
    id: 1,
    title: "Review Intelligence",
    phase: "Phase 02",
    headline: "Pure insight, zero noise.",
    desc: "Our sentiment core strips out spam and redundant bugs, aggregating high-priority feature desires and user friction into actionable items. Spend your cycles only on what matters.",
    metricLabel: "Review Analysis Status",
    metricValue: "Completed",
    metricUnit: "for Selected App",
    icon: Cpu,
    themeColor: "cyan",
    gradient: "from-cyan-400 via-teal-400 to-indigo-500",
    imageUrl: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=600&auto=format&fit=crop"
  },
  {
    id: 2,
    title: "ASO Keywords Studio",
    phase: "Phase 03",
    headline: "Organic acquisition optimization.",
    desc: "Direct feedback translates into keyword-optimized listings. Automatically identify high-opportunity search tags, boosting organic app visibility in app store indexes.",
    metricLabel: "Keywords Extracted",
    metricValue: "Ready to Deploy",
    metricUnit: "to App Store",
    icon: Zap,
    themeColor: "emerald",
    gradient: "from-emerald-400 via-teal-500 to-indigo-500",
    imageUrl: "https://images.unsplash.com/photo-1633356122544-f134324a6cee?q=80&w=600&auto=format&fit=crop"
  },
  {
    id: 3,
    title: "Launch Recommendations",
    phase: "Phase 04",
    headline: "Venture ready audit report.",
    desc: "Faster user-centric updates drive higher retention, feeding back into top search algorithms. Your application turns from a simple codebase into a highly polished, store-ready asset.",
    metricLabel: "Audit Report Status",
    metricValue: "Report Ready",
    metricUnit: "with Actions Roadmap",
    icon: Sparkles,
    themeColor: "rose",
    gradient: "from-rose-500 via-purple-600 to-indigo-500",
    imageUrl: "https://images.unsplash.com/photo-1614064641938-3bbee52942c7?q=80&w=600&auto=format&fit=crop"
  }
];

export default function BrandScrollytelling() {
  const [activeStep, setActiveStep] = useState<number>(0);
  const leftScrollRef = useRef<HTMLDivElement>(null);
  const [hoveredNode, setHoveredNode] = useState<number | null>(null);

  // 3D stage tilting refs and springs for premium cursor reaction
  const stageRef = useRef<HTMLDivElement>(null);
  const rotateX = useSpring(0, { stiffness: 120, damping: 28 });
  const rotateY = useSpring(0, { stiffness: 120, damping: 28 });
  const rectRef = useRef<DOMRect | null>(null);

  const handleMouseEnter = () => {
    if (stageRef.current) {
      rectRef.current = stageRef.current.getBoundingClientRect();
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    let rect = rectRef.current;
    if (!rect) {
      if (!stageRef.current) return;
      rect = stageRef.current.getBoundingClientRect();
      rectRef.current = rect;
    }
    const width = rect.width;
    const height = rect.height;
    const mouseX = e.clientX - rect.left - width / 2;
    const mouseY = e.clientY - rect.top - height / 2;
    
    // Smooth 3D tilt response to the cursor position
    rotateX.set((mouseY / height) * -12);
    rotateY.set((mouseX / width) * 12);
  };

  const handleMouseLeave = () => {
    rotateX.set(0);
    rotateY.set(0);
    rectRef.current = null;
  };

  // Use high-performance IntersectionObserver instead of a continuous scroll handler to avoid lagging
  useEffect(() => {
    const container = leftScrollRef.current;
    if (!container) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idxStr = entry.target.getAttribute('data-step-idx');
            if (idxStr !== null) {
              const idx = parseInt(idxStr, 10);
              setActiveStep(idx);
            }
          }
        });
      },
      {
        root: container,
        rootMargin: '-25% 0px -25% 0px', // target middle horizontal viewport zone
        threshold: 0.4,
      }
    );

    const childElements = container.querySelectorAll('[data-step-idx]');
    childElements.forEach((el) => observer.observe(el));

    return () => {
      observer.disconnect();
    };
  }, []);

  const scrollToStep = (index: number) => {
    if (!leftScrollRef.current) return;
    const container = leftScrollRef.current;
    const elements = container.querySelectorAll('[data-step-idx]');
    const targetElement = elements[index] as HTMLElement;
    if (targetElement) {
      targetElement.scrollIntoView({
        behavior: 'smooth',
        block: 'center'
      });
    }
    setActiveStep(index);
  };

  return (
    <div className="relative rounded-3xl overflow-hidden shadow-2xl transition-all duration-500 bg-white/45 border border-slate-150/80 backdrop-blur-3xl p-6 md:p-10 flex flex-col justify-between hover:shadow-[0_24px_60px_-12px_rgba(139,92,246,0.1)]">
      
      {/* Subtle Low-Light Ambient Background (Aesthetic & Smooth, 0% CPU cost) */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden select-none">
        <div className="absolute -left-20 -top-20 w-80 h-80 rounded-full bg-indigo-500/5 blur-[100px]" />
        <div className="absolute right-10 top-10 w-96 h-96 rounded-full bg-purple-500/5 blur-[120px]" />
      </div>

      <div className="relative flex flex-col justify-between w-full h-full z-10">
        
        {/* Decorative Brand Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100/80 pb-5 mb-6 select-none">
          <div>
            <span className="text-[10px] font-mono font-black text-purple-600 bg-purple-100/50 border border-purple-200/40 px-2.5 py-1 rounded-md uppercase tracking-wider mb-2 inline-block">
              Venture Scaling Engine
            </span>
            <h3 className="font-headline text-2xl font-black text-slate-800 tracking-tight flex items-center gap-2">
              The FounderOS Growth Flywheel
            </h3>
            <p className="text-xs text-[#535266] font-semibold mt-1">
              Explore how automated app intelligence creates self-reinforcing enterprise value.
            </p>
          </div>
          
          <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/50 text-[10px] font-black uppercase tracking-wider shadow-sm select-none">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
            FounderOS Core Active
          </div>
        </div>

        {/* Main Grid Section */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch min-h-[460px] lg:h-[480px]">
          
          {/* LEFT SCROLL COLUMN (5/12) */}
          <div className="lg:col-span-5 relative flex flex-col justify-between overflow-visible">
            
            {/* Smooth Glowing Left Vertical Track Line Indicator */}
            <div className="absolute left-1 top-4 bottom-[140px] w-[2px] bg-slate-100/80 rounded-full select-none pointer-events-none hidden sm:block">
              <motion.div 
                className="absolute left-0 w-full rounded-full bg-gradient-to-b from-purple-500 to-indigo-600 shadow-[0_0_8px_rgba(139,92,246,0.5)]"
                animate={{
                  top: `${(activeStep / (STEPS.length - 1)) * 75}%`,
                  height: '25%'
                }}
                transition={{ type: "spring", stiffness: 100, damping: 20 }}
              />
            </div>

            <div 
              ref={leftScrollRef}
              className="flex-1 overflow-y-auto scroll-smooth snap-y snap-mandatory pl-0 sm:pl-6 pr-2 space-y-[100px] lg:space-y-[130px] scrollbar-thin scrollbar-thumb-slate-200 scrollbar-track-transparent max-h-[380px] lg:max-h-[410px] pb-[160px] pt-4"
              style={{
                scrollSnapType: 'y mandatory',
                WebkitOverflowScrolling: 'touch'
              }}
            >
              {STEPS.map((step, idx) => (
                <div 
                  key={step.id}
                  data-step-idx={idx}
                  className="snap-start flex flex-col justify-center min-h-[180px] transition-all duration-300 select-none transform-gpu"
                  style={{
                    opacity: activeStep === idx ? 1.0 : 0.35,
                    transform: activeStep === idx ? "scale(1) translateX(0)" : "scale(0.97) translateX(-4px)",
                    willChange: "transform, opacity",
                  }}
                >
                  <div className="inline-flex items-center gap-2 mb-3">
                    <span className={`text-[10px] font-mono font-black uppercase tracking-wider px-2.5 py-0.5 rounded-md border transition-all duration-300 ${
                      activeStep === idx 
                        ? 'bg-purple-600 text-white border-purple-600 shadow-md' 
                        : 'bg-slate-100 text-slate-400 border-slate-200'
                    }`}>
                      {step.phase}
                    </span>
                    <span className="text-xs text-slate-400 font-bold uppercase tracking-tight">
                      {step.title}
                    </span>
                  </div>

                  <h2 className="font-headline text-2xl sm:text-3xl font-black text-slate-800 tracking-tight leading-tight mb-3">
                    {idx === 0 && <span className="text-slate-400 font-bold block mb-1">Your reviews.</span>}
                    <span className={`bg-gradient-to-r ${step.gradient} bg-clip-text text-transparent`}>
                      {step.headline}
                    </span>
                  </h2>

                  <p className="text-[12px] text-[#535266] font-semibold leading-relaxed max-w-sm mb-5">
                    {step.desc}
                  </p>

                {/* Metric Dynamic Block */}
                <div className="flex items-center gap-3 bg-white/70 border border-slate-150 p-3 rounded-2xl max-w-xs shadow-sm backdrop-blur-sm transition-all duration-300 hover:bg-white/90">
                  <div className={`p-2 rounded-xl bg-purple-50 text-purple-600 shrink-0 border border-purple-100`}>
                    {React.createElement(step.icon, { className: "w-5 h-5 text-purple-600" })}
                  </div>
                  <div>
                    <p className="text-[9px] font-mono font-black text-slate-400 uppercase tracking-widest leading-none">
                      {step.metricLabel}
                    </p>
                    <p className="text-base font-black text-slate-800 mt-1 leading-none flex items-baseline gap-1">
                      <span>
                        {step.metricValue}
                      </span>
                      <span className="text-[9px] text-slate-400 font-extrabold normal-case">
                        {step.metricUnit}
                      </span>
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Timeline dots controller */}
          <div className="hidden lg:flex items-center gap-3 pt-6 border-t border-slate-100 select-none">
            {STEPS.map((step, idx) => (
              <button
                key={step.id}
                onClick={() => scrollToStep(idx)}
                onMouseEnter={() => setHoveredNode(idx)}
                onMouseLeave={() => setHoveredNode(null)}
                className={`h-2.5 rounded-full transition-all duration-300 cursor-pointer ${
                  activeStep === idx 
                    ? 'w-10 bg-purple-600 shadow-[0_0_12px_rgba(139,92,246,0.6)]' 
                    : hoveredNode === idx
                      ? 'w-6 bg-purple-300'
                      : 'w-2.5 bg-slate-200'
                }`}
                title={`Jump to Phase 0${idx + 1}`}
              />
            ))}
            <span className="text-[10px] font-mono font-black text-slate-400 ml-4 uppercase tracking-wider flex items-center gap-1.5">
              <span>Scroll to navigate</span>
              <ArrowDown className="w-3.5 h-3.5 text-purple-600 animate-bounce" />
            </span>
          </div>
        </div>

        {/* RIGHT VISUAL DEVICE HUB (7/12) */}
        <motion.div 
          ref={stageRef}
          onMouseEnter={handleMouseEnter}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          style={{
            rotateX,
            rotateY,
            transformStyle: "preserve-3d",
            perspective: 1000
          }}
          className="lg:col-span-7 relative w-full flex items-center justify-center min-h-[300px] lg:h-full select-none overflow-hidden rounded-3xl border border-slate-200/40 shadow-inner bg-slate-950 transform-gpu"
        >
          
          {/* Parallax / Animated Atmospheric Background Image Layer */}
          <AnimatePresence>
            <motion.div
              key={`bg-${activeStep}`}
              initial={{ scale: 1.1, opacity: 0 }}
              animate={{ scale: 1.0, opacity: 0.28 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.4 }}
              className="absolute inset-0 w-full h-full object-cover opacity-30 mix-blend-overlay"
              style={{
                backgroundImage: `url(${STEPS[activeStep].imageUrl})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                willChange: 'transform, opacity'
              }}
            />
          </AnimatePresence>

          {/* Premium Ambient Colored Glow Matching active phase */}
          <AnimatePresence>
            <motion.div
              key={`ambient-glow-${activeStep}`}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 0.55, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.45 }}
              className={`absolute w-80 h-80 rounded-full bg-gradient-to-tr ${STEPS[activeStep].gradient} blur-[80px] pointer-events-none transform-gpu`}
              style={{ willChange: 'transform, opacity' }}
            />
          </AnimatePresence>

          {/* Cyber-Matrix Alignment grid overlay */}
          <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:16px_16px] [mask-image:radial-gradient(ellipse_at_center,black_60%,transparent_100%)] pointer-events-none" />

          {/* Interactive Hardware Visual Core */}
          <div className="relative w-full h-full flex items-center justify-center p-6 z-10 overflow-visible" style={{ transform: "translateZ(20px)" }}>
            
            {/* Elegant HUD Orbital Rings (Static, high performance, clean vector lines) */}
            <svg className="absolute w-[95%] h-[95%] pointer-events-none opacity-25" viewBox="0 0 400 400" style={{ transform: "translateZ(-10px)" }}>
              <circle cx="200" cy="200" r="170" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1" strokeDasharray="4 8" />
              <circle cx="200" cy="200" r="140" fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="1.5" />
            </svg>
            <svg className="absolute w-[80%] h-[80%] pointer-events-none opacity-30" viewBox="0 0 300 300" style={{ transform: "translateZ(-5px)" }}>
              <circle cx="150" cy="150" r="110" fill="none" stroke="rgba(139,92,246,0.1)" strokeWidth="1" strokeDasharray="6 4" />
              <circle cx="150" cy="150" r="85" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="2" />
            </svg>

            {/* Simulated Live Viewport */}
            <div className="w-full max-w-[340px] h-[280px] lg:h-[350px] relative rounded-2xl overflow-hidden border border-white/10 bg-slate-900/40 backdrop-blur-md shadow-2xl p-4 flex flex-col justify-between transform-gpu" style={{ transform: "translateZ(35px)", willChange: 'transform' }}>
              
              {/* Card top banner */}
              <div className="flex items-center justify-between border-b border-white/5 pb-2.5 mb-2 select-none">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
                  <div className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                </div>
                <span className="text-[8px] font-mono text-slate-400 bg-white/5 px-2 py-0.5 rounded border border-white/5 uppercase tracking-widest">
                  Live Vector Node
                </span>
              </div>

              {/* Dynamic Content viewport switcher based on activeStep */}
              <div className="flex-1 overflow-hidden relative flex flex-col justify-center">
                <AnimatePresence mode="wait">
                  
                  {activeStep === 0 && (
                    <motion.div
                      key="live-stream"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      className="space-y-2.5 h-full flex flex-col justify-center"
                      style={{ willChange: 'transform, opacity' }}
                    >
                      <div className="bg-white/5 border border-white/10 p-2.5 rounded-xl flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-indigo-500/10 flex items-center justify-center text-indigo-400 shrink-0">
                          <MessageSquare className="w-4 h-4" />
                        </div>
                        <div className="flex-1 overflow-hidden">
                          <p className="text-[10px] text-slate-300 font-extrabold truncate">"The AI sync is flawless."</p>
                          <p className="text-[8px] text-slate-400 mt-0.5 font-bold">App Store Review • Active Ingestion</p>
                        </div>
                      </div>

                      <div className="bg-white/5 border border-white/10 p-2.5 rounded-xl flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-purple-500/10 flex items-center justify-center text-purple-400 shrink-0">
                          <Activity className="w-4 h-4 animate-pulse" />
                        </div>
                        <div className="flex-1 overflow-hidden">
                          <p className="text-[10px] text-slate-300 font-extrabold truncate">Keyword "fitness tracker" rank shift</p>
                          <p className="text-[8px] text-slate-400 mt-0.5 font-bold">Reddit Community Signal • Mapped</p>
                        </div>
                      </div>

                      {/* Moving pulse telemetry */}
                      <div className="h-6 bg-slate-950/60 border border-white/5 rounded-lg flex items-center justify-between px-3">
                        <span className="text-[7.5px] font-mono text-emerald-400 font-black">STREAM ACTIVE</span>
                        <div className="flex gap-0.5 items-center">
                          <div className="w-1 h-3 bg-emerald-500/30 animate-pulse" />
                          <div className="w-1 h-2 bg-emerald-500/60 animate-pulse" style={{ animationDelay: '0.2s' }} />
                          <div className="w-1 h-4 bg-emerald-500/80 animate-pulse" style={{ animationDelay: '0.4s' }} />
                          <div className="w-1 h-1 bg-emerald-500/20 animate-pulse" style={{ animationDelay: '0.1s' }} />
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {activeStep === 1 && (
                    <motion.div
                      key="live-synthesis"
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="space-y-3"
                      style={{ willChange: 'transform, opacity' }}
                    >
                      {/* Flow: Raw text block gets filtered into high value tickets */}
                      <div className="p-2.5 bg-[#ef4444]/10 border border-[#ef4444]/20 rounded-xl relative overflow-hidden">
                        <span className="text-[7px] font-mono font-black text-rose-500 block mb-0.5">UNSTRUCTURED FEEDBACK (NOISE)</span>
                        <p className="text-[9px] text-slate-400 font-medium italic">"I hate when syncing crashes with Apple Health during HIIT runs on watchOS 10."</p>
                      </div>

                      <div className="flex justify-center my-0.5">
                        <RefreshCw className="w-4 h-4 text-cyan-400 animate-spin" />
                      </div>

                      <div className="p-2.5 bg-cyan-500/10 border border-cyan-500/20 rounded-xl relative overflow-hidden">
                        <div className="flex items-center gap-1.5 mb-1">
                          <CheckCircle className="w-3.5 h-3.5 text-cyan-400" />
                          <span className="text-[7.5px] font-mono font-black text-cyan-400">STRUCTURED INSIGHT (PURE SIGNAL)</span>
                        </div>
                        <p className="text-[10px] text-white font-extrabold">watchOS 10 Sync Friction</p>
                        <p className="text-[8px] text-slate-350 font-bold mt-1">Impact score: <span className="text-emerald-400 font-black">High</span> • Target Fix Implemented</p>
                      </div>
                    </motion.div>
                  )}

                  {activeStep === 2 && (
                    <motion.div
                      key="live-aso"
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -15 }}
                      className="space-y-2.5"
                      style={{ willChange: 'transform, opacity' }}
                    >
                      <span className="text-[8px] font-mono font-black text-emerald-400 bg-emerald-950/40 border border-emerald-900/40 px-2 py-0.5 rounded-md block text-center uppercase tracking-wide">
                        App Store Search Rank Optimizer
                      </span>

                      <div className="space-y-2">
                        {/* Keyword rank climb */}
                        <div className="bg-white/5 border border-white/10 p-2 rounded-lg flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Search className="w-3 h-3 text-slate-400" />
                            <span className="text-[10px] font-bold text-slate-300">"ai workout tracker"</span>
                          </div>
                          <span className="text-[9px] font-black text-emerald-400 flex items-center gap-0.5">
                            Rank #1 <span className="text-[7.5px] font-bold">(+14 spots)</span>
                          </span>
                        </div>

                        <div className="bg-white/5 border border-white/10 p-2 rounded-lg flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Search className="w-3 h-3 text-slate-400" />
                            <span className="text-[10px] font-bold text-slate-300">"custom exercise planner"</span>
                          </div>
                          <span className="text-[9px] font-black text-emerald-400 flex items-center gap-0.5">
                            Rank #3 <span className="text-[7.5px] font-bold">(+8 spots)</span>
                          </span>
                        </div>
                      </div>

                      {/* Organic metadata builder snippet */}
                      <div className="p-2 bg-slate-950/70 border border-white/5 rounded-lg">
                        <p className="text-[8px] font-mono text-[#535266] uppercase leading-none font-bold">Recommended Subtitle Draft</p>
                        <p className="text-[9px] text-white font-extrabold mt-1">"AI-driven custom workout planner & tracker"</p>
                      </div>
                    </motion.div>
                  )}

                  {activeStep === 3 && (
                    <motion.div
                      key="live-compounding"
                      initial={{ scale: 0.9, opacity: 0 }}
                      animate={{ scale: 1.0, opacity: 1 }}
                      exit={{ scale: 0.9, opacity: 0 }}
                      className="space-y-3 text-center"
                      style={{ willChange: 'transform, opacity' }}
                    >
                      <span className="text-[8px] font-mono font-black text-rose-400 bg-rose-950/40 border border-rose-900/40 px-2 py-0.5 rounded-md inline-block uppercase tracking-wide">
                        Infinite Compound Valuation
                      </span>

                      {/* Compound loop visualization diagram */}
                      <div className="grid grid-cols-3 gap-2">
                        <div className="p-2 bg-white/5 border border-white/10 rounded-xl">
                          <p className="text-[7px] text-slate-400 leading-none">Fast Updates</p>
                          <p className="text-[11px] font-extrabold text-white mt-1">10x Speed</p>
                        </div>
                        <div className="p-2 bg-white/5 border border-white/10 rounded-xl">
                          <p className="text-[7px] text-slate-400 leading-none">User Retention</p>
                          <p className="text-[11px] font-extrabold text-emerald-400 mt-1">+28%</p>
                        </div>
                        <div className="p-2 bg-white/5 border border-white/10 rounded-xl">
                          <p className="text-[7px] text-slate-400 leading-none">ASO Autopilot</p>
                          <p className="text-[11px] font-extrabold text-cyan-400 mt-1">Top 3</p>
                        </div>
                      </div>

                      {/* compounding result */}
                      <div className="p-3 bg-gradient-to-r from-rose-500/10 via-purple-500/10 to-indigo-500/10 border border-purple-500/20 rounded-xl">
                        <p className="text-[8px] font-mono text-purple-300 uppercase tracking-widest leading-none">Compounding Portfolio ROI</p>
                        <p className="text-sm font-black text-white mt-2 flex items-center justify-center gap-1 leading-none">
                          <TrendingUp className="w-4 h-4 text-rose-500 animate-pulse" />
                          <span>Launch Report Generated</span>
                        </p>
                      </div>
                    </motion.div>
                  )}

                </AnimatePresence>
              </div>

              {/* Status bar base */}
              <div className="border-t border-white/5 pt-2 flex items-center justify-between text-slate-400 select-none">
                <span className="text-[8px] font-mono tracking-wider flex items-center gap-1 font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  Telemetry Node Verified
                </span>
                <span className="text-[8px] font-mono tracking-wider flex items-center gap-1 font-bold">
                  <Eye className="w-3.5 h-3.5 text-slate-400" />
                  Live Sync
                </span>
              </div>

            </div>
          </div>
        </motion.div>

      </div>

      {/* Sync Status Horizontal Banner - Compacted and visual */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 rounded-2xl bg-slate-50/70 border border-slate-100 shadow-sm mt-6 select-none">
        
        <div className="flex items-center gap-3">
          <div className="p-2 bg-purple-50 rounded-xl border border-purple-100/40 text-purple-600 shrink-0">
            <Radio className="w-5 h-5 text-purple-600 animate-pulse" />
          </div>
          <div>
            <p className="text-[9px] text-[#535266] font-extrabold uppercase tracking-widest leading-none">Signal Stream</p>
            <p className="text-xs font-black text-slate-800 mt-1 leading-none">Autopilot Active</p>
          </div>
        </div>
        
        <div className="flex items-center gap-3 md:border-l md:border-slate-200/50 md:pl-4">
          <div className="p-2 bg-purple-50 rounded-xl border border-purple-100/40 text-purple-600 shrink-0">
            <ShieldCheck className="w-5 h-5 text-purple-600" />
          </div>
          <div>
            <p className="text-[9px] text-[#535266] font-extrabold uppercase tracking-widest leading-none">Model Status</p>
            <p className="text-xs font-black text-slate-800 mt-1 flex items-center gap-1 leading-none">
              In Sync
              <span className="text-[7px] font-black text-indigo-500 bg-indigo-50 border border-indigo-100 px-1.5 py-0.5 rounded-md leading-none">Live</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 border-l border-slate-200/50 pl-4">
          <div className="p-2 bg-purple-50 rounded-xl border border-purple-100/40 text-purple-600 shrink-0">
            <TrendingUp className="w-5 h-5 text-purple-600" />
          </div>
          <div>
            <p className="text-[9px] text-[#535266] font-extrabold uppercase tracking-widest leading-none">ASO Studio</p>
            <p className="text-xs font-black text-slate-800 mt-1 leading-none">Optimized</p>
          </div>
        </div>

        <div className="flex items-center gap-3 border-l border-slate-200/50 pl-4">
          <div className="p-2 bg-purple-50 rounded-xl border border-purple-100/40 text-purple-600 shrink-0">
            <Sparkles className="w-5 h-5 text-purple-600 animate-pulse" />
          </div>
          <div>
            <p className="text-[9px] text-[#535266] font-extrabold uppercase tracking-widest leading-none">Audit Dossier</p>
            <p className="text-xs font-black text-slate-800 mt-1 leading-none">Report Ready</p>
          </div>
        </div>

      </div>

    </div>
  </div>
  );
}
