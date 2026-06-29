import React, { useState, useMemo, useEffect } from 'react';
import { KeywordItem } from '../types';
import { motion, AnimatePresence } from 'motion/react';

interface KeywordIntelProps {
  initialKeywords: KeywordItem[];
}

interface RefinedKeyword {
  word: string;
  opportunityScore: number;
  competitionLevel: 'Low Competition' | 'Moderate Competition' | 'High Competition';
  trendStatus: '🔥 Trending' | '📈 Rising' | '➡ Stable' | '📉 Declining';
  growthPotential: 'Very High' | 'High' | 'Medium' | 'Low';
  intentCategory: 'Acquisition' | 'Retention' | 'Monetization' | 'Branding' | 'Engagement';
  originalVolume: number;
  originalDifficulty: number;
}

export default function KeywordIntel({ initialKeywords }: KeywordIntelProps) {
  const [list, setList] = useState<KeywordItem[]>(initialKeywords);
  const [newWord, setNewWord] = useState('');
  const [newDifficulty, setNewDifficulty] = useState(30);
  const [newVolume, setNewVolume] = useState(70);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<'opportunity' | 'competition' | 'trend' | 'default'>('default');
  
  // Advanced Simulation States to make it feel premium
  const [isPredicting, setIsPredicting] = useState(false);
  const [predictionStep, setPredictionStep] = useState(0);
  const [predictedStrength, setPredictedStrength] = useState<number | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Helper macro to temporarily toast notifications with unique IDs to allow rapid queues
  const showToast = (msg: string) => {
    setToastMsg(msg);
  };

  // Auto-expire toasts
  useEffect(() => {
    if (toastMsg) {
      const timer = setTimeout(() => setToastMsg(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toastMsg]);

  // Young, ambitious creator-focused seed niches
  const SEED_TAGS = [
    { word: 'ai widgets organizer', diff: 20, vol: 88 },
    { word: 'calm habit sandbox', diff: 18, vol: 75 },
    { word: 'aesthetic schedule board', diff: 28, vol: 82 },
    { word: 'indie workout synthesizer', diff: 40, vol: 92 },
    { word: 'retro streak logbook', diff: 12, vol: 64 },
  ];

  // Map low-level KeywordItem into Refined opportunity intelligence variables
  const refineItem = (item: KeywordItem): RefinedKeyword => {
    const word = item.word.toLowerCase().trim();

    // 1. Opportunity Score (0-100)
    let score = 75;
    if (word.includes('workout planner')) {
      score = 92;
    } else if (word.includes('ai fitness coach')) {
      score = 87;
    } else if (word.includes('meal programs')) {
      score = 74;
    } else if (word.includes('active calendar') || word.includes('routine')) {
      score = 71;
    } else if (word.includes('focus')) {
      score = 84;
    } else {
      const calc = Math.round((item.volume * 0.58) + ((100 - item.difficulty) * 0.42));
      score = Math.min(98, Math.max(35, calc));
    }

    // 2. Competition Level
    let comp: 'Low Competition' | 'Moderate Competition' | 'High Competition' = 'Moderate Competition';
    if (item.difficulty < 35) {
      comp = 'Low Competition';
    } else if (item.difficulty > 70) {
      comp = 'High Competition';
    } else {
      comp = 'Moderate Competition';
    }

    if (word.includes('workout planner') || word.includes('focus')) {
      comp = 'Low Competition';
    } else if (word.includes('meal')) {
      comp = 'High Competition';
    }

    // 3. Trend Status
    let trend: '🔥 Trending' | '📈 Rising' | '➡ Stable' | '📉 Declining' = '➡ Stable';
    if (item.trend === 'up') {
      trend = score > 85 ? '🔥 Trending' : '📈 Rising';
    } else if (item.trend === 'down') {
      trend = '📉 Declining';
    } else {
      trend = '➡ Stable';
    }

    if (word.includes('planner')) {
      trend = '📈 Rising';
    } else if (word.includes('coach')) {
      trend = '🔥 Trending';
    } else if (word.includes('meal')) {
      trend = '➡ Stable';
    }

    // 4. Growth Potential
    let potential: 'Very High' | 'High' | 'Medium' | 'Low' = 'Medium';
    if (score >= 90) {
      potential = 'Very High';
    } else if (score >= 75) {
      potential = 'High';
    } else if (score >= 50) {
      potential = 'Medium';
    } else {
      potential = 'Low';
    }

    // 5. Relatable young-creator Intent Taxonomy
    let intent: 'Acquisition' | 'Retention' | 'Monetization' | 'Branding' | 'Engagement' = 'Acquisition';
    if (word.includes('planner') || word.includes('coach') || word.includes('generator')) {
      intent = 'Acquisition';
    } else if (word.includes('sandbox') || word.includes('focus') || word.includes('habit') || word.includes('routine')) {
      intent = 'Retention';
    } else if (word.includes('synth') || word.includes('monetiz') || word.includes('premium')) {
      intent = 'Monetization';
    } else {
      intent = 'Engagement';
    }

    return {
      word: item.word,
      opportunityScore: score,
      competitionLevel: comp,
      trendStatus: trend,
      growthPotential: potential,
      intentCategory: intent,
      originalVolume: item.volume,
      originalDifficulty: item.difficulty,
    };
  };

  const processedRefinedList = useMemo(() => {
    return list.map(refineItem);
  }, [list]);

  const addNewKeyword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWord.trim()) return;

    const query = newWord.toLowerCase().trim().replace(/#/g, '');
    if (list.some(item => item.word === query)) {
      showToast('This concept vector is already mapped!');
      return;
    }

    const formatted: KeywordItem = {
      word: query,
      difficulty: Number(newDifficulty),
      volume: Number(newVolume),
      rank: 1,
      trend: Math.random() > 0.65 ? 'up' : Math.random() > 0.3 ? 'steady' : 'down',
    };

    setList([formatted, ...list]);
    setNewWord('');
    setNewDifficulty(30);
    setNewVolume(70);
    showToast(`Successfully tracked: "#${query}"`);
  };

  const deleteKeyword = (word: string) => {
    setList(list.filter((item) => item.word !== word));
    showToast(`Cleared Concept: "${word}"`);
  };

  const handleAddChip = (seed: { word: string; diff: number; vol: number }) => {
    if (list.some((item) => item.word === seed.word)) {
      showToast('Niche seed is already interactive!');
      return;
    }
    const item: KeywordItem = {
      word: seed.word,
      difficulty: seed.diff,
      volume: seed.vol,
      rank: 1,
      trend: 'up',
    };
    setList([item, ...list]);
    showToast(`Added catalog seed: "${seed.word}"`);
  };

  // High-fidelity Multi-step Prediction Flow with sound transitions & delays
  const runAiSynergyPrediction = () => {
    if (list.length === 0) return;
    setIsPredicting(true);
    setPredictionStep(0);
    setPredictedStrength(null);

    // Sequence of high-end analytical states
    const steps = [
      { delay: 400, step: 1 },
      { delay: 950, step: 2 },
      { delay: 1450, step: 3 },
      { delay: 1950, step: 4 },
      {
        delay: 2400,
        action: () => {
          const avgScore = processedRefinedList.reduce((acc, cr) => acc + cr.opportunityScore, 0) / processedRefinedList.length;
          setPredictedStrength(Math.min(99, Math.max(10, Math.round(avgScore * 1.05)))); // Slight smart boost representation
          setIsPredicting(false);
          setPredictionStep(0);
          showToast("Gemini Synergy Forecast calculated!");
        }
      }
    ];

    steps.forEach((st) => {
      setTimeout(() => {
        if (st.step !== undefined) {
          setPredictionStep(st.step);
        } else if (st.action) {
          st.action();
        }
      }, st.delay);
    });
  };

  // Handle Search and Filter logic
  const filteredKeywords = useMemo(() => {
    let result = [...processedRefinedList];
    
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      result = result.filter((k) => k.word.toLowerCase().includes(q));
    }

    if (sortBy === 'opportunity') {
      result.sort((a, b) => b.opportunityScore - a.opportunityScore);
    } else if (sortBy === 'competition') {
      const order = { 'Low Competition': 1, 'Moderate Competition': 2, 'High Competition': 3 };
      result.sort((a, b) => order[a.competitionLevel] - order[b.competitionLevel]);
    } else if (sortBy === 'trend') {
      const order = { '🔥 Trending': 1, '📈 Rising': 2, '➡ Stable': 3, '📉 Declining': 4 };
      result.sort((a, b) => order[a.trendStatus] - order[b.trendStatus]);
    }

    return result;
  }, [processedRefinedList, searchTerm, sortBy]);

  // Derived high-fidelity metrics
  const averageOpportunity = useMemo(() => {
    if (processedRefinedList.length === 0) return 0;
    return Math.round(processedRefinedList.reduce((sum, k) => sum + k.opportunityScore, 0) / processedRefinedList.length);
  }, [processedRefinedList]);

  const highPotentialCount = useMemo(() => {
    return processedRefinedList.filter((k) => k.growthPotential === 'Very High' || k.growthPotential === 'High').length;
  }, [processedRefinedList]);

  const maxOpportunityScore = useMemo(() => {
    if (processedRefinedList.length === 0) return 96;
    return Math.max(...processedRefinedList.map(k => k.opportunityScore));
  }, [processedRefinedList]);

  // Quick helper to copy keyword to browser clipboard gracefully
  const copyToClipboard = (txt: string) => {
    navigator.clipboard.writeText(txt);
    showToast(`Copied concept hashtag: "${txt}"`);
  };

  return (
    <div className="space-y-8 select-none font-sans antialiased text-slate-800">
      
      {/* Floating Modern iOS Capsule Toast Alert */}
      <AnimatePresence>
        {toastMsg && (
          <motion.div
            initial={{ opacity: 0, y: -40, scale: 0.95, x: '-50%' }}
            animate={{ opacity: 1, y: 0, scale: 1, x: '-50%' }}
            exit={{ opacity: 0, y: -20, scale: 0.95, x: '-50%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 400 }}
            className="fixed top-6 left-1/2 z-50 bg-[#0c0d12]/90 backdrop-blur-xl border border-white/10 text-white px-5 py-3 rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.3)] text-[11px] font-mono font-medium flex items-center gap-3"
          >
            <div className="w-5 h-5 rounded-full bg-gradient-to-tr from-cyan-400 to-indigo-500 flex items-center justify-center text-[9px] font-extrabold animate-pulse">
              ✓
            </div>
            <span className="tracking-wide text-slate-100">{toastMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Cyber/Indie Neon Curved Hero header */}
      <div className="relative overflow-hidden flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 bg-[#040508] text-white p-8 sm:p-12 rounded-[2.5rem] border border-white/[0.08] shadow-[0_32px_64px_-15px_rgba(0,0,0,0.6)]">
        
        {/* Absolute immersive atmospheric meshes */}
        <div className="absolute top-[-60%] left-[-20%] w-[80%] h-[160%] rounded-full bg-gradient-to-tr from-indigo-600/25 to-pink-500/0 blur-[130px] pointer-events-none"></div>
        <div className="absolute bottom-[-65%] right-[-15%] w-[70%] h-[140%] rounded-full bg-gradient-to-bl from-teal-500/15 to-violet-500/0 blur-[120px] pointer-events-none"></div>
        <div className="absolute top-[20%] left-[40%] w-[350px] h-[350px] rounded-full bg-indigo-500/5 blur-[90px] pointer-events-none animate-pulse"></div>

        {/* Hero Left Content Area */}
        <div className="space-y-4 relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/[0.04] border border-white/[0.08] rounded-full">
            <span className="w-2 h-2 rounded-full bg-indigo-400 animate-ping"></span>
            <span className="text-[9px] uppercase font-mono tracking-[0.2em] text-indigo-300 font-bold">
              SYSTEM v2.5 PRIME
            </span>
          </div>
          
          <h2 className="font-headline text-3xl sm:text-4xl font-black tracking-tight leading-snug pb-2 bg-gradient-to-b from-white via-slate-100 to-slate-400 bg-clip-text text-transparent">
            Keyword Intel Engine
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 font-normal leading-relaxed max-w-xl">
            Sleek search-trajectory diagnostics styled for the next generation of digital creators and indie builders. Turn search densities into viable concept products.
          </p>
        </div>

        {/* Advanced Model Prediction Launch Controls */}
        <div className="relative z-10 shrink-0 w-full lg:w-auto">
          <motion.button
            whileHover={{ scale: 1.02, y: -2 }}
            whileTap={{ scale: 0.98 }}
            onClick={runAiSynergyPrediction}
            disabled={list.length === 0 || isPredicting}
            className="relative overflow-hidden w-full lg:w-auto px-7 py-4.5 rounded-2xl bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white font-mono font-black text-xs tracking-wider uppercase flex items-center justify-center gap-3 shadow-[0_12px_40px_rgba(99,102,241,0.35)] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {isPredicting ? (
              <>
                <div className="flex gap-1.5 items-center">
                  <span className="w-2 h-2 bg-white rounded-full animate-bounce [animation-delay:-0.3s]" />
                  <span className="w-2 h-2 bg-white rounded-full animate-bounce [animation-delay:-0.15s]" />
                  <span className="w-2 h-2 bg-white rounded-full animate-bounce" />
                </div>
                <span>SIMULATING TARGET ATTENTION...</span>
              </>
            ) : (
              <>
                <span className="material-symbols-outlined text-base text-cyan-200">hdr_strong</span>
                <span>MODEL LAUNCH SYNERGY</span>
              </>
            )}
            
            {/* Dynamic premium glossy gradient hover ray */}
            <div className="absolute inset-x-0 -top-full bottom-full bg-gradient-to-b from-transparent via-white/10 to-transparent skew-y-12 transition-all duration-1000 group-hover:top-full group-hover:bottom-[-200%]"></div>
          </motion.button>
        </div>
      </div>

      {/* Real-time Multi-step status feedback loop (Visual enhancement for younger demographic) */}
      <AnimatePresence>
        {isPredicting && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ type: 'spring', damping: 28, stiffness: 220 }}
            className="overflow-hidden"
          >
            <div className="bg-[#0c0d12] border border-white/[0.08] rounded-3xl p-6.5 text-white flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="relative w-12 h-12 flex items-center justify-center">
                  <div className="absolute inset-0 rounded-full border-2 border-indigo-500/20"></div>
                  <div className="absolute inset-0 rounded-full border-2 border-indigo-400 border-t-transparent animate-spin"></div>
                  <span className="material-symbols-outlined text-indigo-400 text-lg">donut_large</span>
                </div>
                <div>
                  <h4 className="text-xs font-mono font-bold text-slate-300">
                    {predictionStep === 1 && "Staging Directory Check..."}
                    {predictionStep === 2 && "Filtering Volumetric Signal Matrices..."}
                    {predictionStep === 3 && "Correlating Competitor Density Layers..."}
                    {predictionStep === 4 && "Generating Gemini Attention Index Outcomes..."}
                    {predictionStep === 0 && "Warming neural trajectory pipelines..."}
                  </h4>
                  <p className="text-[10px] text-slate-500 font-mono mt-0.5">
                    Analyzing {list.length} mapped query variables in active creator sandbox.
                  </p>
                </div>
              </div>
              <div className="w-full md:w-48 bg-slate-900 h-2.5 rounded-full overflow-hidden border border-white/5 relative">
                <motion.div
                  className="h-full bg-gradient-to-r from-cyan-400 via-indigo-500 to-purple-500 rounded-full"
                  initial={{ width: '0%' }}
                  animate={{ 
                    width: predictionStep === 1 ? '25%' : 
                           predictionStep === 2 ? '50%' : 
                           predictionStep === 3 ? '75%' : 
                           predictionStep === 4 ? '95%' : '100%' 
                  }}
                  transition={{ duration: 0.4 }}
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Futuristic Synergy Output Dashboard Section */}
      <AnimatePresence>
        {predictedStrength !== null && !isPredicting && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ type: 'spring', damping: 20, stiffness: 180 }}
            className="p-8 sm:p-10 rounded-[2.5rem] bg-slate-950 text-white relative overflow-hidden group border border-indigo-500/20 shadow-[0_24px_50px_rgba(99,102,241,0.15)]"
          >
            {/* Glossy fluid ambient light effect */}
            <div className="absolute -right-16 -top-16 w-64 h-64 bg-gradient-to-br from-indigo-500/30 to-pink-500/30 rounded-full filter blur-[70px] pointer-events-none group-hover:scale-110 transition-transform duration-1000"></div>
            <div className="absolute left-[-5%] bottom-[-10%] w-[220px] h-[220px] bg-teal-500/10 rounded-full filter blur-[60px] pointer-events-none"></div>

            <button
              onClick={() => setPredictedStrength(null)}
              className="absolute top-5 right-5 text-slate-400 hover:text-white transition-all cursor-pointer w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center border border-white/10"
            >
              <span className="material-symbols-outlined text-[15px]">close</span>
            </button>

            <div className="grid md:grid-cols-12 gap-8 items-center relative z-10">
              <div className="md:col-span-8 space-y-4">
                <span className="px-3 py-1 rounded-full bg-indigo-500/15 text-indigo-200 border border-indigo-500/30 text-[9px] font-mono font-black uppercase tracking-wider inline-block">
                  GEMINI SYNERGY ATTENTION METRIC
                </span>
                
                <h3 className="font-headline text-xl sm:text-2xl font-black text-white tracking-tight leading-tight">
                  Calculated Creator Vector Index: Strong Match
                </h3>
                
                <p className="text-xs sm:text-sm text-slate-300 font-light leading-relaxed">
                  Your Sandbox coordinates trigger an aggregate index projection of <strong className="text-indigo-300 font-extrabold">{predictedStrength}% Optimal Potential</strong>. This maps to low competitive density with high emerging organic attention values—highly recommended to launch direct digital constructs.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <div className="flex items-center gap-1.5 text-xs text-slate-400 bg-white/5 px-3 py-1.5 rounded-xl border border-white/5">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-400"></span>
                    <span>Best Segment: Acquisition</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-slate-400 bg-white/5 px-3 py-1.5 rounded-xl border border-white/5">
                    <span className="w-1.5 h-1.5 rounded-full bg-teal-400 animate-pulse"></span>
                    <span>Confidence level: Extremely High</span>
                  </div>
                </div>
              </div>

              {/* Big Aesthetic Metric Orb */}
              <div className="md:col-span-4 flex justify-start md:justify-end">
                <div className="relative p-[1.5px] rounded-[2rem] bg-gradient-to-tr from-cyan-400 via-indigo-500 to-pink-500 shadow-xl overflow-hidden group/orb w-full md:w-44">
                  <div className="bg-[#0a0c10]/95 backdrop-blur-2xl rounded-[1.95rem] p-7 text-center">
                    <span className="text-[9px] font-mono font-bold uppercase text-slate-400 tracking-widest block mb-1">SCORE STRENGTH</span>
                    <div className="text-5xl font-black leading-none bg-gradient-to-r from-cyan-400 to-indigo-300 bg-clip-text text-transparent py-1 select-all font-mono">
                      {predictedStrength}
                    </div>
                    <div className="text-[8px] font-mono uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/20 py-0.5 px-2 rounded-full inline-block mt-3 tracking-widest font-black">
                      VIABLE VECTOR
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Grid: Stats Cards with Modern Stagger Glass styling */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        
        {/* Metric Card 1 */}
        <motion.div 
          whileHover={{ y: -5, scale: 1.01 }}
          transition={{ type: 'spring', damping: 22, stiffness: 280 }}
          className="relative overflow-hidden bg-white hover:bg-slate-50/50 border border-slate-200/60 rounded-3xl p-6 shadow-[0_12px_30px_rgba(0,0,0,0.02)] transition-all flex flex-col justify-between group"
        >
          <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-indigo-500/5 to-transparent rounded-full filter blur-xl pointer-events-none group-hover:scale-125 transition-transform duration-700"></div>
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono font-black text-slate-400 uppercase tracking-widest">Active Registers</span>
            <span className="material-symbols-outlined text-slate-350 text-md">folder_zip</span>
          </div>
          <div className="mt-5">
            <span className="text-4xl font-extrabold tracking-tight text-slate-850 font-mono">{list.length}</span>
            <span className="text-[11px] text-slate-400 font-semibold block mt-1">search vectors cataloged</span>
          </div>
        </motion.div>

        {/* Metric Card 2 */}
        <motion.div 
          whileHover={{ y: -5, scale: 1.01 }}
          transition={{ type: 'spring', damping: 22, stiffness: 280 }}
          className="relative overflow-hidden bg-white hover:bg-slate-50/50 border border-slate-200/60 rounded-3xl p-6 shadow-[0_12px_30px_rgba(0,0,0,0.02)] transition-all flex flex-col justify-between group"
        >
          <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-teal-500/5 to-transparent rounded-full filter blur-xl pointer-events-none group-hover:scale-125 transition-transform duration-700"></div>
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono font-black text-slate-400 uppercase tracking-widest">Market Density</span>
            <span className="material-symbols-outlined text-slate-350 text-md">bubble_chart</span>
          </div>
          <div className="mt-5">
            <span className="text-xl font-black text-teal-600 block leading-tight">
              {averageOpportunity >= 75 ? 'Optimal Index Range' : 'Emerging Space'}
            </span>
            <span className="text-[11px] text-slate-400 font-semibold block mt-1">average opportunity {averageOpportunity}pt</span>
          </div>
        </motion.div>

        {/* Metric Card 3 */}
        <motion.div 
          whileHover={{ y: -5, scale: 1.01 }}
          transition={{ type: 'spring', damping: 22, stiffness: 280 }}
          className="relative overflow-hidden bg-white hover:bg-slate-50/50 border border-slate-200/60 rounded-3xl p-6 shadow-[0_12px_30px_rgba(0,0,0,0.02)] transition-all flex flex-col justify-between group"
        >
          <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-fuchsia-500/5 to-transparent rounded-full filter blur-xl pointer-events-none group-hover:scale-125 transition-transform duration-700"></div>
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono font-black text-slate-400 uppercase tracking-widest">Growth Vectors</span>
            <span className="material-symbols-outlined text-slate-350 text-md">trending_up</span>
          </div>
          <div className="mt-5">
            <span className="text-4xl font-extrabold tracking-tight text-slate-850 font-mono">{highPotentialCount}</span>
            <span className="text-[11px] text-slate-400 font-semibold block mt-1">extremely high targets</span>
          </div>
        </motion.div>

        {/* Metric Card 4 */}
        <motion.div 
          whileHover={{ y: -5, scale: 1.01 }}
          transition={{ type: 'spring', damping: 22, stiffness: 280 }}
          className="relative overflow-hidden bg-white hover:bg-slate-50/50 border border-slate-200/60 rounded-3xl p-6 shadow-[0_12px_30px_rgba(0,0,0,0.02)] transition-all flex flex-col justify-between group"
        >
          <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-pink-500/5 to-transparent rounded-full filter blur-xl pointer-events-none group-hover:scale-125 transition-transform duration-700"></div>
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono font-black text-slate-400 uppercase tracking-widest">Max Signal</span>
            <span className="material-symbols-outlined text-slate-350 text-md">stars</span>
          </div>
          <div className="mt-5">
            <span className="text-2xl font-black bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 bg-clip-text text-transparent block">
              Score {maxOpportunityScore}
            </span>
            <span className="text-[11px] text-slate-400 font-semibold block mt-1">top performing construct found</span>
          </div>
        </motion.div>

      </div>

      {/* Main split work layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Creator Sandbox Controls (Column width: 4) */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-slate-200/80 rounded-[2rem] p-6.5 space-y-6 shadow-[0_12px_40px_rgba(0,0,0,0.015)] relative">
            <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100 select-none">
              <span className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <span className="material-symbols-outlined text-md">grid_view</span>
              </span>
              <div>
                <h3 className="font-headline font-black text-slate-800 text-sm">
                  Sandbox Creator Lab
                </h3>
                <p className="text-[10px] text-slate-400 font-medium">Configure new search trajectories</p>
              </div>
            </div>

            <form onSubmit={addNewKeyword} className="space-y-6">
              
              {/* Target search query input */}
              <div className="space-y-2">
                <label className="block text-[9px] font-mono font-black text-slate-400 uppercase tracking-widest pl-0.5">
                  Target search query
                </label>
                <div className="relative group/input">
                  <input
                    type="text"
                    value={newWord}
                    onChange={(e) => setNewWord(e.target.value)}
                    className="w-full text-xs font-semibold rounded-2xl pl-11 pr-4 py-4 border border-slate-200/80 bg-slate-50/50 hover:bg-slate-50 focus:bg-white focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100/50 transition-all font-mono text-slate-800 shadow-3xs outline-none"
                    placeholder="e.g. ai workout synthesizer"
                    maxLength={40}
                    required
                  />
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 font-mono font-black select-none group-focus-within/input:text-indigo-500 transition-colors text-sm">#</span>
                </div>
              </div>

              {/* Slider 1: Competition with beautiful visual badge */}
              <div className="space-y-3">
                <div className="flex justify-between items-center pl-0.5 text-[9px] font-mono font-black text-slate-400 uppercase tracking-widest">
                  <span>COMPETITION THRESHOLD: {newDifficulty}%</span>
                  <span className={`px-2 py-0.5 rounded-full text-[8px] font-extrabold ${
                    newDifficulty >= 70 ? 'bg-rose-50 text-rose-500 border border-rose-100/30' : 
                    newDifficulty >= 35 ? 'bg-indigo-50 text-indigo-500 border border-indigo-100/30' : 
                    'bg-emerald-50 text-emerald-600 border border-emerald-100/30'
                  }`}>
                    {newDifficulty >= 70 ? 'High Hardness' : newDifficulty >= 35 ? 'Moderate Cost' : 'Low Barriers'}
                  </span>
                </div>
                <div className="relative pt-1">
                  <div className="absolute inset-x-0 h-1.5 bg-slate-100 rounded-full pointer-events-none">
                    <div 
                      className="h-full bg-gradient-to-r from-emerald-400 via-indigo-400 to-rose-400 rounded-full" 
                      style={{ width: `${newDifficulty}%` }}
                    />
                  </div>
                  <input
                    type="range"
                    min="5"
                    max="100"
                    value={newDifficulty}
                    onChange={(e) => setNewDifficulty(Number(e.target.value))}
                    className="w-full h-1.5 opacity-0 cursor-pointer relative z-10"
                  />
                  <div className="flex justify-between text-[8px] text-slate-400 font-mono mt-1.5 px-0.5">
                    <span>LOW</span>
                    <span>MODERATE</span>
                    <span>HIGH</span>
                  </div>
                </div>
              </div>

              {/* Slider 2: Volumetric activity */}
              <div className="space-y-3">
                <div className="flex justify-between items-center pl-0.5 text-[9px] font-mono font-black text-slate-400 uppercase tracking-widest">
                  <span>MARKET SIGNAL VOLUME: {newVolume}%</span>
                  <span className={`px-2 py-0.5 rounded-full text-[8px] font-extrabold ${
                    newVolume >= 75 ? 'bg-purple-50 text-purple-600 border border-purple-100/30' : 
                    newVolume >= 40 ? 'bg-slate-50 text-slate-600' : 
                    'bg-cyan-50 text-cyan-500 border border-cyan-100/30'
                  }`}>
                    {newVolume >= 75 ? 'Dense Volume' : newVolume >= 40 ? 'Active Volume' : 'Emerging Trajectory'}
                  </span>
                </div>
                <div className="relative pt-1">
                  <div className="absolute inset-x-0 h-1.5 bg-slate-100 rounded-full pointer-events-none">
                    <div 
                      className="h-full bg-gradient-to-r from-cyan-400 via-indigo-500 to-purple-500 rounded-full" 
                      style={{ width: `${newVolume}%` }}
                    />
                  </div>
                  <input
                    type="range"
                    min="5"
                    max="100"
                    value={newVolume}
                    onChange={(e) => setNewVolume(Number(e.target.value))}
                    className="w-full h-1.5 opacity-0 cursor-pointer relative z-10"
                  />
                  <div className="flex justify-between text-[8px] text-slate-400 font-mono mt-1.5 px-0.5">
                    <span>EMERGING</span>
                    <span>ACTIVE</span>
                    <span>SATURATED</span>
                  </div>
                </div>
              </div>

              {/* Submit button with micro animation action */}
              <motion.button
                whileHover={{ scale: 1.015, y: -1 }}
                whileTap={{ scale: 0.985 }}
                type="submit"
                className="w-full py-4 bg-[#0a0c10] hover:bg-slate-800 text-white text-[11px] font-mono font-black uppercase tracking-widest rounded-2xl transition-all shadow-[0_10px_25px_rgba(10,12,16,0.15)] flex items-center justify-center gap-2 cursor-pointer border border-slate-800/20"
              >
                <span className="material-symbols-outlined text-sm">cloud_upload</span>
                <span>Track Search Concept</span>
              </motion.button>
            </form>
          </div>

          {/* Quick aesthetic seeds panel */}
          <div className="bg-white border border-slate-200/85 rounded-[2rem] p-6.5 space-y-4">
            <h4 className="text-[10px] font-mono font-black text-slate-400 uppercase tracking-widest block mb-2 pl-0.5">
              Creator Sandbox seeds (tap)
            </h4>
            <div className="flex flex-col gap-2.5">
              {SEED_TAGS.map((seed, idx) => {
                const alreadyAdded = list.some(k => k.word === seed.word);
                const scoreRep = Math.min(98, Math.max(35, Math.round((seed.vol * 0.58) + ((100 - seed.diff) * 0.42))));
                return (
                  <motion.button
                    key={idx}
                    whileHover={alreadyAdded ? {} : { scale: 1.02, x: 2 }}
                    whileTap={alreadyAdded ? {} : { scale: 0.98 }}
                    onClick={() => handleAddChip(seed)}
                    disabled={alreadyAdded}
                    className={`flex justify-between items-center text-xs p-3.5 rounded-2xl border text-left transition-all ${
                      alreadyAdded
                        ? 'opacity-30 bg-slate-50 border-slate-150 text-slate-450 cursor-not-allowed'
                        : 'bg-slate-50/50 hover:bg-white border-slate-200/70 hover:border-indigo-200 hover:shadow-[0_8px_20px_rgba(99,102,241,0.06)] text-slate-700 cursor-pointer'
                    }`}
                  >
                    <span className="font-extrabold flex items-center gap-1 font-mono text-slate-700">
                      <span className="text-slate-350">#</span>
                      {seed.word}
                    </span>
                    <span className="text-[9px] font-mono font-black bg-indigo-50/50 text-indigo-600 border border-indigo-100/50 px-2.5 py-0.5 rounded-full">
                      Score {scoreRep}
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Dynamic Registered Output matrix section (Column width: 8) */}
        <div className="lg:col-span-8 space-y-5">
          <div className="bg-white border border-slate-200/80 rounded-[2.25rem] overflow-hidden shadow-[0_12px_45px_rgba(0,0,0,0.015)] relative">
            
            {/* Table Search & Sort control panel header */}
            <div className="p-6.5 pb-5 border-b border-slate-100 bg-white/40 backdrop-blur-md space-y-5">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="space-y-1">
                  <h3 className="font-headline font-black text-slate-850 text-base leading-none">
                    Core Trajectory Registers
                  </h3>
                  <p className="text-[10px] text-slate-450 font-medium">
                    Select diagnostic metrics, custom sort categories, and verify opportunities.
                  </p>
                </div>

                {/* Sorter Capsules */}
                <div className="flex items-center gap-2.5 w-full sm:w-auto overflow-x-auto select-none py-0.5 no-scrollbar scroll-smooth shrink-0">
                  <span className="text-[9px] font-mono font-black text-slate-400 uppercase tracking-wider shrink-0">Sort By</span>
                  <div className="inline-flex rounded-full border border-slate-200/80 bg-[#0c0d12]/5 p-0.5 shadow-3xs shrink-0">
                    {['default', 'opportunity', 'competition', 'trend'].map((mode) => (
                      <button
                        key={mode}
                        onClick={() => setSortBy(mode as any)}
                        className={`text-[9.5px] font-mono font-black uppercase tracking-wider px-3.5 py-1.5 rounded-full transition-all cursor-pointer ${
                          sortBy === mode 
                            ? 'bg-[#0c0d12] text-white shadow-sm' 
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        {mode === 'default' ? 'Index' : mode === 'competition' ? 'Comp' : mode}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Dynamic search matrix filter input */}
              <div className="relative group">
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full text-xs font-semibold rounded-2xl pl-11 pr-10 py-4 border border-slate-200 bg-slate-50/40 focus:bg-white focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50 transition-all font-semibold text-slate-800 shadow-3xs outline-none"
                  placeholder="Query directory keyword filter..."
                />
                <span className="absolute left-4 top-1/2 -translate-y-1/2 material-symbols-outlined text-[16px] text-slate-450 select-none">search</span>
                {searchTerm && (
                  <button
                    onClick={() => setSearchTerm('')}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-red-500 transition-colors cursor-pointer w-6 h-6 rounded-full hover:bg-slate-50 flex items-center justify-center"
                  >
                    <span className="material-symbols-outlined text-[14px]">close</span>
                  </button>
                )}
              </div>
            </div>

            {/* List Table container */}
            {filteredKeywords.length === 0 ? (
              <div className="p-16 text-center space-y-4 select-none bg-slate-50/20">
                <div className="w-14 h-14 rounded-2xl bg-indigo-50/50 border border-slate-150 flex items-center justify-center text-slate-400 mx-auto">
                  <span className="material-symbols-outlined text-md">inbox</span>
                </div>
                <div>
                  <p className="font-headline font-black text-slate-700 text-sm">No Match Found</p>
                  <p className="text-[11px] text-slate-400 font-semibold mt-1">Try tuning target parameters or filtering queries.</p>
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-slate-100 text-[9px] font-mono font-black text-slate-400 uppercase tracking-widest bg-slate-50/20 select-none">
                      <th className="px-6 py-4.5">Concept Query</th>
                      <th className="px-6 py-4.5">Opportunity score</th>
                      <th className="px-6 py-4.5">Signals</th>
                      <th className="px-6 py-4.5">Confidence</th>
                      <th className="px-8 py-4.5 text-right">Launch action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100/60 bg-white/5">
                    <AnimatePresence initial={false}>
                      {filteredKeywords.map((item, index) => (
                        <motion.tr
                          layoutId={`row-${item.word}`}
                          key={item.word}
                          initial={{ opacity: 0, y: 15 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, x: -100 }}
                          transition={{ type: 'spring', damping: 25, stiffness: 350, delay: index * 0.03 }}
                          className="hover:bg-slate-50/60 transition-colors text-xs font-semibold text-slate-700 group"
                        >
                          {/* Rich Keyword Cell representing creator intent */}
                          <td className="px-6 py-5">
                            <div className="space-y-1.5">
                              <div className="flex items-center gap-1.5">
                                <span className="font-extrabold text-slate-850 text-[13.5px] font-mono tracking-tight group-hover:text-indigo-600 transition-colors">
                                  #{item.word}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <span className="text-[8px] font-mono font-black text-indigo-500 bg-indigo-50 px-2 py-0.5 rounded-full inline-block uppercase tracking-wider border border-indigo-100/40 select-none">
                                  {item.intentCategory}
                                </span>
                                <span className="text-[8.5px] font-mono font-bold text-slate-400 lowercase">
                                  vol {item.originalVolume} • diff {item.originalDifficulty}
                                </span>
                              </div>
                            </div>
                          </td>

                          {/* Beautiful Animated Opportunity Meter */}
                          <td className="px-6 py-5">
                            <div className="space-y-2">
                              <div className="flex items-baseline gap-1">
                                <span className="font-mono text-[15px] font-black tracking-tight text-slate-850">{item.opportunityScore}</span>
                                <span className="text-[8px] font-mono text-slate-400">/100</span>
                              </div>
                              <div className="w-28 bg-slate-100 h-1.5 rounded-full overflow-hidden relative">
                                <motion.div
                                  initial={{ width: 0 }}
                                  animate={{ width: `${item.opportunityScore}%` }}
                                  transition={{ duration: 0.9, ease: 'easeOut', delay: index * 0.05 }}
                                  className="h-full bg-gradient-to-r from-emerald-400 via-indigo-500 to-fuchsia-500 rounded-full"
                                ></motion.div>
                              </div>
                            </div>
                          </td>

                          {/* Competition signals representation metrics */}
                          <td className="px-6 py-5">
                            <span className={`inline-flex items-center gap-1.5 text-[9px] font-mono font-black tracking-wider px-3 py-1.5 rounded-full border shadow-3xs select-none ${
                              item.competitionLevel === 'Low Competition'
                                ? 'bg-emerald-50 text-emerald-600 border-emerald-100/50'
                                : item.competitionLevel === 'High Competition'
                                ? 'bg-rose-50 text-rose-500 border-rose-100/50'
                                : 'bg-slate-50 text-slate-600 border-slate-200/50'
                            }`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${
                                item.competitionLevel === 'Low Competition'
                                  ? 'bg-emerald-500 animate-pulse'
                                  : item.competitionLevel === 'High Competition'
                                  ? 'bg-rose-500'
                                  : 'bg-slate-400'
                              }`} />
                              {item.competitionLevel === 'Low Competition' ? 'LOW CMP' : item.competitionLevel === 'High Competition' ? 'HIGH CMP' : 'MOD CMP'}
                            </span>
                          </td>

                          {/* Trend status column */}
                          <td className="px-6 py-5">
                            <div className="flex items-center gap-1">
                              <span className="text-xs font-mono font-bold text-slate-700 bg-slate-100 px-2.5 py-1.5 rounded-xl border border-slate-200/60 select-none inline-block">
                                {item.trendStatus}
                              </span>
                            </div>
                          </td>

                          {/* Actions: Copy & Delete with glowing modern interactive buttons */}
                          <td className="px-8 py-5 text-right">
                            <div className="flex items-center justify-end gap-1.5 opacity-40 group-hover:opacity-100 transition-opacity">
                              <button
                                onClick={() => copyToClipboard(`#${item.word}`)}
                                title="Copy tag"
                                className="w-8 h-8 rounded-xl bg-slate-50 border border-slate-200 hover:border-indigo-400 hover:text-indigo-650 flex items-center justify-center transition-all cursor-pointer hover:shadow-xs"
                              >
                                <span className="material-symbols-outlined text-[14px]">content_copy</span>
                              </button>
                              
                              <button
                                onClick={() => deleteKeyword(item.word)}
                                title="Delete register"
                                className="w-8 h-8 rounded-xl bg-slate-50 border border-slate-200 hover:border-red-300 hover:bg-red-50 hover:text-red-500 flex items-center justify-center transition-all cursor-pointer"
                              >
                                <span className="material-symbols-outlined text-[14px]">delete</span>
                              </button>
                            </div>
                          </td>
                        </motion.tr>
                      ))}
                    </AnimatePresence>
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
