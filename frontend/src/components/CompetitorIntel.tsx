import React, { useState, useMemo, useEffect } from 'react';
import { CompetitorItem } from '../types';
import PremiumAppIcon from './PremiumAppIcon';
import { motion, AnimatePresence } from 'motion/react';
import * as api from '../services/api';

interface CompetitorIntelProps {
  appId: string;
  initialCompetitors: CompetitorItem[];
  isLoading?: boolean;
  loadError?: string | null;
}

export default function CompetitorIntel({ appId, initialCompetitors, isLoading, loadError }: CompetitorIntelProps) {
  const [competitors, setCompetitors] = useState<CompetitorItem[]>(initialCompetitors);

  // initialCompetitors is fetched asynchronously by the parent - sync it in
  // whenever it changes (e.g. the selected app changes) rather than only on mount.
  useEffect(() => {
    setCompetitors(initialCompetitors);
  }, [initialCompetitors]);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [rating, setRating] = useState(4.6);
  const [reviewsCount, setReviewsCount] = useState('15K');
  const [version, setVersion] = useState('v1.0.0');
  const [lastUpdated, setLastUpdated] = useState('Recently');
  const [releaseNotes, setReleaseNotes] = useState('Minor bug fixes.');
  const [descriptionChanges, setDescriptionChanges] = useState('No major description changes.');
  const [screenshotUpdates, setScreenshotUpdates] = useState('No screenshot modifications.');
  const [estReach, setEstReach] = useState('100K+');

  // Interactive strategy simulator states
  const [isSimulating, setIsSimulating] = useState(false);
  const [selectedCompetitorId, setSelectedCompetitorId] = useState<string | null>(null);
  const [simulatedPlaybook, setSimulatedPlaybook] = useState<{
    targetRival: string;
    actionablePlaybook: string[];
    evidenceList: string[];
  } | null>(null);

  // Suggested Rivals preset chips
  const SUGGESTED_RIVALS = [
    {
      name: 'FitFlow Planner',
      category: 'Daily Routine Coach',
      rating: 4.7,
      reviewsCount: '23K',
      version: 'v4.1.2',
      lastUpdated: '4 days ago',
      releaseNotes: 'Optimized hydration alarm settings & synced calendar widget state.',
      descriptionChanges: 'Revised organic taglines centering daily meditation loops.',
      screenshotUpdates: 'Added high-contrast white devices mockframes with soft shadow depth markers.',
      latestSnapshotDate: 'June 21, 2026',
      estReach: '1M+',
      iconBg: 'bg-indigo-500/15',
      iconSymbol: 'spa'
    },
    {
      name: 'HabitZen Niche',
      category: 'Minimal Habit Block',
      rating: 4.8,
      reviewsCount: '8K',
      version: 'v2.0.1',
      lastUpdated: '12 days ago',
      releaseNotes: 'Fixed offline database writing block & revised onboarding views.',
      descriptionChanges: 'Included minimalist task lists keyword triggers.',
      screenshotUpdates: 'Introduced ambient lavender colored backgrounds inside Store listings.',
      latestSnapshotDate: 'June 20, 2026',
      estReach: '100K+',
      iconBg: 'bg-rose-500/15',
      iconSymbol: 'self_improvement'
    }
  ];

  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const showActionSuccess = (message: string) => {
    setActionSuccess(message);
    setTimeout(() => setActionSuccess(null), 3000);
  };

  const registerCompetitor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setActionError(null);

    try {
      const created = await api.createCompetitor({
        app_id: appId,
        competitor_name: name.trim(),
        primary_category_ios: category || undefined
      });

      const formatted: CompetitorItem = {
        id: created.id,
        name: name.trim(),
        category: category || 'General Utilities',
        rating: Number(rating),
        reviewsCount: reviewsCount || '1.1K',
        version: version || 'v1.0.2',
        lastUpdated: lastUpdated || '5 days ago',
        releaseNotes: releaseNotes || 'Added minor usability fixes & routine layouts.',
        descriptionChanges: descriptionChanges || 'Metadata optimized for store index constraints.',
        screenshotUpdates: screenshotUpdates || 'Updated mockup graphics layout frames.',
        latestSnapshotDate: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        estReach,
        iconBg: 'bg-indigo-100/40',
        iconSymbol: 'group_work'
      };

      setCompetitors([formatted, ...competitors]);
      showActionSuccess(`${formatted.name} is now being tracked.`);
      setName('');
      setCategory('');
      setRating(4.5);
      setReviewsCount('10K');
      setVersion('v1.0.0');
      setLastUpdated('Recently');
      setReleaseNotes('Minor bug fixes.');
      setDescriptionChanges('No major description changes.');
      setScreenshotUpdates('No screenshot modifications.');
      setEstReach('100K+');
    } catch (err) {
      setActionError(api.getFriendlyErrorMessage(err));
    }
  };

  const handleAddSuggested = async (rival: typeof SUGGESTED_RIVALS[0]) => {
    if (competitors.some((item) => item.name.toLowerCase() === rival.name.toLowerCase())) return;
    setActionError(null);

    try {
      const created = await api.createCompetitor({
        app_id: appId,
        competitor_name: rival.name,
        primary_category_ios: rival.category
      });

      const item: CompetitorItem = {
        id: created.id,
        name: rival.name,
        category: rival.category,
        rating: rival.rating,
        reviewsCount: rival.reviewsCount,
        version: rival.version,
        lastUpdated: rival.lastUpdated,
        releaseNotes: rival.releaseNotes,
        descriptionChanges: rival.descriptionChanges,
        screenshotUpdates: rival.screenshotUpdates,
        latestSnapshotDate: rival.latestSnapshotDate,
        estReach: rival.estReach,
        iconBg: rival.iconBg,
        iconSymbol: rival.iconSymbol
      };
      setCompetitors([item, ...competitors]);
      showActionSuccess(`${item.name} is now being tracked.`);
    } catch (err) {
      setActionError(api.getFriendlyErrorMessage(err));
    }
  };

  const deleteCompetitor = async (id: string) => {
    setActionError(null);
    try {
      const removed = competitors.find((c) => c.id === id);
      await api.deleteCompetitor(id);
      setCompetitors(competitors.filter((c) => c.id !== id));
      if (selectedCompetitorId === id) {
        setSelectedCompetitorId(null);
        setSimulatedPlaybook(null);
      }
      showActionSuccess(removed ? `${removed.name} removed.` : 'Competitor removed.');
    } catch (err) {
      setActionError(api.getFriendlyErrorMessage(err));
    }
  };

  const runCompetitiveAttackSim = async (rival: CompetitorItem) => {
    setIsSimulating(true);
    setSelectedCompetitorId(rival.id);
    setActionError(null);

    try {
      const snapshot = await api.snapshotCompetitor(rival.id);

      setSimulatedPlaybook({
        targetRival: rival.name,
        actionablePlaybook: [],
        evidenceList: [
          snapshot.message,
          snapshot.fetched_at ? `Snapshot fetched at ${new Date(snapshot.fetched_at).toLocaleString()}` : 'Snapshot recorded.'
        ]
      });
    } catch (err) {
      setActionError(api.getFriendlyErrorMessage(err));
    } finally {
      setIsSimulating(false);
    }
  };

  const averageRating = useMemo(() => {
    if (competitors.length === 0) return 0;
    const sum = competitors.reduce((acc, c) => acc + c.rating, 0);
    return Number((sum / competitors.length).toFixed(1));
  }, [competitors]);

  return (
    <div className="space-y-8 animate-fade-up relative">
      <div className="absolute top-1/4 left-1/3 w-72 h-72 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none animate-pulse"></div>
      <div className="absolute bottom-1/3 right-1/4 w-80 h-80 bg-pink-500/10 rounded-full blur-3xl pointer-events-none animate-pulse" style={{ animationDelay: '2s' }}></div>

      {/* Aesthetic Header */}
      <div className="relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center gap-6 bg-gradient-to-tr from-primary/5 via-violet-500/5 to-fuchsia-500/5 p-6 md:p-8 rounded-[2rem] border border-white/60">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="w-10 h-10 rounded-xl bg-violet-100 flex items-center justify-center text-primary shadow-xs">
              <span className="material-symbols-outlined text-base font-bold">radar</span>
            </span>
            <h2 className="font-headline text-lg sm:text-2xl font-black text-slate-800 tracking-tight">
              Competitor Intelligence Dashboard
            </h2>
          </div>
          <p className="text-xs text-slate-500 font-semibold max-w-2xl leading-relaxed">
            Monitor verified App rankings, version release cycles, description modifications, and screenshot layout transitions. Leverage evidence-driven, explainable strategies based on public app store signals.
          </p>
        </div>
      </div>

      {/* Key Performance Indicators */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 relative z-10">
        <div className="glass-card p-5 rounded-2xl border-white/80 flex flex-col justify-between">
          <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider block mb-2 select-none">Rivals Tracked</span>
          <div>
            <span className="text-2xl font-black text-slate-800 leading-none">{competitors.length}</span>
            <span className="text-xs text-slate-400 font-semibold ml-1.5">targets actively tracked</span>
          </div>
          <p className="text-[9px] text-slate-400 font-bold mt-2 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
            Verified benchmarks synced
          </p>
        </div>

        <div className="glass-card p-5 rounded-2xl border-white/80 flex flex-col justify-between">
          <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider block mb-2 select-none">Average Competitor Rating</span>
          <div>
            <span className="text-2xl font-black text-slate-800 leading-none">{averageRating ? `${averageRating} ★` : 'N/A'}</span>
          </div>
          <p className="text-[9px] text-slate-400 font-bold mt-2 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-violet-400"></span>
            Target rating ceiling metric
          </p>
        </div>

        <div className="glass-card p-5 rounded-2xl border-white/80 flex flex-col justify-between">
          <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider block mb-2 select-none">ASO Counter Strategy</span>
          <div>
            <span className="text-xl font-black text-slate-800 leading-none uppercase tracking-tight">Active Radar Mode</span>
          </div>
          <p className="text-[9px] text-slate-400 font-bold mt-2 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-pink-400"></span>
            Tactical playbooks ready
          </p>
        </div>
      </div>

      {/* AI Strategy Playbook / Evidence Section */}
      <AnimatePresence>
        {simulatedPlaybook && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -10 }}
            transition={{ duration: 0.3 }}
            className="p-6 rounded-[2rem] bg-slate-900 border border-slate-800 text-white relative overflow-hidden group shadow-xl"
          >
            <div className="absolute right-0 top-0 translate-x-12 -translate-y-12 w-48 h-48 bg-primary/20 rounded-full filter blur-3xl pointer-events-none group-hover:scale-110 transition-all duration-700"></div>
            
            <button
              onClick={() => setSimulatedPlaybook(null)}
              className="absolute top-4 right-4 text-white/40 hover:text-white cursor-pointer transition-colors p-1"
            >
              <span className="material-symbols-outlined text-sm leading-none">close</span>
            </button>

            <div className="grid lg:grid-cols-12 gap-6 items-start relative z-10">
              <div className="lg:col-span-12 space-y-4">
                <div className="inline-block px-2.5 py-0.5 rounded bg-white/10 text-[9px] font-mono font-bold uppercase tracking-widest select-none">
                  Evidence-Driven Competitive Playbook
                </div>
                
                <h4 className="text-base font-black tracking-tight text-indigo-200">
                  Defeat Strategy: Out-indexing "{simulatedPlaybook.targetRival}"
                </h4>

                <div className="grid md:grid-cols-2 gap-6">
                  {/* Evidence list */}
                  <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-2.5">
                    <p className="text-[10px] font-mono font-black uppercase text-slate-400 tracking-wider flex items-center gap-1.5 select-none">
                      <span className="material-symbols-outlined text-[12px] text-emerald-400 font-bold">verified</span>
                      Factual Evidence Base
                    </p>
                    <ul className="space-y-1.5 text-xs text-slate-300 font-semibold list-disc pl-4 leading-relaxed">
                      {simulatedPlaybook.evidenceList.map((ev, i) => (
                        <li key={i}>{ev}</li>
                      ))}
                    </ul>
                  </div>

                  {/* Recommendation action list */}
                  <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-2.5">
                    <p className="text-[10px] font-mono font-black uppercase text-primary tracking-wider flex items-center gap-1.5 select-none">
                      <span className="material-symbols-outlined text-[12px] text-indigo-400 font-bold animate-pulse">auto_awesome</span>
                      Strategic Actionable Advice
                    </p>
                    {simulatedPlaybook.actionablePlaybook.length === 0 ? (
                      <p className="text-xs text-slate-400 font-semibold">No strategic recommendations available yet.</p>
                    ) : (
                      <ul className="space-y-1.5 text-xs text-slate-200 font-semibold list-decimal pl-4 leading-relaxed">
                        {simulatedPlaybook.actionablePlaybook.map((act, i) => (
                          <li key={i}>{act}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start relative z-10">
        
        {/* Left Form: Add Competitor Target (4 columns) */}
        <div className="lg:col-span-4 space-y-6">
          <div className="glass-card p-6 rounded-[2rem] border-white/80 space-y-5">
            <h3 className="font-headline font-black text-slate-850 text-sm flex items-center gap-2 border-b border-slate-100 pb-3 select-none">
              <span className="material-symbols-outlined text-primary text-sm font-bold animate-pulse font-fill-1">add_circle</span>
              Register Rival Target
            </h3>

            <form onSubmit={registerCompetitor} className="space-y-4">
              <div>
                <label className="block text-[10px] font-mono font-extrabold text-slate-400 uppercase tracking-widest mb-1.5 select-none">Rival App Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full text-xs font-semibold glass-input rounded-xl px-4 py-3.5 border border-slate-200/50 bg-white/30 text-slate-700"
                  placeholder="e.g. FitCoach"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-mono font-extrabold text-slate-400 uppercase tracking-widest mb-1.5 select-none">Category</label>
                  <input
                    type="text"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full text-xs font-semibold glass-input rounded-xl px-3 py-3 border border-slate-200/50 bg-white/30 text-slate-700"
                    placeholder="Health"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono font-extrabold text-slate-400 uppercase tracking-widest mb-1.5 select-none">Est. Reach Tier</label>
                  <select
                    value={estReach}
                    onChange={(e) => setEstReach(e.target.value)}
                    className="w-full text-xs font-semibold glass-input rounded-xl px-2 py-3 border border-slate-200/50 bg-white"
                  >
                    <option value="10K+">10K+ reach</option>
                    <option value="50K+">50K+ reach</option>
                    <option value="100K+">100K+ reach</option>
                    <option value="1M+">1M+ reach</option>
                    <option value="10M+">10M+ reach</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-mono font-extrabold text-slate-400 uppercase tracking-widest mb-1.5 select-none">Star Rating</label>
                  <input
                    type="number"
                    step="0.1"
                    min="1.0"
                    max="5.0"
                    value={rating}
                    onChange={(e) => setRating(Number(e.target.value))}
                    className="w-full text-xs font-semibold glass-input rounded-xl px-3 py-3 border border-slate-200/50 bg-white/30 text-slate-700 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono font-extrabold text-slate-400 uppercase tracking-widest mb-1.5 select-none">Review Count</label>
                  <input
                    type="text"
                    value={reviewsCount}
                    onChange={(e) => setReviewsCount(e.target.value)}
                    className="w-full text-xs font-semibold glass-input rounded-xl px-3 py-3 border border-slate-200/50 bg-white/30 text-slate-700"
                    placeholder="e.g. 14K"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-mono font-extrabold text-slate-400 uppercase tracking-widest mb-1.5 select-none">Notes & Release text</label>
                <textarea
                  value={releaseNotes}
                  onChange={(e) => setReleaseNotes(e.target.value)}
                  className="w-full text-xs font-semibold glass-input rounded-xl px-3 py-3.5 h-16 resize-none bg-white/30 text-slate-700"
                  placeholder="App stores release text notes..."
                />
              </div>

              <button
                type="submit"
                className="w-full py-3.5 bg-slate-900 border border-slate-800 hover:bg-slate-800 text-white text-xs font-extrabold rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1"
              >
                <span className="material-symbols-outlined text-sm font-bold">add_reaction</span>
                Track Target Rival
              </button>
            </form>
          </div>

          {/* Quick interactive search catalog suggest chips */}
          <div className="glass-card p-6 rounded-[2rem] border-white/80 space-y-3.5 select-none shadow-xs">
            <h4 className="text-[10px] font-mono font-extrabold text-slate-400 uppercase tracking-widest block select-none">
              Suggested hot sector seeds (Tap to add)
            </h4>
            <div className="flex flex-col gap-2.5">
              {SUGGESTED_RIVALS.map((rival, idx) => {
                const alreadyTracking = competitors.some((c) => c.name.toLowerCase() === rival.name.toLowerCase());
                return (
                  <button
                    type="button"
                    key={idx}
                    disabled={alreadyTracking}
                    onClick={() => handleAddSuggested(rival)}
                    className={`flex justify-between items-center text-xs p-3 rounded-xl border text-left transition-all ${
                      alreadyTracking
                        ? 'opacity-40 bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed'
                        : 'bg-white/40 hover:bg-violet-500/5 hover:border-violet-500/30 border-slate-200/50 text-slate-700 cursor-pointer'
                    }`}
                  >
                    <span className="font-bold flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-violet-500"></span>
                      {rival.name}
                    </span>
                    <span className="text-[9px] font-mono text-slate-450 bg-slate-50 border border-slate-100 px-1.5 py-0.5 rounded font-extrabold">
                      Reach: {rival.estReach}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right active competitor Deck (8 columns) */}
        <div className="lg:col-span-8 space-y-6">
          <div className="glass-card p-6 rounded-[2.5rem] border-white/80 space-y-6 shadow-sm transition-all duration-300">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3 select-none">
              <h3 className="font-headline font-bold text-slate-800 text-sm">
                Tracked Competitors Intelligence Feed
              </h3>
              <span className="text-[10px] font-mono text-slate-450 bg-slate-100 font-extrabold px-3 py-1 rounded-full uppercase">
                {competitors.length} listed Targets
              </span>
            </div>

            {actionError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 text-xs font-bold">
                {actionError}
              </div>
            )}

            <AnimatePresence>
              {actionSuccess && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold flex items-center gap-2"
                >
                  <span className="material-symbols-outlined text-sm">check_circle</span>
                  {actionSuccess}
                </motion.div>
              )}
            </AnimatePresence>

            {isLoading ? (
              <div className="p-12 text-center space-y-2 select-none">
                <span className="material-symbols-outlined text-[36px] text-primary animate-spin block">progress_activity</span>
                <p className="text-xs font-bold text-slate-400">Loading competitors…</p>
              </div>
            ) : loadError ? (
              <div className="p-12 text-center space-y-2 select-none">
                <span className="material-symbols-outlined text-[40px] text-[#ba1a1a] block">error</span>
                <p className="font-headline font-bold text-slate-600 text-sm">Couldn't load competitors</p>
                <p className="text-xs text-slate-400 mt-1">{loadError}</p>
              </div>
            ) : competitors.length === 0 ? (
              <div className="p-12 text-center space-y-2 select-none animate-pulse">
                <span className="material-symbols-outlined text-[44px] text-slate-300 font-bold block">
                  dashboard_customize
                </span>
                <p className="font-headline font-bold text-slate-600 text-sm">Target catalog is currently empty</p>
                <p className="text-xs text-slate-400 mt-1">Add a competitor on the left to start tracking intelligence.</p>
              </div>
            ) : (
              <div className="space-y-5">
                <AnimatePresence mode="popLayout">
                  {competitors.map((item) => (
                    <motion.div
                      layout
                      initial={{ opacity: 0, y: 15, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95, y: -10 }}
                      transition={{ duration: 0.25 }}
                      key={item.id}
                      className={`p-5 bg-white/50 border rounded-3xl space-y-4 hover:shadow-[0_8px_30px_rgb(0,0,0,0.02)] transition-all duration-300 relative group overflow-hidden ${
                        selectedCompetitorId === item.id ? 'border-primary bg-white px-5 shadow-md shadow-primary/5' : 'border-white/60 hover:border-slate-300/40'
                      }`}
                    >
                      <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-primary/5 to-transparent rounded-full pointer-events-none transition-transform duration-500 group-hover:scale-125"></div>

                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 relative z-10 select-none">
                        <div className="flex items-center gap-3.5">
                          <PremiumAppIcon name={item.name} iconSymbol={item.iconSymbol || 'group_work'} className="w-12 h-12 shadow-md shrink-0" />
                          <div>
                            <h4 className="font-bold text-slate-800 text-sm tracking-tight flex items-center gap-1.5 flex-wrap">
                              {item.name}
                              <span className="px-1.5 py-0.5 rounded-md bg-slate-100 border border-slate-200/40 text-slate-550 font-mono text-[9px] font-black leading-none uppercase">
                                {item.version}
                              </span>
                            </h4>
                            <p className="text-[10px] text-slate-500 font-extrabold uppercase tracking-wide mt-1 flex items-center gap-2">
                              <span className="bg-slate-100 text-slate-650 px-2.5 py-0.5 rounded-full">{item.category}</span>
                              <span className="text-slate-400 font-mono text-xs">Updated: {item.lastUpdated}</span>
                            </p>
                          </div>
                        </div>

                        {/* Top indicators: Star Rating, Review Count, Est Reach */}
                        <div className="flex flex-wrap items-center gap-2.5 text-xs font-bold text-slate-600">
                          <div className="px-3 py-1.5 bg-slate-50 rounded-xl border border-slate-150/50 text-center min-w-[70px]">
                            <span className="text-[8px] text-slate-400 block font-mono font-black uppercase mb-0.5 select-none">Rating</span>
                            <span className="text-slate-800 flex items-center justify-center gap-0.5 leading-none font-bold">
                              <span className="material-symbols-outlined text-amber-500 text-[11px] font-fill-1">star</span>
                              {item.rating}
                            </span>
                          </div>

                          <div className="px-3 py-1.5 bg-slate-50 rounded-xl border border-slate-150/50 text-center min-w-[70px]">
                            <span className="text-[8px] text-slate-400 block font-mono font-black uppercase mb-0.5 select-none">Reviews</span>
                            <span className="text-slate-800 font-extrabold leading-none">{item.reviewsCount}</span>
                          </div>

                          <div 
                            className="px-3 py-1.5 bg-slate-50 rounded-xl border border-slate-150/50 text-center min-w-[75px] cursor-help"
                            title="Based on publicly available app store signals and install ranges."
                          >
                            <span className="text-[8px] text-primary block font-mono font-black uppercase mb-0.5 select-none hover:text-slate-600 transition-colors">Est. Reach</span>
                            <span className="text-slate-800 font-black leading-none">{item.estReach}</span>
                          </div>
                        </div>
                      </div>

                      {/* Explicit Competitor Intelligence Metadata (Factual, No Speculation) */}
                      <div className="p-4 bg-slate-100/50 border border-slate-200/30 rounded-2xl space-y-3 relative z-10 select-text">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-semibold text-slate-650">
                          <div className="space-y-1">
                            <span className="block text-[8px] font-mono font-extrabold text-slate-400 uppercase tracking-wider">Store Release Notes ({item.version})</span>
                            <p className="leading-relaxed bg-white/70 p-2 rounded-lg border border-slate-205/30 text-slate-700 italic">
                              "{item.releaseNotes}"
                            </p>
                          </div>
                          <div className="space-y-1">
                            <span className="block text-[8px] font-mono font-extrabold text-slate-400 uppercase tracking-wider">Description Updates Sync</span>
                            <p className="leading-relaxed bg-white/70 p-2 rounded-lg border border-slate-205/30 text-slate-650">
                              {item.descriptionChanges}
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-semibold text-slate-650 pt-1 border-t border-slate-200/40">
                          <div className="space-y-1">
                            <span className="block text-[8px] font-mono font-extrabold text-slate-400 uppercase tracking-wider">Screenshot Modifications</span>
                            <p className="leading-relaxed text-slate-550">
                              {item.screenshotUpdates}
                            </p>
                          </div>
                          <div className="space-y-1">
                            <span className="block text-[8px] font-mono font-extrabold text-slate-400 uppercase tracking-wider">Latest Snapshot Scan Date</span>
                            <p className="text-slate-700 font-mono font-extrabold">
                              {item.latestSnapshotDate}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Strategical blueprint generation triggers */}
                      <div className="flex justify-between items-center pt-1 border-t border-slate-100/40 select-none relative z-10">
                        <button
                          type="button"
                          onClick={() => runCompetitiveAttackSim(item)}
                          disabled={isSimulating}
                          className="px-3.5 py-2 rounded-xl text-[9px] font-mono font-black uppercase border border-primary/25 bg-primary/5 hover:bg-primary hover:text-white text-primary transition-all duration-205 cursor-pointer flex items-center gap-1.5"
                        >
                          <span className="material-symbols-outlined text-[13px] font-bold animate-pulse text-indigo-500">science</span>
                          {isSimulating && selectedCompetitorId === item.id 
                            ? 'Assembling Facts...' 
                            : 'Generate Competitor Audit Plan'}
                        </button>

                        <button
                          type="button"
                          onClick={() => deleteCompetitor(item.id)}
                          className="text-slate-400 hover:text-rose-500 p-2 rounded-lg hover:bg-rose-50 cursor-pointer text-xs font-extrabold opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
                        >
                          <span className="material-symbols-outlined text-sm leading-none flex items-center gap-1">
                            delete Drop Rival
                          </span>
                        </button>
                      </div>

                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
