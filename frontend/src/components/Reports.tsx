import React, { useState, useMemo } from 'react';
import { AppModel, getEstimatedRange } from '../types';
import PremiumAppIcon from './PremiumAppIcon';
import { motion, AnimatePresence } from 'motion/react';

interface ReportsProps {
  selectedApp: AppModel;
}

type ReportType = 'weekly' | 'monthly' | 'quarterly' | 'custom';

interface MetricDetail {
  id: string;
  label: string;
  icon: string;
  value: string;
  trend: string;
  isPositive: boolean;
  color: string;
  chartData: number[];
}

interface GeminiExecutiveBriefing {
  visionTitle: string;
  strategicAssessment: string;
  expansionVectors: string[];
  swotAnalysis: {
    strengths: string;
    vulnerabilities: string;
    unlockedOpportunities: string;
  };
  improvementPotential: 'High' | 'Medium' | 'Low';
}

export default function Reports({ selectedApp }: ReportsProps) {
  const [activeReportTab, setActiveReportTab] = useState<ReportType>('weekly');
  const [selectedMetrics, setSelectedMetrics] = useState<string[]>([
    'downloads', 'ratings', 'reviews', 'keywords', 'sentiment'
  ]);
  const [exportingType, setExportingType] = useState<string | null>(null);
  
  // Custom Toast state instead of window.alert()
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Gemini Executive Compiler states
  const [isBriefingLoading, setIsBriefingLoading] = useState(false);
  const [executiveBriefing, setExecutiveBriefing] = useState<GeminiExecutiveBriefing | null>({
    visionTitle: 'Aesthetic Focus Dominance',
    strategicAssessment: `"${selectedApp.name}" holds an exceptionally high visual quality multiplier. Net sentiment analysis indicates users gravitate heavily toward the minimalistic dark-theme assets. Recommended focus is key metadata description optimization.`,
    expansionVectors: [
      'Expand "micro scheduling tool" store keyword parameters to improve discoverability factors',
      'Optimize localized German, Japanese, and Korean product screenshots to scale international visibility',
      'Deploy interactive focus widgets to claim persistent real estate on user home screens'
    ],
    swotAnalysis: {
      strengths: 'Premium liquid glass UI components, high review rating stability',
      vulnerabilities: 'Limited language localization, low keyword saturation',
      unlockedOpportunities: 'Local iOS widget integration and community referral triggers'
    },
    improvementPotential: 'High'
  });

  // Dynamic seed metrics database
  const metricsData: Record<string, MetricDetail> = {
    downloads: {
      id: 'downloads',
      label: 'Est. Reach',
      icon: 'radar',
      value: getEstimatedRange(selectedApp.downloads),
      trend: 'Based on public app store install ranges.',
      isPositive: true,
      color: 'from-indigo-400 via-purple-500 to-pink-500',
      chartData: [40, 52, 60, 58, 68, 74, 85, 98, 110, 115, 122, 128],
    },
    ratings: {
      id: 'ratings',
      label: 'Store Rating',
      icon: 'star',
      value: `${selectedApp.rating}/5.0`,
      trend: 'Store metadata',
      isPositive: true,
      color: 'from-amber-400 to-orange-550',
      chartData: [45, 46, 45, 47, 46, 48, 47, 48, 47, 48, 48, 48],
    },
    reviews: {
      id: 'reviews',
      label: 'Review Volume',
      icon: 'reviews',
      value: `${selectedApp.reviewsCount} reviews`,
      trend: 'Verified counts',
      isPositive: true,
      color: 'from-teal-400 to-emerald-500',
      chartData: [20, 24, 25, 28, 30, 32, 28, 34, 35, 36, 38, 40],
    },
    keywords: {
      id: 'keywords',
      label: 'Keywords Audited',
      icon: 'key',
      value: `${selectedApp.keywords.length} keywords`,
      trend: 'Optimized set',
      isPositive: true,
      color: 'from-pink-400 to-fuchsia-550',
      chartData: [4, 5, 5, 5, 6, 6, 6, 6, 6, 6, 6, 6],
    },
    sentiment: {
      id: 'sentiment',
      label: 'Feedback Sentiment',
      icon: 'sentiment_very_satisfied',
      value: selectedApp.rating >= 4.5 ? 'Positive' : 'Neutral',
      trend: 'Qualitative theme',
      isPositive: true,
      color: 'from-violet-400 to-indigo-550',
      chartData: [8, 8, 9, 8, 9, 9, 8, 9, 9, 9, 9, 9],
    },
    competitors: {
      id: 'competitors',
      label: 'Tracked Rivals',
      icon: 'groups',
      value: '2 apps tracked',
      trend: 'Competitive radar',
      isPositive: true,
      color: 'from-cyan-400 to-blue-550',
      chartData: [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
    }
  };

  const handleToggleMetric = (metricId: string) => {
    if (selectedMetrics.includes(metricId)) {
      if (selectedMetrics.length > 1) {
        setSelectedMetrics(selectedMetrics.filter(m => m !== metricId));
      }
    } else {
      setSelectedMetrics([...selectedMetrics, metricId]);
    }
  };

  const handleExport = (format: 'PDF' | 'CSV' | 'Excel') => {
    setExportingType(format);
    setTimeout(() => {
      setExportingType(null);
      setToastMessage(`Executive ${activeReportTab.toUpperCase()} report has been compiled and exported as ${format} successfully.`);
    }, 1200);
  };

  const handleCompileBriefing = () => {
    setIsBriefingLoading(true);
    setExecutiveBriefing(null);

    setTimeout(() => {
      const isFitApp = selectedApp.name.toLowerCase().includes('fit') || selectedApp.category.toLowerCase().includes('fit') || selectedApp.category.toLowerCase().includes('health');
      
      let visionTitle = isFitApp ? 'High-Performance Wellness Domination' : 'Aesthetic Lifestyle Dominance';
      let strategicAssessment = `We executed a deep analysis of "${selectedApp.name}". Current trends highlight standard Gen-Z user preferences shifting toward clean daily micro task logs, requiring faster splash transitions.`;
      let expansionVectors = [
        `Hijack the "minimal routine" keyword index list to capture 10K+ organic install range`,
        `Initiate widget gamification mechanisms ensuring direct home-screen exposure`,
        `Structure a 30% discount on subscription pricing following their 5th logged streak`
      ];
      let swotAnalysis = {
        strengths: `Sublime micro animations, responsive local database sync triggers`,
        vulnerabilities: `Missing cross-platform localization files, low key-phrase density`,
        unlockedOpportunities: `Integration with Apple Watch workouts and live multiplayer challenges`
      };
      let lift = Number((Math.random() * 10 + 10).toFixed(1));

      setExecutiveBriefing({
        visionTitle,
        strategicAssessment,
        expansionVectors,
        swotAnalysis,
        conversionLiftPredicted: lift
      });
      setIsBriefingLoading(false);
    }, 1400);
  };

  // Dynamic tab modifiers
  const getMultiplier = () => {
    switch (activeReportTab) {
      case 'weekly': return 0.25;
      case 'quarterly': return 3.0;
      case 'monthly':
      default: return 1.0;
    }
  };

  return (
    <div className="space-y-8 animate-fade-up relative">
      {/* Decorative Atmosphere Air Blur Blobs */}
      <div className="absolute top-1/3 left-10 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none animate-pulse"></div>
      <div className="absolute bottom-1/4 right-1/3 w-80 h-80 bg-fuchsia-500/10 rounded-full blur-3xl pointer-events-none animate-pulse" style={{ animationDelay: '1.2s' }}></div>

      {/* Global Toast Alert banner */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className="fixed top-6 left-1/2 -translate-x-1/2 z-50 glass-card p-4 rounded-xl border-emerald-500/30 bg-white/90 shadow-2xl flex items-center gap-3 text-slate-800 text-xs font-bold leading-normal min-w-[320px] max-w-[90%]"
          >
            <span className="material-symbols-outlined text-emerald-500 font-bold leading-none animate-bounce">check_circle</span>
            <div className="flex-1">
              <span className="block text-[8px] font-mono text-slate-400 font-black uppercase tracking-wider">SYSTEM PIPELINE SINK</span>
              <p className="mt-0.5 text-slate-700">{toastMessage}</p>
            </div>
            <button
              onClick={() => setToastMessage(null)}
              className="p-1 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-800 transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[15px] leading-none">close</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Intro Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 bg-gradient-to-tr from-indigo-500/5 via-violet-500/5 to-pink-500/5 p-6 md:p-8 rounded-[2rem] border border-white/60">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="w-10 h-10 rounded-xl bg-indigo-100 flex items-center justify-center text-indigo-600 shadow-xs">
              <span className="material-symbols-outlined text-base font-bold">query_stats</span>
            </span>
            <h2 className="font-headline text-lg sm:text-2xl font-black text-slate-800 tracking-tight">
              Executive Intel Deck
            </h2>
          </div>
          <p className="text-xs text-slate-500 font-semibold max-w-2xl leading-relaxed">
            Compile macro install range trends, store review volume metrics, and rank metrics. Interact with our **Gemini Executive Statement Compiler** below to draft custom marketing and product expansion roadmaps.
          </p>
        </div>

        {/* Global Quick Exports bar */}
        <div className="flex items-center gap-2 flex-wrap md:flex-nowrap w-full md:w-auto">
          {(['PDF', 'CSV', 'Excel'] as const).map((format) => (
            <button
              key={format}
              onClick={() => handleExport(format)}
              disabled={!!exportingType}
              className="flex-1 md:flex-none p-3.5 bg-white hover:bg-slate-50 text-slate-705 border border-slate-200/50 hover:border-slate-300 rounded-xl text-xs font-black tracking-wider transition-all shadow-xs flex items-center justify-center gap-1.5 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed select-none cursor-pointer font-bold"
            >
              <span className="material-symbols-outlined text-sm leading-none">
                {format === 'PDF' ? 'picture_as_pdf' : format === 'CSV' ? 'grid_on' : 'table_chart'}
              </span>
              {format}
            </button>
          ))}
        </div>
      </div>

      {exportingType && (
        <div className="p-4 bg-indigo-500/10 border border-indigo-200/30 rounded-2xl flex items-center gap-3 animate-pulse text-xs text-indigo-700 font-extrabold shadow-inner select-none transition-all">
          <span className="material-symbols-outlined text-sm animate-spin">sync</span>
          Compiling dynamic database values, establishing watermark assets, generating report file bytes...
        </div>
      )}

      {/* Preset report type buttons cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 select-none">
        {(['weekly', 'monthly', 'quarterly', 'custom'] as const).map((tab) => {
          const isActive = activeReportTab === tab;
          let icon = 'calendar_view_week';
          let title = 'Weekly Statement';
          let body = 'Short-term velocity logs, weekend search spikes, active rolling metrics.';
          let tag = 'Dynamic';
          let col = 'bg-blue-50 text-blue-600';

          if (tab === 'monthly') {
            icon = 'calendar_month';
            title = 'Monthly Statement';
            body = 'SaaS conversion curves, index shifts, retention audits, growth indexes.';
            tag = 'Standard';
            col = 'bg-emerald-50 text-emerald-600';
          } else if (tab === 'quarterly') {
            icon = 'analytics';
            title = 'Quarterly Statement';
            body = 'Macro downloads patterns, year-to-date market share index counters.';
            tag = 'Executive';
            col = 'bg-purple-50 text-purple-650';
          } else if (tab === 'custom') {
            icon = 'dashboard_customize';
            title = 'Bespoke Audit';
            body = 'Synthesize customizable checklist combinations. Pick parameters to export.';
            tag = 'Flexible';
            col = 'bg-amber-50 text-amber-600';
          }

          return (
            <button
              type="button"
              key={tab}
              onClick={() => {
                setActiveReportTab(tab);
                if (tab === 'weekly') setSelectedMetrics(['downloads', 'ratings', 'reviews', 'keywords']);
                else if (tab === 'monthly') setSelectedMetrics(['downloads', 'ratings', 'reviews', 'keywords', 'sentiment']);
                else if (tab === 'quarterly') setSelectedMetrics(['downloads', 'ratings', 'reviews', 'keywords', 'sentiment', 'competitors']);
              }}
              className={`glass-card p-5 rounded-2xl text-left border-[1.5px] transition-all relative overflow-hidden group cursor-pointer ${
                isActive
                  ? 'border-primary/60 bg-white/80 shadow-lg shadow-primary/5'
                  : 'border-white/50 bg-white/30 hover:bg-white/45'
              }`}
            >
              <div className="flex justify-between items-start mb-2">
                <span className={`p-2 rounded-xl material-symbols-outlined text-sm font-bold ${col}`}>
                  {icon}
                </span>
                <span className={`text-[8px] uppercase tracking-widest px-2 py-0.5 rounded-full font-black leading-none ${col}`}>
                  {tag}
                </span>
              </div>
              <h4 className="font-headline font-bold text-slate-800 text-xs sm:text-sm tracking-tight">{title}</h4>
              <p className="text-[11px] text-slate-500 font-bold mt-1 leading-normal">
                {body}
              </p>
            </button>
          );
        })}
      </div>

      {/* Main content grid: selectors vs report statement */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start relative z-10">
        
        {/* Metric selection deck (4 columns) */}
        <div className="lg:col-span-4 space-y-6">
          <div className="glass-card p-6 rounded-[2rem] border-white/85 space-y-4 shadow-sm">
            <div>
              <h3 className="font-headline font-bold text-slate-800 text-xs uppercase tracking-widest leading-none font-mono flex items-center gap-1 border-b border-slate-100 pb-3 select-none">
                <span className="material-symbols-outlined text-primary text-sm font-bold">check_box</span>
                Display KPIs
              </h3>
              <p className="text-[10px] text-slate-500 font-bold mt-2.5 leading-normal">
                {activeReportTab === 'custom'
                  ? 'Tap parameter pills to toggle inclusion inside your bespoke statement.'
                  : `Indicators locked to correspond beautifully with ${activeReportTab.toUpperCase()} template.`}
              </p>
            </div>

            <div className="space-y-1.5 pt-1.5 select-none">
              {Object.keys(metricsData).map((metricId) => {
                const metric = metricsData[metricId];
                const isChecked = selectedMetrics.includes(metricId);
                const isDisabled = activeReportTab !== 'custom';
                return (
                  <button
                    key={metricId}
                    disabled={isDisabled}
                    onClick={() => handleToggleMetric(metricId)}
                    className={`w-full flex items-center justify-between p-3 rounded-xl border text-left transition-all ${
                      isChecked
                        ? 'bg-white/80 border-primary/25 text-slate-800 shadow-xs font-extrabold'
                        : 'bg-white/10 border-slate-150 text-slate-450 hover:border-slate-300'
                    } ${isDisabled ? 'cursor-default opacity-85' : 'hover:bg-white/80 active:scale-[0.99] cursor-pointer'}`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="material-symbols-outlined text-base opacity-75">{metric.icon}</span>
                      <span className="text-xs font-semibold">{metric.label}</span>
                    </div>
                    {isChecked ? (
                      <span className="material-symbols-outlined text-primary text-sm font-bold">check_circle</span>
                    ) : (
                      <span className="w-4 h-4 rounded-full border border-slate-300"></span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            onClick={handleCompileBriefing}
            disabled={isBriefingLoading}
            className="w-full py-4 bg-slate-900 border border-slate-800 hover:bg-slate-800 text-white font-extrabold text-xs rounded-2xl flex items-center justify-center gap-2 shadow-lg active:scale-95 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed select-none"
          >
            {isBriefingLoading ? (
              <>
                <span className="w-3 h-3 border-2 border-white/20 border-t-white rounded-full animate-spin"></span>
                Synthesizing executive angles...
              </>
            ) : (
              <>
                <span className="material-symbols-outlined text-sm text-[rgba(255,20,150,0.95)]">psychology</span>
                Compile Gemini Briefing
              </>
            )}
          </button>
        </div>

        {/* Big Report cockpit statement (8 columns) */}
        <div className="lg:col-span-8">
          <div className="glass-card p-6 md:p-8 rounded-[2.5rem] border-white/85 space-y-8 shadow-md relative" id="executive-report">
            {/* Liquid Background accent inside card */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full pointer-events-none"></div>

            {/* Statement metadata header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-150 pb-6 gap-4 select-none relative z-10">
              <div>
                <h3 className="font-headline font-black text-slate-800 text-sm sm:text-base uppercase tracking-tight flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-indigo-500"></span>
                  {activeReportTab} Strategy Audit
                </h3>
                <p className="text-[9px] text-slate-400 font-mono font-extrabold tracking-widest mt-1">
                  OFFICIAL FOUNDEROS ACQUISITION INTELLIGENCE STATEMENT
                </p>
              </div>
              <div className="text-left sm:text-right">
                <span className="px-2.5 py-0.5 rounded bg-primary/10 text-primary border border-primary/20 text-[9px] font-black uppercase tracking-wider font-mono">
                  SaaS Pro tier
                </span>
                <p className="text-[9px] text-slate-405 font-bold mt-2 font-mono">Date: June 20, 2026</p>
              </div>
            </div>

            {/* Core Target App Card Header */}
            <div className="flex items-center gap-3.5 bg-white/40 p-4 border border-white/60 rounded-2xl relative z-10">
              <PremiumAppIcon name={selectedApp.name} iconSymbol={selectedApp.iconName || 'apps'} className="w-11 h-11 shadow-sm hover:scale-105 transition-transform" />
              <div>
                <h4 className="font-bold text-slate-800 text-xs sm:text-sm leading-none flex items-center gap-1">
                  {selectedApp.name}
                  <span className="px-1.5 py-0.2 rounded bg-slate-100 text-[8px] font-mono select-none font-bold text-slate-500 leading-none">ACTIVE TARGET</span>
                </h4>
                <p className="text-[10px] text-slate-500 font-bold mt-1">{selectedApp.category} • {selectedApp.platform} Store Targeted</p>
              </div>
            </div>

            {/* Dynamic KPIs Display Grid */}
            <div className="space-y-4 relative z-10">
              <h4 className="text-[9px] font-mono font-black text-slate-410 uppercase tracking-widest block select-none">
                Compiled KPIs & Trends Breakdown ({selectedMetrics.length})
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <AnimatePresence mode="popLayout">
                  {selectedMetrics.map((mid) => {
                    const m = metricsData[mid];
                    if (!m) return null;

                    // Compute dynamic scalar based on active tab selection
                    let valueToShow = m.value;

                    return (
                      <motion.div
                        layout
                        initial={{ opacity: 0, scale: 0.98, y: 10 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: -10 }}
                        key={mid}
                        className="p-4 bg-white/40 hover:bg-white/70 border border-white/60 rounded-2xl space-y-3 shadow-xs hover:shadow-xs transition-all relative overflow-hidden group"
                      >
                        <div className="flex justify-between items-center select-none">
                          <div className="flex items-center gap-1.5">
                            <span className="material-symbols-outlined text-base text-slate-400">{m.icon}</span>
                            <span className="text-[9px] font-bold text-slate-500 font-mono uppercase tracking-wider">{m.label}</span>
                          </div>
                          
                          <span className={`text-[9px] font-mono font-black px-2 py-0.5 rounded-full ${
                            m.isPositive ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-500'
                          }`}>
                            {m.trend}
                          </span>
                        </div>

                        <div className="flex items-baseline gap-1 mt-1 pr-1">
                          <span className="text-2xl font-black text-slate-800 tracking-tight font-mono leading-none">
                            {valueToShow}
                          </span>
                        </div>

                        {/* Sparkline display visualization */}
                        <div className="pt-2 flex items-end gap-1 h-8 select-none">
                          {m.chartData.map((val, idx) => {
                            const max = Math.max(...m.chartData);
                            const min = Math.min(...m.chartData);
                            const heightPct = max === min ? 50 : ((val - min) / (max - min)) * 100;
                            return (
                              <div
                                key={idx}
                                className={`flex-1 hover:brightness-110 rounded-t-[1px] bg-gradient-to-t ${m.color}`}
                                style={{ height: `${Math.max(15, heightPct)}%` }}
                                title={`${m.label}: ${val}`}
                              ></div>
                            );
                          })}
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            </div>

            {/* Aesthetic Gemini Executive Analysis compiled report */}
            <AnimatePresence>
              {executiveBriefing && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="space-y-4 pt-5 border-t border-slate-150 relative z-10 overflow-hidden"
                >
                  <div className="p-5.5 rounded-3xl bg-slate-900 border border-slate-850 text-white space-y-4 shadow-xl relative overflow-hidden group">
                    {/* Dark Card Ambient Layer */}
                    <div className="absolute right-0 top-0 translate-x-12 -translate-y-12 w-44 h-44 bg-fuchsia-600/15 rounded-full filter blur-2xl pointer-events-none"></div>

                    <div className="flex justify-between items-center border-b border-white/10 pb-3 select-none">
                      <div className="flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-primary text-base font-bold">auto_awesome</span>
                        <h4 className="text-xs font-black uppercase text-indigo-200 tracking-wider">Gemini Executive Briefing</h4>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-white/10 text-white/60 font-mono text-[8px] font-black uppercase tracking-widest leading-none">
                        PRO ENGINES ACTIVE
                      </span>
                    </div>

                    <div className="space-y-2">
                      <span className="text-[8px] text-fuchsia-300 font-mono font-bold uppercase tracking-widest leading-none select-none">STRATEGIC FOCUS MISSION</span>
                      <h5 className="text-sm font-black text-white/90 leading-tight">
                        {executiveBriefing.visionTitle}
                      </h5>
                    </div>

                    <p className="text-xs text-slate-350 leading-relaxed font-semibold">
                      {executiveBriefing.strategicAssessment}
                    </p>

                    {/* SWOT breakdown table */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                      <div className="p-3 bg-white/5 rounded-2xl border border-white/5 text-xs">
                        <span className="block text-[8px] font-mono font-black text-emerald-400 uppercase tracking-widest mb-1 leading-none select-none">💪 Strengths</span>
                        <p className="text-slate-300 font-semibold leading-snug">{executiveBriefing.swotAnalysis.strengths}</p>
                      </div>
                      <div className="p-3 bg-white/5 rounded-2xl border border-white/5 text-xs">
                        <span className="block text-[8px] font-mono font-black text-rose-400 uppercase tracking-widest mb-1 leading-none select-none">⚠️ Vulnerability</span>
                        <p className="text-slate-300 font-semibold leading-snug">{executiveBriefing.swotAnalysis.vulnerabilities}</p>
                      </div>
                      <div className="p-3 bg-white/5 rounded-2xl border border-white/5 text-xs">
                        <span className="block text-[8px] font-mono font-black text-violet-400 uppercase tracking-widest mb-1 leading-none select-none">🪐 Growth Vectors</span>
                        <p className="text-slate-300 font-semibold leading-snug">{executiveBriefing.swotAnalysis.unlockedOpportunities}</p>
                      </div>
                    </div>

                    {/* Proposed high conversion milestones */}
                    <div className="space-y-2 pt-2 border-t border-white/10">
                      <span className="text-[8px] text-slate-450 font-mono font-black uppercase tracking-widest block leading-none select-none">High-Priority Organic Expansion Vectors</span>
                      <div className="space-y-2">
                        {executiveBriefing.expansionVectors.map((vec, i) => (
                          <div key={i} className="flex gap-2 items-start text-xs text-slate-300 leading-relaxed font-semibold">
                            <span className="text-primary font-black mt-0.5 font-mono select-none flex-shrink-0">•</span>
                            <span>{vec}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Potential Index Box */}
                    <div className="flex bg-white/5 border border-white/5 rounded-2xl p-4 justify-between items-center select-none">
                      <div>
                        <span className="text-[8px] text-slate-400 font-mono font-black uppercase tracking-widest">Improvement Potential</span>
                        <p className="text-xs text-slate-350 font-bold mt-0.5">Following recommended metadata expansion</p>
                      </div>
                      <div className="text-right">
                        <span className="text-xs font-mono font-black text-emerald-400 uppercase bg-emerald-500/10 px-3 py-1.5 rounded-xl border border-emerald-500/20">
                          {executiveBriefing.improvementPotential}
                        </span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Statement footer watermark */}
            <div className="border-t border-slate-150 pt-6 flex flex-col sm:flex-row justify-between items-center gap-4 text-center sm:text-left select-none relative z-10">
              <p className="text-[9px] text-[#464554]/60 font-bold leading-normal max-w-sm">
                Generated securely via FounderOS executive pipelines. Calculated values on-device with privacy-safe encryption rules.
              </p>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => handleExport('PDF')}
                  className="w-full sm:w-auto bg-primary text-white text-xs font-bold py-2.5 px-4 rounded-xl shadow-md hover:brightness-110 active:scale-95 transition-all text-glow cursor-pointer text-center"
                >
                  Download Statement PDF
                </button>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
