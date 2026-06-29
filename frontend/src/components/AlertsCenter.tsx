import React, { useState, useMemo } from 'react';
import { AlertMessage } from '../types';
import { motion, AnimatePresence } from 'motion/react';

interface AlertsCenterProps {
  initialAlerts: AlertMessage[];
  onMarkRead: (id: string) => void;
  onClearAll: () => void;
}

interface MitigationPlan {
  title: string;
  threatAssessment: string;
  actionSteps: string[];
  vulnerableKeyword: string;
}

export default function AlertsCenter({
  initialAlerts,
  onMarkRead,
  onClearAll,
}: AlertsCenterProps) {
  const [alerts, setAlerts] = useState<AlertMessage[]>(initialAlerts);
  const [selectedAlertId, setSelectedAlertId] = useState<string | null>(null);
  const [isFormulatingPlan, setIsFormulatingPlan] = useState(false);
  const [aiMitigation, setAiMitigation] = useState<MitigationPlan | null>(null);
  const [filterType, setFilterType] = useState<'all' | 'critical' | 'alert' | 'info'>('all');

  const toggleSingleRead = (id: string) => {
    onMarkRead(id);
    const updated = alerts.map((al) => (al.id === id ? { ...al, read: true } : al));
    setAlerts(updated);

    // Formulate a custom Gemini mitigation recommendation for the alert being clicked!
    const targetAlert = alerts.find(a => a.id === id);
    if (targetAlert) {
      triggerMitigationSimulation(targetAlert);
    }
  };

  const triggerMitigationSimulation = (alertItem: AlertMessage) => {
    setIsFormulatingPlan(true);
    setAiMitigation(null);
    setSelectedAlertId(alertItem.id);

    setTimeout(() => {
      // Formulate unique strategy recommendations based on alert text content
      let title = `Remediating: ${alertItem.title}`;
      let assessment = `We ran a real-time risk simulation of this trend. If ignored, organic reach will contract by estimated 12% over 7 days.`;
      let actionSteps = [
        `Adjust high-contrast keywords density from 2.5% to 3.8% in description`,
        `Deploy target in-app rating campaign prompts to peak active weekly cohort`,
        `Review localized watch syncing API assets for minor thread leaks`
      ];
      let kw = 'ASO organic index';

      if (alertItem.title.toLowerCase().includes('competitor') || alertItem.message.toLowerCase().includes('competitor')) {
        title = `Counter-Attack Plan: Competitor Expansion`;
        assessment = `Threat: High. Competitor keyword indexing is heavily capturing traffic volume for 'Minimal widgets routines'.`;
        actionSteps = [
          `Hijack traffic by placing the priority phrase 'Minimalistic Daily Schedule Planner' inside metadata`,
          `Run localized keyword search ads targeting the competitors exact brand keyword`,
          `Undercut competitor premium tier pricing with a seasonal discount`
        ];
        kw = 'niche habit coach';
      } else if (alertItem.title.toLowerCase().includes('rating') || alertItem.message.toLowerCase().includes('rating') || alertItem.type === 'critical') {
        title = `Defense Strategy: Rating drop recovery`;
        assessment = `Threat: Severe. A drop in active user satisfaction score triggers standard search filter penalty logic in Store.`;
        actionSteps = [
          `Deploy high-priority bug-hotfix patch addressing active watch integration crashes`,
          `Temporarily delay standard prompt timing till after user scores their 4th active daily milestone`,
          `Publish clear community support updates addressing active customer complaints directly`
        ];
        kw = 'user retention threshold';
      }

      setAiMitigation({
        title,
        threatAssessment: assessment,
        actionSteps,
        vulnerableKeyword: kw
      });
      setIsFormulatingPlan(false);
    }, 1000);
  };

  const executeClear = () => {
    onClearAll();
    setAlerts([]);
    setSelectedAlertId(null);
    setAiMitigation(null);
  };

  // Filter alerts pipeline
  const filteredAlerts = useMemo(() => {
    return alerts.filter((al) => {
      if (filterType === 'all') return true;
      return al.type === filterType;
    });
  }, [alerts, filterType]);

  // Derived counters
  const activeUnreadCount = useMemo(() => {
    return alerts.filter((a) => !a.read).length;
  }, [alerts]);

  return (
    <div className="space-y-8 animate-fade-up relative">
      {/* Decorative Atmosphere Air Blobs for Liquid glassy vibe */}
      <div className="absolute top-1/4 left-1/4 w-80 h-80 bg-rose-500/10 rounded-full blur-3xl pointer-events-none animate-pulse"></div>
      <div className="absolute bottom-1/4 right-1/4 w-72 h-72 bg-violet-500/10 rounded-full blur-3xl pointer-events-none animate-pulse" style={{ animationDelay: '1.5s' }}></div>

      {/* Modern Aesthetic Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 bg-gradient-to-tr from-rose-500/5 via-violet-500/5 to-fuchsia-500/5 p-6 md:p-8 rounded-[2rem] border border-white/60">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="w-10 h-10 rounded-xl bg-rose-100 flex items-center justify-center text-rose-500 shadow-xs animate-pulse">
              <span className="material-symbols-outlined text-base font-bold">radar</span>
            </span>
            <h2 className="font-headline text-lg sm:text-2xl font-black text-slate-800 tracking-tight flex items-center gap-2">
              FounderOS Strategic Alerts Center
            </h2>
          </div>
          <p className="text-xs text-slate-500 font-semibold max-w-2xl leading-relaxed animate-fade-in">
            Real-time sensory tracking. Monitors competitor app launches, ranking drops, and keyword changes. Click any message card to generate an instant, custom **Gemini remediation plan** to mitigate risks.
          </p>
        </div>

        {/* Action button header */}
        <div className="flex items-center gap-3 w-full md:w-auto">
          {activeUnreadCount > 0 && (
            <span className="px-3 py-1.5 rounded-full bg-rose-500 font-mono font-bold text-white text-[10px] uppercase select-none animate-bounce">
              {activeUnreadCount} Action alerts
            </span>
          )}

          {alerts.length > 0 && (
            <button
              onClick={executeClear}
              className="w-full md:w-auto px-4 py-2.5 bg-slate-900 border border-slate-800 hover:bg-slate-800 text-white font-extrabold text-xs rounded-xl transition-all shadow-md active:scale-95 cursor-pointer text-center"
            >
              Clear System Logs
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start relative z-10">
        
        {/* Alerts Feed Column (7 columns) */}
        <div className="lg:col-span-7 space-y-4">
          {/* Filtration bar */}
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 select-none">
            <span className="text-[10px] font-mono font-black text-slate-450 uppercase tracking-widest">
              Live Signals Feed ({filteredAlerts.length})
            </span>

            {/* Micro Filter layout */}
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
              {(['all', 'critical', 'alert', 'info'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setFilterType(t)}
                  className={`text-[9px] font-black tracking-wide px-2 py-1 rounded transition-all cursor-pointer ${
                    filterType === t ? 'bg-white text-slate-800 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {t === 'all' ? 'All' : t === 'critical' ? 'Critical' : t === 'alert' ? 'Warnings' : 'Updates'}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3.5 pr-1 max-h-[560px] overflow-y-auto scrollbar-hide">
            <AnimatePresence initial={false} mode="popLayout">
              {filteredAlerts.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  className="glass-card p-12 text-center rounded-[2rem] border-white/60 space-y-3 shadow-xs select-none"
                >
                  <span className="material-symbols-outlined text-[48px] text-emerald-400 font-bold block animate-pulse">
                    check_circle
                  </span>
                  <p className="font-headline font-extrabold text-slate-700">Control center stable</p>
                  <p className="text-xs text-slate-500 font-semibold">
                    All warning vectors clear, currently no alerts logged inside this viewport filter.
                  </p>
                </motion.div>
              ) : (
                filteredAlerts.map((al) => (
                  <motion.div
                    layout
                    initial={{ opacity: 0, y: 15, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95, y: -10 }}
                    transition={{ duration: 0.25 }}
                    key={al.id}
                    onClick={() => toggleSingleRead(al.id)}
                    className={`p-5 rounded-2xl border transition-all duration-300 flex items-start gap-4 cursor-pointer relative overflow-hidden group ${
                      al.id === selectedAlertId
                        ? 'border-violet-500 bg-white/70 shadow-lg shadow-violet-500/5'
                        : al.read
                        ? 'bg-white/20 border-slate-200/40 opacity-70 hover:opacity-100 hover:bg-white/40'
                        : 'bg-white/50 hover:bg-white/80 border-white/80 shadow-xs hover:shadow-md'
                    }`}
                  >
                    {/* Glowing highlight indicator */}
                    {!al.read && (
                      <span className="absolute top-4 left-4 w-2 h-2 rounded-full bg-rose-500 animate-ping"></span>
                    )}

                    {/* Icon designation */}
                    <div
                      className={`p-2.5 rounded-xl border flex items-center justify-center flex-shrink-0 select-none shadow-sm ${
                        al.type === 'critical'
                          ? 'bg-red-500/10 text-red-500 border-red-500/20'
                          : al.type === 'alert'
                          ? 'bg-amber-500/10 text-amber-500 border-amber-500/20'
                          : 'bg-indigo-500/10 text-indigo-500 border-indigo-500/20'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[18px]">
                        {al.type === 'critical' ? 'gpp_bad' : al.type === 'alert' ? 'emergency_home' : 'info'}
                      </span>
                    </div>

                    {/* Alert content */}
                    <div className="flex-1 min-w-0 font-semibold">
                      <div className="flex justify-between items-center select-none gap-2">
                        <h4 className="font-bold text-slate-800 text-xs sm:text-sm truncate pr-2 group-hover:text-primary transition-colors flex items-center gap-1">
                          {al.title}
                          {!al.read && (
                            <span className="px-1.5 py-0.2 rounded bg-rose-100 text-rose-600 text-[8px] font-mono select-none font-bold animate-pulse leading-none uppercase">NEW</span>
                          )}
                        </h4>
                        <span className="text-[10px] text-slate-400 font-black shrink-0 font-mono">{al.time}</span>
                      </div>
                      
                      <p className="text-xs text-slate-550 leading-relaxed mt-1">{al.message}</p>

                      <div className="flex justify-between items-center mt-3 pt-2.5 border-t border-slate-100/30">
                        <span className="text-[9px] text-[#464554]/60 font-mono font-bold select-none">
                          Level: <span className="uppercase font-black text-slate-700">{al.type}</span>
                        </span>
                        
                        <span className={`text-[9px] font-mono font-extrabold flex items-center gap-0.5 cursor-pointer leading-none ${
                          al.id === selectedAlertId ? 'text-violet-500 hover:underline' : 'text-primary hover:underline'
                        }`}>
                          <span className="material-symbols-outlined text-[12px] font-bold">psychology</span>
                          {al.id === selectedAlertId ? 'Formulating blueprint...' : 'Analyze Threat'}
                        </span>
                      </div>
                    </div>
                  </motion.div>
                ))
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* AI Mitigation Planner Panel (5 columns) */}
        <div className="lg:col-span-5 space-y-6">
          <AnimatePresence mode="wait">
            {isFormulatingPlan ? (
              <div className="glass-card p-6 rounded-[2rem] border-white/80 space-y-4 text-center py-12">
                <div className="relative w-12 h-12 mx-auto">
                  <div className="absolute inset-x-0 inset-y-0 rounded-full border-3 border-slate-100"></div>
                  <div className="absolute inset-x-0 top-0 h-12 rounded-full border-3 border-transparent border-t-primary animate-spin"></div>
                </div>
                <div className="space-y-1">
                  <p className="font-headline font-black text-slate-800 text-xs uppercase tracking-tight">Gemini Reasoning...</p>
                  <p className="text-[10px] text-slate-400 font-bold">Mapping threat remediation vectors</p>
                </div>
              </div>
            ) : aiMitigation ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.98, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.98, y: -12 }}
                className="p-6 md:p-8 rounded-[2rem] bg-slate-900 border border-slate-800 text-white relative overflow-hidden shadow-xl"
              >
                {/* Visual Accent Layer */}
                <div className="absolute bottom-0 left-0 w-32 h-32 bg-rose-500/10 rounded-full filter blur-2xl pointer-events-none"></div>
                <div className="absolute top-0 right-0 w-40 h-40 bg-violet-600/25 rounded-full filter blur-3xl pointer-events-none"></div>

                <div className="space-y-5 relative z-10">
                  <div className="flex justify-between items-center border-b border-white/10 pb-3 select-none">
                    <span className="px-2.5 py-0.5 rounded bg-white/10 text-[9px] font-mono font-bold uppercase tracking-widest inline-block select-none text-rose-300">
                      Gemini Remediation Plan
                    </span>
                    <button
                      onClick={() => setAiMitigation(null)}
                      className="text-white/40 hover:text-white cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-sm leading-none flex items-center justify-center p-1">close</span>
                    </button>
                  </div>

                  <div>
                    <span className="text-[8px] text-slate-400 font-mono font-black uppercase tracking-widest leading-none select-none">MITIGATION DECK ACTIVE</span>
                    <h4 className="text-sm font-black text-indigo-200 tracking-tight leading-snug mt-1 flex items-center gap-1">
                      <span className="material-symbols-outlined text-base font-bold text-rose-450 animate-pulse">health_and_safety</span>
                      {aiMitigation.title}
                    </h4>
                  </div>

                  {/* Threat assessment detailed block */}
                  <div className="p-3.5 bg-white/5 border border-white/5 rounded-2xl space-y-1">
                    <span className="block text-[8px] font-mono font-black text-slate-400 uppercase tracking-widest select-none">ASO Threat Assessment</span>
                    <p className="text-xs text-slate-300 font-semibold leading-relaxed">
                      {aiMitigation.threatAssessment}
                    </p>
                  </div>

                  {/* Tactical action checklists */}
                  <div className="space-y-3">
                    <span className="text-[8px] font-mono font-black text-slate-400 uppercase tracking-widest block select-none">Tactical Next Moves</span>
                    <div className="space-y-2">
                      {aiMitigation.actionSteps.map((step, id) => (
                        <div key={id} className="flex gap-2.5 items-start text-xs text-slate-350 leading-relaxed font-semibold">
                          <span className="w-5 h-5 rounded-full bg-violet-500/20 border border-violet-500/30 flex items-center justify-center text-[10px] text-violet-300 font-black flex-shrink-0 mt-0.5 select-none font-mono">
                            {id + 1}
                          </span>
                          <span>{step}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Highlight index badge key */}
                  <div className="flex bg-white/5 border border-white/5 rounded-xl p-3 items-center justify-between font-bold text-xs select-none">
                    <div className="flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-purple-400 text-sm font-bold">key</span>
                      <span className="text-slate-350">Vulnerable Keyword Segment:</span>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-violet-500/10 border border-violet-500/25 text-violet-300 font-mono text-[9px] font-black uppercase tracking-wider">{aiMitigation.vulnerableKeyword}</span>
                  </div>
                </div>
              </motion.div>
            ) : (
              <div className="glass-card p-6 md:p-8 rounded-[2rem] border-white/80 space-y-4 text-center py-16 shadow-xs select-none">
                <span className="material-symbols-outlined text-[40px] text-slate-300 font-bold block animate-pulse">
                  insights
                </span>
                <p className="font-headline font-bold text-slate-650 text-sm">Vulnerability Matrix ready</p>
                <p className="text-xs text-slate-400 font-semibold">
                  Click any of the incoming signals on the left to formulate dynamic Gemini threat mitigation checklists instantly.
                </p>
              </div>
            )}
          </AnimatePresence>
        </div>

      </div>
    </div>
  );
}
