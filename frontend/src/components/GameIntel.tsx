import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';

interface TelemetryEvent {
  id: string;
  eventName: string;
  timestamp: string;
  status: 'triggered' | 'completed' | 'queued';
  activePlayers: number;
  category: string;
}

interface LiveOpsAiPrediction {
  campaignName: string;
  engagementPotential: 'High' | 'Medium' | 'Standard';
  alignmentGrade: 'Excellent' | 'Good' | 'Standard';
  vibeAlignment: 'Optimal' | 'High' | 'Cozy';
  aiInsightsText: string;
  recommendedHooks: string[];
}

export default function GameIntel() {
  const [events, setEvents] = useState<TelemetryEvent[]>([
    { id: '1', eventName: 'Double XP Aesthetic Weekend Launch', timestamp: '10 mins ago', status: 'triggered', activePlayers: 12500, category: 'Milestone multiplier' },
    { id: '2', eventName: 'Summer Solstice In-Game Chest Drops', timestamp: '2 hours ago', status: 'completed', activePlayers: 18450, category: 'Loot crate drop' },
    { id: '3', eventName: 'Guild Battle Season 4 Tournament', timestamp: 'Queued for 08:30 UTC', status: 'queued', activePlayers: 0, category: 'Active PvP Tourney' },
  ]);

  const [newEventName, setNewEventName] = useState('');
  const [newEventCategory, setNewEventCategory] = useState('Engagement Booster');
  
  // Custom AI optimizer simulator state
  const [isSimulating, setIsSimulating] = useState(false);
  const [aiPrediction, setAiPrediction] = useState<LiveOpsAiPrediction | null>({
    campaignName: 'Double XP Aesthetic Weekend Launch',
    engagementPotential: 'High',
    alignmentGrade: 'Excellent',
    vibeAlignment: 'Optimal',
    aiInsightsText: 'This campaign holds exceptional alignment with Gen-Z dopamine loops. By pairing visual milestone indicators with a time-limited double multiplier, user average session times are predicted to increase, boosting D1/D7 engagement thresholds.',
    recommendedHooks: [
      'Trigger aesthetic custom widget update highlights on player home screens',
      'Deploy custom haptic cues upon double-points acquisition',
      'Provide interactive shareable story cards with streak status overlays'
    ]
  });

  // Seeds for quick entry to inspire creators
  const VIRAL_SEEDS = [
    { name: 'Retro Synth Avatar Quest', cat: 'Gamified Character Skin' },
    { name: 'Cosmic Chill Chillout Night', cat: 'Social Lounge Lounge Event' },
    { name: 'Sofi Cozy Desk Coffee Run', cat: 'Milestone Habit Marathon' }
  ];

  const triggerLiveOps = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEventName.trim()) return;

    const formatted: TelemetryEvent = {
      id: Math.random().toString(),
      eventName: newEventName.trim(),
      timestamp: 'Just now',
      status: 'triggered',
      activePlayers: Math.floor(Math.random() * 8000) + 2000,
      category: newEventCategory
    };

    setEvents([formatted, ...events]);
    setNewEventName('');
    setNewEventCategory('Engagement Booster');

    // Automatically trigger an AI prediction update for the newly added event
    runAIPredictionFor(formatted.eventName, formatted.category);
  };

  const handleInjectSeed = (seedName: string, seedCat: string) => {
    setNewEventName(seedName);
    setNewEventCategory(seedCat);
  };

  const runAIPredictionFor = (name: string, category: string) => {
    setIsSimulating(true);
    setAiPrediction(null);
    
    setTimeout(() => {
      const insights = [
        `Highly viral format! By implementing the "${name}" campaign in the "${category}" vertical, you unlock high-frequency referral hooks. This fits the aesthetic guidelines preferred by mobile creators.`,
        `Fascinating mechanical combination. Generating a custom milestone loop around the theme "${name}" is projected to increase standard viral acquisition rate. Early notification warning layers are advised for organic traction.`
      ];

      setAiPrediction({
        campaignName: name,
        engagementPotential: Math.random() > 0.5 ? 'High' : 'Medium',
        alignmentGrade: Math.random() > 0.5 ? 'Excellent' : 'Good',
        vibeAlignment: Math.random() > 0.5 ? 'Optimal' : 'High',
        aiInsightsText: insights[Math.floor(Math.random() * insights.length)],
        recommendedHooks: [
          `Embed instant visual snapshot sharing to increase standard K-Factor logs`,
          `Establish local push reminders localized to the gamer's timezone`,
          `Structure customizable card widgets for higher screen-time prioritization`
        ]
      });
      setIsSimulating(false);
    }, 1200);
  };

  const totalPlayersActive = useMemo(() => {
    return events.filter(e => e.status === 'triggered').reduce((sum, e) => sum + e.activePlayers, 0);
  }, [events]);

  return (
    <div className="space-y-8 animate-fade-up relative">
      {/* Absolute Decorative Air Blur Blobs for Young Indie Hacker aesthetics */}
      <div className="absolute top-0 right-1/4 w-80 h-80 bg-violet-500/10 rounded-full blur-3xl pointer-events-none animate-pulse"></div>
      <div className="absolute bottom-1/3 left-1/4 w-72 h-72 bg-pink-500/10 rounded-full blur-3xl pointer-events-none animate-pulse" style={{ animationDelay: '1.5s' }}></div>

      {/* Header Banner Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 bg-gradient-to-r from-primary/5 via-violet-500/5 to-fuchsia-500/5 p-6 md:p-8 rounded-[2rem] border border-white/60">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="w-10 h-10 rounded-xl bg-violet-100 flex items-center justify-center text-primary shadow-xs">
              <span className="material-symbols-outlined text-base font-bold">sports_esports</span>
            </span>
            <h2 className="font-headline text-lg sm:text-2xl font-black text-slate-800 tracking-tight">
              Aesthetic Player Engagement Suite
            </h2>
          </div>
          <p className="text-xs text-slate-500 font-semibold max-w-2xl leading-relaxed">
            Diagnose player active cycles, track active liveops campaigns, and run our **Gemini LiveOps Optimizer** to simulate next-gen user engagement multipliers prior to final build updates.
          </p>
        </div>

        {/* Highlight counter indicator */}
        <div className="p-4 bg-white/40 border border-white/80 rounded-2xl flex items-center gap-3">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping"></div>
          <div>
            <span className="text-[9px] font-mono font-bold text-slate-400 uppercase tracking-widest block">ACTIVE GAME TELEMETRY</span>
            <span className="text-sm font-black text-slate-800 leading-none">{totalPlayersActive.toLocaleString()} online</span>
          </div>
        </div>
      </div>

      {/* Main Multi-grid of KPIs & Analytics Funnel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 relative z-10">
        
        {/* Retention Benchmarks and Funnel (7 Columns) */}
        <div className="lg:col-span-7 space-y-6">
          <div className="glass-card p-6 md:p-8 rounded-[2rem] border-white/85 space-y-6 shadow-sm">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="font-headline font-bold text-slate-850 text-sm flex items-center gap-1.5">
                <span className="material-symbols-outlined text-primary text-sm font-bold">analytics</span>
                Core Cohort Engagement Indices
              </h3>
              <span className="px-2.5 py-0.5 rounded bg-indigo-50 text-indigo-650 border border-indigo-200/50 font-mono font-extrabold text-[8px] uppercase tracking-widest leading-none">
                30D rolling period
              </span>
            </div>

            {/* High-fidelity Glass retention markers cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 bg-white/40 hover:bg-white/70 border border-white/60 hover:shadow-xs transition-all duration-200 rounded-2xl flex flex-col justify-between">
                <div>
                  <span className="text-[9px] font-mono font-bold text-slate-400 uppercase tracking-wider block">Day-1 Engagement</span>
                  <p className="text-3xl font-black text-slate-800 tracking-tight mt-1">48.6%</p>
                </div>
                <div className="mt-4 flex items-center gap-1">
                  <span className="text-[9px] font-bold text-emerald-500 bg-emerald-50 border border-emerald-500/10 px-2 py-0.5 rounded-full inline-block">
                    +2.45% avg
                  </span>
                  <span className="text-[8px] font-mono text-slate-400">vs target</span>
                </div>
              </div>

              <div className="p-4 bg-white/40 hover:bg-white/70 border border-white/60 hover:shadow-xs transition-all duration-200 rounded-2xl flex flex-col justify-between">
                <div>
                  <span className="text-[9px] font-mono font-bold text-slate-400 uppercase tracking-wider block">Day-7 Engagement</span>
                  <p className="text-3xl font-black text-slate-800 tracking-tight mt-1">24.1%</p>
                </div>
                <div className="mt-4 flex items-center gap-1">
                  <span className="text-[9px] font-bold text-emerald-500 bg-emerald-50 border border-emerald-500/10 px-2 py-0.5 rounded-full inline-block">
                    +1.12% avg
                  </span>
                  <span className="text-[8px] font-mono text-slate-400">vs target</span>
                </div>
              </div>

              <div className="p-4 bg-white/40 hover:bg-white/70 border border-white/60 hover:shadow-xs transition-all duration-200 rounded-2xl flex flex-col justify-between">
                <div>
                  <span className="text-[9px] font-mono font-bold text-slate-400 uppercase tracking-wider block">Day-28 Engagement</span>
                  <p className="text-3xl font-black text-slate-800 tracking-tight mt-1">8.9%</p>
                </div>
                <div className="mt-4 flex items-center gap-1">
                  <span className="text-[9px] font-bold text-rose-500 bg-rose-50 border border-rose-500/10 px-2 py-0.5 rounded-full inline-block">
                    -0.45% avg
                  </span>
                  <span className="text-[8px] font-mono text-slate-400">vs target</span>
                </div>
              </div>
            </div>

            {/* Retention Funnel visualizer (stunning progress cards) */}
            <div className="space-y-4 pt-2">
              <h4 className="text-[10px] font-mono font-extrabold text-slate-400 uppercase tracking-widest block select-none">
                Organic Player Engagement Funnel
              </h4>
              
              <div className="space-y-3 font-semibold text-xs text-slate-650">
                <div className="p-3 bg-white/30 border border-white/40 rounded-xl space-y-1.5 hover:bg-white/50 transition-colors">
                  <div className="flex justify-between font-bold text-slate-700">
                    <span className="flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[13px] text-indigo-400">groups</span>
                      Active Acquisition Installs
                    </span>
                    <span className="font-mono text-emerald-600 bg-emerald-50 border border-emerald-200/50 text-[9px] font-bold px-1.5 py-0.2 rounded">100% Core</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div className="h-full bg-indigo-500 rounded-full transition-all duration-1000" style={{ width: '100%' }}></div>
                  </div>
                </div>

                <div className="p-3 bg-white/30 border border-white/40 rounded-xl space-y-1.5 hover:bg-white/50 transition-colors">
                  <div className="flex justify-between font-bold text-slate-700">
                    <span className="flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-[13px] text-violet-400">login</span>
                      Active Day-1 Login Engagement
                    </span>
                    <span className="font-mono text-slate-500 text-[10px]">48.6%</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div className="h-full bg-violet-500 rounded-full transition-all duration-1000" style={{ width: '48.6%' }}></div>
                  </div>
                </div>

                <div className="p-3 bg-white/30 border border-white/40 rounded-xl space-y-1.5 hover:bg-white/50 transition-colors">
                  <div className="flex justify-between font-bold text-slate-700">
                    <span className="flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-[13px] text-fuchsia-400">hourglass_empty</span>
                      Active Day-7 Session Engagement
                    </span>
                    <span className="font-mono text-slate-500 text-[10px]">24.1%</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div className="h-full bg-fuchsia-500 rounded-full transition-all duration-1000" style={{ width: '24.1%' }}></div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Preset Custom Event Creation Seeds Form (5 Columns inline style) */}
          <div className="glass-card p-6 rounded-[2rem] border-white/80 space-y-5 shadow-xs">
            <h3 className="font-headline font-bold text-slate-800 text-sm flex items-center gap-1.5 border-b border-slate-150 pb-3 select-none">
              <span className="material-symbols-outlined text-primary text-sm font-bold">rocket_launch</span>
              Draft In-Game LiveOps Campaign
            </h3>

            <form onSubmit={triggerLiveOps} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-mono font-extrabold text-slate-400 uppercase tracking-widest mb-1.5 select-none">
                    Campaign Blueprint Name
                  </label>
                  <input
                    type="text"
                    value={newEventName}
                    onChange={(e) => setNewEventName(e.target.value)}
                    className="w-full text-xs font-semibold glass-input rounded-xl px-4 py-3 border border-slate-205 bg-white/40 focus:bg-white/80 transition-all text-slate-700"
                    placeholder="e.g. Cyberpunk Avatars Drop"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono font-extrabold text-slate-400 uppercase tracking-widest mb-1.5 select-none">
                    Campaign Mechanic
                  </label>
                  <select
                    value={newEventCategory}
                    onChange={(e) => setNewEventCategory(e.target.value)}
                    className="w-full text-xs font-semibold glass-input rounded-xl px-3 py-3 border border-slate-205 bg-white focus:bg-white/95 transition-all text-slate-700"
                  >
                    <option value="Engagement Booster">Engagement Booster</option>
                    <option value="Progression Unlock">Progression Unlock</option>
                    <option value="Time-Limited Skin Drop">Time-Limited Skin Drop</option>
                    <option value="Multiplayer XP Season">Multiplayer XP Season</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[9px] font-mono text-slate-400 font-extrabold uppercase">Templates:</span>
                {VIRAL_SEEDS.map((seed, id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleInjectSeed(seed.name, seed.cat)}
                    className="text-[10px] py-1 px-2.5 rounded-full border border-slate-200 hover:border-primary/20 bg-white/40 hover:bg-primary/5 text-slate-600 hover:text-primary transition-all font-bold cursor-pointer"
                  >
                    🚀 {seed.name}
                  </button>
                ))}
              </div>

              <button
                type="submit"
                className="w-full py-3.5 bg-slate-900 border border-slate-800 hover:bg-slate-800 text-white text-xs font-extrabold rounded-xl transition-all shadow-md active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer hover:shadow-black/10 text-center"
              >
                <span className="material-symbols-outlined text-sm font-bold">rocket_launch</span>
                Deploy Campaign Telemetry & Predict
              </button>
            </form>
          </div>
        </div>

        {/* Gemini Prediction & Active Campaigns Dashboard (5 Columns) */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Gemini LiveOps Optimizer Strategy Output Card */}
          <AnimatePresence mode="wait">
            {isSimulating ? (
              <div className="glass-card p-6 rounded-[2rem] border-white/80 space-y-4 text-center py-10">
                <div className="relative w-12 h-12 mx-auto">
                  <div className="absolute inset-x-0 inset-y-0 rounded-full border-3 border-slate-150"></div>
                  <div className="absolute inset-x-0 top-0 h-12 rounded-full border-3 border-transparent border-t-primary animate-spin"></div>
                </div>
                <div className="space-y-1">
                  <p className="font-headline font-black text-slate-800 text-xs uppercase tracking-tight">Gemini Synthesis...</p>
                  <p className="text-[10px] text-slate-400 font-bold">Calculating gamified K-factor models</p>
                </div>
              </div>
            ) : aiPrediction ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.98, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.98, y: -10 }}
                className="p-6 rounded-[2rem] bg-slate-900 border border-slate-800 text-white relative overflow-hidden shadow-xl"
              >
                {/* Visual Neon Blur in dark card */}
                <div className="absolute right-0 top-0 translate-x-12 -translate-y-12 w-40 h-40 bg-violet-600/35 rounded-full filter blur-2xl pointer-events-none"></div>

                <div className="space-y-4 relative z-10">
                  <div className="flex justify-between items-center pr-2">
                    <span className="px-2.5 py-0.5 rounded bg-white/10 text-[9px] font-mono font-bold uppercase tracking-widest inline-block select-none">
                      Gemini LiveOps Optimizer
                    </span>
                    <button
                      onClick={() => setAiPrediction(null)}
                      className="text-white/40 hover:text-white cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-sm">close</span>
                    </button>
                  </div>

                  <div>
                    <span className="text-[8px] text-purple-300 font-mono font-bold uppercase tracking-widest select-none">TACTICAL PREDICTION FOR</span>
                    <h4 className="text-sm font-black text-slate-100 tracking-tight leading-snug">
                      "{aiPrediction.campaignName}"
                    </h4>
                  </div>

                   {/* Qualitative Engagement capsule */}
                   <div className="grid grid-cols-3 gap-2 py-1 pr-1">
                     <div className="p-3 bg-white/5 rounded-2xl border border-white/5 text-center">
                       <span className="block text-sm font-black text-violet-400 font-mono uppercase tracking-wide">{aiPrediction.engagementPotential}</span>
                       <span className="block text-[8px] font-mono text-slate-400 uppercase font-black mt-1">Engagement Potential</span>
                     </div>
 
                     <div className="p-3 bg-white/5 rounded-2xl border border-white/5 text-center">
                       <span className="block text-sm font-black text-indigo-400 font-mono uppercase tracking-wide">{aiPrediction.alignmentGrade}</span>
                       <span className="block text-[8px] font-mono text-slate-400 uppercase font-black mt-1">Alignment Grade</span>
                     </div>
 
                     <div className="p-3 bg-white/5 rounded-2xl border border-white/5 text-center">
                       <span className="block text-sm font-black text-emerald-400 font-mono uppercase tracking-wide">{aiPrediction.vibeAlignment}</span>
                       <span className="block text-[8px] font-mono text-slate-400 uppercase font-black mt-1">Vibe Alignment</span>
                     </div>
                   </div>

                  {/* AI Synthesis insights text */}
                  <p className="text-xs text-slate-350 leading-relaxed font-semibold">
                    {aiPrediction.aiInsightsText}
                  </p>

                  {/* Hooks to use checklists */}
                  <div className="space-y-2 pt-2 border-t border-white/10">
                    <span className="text-[8px] text-slate-450 font-mono font-extrabold uppercase tracking-widest block">Deployable Virality Hooks</span>
                    <div className="space-y-2">
                      {aiPrediction.recommendedHooks.map((h, i) => (
                        <div key={i} className="flex gap-2 items-start text-xs text-slate-300 font-semibold leading-relaxed">
                          <span className="text-indigo-400 font-extrabold font-mono flex-shrink-0 mt-0.5">•</span>
                          <span>{h}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>

          {/* Active Campaigns Telemetry Grid */}
          <div className="glass-card p-6 rounded-[2rem] border-white/80 space-y-4 shadow-sm">
            <h4 className="text-[10px] font-mono font-black text-slate-400 uppercase tracking-widest block select-none">
              Campaigns Telemetry Registry ({events.length})
            </h4>

            <div className="space-y-3 max-h-[360px] overflow-y-auto scrollbar-hide pr-1">
              <AnimatePresence initial={false}>
                {events.map((ev, idx) => (
                  <motion.div
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                    transition={{ duration: 0.2 }}
                    key={ev.id}
                    className="p-4 bg-white/40 hover:bg-white/75 border border-white/60 hover:border-slate-305 rounded-2xl flex items-start justify-between gap-3 shadow-xs group cursor-pointer"
                    onClick={() => runAIPredictionFor(ev.eventName, ev.category)}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 select-none">
                        <span className="w-1.5 h-1.5 rounded-full bg-primary"></span>
                        <span className="text-[9px] font-mono text-slate-400 bg-slate-100 border border-slate-200/50 px-1.5 py-0.2 rounded font-black leading-none uppercase">
                          {ev.category}
                        </span>
                      </div>
                      <h5 className="font-bold text-slate-800 text-xs truncate mt-1.5">{ev.eventName}</h5>
                      <p className="text-[9px] text-[#464554]/60 font-semibold mt-0.5">{ev.timestamp}</p>
                    </div>

                    <div className="text-right select-none flex flex-col items-end gap-1.5">
                      {ev.status === 'triggered' ? (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-500/15 text-emerald-600 text-[8px] font-bold inline-flex items-center gap-1 shadow-xs">
                          <span className="w-1 h-1 bg-emerald-500 rounded-full animate-pulse"></span>
                          LIVE: {ev.activePlayers.toLocaleString()} p
                        </span>
                      ) : ev.status === 'queued' ? (
                        <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-500/15 text-amber-500 text-[8px] font-bold font-mono">
                          QUEUED
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-slate-50 border border-slate-250 text-slate-400 text-[8px] font-bold">
                          FINISHED
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          runAIPredictionFor(ev.eventName, ev.category);
                        }}
                        className="text-[9px] font-mono text-primary font-bold opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-0.5 cursor-pointer hover:underline"
                      >
                        <span className="material-symbols-outlined text-[10px] font-bold">query_stats</span>
                        Optimize
                      </button>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
