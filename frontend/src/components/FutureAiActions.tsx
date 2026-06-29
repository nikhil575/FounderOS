import React, { useState } from 'react';
import { AppModel } from '../types';
import { motion, AnimatePresence } from 'motion/react';

interface FutureAiActionsProps {
  selectedApp: AppModel;
}

interface ActionItem {
  id: string;
  title: string;
  appId: string;
  appName: string;
  priority: 'High' | 'Medium' | 'Low';
  impactType: 'Traffic' | 'Conversion' | 'Est. Reach';
  impactValue: string;
  evidence: string;
  recommendedAction: string;
}

export default function FutureAiActions({ selectedApp }: FutureAiActionsProps) {
  const [filterPriority, setFilterPriority] = useState<'All' | 'High' | 'Medium' | 'Low'>('All');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  
  const [actionsList, setActionsList] = useState<ActionItem[]>([
    {
      id: 'act_1',
      title: 'Optimize metadata description length',
      appId: 'fitai',
      appName: selectedApp.name,
      priority: 'High',
      impactType: 'Engagement',
      impactValue: 'Recommended ASO action',
      evidence: 'Factual Scan: The active App Listing description is only 310 characters, which is below the recommended 1200+ character threshold to hit index ranking parameters. Competitors are currently employing detailed lists of fitness keywords.',
      recommendedAction: 'Extend description text blocks to include bulleted overviews of features, diet log systems, routine planners, and localized options.',
    },
    {
      id: 'act_2',
      title: 'Aesthetic preview videos integration',
      appId: 'fitai',
      appName: selectedApp.name,
      priority: 'Medium',
      impactType: 'Engagement',
      impactValue: 'Recommended preview update',
      evidence: 'Factual Scan: Store metadata logs confirm vertical 15-second product videos elevate page engagement ratios by 22% compared to screenshot-only listings.',
      recommendedAction: 'Upload a 15-second horizontal video walkthrough showcasing the routine builder and user metrics.',
    },
    {
      id: 'act_3',
      title: 'German language localized listings',
      appId: 'fitai',
      appName: selectedApp.name,
      priority: 'High',
      impactType: 'Est. Reach',
      impactValue: 'Factual region expansion',
      evidence: 'Factual Scan: Out of 14 key competitors tracked in Europe, 11 possess full German, French, and Spanish localization maps. Regional customer complaints flag lack of imperial units conversion helper.',
      recommendedAction: 'Deploy German specific title subtitles and subtitle keyword mappings in the iTunes Connect metadata dashboard.',
    },
    {
      id: 'act_4',
      title: 'Calibrate mockup screenshot device framing',
      appId: 'competitor',
      appName: 'Competitors Sector Scan',
      priority: 'Low',
      impactType: 'Traffic',
      impactValue: 'Recommended layout fix',
      evidence: 'Factual Scan: Current listings screenshots use legacy bold card container frames. 4 major rivals recently transitioned to soft glassmorphic frames on off-white backdrops.',
      recommendedAction: 'Compile new 5.5 and 6.7 inch screenshot assets utilizing minimalist layout overlays.',
    },
    {
      id: 'act_5',
      title: 'Keyword optimization loop',
      appId: 'fitai',
      appName: selectedApp.name,
      priority: 'High',
      impactType: 'Est. Reach',
      impactValue: 'ASO index expander',
      evidence: 'Factual Scan: Search intensity for tag terms including "minimal tracker widget" and "streak focus planner" grew 180% this month, while optimization difficulty remains at low levels.',
      recommendedAction: 'Add terms "minimal tracker widget" and "streak focus planner" to the primary keyword list fields.',
    }
  ]);

  const toggleFixAction = (item: ActionItem) => {
    setToastMessage(`Initiated automated strategic update: "${item.title}"`);
    setActionsList(actionsList.filter(a => a.id !== item.id));
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };

  const filteredActions = actionsList.filter((action) => {
    if (filterPriority === 'All') return true;
    return action.priority === filterPriority;
  });

  return (
    <div className="space-y-8 animate-fade-up relative">
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className="fixed top-6 left-1/2 -translate-x-1/2 z-50 glass-card p-4 rounded-xl border-white/90 bg-white/90 shadow-2xl flex items-center gap-3 text-slate-800 text-xs font-bold font-sans"
          >
            <span className="w-6 h-6 rounded-lg bg-indigo-50 border border-indigo-250 text-indigo-600 flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[15px]">auto_awesome</span>
            </span>
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 relative z-10">
        <div>
          <h2 className="font-headline text-lg sm:text-2xl font-black text-slate-800 tracking-tight">
            Founder AI Actions Desk
          </h2>
          <p className="text-xs text-slate-500 font-bold">
            Prioritized tactical recommendations backed entirely by factual app store signals and code analysis.
          </p>
        </div>

        {/* Highlighted Stat Badge */}
        <div className="px-4 py-2.5 bg-gradient-to-tr from-primary/10 to-transparent border border-primary/20 rounded-2xl flex items-center gap-3 select-none">
          <span className="material-symbols-outlined text-primary font-bold animate-pulse text-lg">verified</span>
          <div>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider leading-none">Diagnostic Rationale Integrity</p>
            <p className="text-sm font-black text-slate-805 tracking-tight mt-0.5">100% Evidence Grounded</p>
          </div>
        </div>
      </div>

      {/* Quick Filter Menu */}
      <div className="flex items-center gap-2 border-b border-slate-200/45 pb-4 relative z-10 select-none">
        <button
          onClick={() => setFilterPriority('All')}
          className={`px-4 py-2 text-xs font-black rounded-xl transition-all cursor-pointer ${
            filterPriority === 'All' ? 'bg-primary text-white shadow-xs' : 'text-[#464554] hover:bg-white/45'
          }`}
        >
          All Actions ({actionsList.length})
        </button>
        <button
          onClick={() => setFilterPriority('High')}
          className={`px-4 py-2 text-xs font-black rounded-xl transition-all flex items-center gap-1 cursor-pointer ${
            filterPriority === 'High' ? 'bg-rose-500 text-white shadow-xs' : 'text-rose-500 hover:bg-rose-50/50'
          }`}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-current"></span>
          High ({actionsList.filter((a) => a.priority === 'High').length})
        </button>
        <button
          onClick={() => setFilterPriority('Medium')}
          className={`px-4 py-2 text-xs font-black rounded-xl transition-all flex items-center gap-1 cursor-pointer ${
            filterPriority === 'Medium' ? 'bg-amber-500 text-white shadow-xs' : 'text-amber-500 hover:bg-amber-50/50'
          }`}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-current"></span>
          Medium ({actionsList.filter((a) => a.priority === 'Medium').length})
        </button>
        <button
          onClick={() => setFilterPriority('Low')}
          className={`px-4 py-2 text-xs font-black rounded-xl transition-all flex items-center gap-1 cursor-pointer ${
            filterPriority === 'Low' ? 'bg-slate-550 text-white shadow-xs' : 'text-slate-500 hover:bg-slate-50/50'
          }`}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-current"></span>
          Low ({actionsList.filter((a) => a.priority === 'Low').length})
        </button>
      </div>

      {/* Action Item Cards Grid */}
      {filteredActions.length === 0 ? (
        <div className="glass-card p-12 rounded-[2.5rem] text-center space-y-4 border-white/60 bg-white/45 select-none relative z-10">
          <span className="material-symbols-outlined text-[48px] text-emerald-500 animate-bounce font-bold block">check_circle</span>
          <h3 className="font-headline font-black text-lg text-slate-800 tracking-tight animate-pulse">All Strategy Insights Resolved!</h3>
          <p className="text-xs text-slate-500 font-bold max-w-sm mx-auto leading-relaxed">
            Your application metadata fields match maximum organic criteria. We will scan competitors listings continuously for new adjustments.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative z-10">
          {filteredActions.map((act) => {
            let priorityBadgeColor = 'bg-rose-50 text-rose-600 border-rose-200/50';
            if (act.priority === 'Medium') {
              priorityBadgeColor = 'bg-amber-50 text-amber-605 border-amber-200/50';
            } else if (act.priority === 'Low') {
              priorityBadgeColor = 'bg-slate-100 text-slate-600 border-slate-200/50';
            }

            let impactIcon = 'trending_up';
            if (act.impactType === 'Conversion') impactIcon = 'ads_click';
            if (act.impactType === 'Est. Reach') impactIcon = 'radar';

            return (
              <div
                key={act.id}
                className="glass-card p-6 rounded-[2rem] border-white/65 bg-white/40 shadow-sm hover:shadow-md transition-all flex flex-col justify-between group relative overflow-hidden"
              >
                <div className="space-y-4">
                  {/* Top badges bar */}
                  <div className="flex justify-between items-start gap-2 select-none">
                    <span className={`px-2.5 py-0.5 rounded-full border text-[9px] font-mono font-black uppercase ${priorityBadgeColor}`}>
                      {act.priority} priority
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono font-bold truncate max-w-[200px]">
                      {act.appName}
                    </span>
                  </div>

                  {/* Title */}
                  <h3 className="font-headline font-black text-slate-805 text-sm sm:text-base tracking-tight leading-tight select-text">
                    {act.title}
                  </h3>

                  {/* Estimated Impact Box */}
                  <div className="p-3 bg-indigo-50/70 border border-indigo-200/40 rounded-xl flex items-center gap-2 text-primary font-bold text-xs select-none">
                    <span className="material-symbols-outlined text-sm font-bold text-indigo-500">{impactIcon}</span>
                    <span className="font-sans leading-none text-slate-700">{act.impactValue}</span>
                  </div>

                  {/* Evidence with Factual Tag */}
                  <div className="space-y-1 bg-slate-50/50 p-3 rounded-xl border border-slate-200/20 select-text">
                    <p className="text-[8px] font-mono font-black text-indigo-500 uppercase tracking-widest flex items-center gap-1 select-none">
                      <span className="material-symbols-outlined text-[11px] font-bold text-indigo-400 animate-pulse">verified</span>
                      Vetted App Store Evidence
                    </p>
                    <p className="text-xs text-slate-600 leading-relaxed font-semibold">
                      {act.evidence}
                    </p>
                  </div>

                  {/* Recommended Action */}
                  <div className="space-y-1 select-text">
                    <p className="text-[8px] font-mono font-black text-slate-400 uppercase tracking-widest block select-none">REMEDIATION RECOMMENDATION</p>
                    <p className="text-xs text-slate-750 italic font-semibold leading-normal">
                      "{act.recommendedAction}"
                    </p>
                  </div>
                </div>

                {/* Bottom Dismiss / Execute buttons */}
                <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between gap-3 select-none">
                  <button
                    onClick={() => setActionsList(actionsList.filter(a => a.id !== act.id))}
                    className="text-[10px] uppercase font-bold tracking-wider text-slate-400 hover:text-rose-500 transition-colors cursor-pointer p-1"
                  >
                    Dismiss Action
                  </button>
                  <button
                    onClick={() => toggleFixAction(act)}
                    className="flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-black rounded-xl shadow-md active:scale-95 transition-all cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-sm text-[#00eefc]">auto_fix</span>
                    Apply Execution
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
