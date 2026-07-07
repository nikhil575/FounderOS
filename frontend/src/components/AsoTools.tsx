import React, { useState, useEffect } from 'react';
import { AppModel, getEstimatedRange } from '../types';
import PremiumAppIcon from './PremiumAppIcon';
import { motion, AnimatePresence } from 'motion/react';

interface AsoToolsProps {
  selectedApp: AppModel;
  onUpdateApp: (updatedApp: AppModel) => void;
}

interface AsoOptimizeResult {
  optimizedDescription: string;
  optimizedTitle: string;
  optimizedSubtitle: string;
  densityReport: { keyword: string; count: number }[];
}

// Spark suggestions depending on general app themes
const SUGGESTED_KEYWORDS_TEMPLATES = [
  { word: 'workout tracker', volume: 94, difficulty: 68 },
  { word: 'meal prep planner', volume: 82, difficulty: 42 },
  { word: 'ai health coach', volume: 88, difficulty: 35 },
  { word: 'guided meditation', volume: 76, difficulty: 49 },
  { word: 'calorie tracker', volume: 91, difficulty: 75 },
  { word: 'habit streak loop', volume: 69, difficulty: 24 },
  { word: 'home yoga workout', volume: 80, difficulty: 39 },
  { word: 'smart diet macros', volume: 78, difficulty: 31 },
];

export default function AsoTools({ selectedApp, onUpdateApp }: AsoToolsProps) {
  const [loading, setLoading] = useState(false);
  const [title, setTitle] = useState(selectedApp.name);
  const [subtitle, setSubtitle] = useState(selectedApp.subtitle);
  const [description, setDescription] = useState(selectedApp.description);
  const [keywords, setKeywords] = useState(selectedApp.keywords.join(', '));
  const [uploadedScreens, setUploadedScreens] = useState<string[]>(selectedApp.screenshots);
  const [previewPlatform, setPreviewPlatform] = useState<'ios' | 'android'>('ios');
  const [activePreviewTab, setActivePreviewTab] = useState<'product' | 'search'>('product');
  const [selectedScreenshotForLightbox, setSelectedScreenshotForLightbox] = useState<string | null>(null);
  
  // Custom toast notification state instead of window.alert()
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'success' | 'info' | 'brain'>('success');

  // Creative Vibe Selector for young indie founders
  const [selectedVibe, setSelectedVibe] = useState<'genz' | 'minimalist' | 'cyber' | 'hacker'>('genz');

  // Fallback default AI report
  const [aiReport, setAiReport] = useState<AsoOptimizeResult>({
    optimizedTitle: selectedApp.name,
    optimizedSubtitle: selectedApp.subtitle,
    optimizedDescription: selectedApp.description,
    densityReport: [
      { keyword: 'workout planner', count: 4 },
      { keyword: 'diet planner', count: 2 },
      { keyword: 'ai fitness', count: 3 },
    ]
  });

  // Hot sync state when active app switches globally
  useEffect(() => {
    setTitle(selectedApp.name);
    setSubtitle(selectedApp.subtitle);
    setDescription(selectedApp.description);
    setKeywords(selectedApp.keywords.join(', '));
    setUploadedScreens(selectedApp.screenshots);
  }, [selectedApp.id]);

  // Real-time keyword occurrences density scanner
  const keywordList = keywords
    .split(',')
    .map((k) => k.trim())
    .filter((k) => k.length > 0);

  const scanKeywordOccurrences = () => {
    const text = `${title} ${subtitle} ${description}`.toLowerCase();
    return keywordList.map((kw) => {
      const lowerKw = kw.toLowerCase();
      let count = 0;
      let pos = text.indexOf(lowerKw);
      while (pos !== -1) {
        count++;
        pos = text.indexOf(lowerKw, pos + lowerKw.length);
      }
      return { keyword: kw, count };
    });
  };

  const dynamicKeywordCounts = scanKeywordOccurrences();

  const calculateAsoScore = () => {
    let score = 30; // base potential

    const titleLen = title.length;
    if (titleLen >= 15 && titleLen <= 30) score += 15;
    else if (titleLen > 30) score += 8;
    else if (titleLen > 0) score += 5;

    const subLen = subtitle.length;
    if (subLen >= 15 && subLen <= 30) score += 15;
    else if (subLen > 30) score += 8;
    else if (subLen > 0) score += 5;

    const kwCount = keywordList.length;
    if (kwCount >= 4 && kwCount <= 8) score += 15;
    else if (kwCount > 0) score += 8;

    const descLen = description.length;
    if (descLen >= 800) score += 15;
    else if (descLen >= 300) score += 10;
    else if (descLen > 0) score += 5;

    const screensCount = uploadedScreens.length;
    if (screensCount >= 5) score += 10;
    else if (screensCount >= 3) score += 7;
    else if (screensCount > 0) score += 3;

    return Math.min(100, score);
  };

  const currentScore = calculateAsoScore();

  // Show a beautiful toast helper
  const triggerToast = (msg: string, type: 'success' | 'info' | 'brain' = 'success') => {
    setToastMessage(msg);
    setToastType(type);
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  // Call server-side description optimization ASO pipeline
  const optimizeWithGemini = async () => {
    setLoading(true);
    triggerToast('Gemini is formulating ASO angles aligned with your chosen aesthetic vibe...', 'brain');
    
    // Inject custom marketing instructions based on chosen vibe
    const vibeInstructionMap = {
      genz: 'Focus heavily on punchy active tone, interactive hooks, dopamine streaks, Gen-Z aesthetics, and daily habit loops.',
      minimalist: 'Write in clean, professional, sleek, and high-fashion Scandinavian minimalist style. Emphasize mindful wellness and zero distraction.',
      cyber: 'Use vivid digital neon metaphors, gamer XP multipliers, cyber habit challenges, and cyberpunk aesthetic modifiers.',
      hacker: 'Highlight organic product K-factor loop hooks, fast performance multipliers, active SaaS integrations, and rapid founder utility.'
    };

    try {
      const res = await fetch('/api/gemini/aso', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          subtitle,
          description: `${description}\n[Aesthetic Mode: ${vibeInstructionMap[selectedVibe]}]`,
          targetKeywords: keywords,
        }),
      });

      if (!res.ok) {
        throw new Error('Server API offline. Switching to offline intelligent engine.');
      }

      const parsed: AsoOptimizeResult = await res.json();
      setAiReport(parsed);

      setTitle(parsed.optimizedTitle);
      setSubtitle(parsed.optimizedSubtitle);
      setDescription(parsed.optimizedDescription);

      onUpdateApp({
        ...selectedApp,
        name: parsed.optimizedTitle,
        subtitle: parsed.optimizedSubtitle,
        description: parsed.optimizedDescription,
      });

      triggerToast('Description optimized and synchronized via Gemini ASO Engine!', 'success');
    } catch (e) {
      if (import.meta.env.DEV) {
        console.warn('Using client-side engine mockup for Gemini optimization:', e);
      }

      // Premium offline simulated optimization values using selected vibe styles
      let optimizedTitle = title;
      let optimizedSubtitle = subtitle;
      let optimizedDescription = description;

      if (selectedVibe === 'genz') {
        optimizedTitle = title.length > 22 ? title : `${title} - Aesthetic Daily Loop`;
        optimizedSubtitle = 'Track habits & claim visual streaks';
        optimizedDescription = `⚡️ dopamine-charged habit tracker crafted for clean aesthetic builders.\n\n${description || 'Set micro routines, sync beautiful focus cards, and gamify your day.'}\n\n🌸 Why founders choose us:\n- Gorgeous widget templates for iOS & Android screens\n- Continuous progression score indicators\n- Frictionless focus flows to stay active without burnout.`;
      } else if (selectedVibe === 'minimalist') {
        optimizedTitle = title.length > 22 ? title : `${title}: Muted Tracker`;
        optimizedSubtitle = 'Quiet habits & simple schedule';
        optimizedDescription = `A beautifully empty daily schedule designed to claims back your concentration.\n\n${description || 'Escape notifications, log simple progress, and curate your daily habits.'}\n\n🪐 Features for active creators:\n- Refined Swiss grid design with high-contrast elements\n- Silent notification mode with haptic signals\n- Seamless offline database with fully private encryption tags.`;
      } else if (selectedVibe === 'cyber') {
        optimizedTitle = title.length > 22 ? title : `Cyber ${title}`;
        optimizedSubtitle = 'Level up routines & claim skin';
        optimizedDescription = `👾 Enter the high-performance cyberpunk daily cockpit.\n\n${description || 'Complete daily XP runs, level up your custom avatar skins, and build guilds.'}\n\n🚀 Multiplayer features:\n- Real-time tournament telemetry logs\n- Retro synth visual badges and doubleXP rewards\n- Interactive home screen maps with cyberpunk overlays.`;
      } else {
        optimizedTitle = title.length > 22 ? title : `${title} - Founder Utility`;
        optimizedSubtitle = 'SaaS habit CRM & metrics map';
        optimizedDescription = `The premier organic productivity CRM engineered to scale executive focus.\n\n${description || 'Log rapid daily tasks, track streak multipliers, and run automated audits.'}\n\n⚡️ Speed advantages:\n- Dynamic indexability with high search index parameters\n- Integrated team referral dashboard components\n- Ultra-fast localized onboarding designed to boost performance metrics.`;
      }

      const targetList = keywordList.length > 0 ? keywordList : ['fitness app', 'workout planer'];
      const densityReport = targetList.map((kw, idx) => ({
        keyword: kw,
        count: idx === 0 ? 5 : 3,
      }));

      const mockResult: AsoOptimizeResult = {
        optimizedTitle,
        optimizedSubtitle,
        optimizedDescription,
        densityReport,
      };

      setAiReport(mockResult);
      setTitle(optimizedTitle);
      setSubtitle(optimizedSubtitle);
      setDescription(optimizedDescription);

      onUpdateApp({
        ...selectedApp,
        name: optimizedTitle,
        subtitle: optimizedSubtitle,
        description: optimizedDescription,
      });

      triggerToast(`Optimized Offline using the ${selectedVibe.toUpperCase()} aesthetic model!`, 'success');
    } finally {
      setLoading(false);
    }
  };

  // Click standard chips to insert keywords beautifully
  const handleKeywordAdd = (newKw: string) => {
    const list = keywords.split(',').map((k) => k.trim()).filter(Boolean);
    if (!list.includes(newKw)) {
      const updated = [...list, newKw].join(', ');
      setKeywords(updated);
      triggerToast(`Added #${newKw} to target listings`, 'info');
    }
  };

  const saveManualListing = () => {
    onUpdateApp({
      ...selectedApp,
      name: title,
      subtitle: subtitle,
      description: description,
      keywords: keywordList,
      screenshots: uploadedScreens,
    });
    triggerToast('Listing parameters saved and synchronized successfully!', 'success');
  };

  const handleScreenshotUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      const urls: string[] = [];
      for (let i = 0; i < files.length; i++) {
        urls.push(URL.createObjectURL(files[i]));
      }
      const updatedList = [...uploadedScreens, ...urls];
      setUploadedScreens(updatedList);
      onUpdateApp({
        ...selectedApp,
        screenshots: updatedList,
      });
      triggerToast(`Uploaded ${files.length} mock screenshots for store verification`, 'success');
    }
  };

  const removeScreenshot = (index: number) => {
    const updated = uploadedScreens.filter((_, idx) => idx !== index);
    setUploadedScreens(updated);
    onUpdateApp({
      ...selectedApp,
      screenshots: updated,
    });
    triggerToast('Screenshot removed from assets deck', 'info');
  };

  return (
    <div className="space-y-8 animate-fade-up relative">
      {/* Decorative Atmosphere Air Blur Blobs for Liquid glassy vibe */}
      <div className="absolute top-0 right-10 w-96 h-96 bg-primary/10 rounded-full blur-3xl pointer-events-none animate-pulse"></div>
      <div className="absolute bottom-10 left-10 w-80 h-80 bg-fuchsia-500/10 rounded-full blur-3xl pointer-events-none animate-pulse" style={{ animationDelay: '1.5s' }}></div>

      {/* Global Slide-In Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -30, scale: 0.95 }}
            transition={{ type: 'spring', damping: 25, stiffness: 350 }}
            className="fixed top-6 left-1/2 -translate-x-1/2 z-50 glass-card p-4 rounded-2xl border-white/90 bg-white/90 shadow-2xl flex items-center gap-3.5 text-slate-800 text-xs font-semibold leading-normal min-w-[340px] max-w-[90%]"
          >
            {toastType === 'success' ? (
              <span className="w-8 h-8 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center font-bold">
                <span className="material-symbols-outlined text-[18px] leading-none">check_circle</span>
              </span>
            ) : toastType === 'brain' ? (
              <span className="w-8 h-8 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center font-bold animate-pulse">
                <span className="material-symbols-outlined text-[18px] leading-none">psychology</span>
              </span>
            ) : (
              <span className="w-8 h-8 rounded-full bg-blue-50 border border-blue-200 text-blue-600 flex items-center justify-center font-bold">
                <span className="material-symbols-outlined text-[18px] leading-none">info</span>
              </span>
            )}
            
            <div className="flex-1 min-w-0">
              <span className="block text-[8px] font-mono text-slate-400 font-extrabold uppercase tracking-widest leading-none mb-1">FOUNDEROS PIXELS</span>
              <p className="text-slate-700 font-bold truncate pr-3">{toastMessage}</p>
            </div>
            
            <button
              onClick={() => setToastMessage(null)}
              className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-800 transition-colors cursor-pointer shrink-0"
            >
              <span className="material-symbols-outlined text-[16px] leading-none">close</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Dynamic Overlay Screenshot Lightbox */}
      <AnimatePresence>
        {selectedScreenshotForLightbox && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedScreenshotForLightbox(null)}
            className="fixed inset-0 bg-slate-950/80 z-[100] flex items-center justify-center p-4 cursor-zoom-out backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              transition={{ type: 'spring', damping: 20 }}
              className="relative max-w-full max-h-[90vh] rounded-[2rem] overflow-hidden shadow-2xl border border-white/20 bg-slate-900 p-2"
              onClick={(e) => e.stopPropagation()}
            >
              <img src={selectedScreenshotForLightbox} alt="Full Screen Preview" className="max-w-xs md:max-w-sm max-h-[80vh] object-contain rounded-2xl mx-auto" />
              <button
                onClick={() => setSelectedScreenshotForLightbox(null)}
                className="absolute top-4 right-4 w-10 h-10 rounded-full bg-slate-950/60 hover:bg-slate-950 text-white flex items-center justify-center transition-all cursor-pointer border border-white/10"
              >
                <span className="material-symbols-outlined text-sm">close</span>
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Intro Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 bg-gradient-to-r from-primary/5 via-indigo-500/5 to-purple-500/5 p-6 md:p-8 rounded-[2rem] border border-white/60 relative overflow-hidden">
        <div className="space-y-1.5 z-10">
          <div className="flex items-center gap-2.5">
            <span className="flex items-center justify-center w-10 h-10 rounded-2xl bg-primary/10 text-primary shadow-xs">
              <span className="material-symbols-outlined text-md font-extrabold animate-pulse">edit_square</span>
            </span>
            <h2 className="font-headline text-lg sm:text-2xl font-black text-slate-800 tracking-tight text-gradient-animate">
              AI Metadata Studio
            </h2>
          </div>
          <p className="text-xs text-slate-500 font-semibold max-w-2xl leading-relaxed">
            Diagnose keyword density caps and mock-screen alignments. Synthesize pristine headlines and descriptive assets targeted to young builders and aesthetic-focused audiences.
          </p>
        </div>

        <div className="flex gap-3 w-full lg:w-auto z-10">
          <button
            onClick={optimizeWithGemini}
            disabled={loading}
            className="flex-1 lg:flex-none justify-center liquid-button px-6 py-3.5 rounded-2xl text-white font-black text-xs flex items-center gap-2 shadow-lg hover:shadow-primary/20 active:scale-95 transition-all cursor-pointer hover:brightness-105"
          >
            {loading ? (
              <>
                <span className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin"></span>
                <span>Gemini Writing Vibe...</span>
              </>
            ) : (
              <>
                <span className="material-symbols-outlined text-sm">auto_awesome</span>
                <span>Optimise with Gemini</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Aesthetic Preset Tone / Target Audience Selectors */}
      <div className="glass-card p-5 rounded-[2rem] border-white/70 space-y-3.5 shadow-sm">
        <div className="flex justify-between items-center select-none">
          <span className="text-[10px] font-mono font-extrabold text-slate-400 uppercase tracking-widest block">
            Audience Presets
          </span>
          <span className="text-[10px] py-0.5 px-2 bg-indigo-50 text-indigo-600 rounded-sm font-bold font-mono">
            Active: {selectedVibe.toUpperCase()}
          </span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 select-none">
          {[
            { id: 'genz', icon: '🌸', name: 'Aesthetic Gen-Z', desc: 'Punchy slang, visual loops, active dopamine trackers' },
            { id: 'minimalist', icon: '🪐', name: 'Minimalist Grid', desc: 'Quiet Scandinavian luxury, clean, silent focus' },
            { id: 'cyber', icon: '👾', name: 'Midnight Cyber', desc: 'Tournament XP multipliers, dark neon aesthetics' },
            { id: 'hacker', icon: '🚀', name: 'Growth Hacker', desc: 'Founder SaaS CRM overlays, high K-factor indexing' }
          ].map((v) => {
            const isActive = selectedVibe === v.id;
            return (
              <button
                type="button"
                key={v.id}
                onClick={() => {
                  setSelectedVibe(v.id as any);
                  triggerToast(`Tuned ASO editor parameters to match ${v.name}!`, 'info');
                }}
                className={`p-4 rounded-2xl border text-left transition-all flex flex-col justify-between h-28 relative overflow-hidden cursor-pointer ${
                  isActive
                    ? 'border-primary/50 bg-white/80 shadow-md ring-2 ring-primary/10'
                    : 'border-slate-100 bg-white/20 hover:bg-white/40'
                }`}
              >
                <div className="flex justify-between items-center">
                  <span className="text-xl">{v.icon}</span>
                  {isActive && <span className="w-1.5 h-1.5 rounded-full bg-primary animate-ping"></span>}
                </div>
                <div>
                  <h4 className="font-bold text-slate-800 text-xs">{v.name}</h4>
                  <p className="text-[9px] text-slate-450 leading-normal truncate mt-0.5">{v.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Top Level ASO Dashboard Widgets */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 select-none">
        
        {/* Dynamic score block */}
        <div className="md:col-span-4 bg-gradient-to-b from-white/40 to-white/10 rounded-[2rem] border border-white/80 p-6 flex flex-col justify-between relative overflow-hidden group shadow-sm">
          <div className="absolute top-0 right-0 w-24 h-24 bg-primary/10 rounded-full filter blur-xl group-hover:scale-120 transition-all duration-700"></div>
          <div>
            <span className="text-[10px] font-mono font-extrabold text-slate-400 uppercase tracking-widest block mb-2">ASO Quality Score</span>
            <div className="flex items-baseline gap-1">
              <span className="text-4xl font-black text-slate-800 font-headline leading-none">{currentScore}</span>
              <span className="text-slate-400 font-mono text-sm font-bold">/100</span>
            </div>
            
            {/* Minimal static rating progress bar */}
            <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden mt-4">
              <div 
                className="h-full bg-gradient-to-r from-primary via-indigo-500 to-purple-500 transition-all duration-500 ease-out" 
                style={{ width: `${currentScore}%` }}
              ></div>
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-200/40">
            <span className="text-[10px] font-bold text-slate-500 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              {currentScore >= 80 ? 'Optimal launch configuration reached!' : 'Increase description length'}
            </span>
          </div>
        </div>

        {/* Characters volume gauges */}
        <div className="md:col-span-8 bg-gradient-to-b from-white/40 to-white/10 rounded-[2rem] border border-white/80 p-6 grid grid-cols-3 gap-6 shadow-sm">
          
          <div className="space-y-1.5 flex flex-col justify-between">
            <div>
              <span className="text-[9px] font-mono font-extrabold text-slate-400 uppercase tracking-wider block">Title Bounds</span>
              <div className="text-xl font-black text-slate-800 mt-1">
                {title.length} <span className="text-slate-400 text-xs font-bold">/ 30</span>
              </div>
            </div>
            <div className="space-y-1">
              <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                <div className={`h-full transition-all duration-300 ${title.length > 30 ? 'bg-amber-500' : 'bg-primary'}`} style={{ width: `${Math.min(100, (title.length / 30) * 100)}%` }}></div>
              </div>
              <span className="text-[8px] text-slate-450 font-bold block">{title.length > 30 ? 'Exceeds standard 30 chars' : 'Optimal Index limit'}</span>
            </div>
          </div>

          <div className="space-y-1.5 flex flex-col justify-between">
            <div>
              <span className="text-[9px] font-mono font-extrabold text-slate-400 uppercase tracking-wider block">Subtitle Index</span>
              <div className="text-xl font-black text-slate-800 mt-1">
                {subtitle.length} <span className="text-slate-400 text-xs font-bold">/ 30</span>
              </div>
            </div>
            <div className="space-y-1">
              <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                <div className={`h-full transition-all duration-300 ${subtitle.length > 30 ? 'bg-amber-500' : 'bg-indigo-500'}`} style={{ width: `${Math.min(100, (subtitle.length / 30) * 100)}%` }}></div>
              </div>
              <span className="text-[8px] text-slate-450 font-bold block">{subtitle.length > 30 ? 'Exceeds standard 30 chars' : 'Optimal Index limit'}</span>
            </div>
          </div>

          <div className="space-y-1.5 flex flex-col justify-between">
            <div>
              <span className="text-[9px] font-mono font-extrabold text-slate-400 uppercase tracking-wider block">Asset Screens</span>
              <div className="text-xl font-black text-slate-800 mt-1">
                {uploadedScreens.length} <span className="text-slate-400 text-xs font-bold">/ 5+</span>
              </div>
            </div>
            <div className="space-y-1">
              <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                <div className={`h-full transition-all duration-300 ${uploadedScreens.length >= 3 ? 'bg-emerald-500' : 'bg-amber-500'}`} style={{ width: `${Math.min(100, (uploadedScreens.length / 5) * 100)}%` }}></div>
              </div>
              <span className="text-[8px] text-slate-450 font-bold block">{uploadedScreens.length >= 3 ? 'Matches requirements' : 'Add screenshots'}</span>
            </div>
          </div>

        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start relative z-10">
        
        {/* Main Metadata Listing Inputs (7 columns) */}
        <div className="lg:col-span-7 space-y-6">
          <div className="glass-card p-6 md:p-8 rounded-[2rem] border-white/80 space-y-6 shadow-sm">
            <h3 className="font-headline font-black text-slate-800 text-sm border-b border-slate-150 pb-3 flex justify-between items-center select-none">
              <span>Metadata Workspace</span>
              <span className="px-2.5 py-0.5 rounded bg-amber-50 text-amber-600 border border-amber-200/50 font-mono font-bold text-[8px] uppercase tracking-widest leading-none">Draft Sync Mode</span>
            </h3>

            {/* App title input */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-[10px] font-mono font-extrabold text-slate-400 uppercase tracking-widest select-none">
                <span>App Title (Store Front)</span>
                <span className={title.length > 30 ? 'text-amber-500 font-bold' : 'text-slate-400 font-bold'}>
                  {title.length}/30 characters (iOS max)
                </span>
              </div>
              <div className="relative group">
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={50}
                  className="w-full font-bold text-xs glass-input rounded-xl pl-4 pr-12 py-3.5 bg-white/30 focus:bg-white/80 text-slate-750 transition-all border border-slate-200"
                  placeholder="App name"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[9px] font-mono text-slate-400 font-extrabold bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded">TITLE</span>
              </div>
            </div>

            {/* Subtitle input */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-[10px] font-mono font-extrabold text-slate-400 uppercase tracking-widest select-none">
                <span>Marketing Subtitle</span>
                <span className={subtitle.length > 30 ? 'text-amber-500 font-bold' : 'text-slate-400 font-bold'}>
                  {subtitle.length}/30 characters
                </span>
              </div>
              <div className="relative group">
                <input
                  type="text"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  maxLength={50}
                  className="w-full font-bold text-xs glass-input rounded-xl pl-4 pr-12 py-3.5 bg-white/30 focus:bg-white/80 text-slate-755 transition-all border border-slate-200"
                  placeholder="Short marketing tagline"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[9px] font-mono text-slate-400 font-extrabold bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded">SUB</span>
              </div>
            </div>

            {/* Keyword strings input */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-[10px] font-mono font-extrabold text-slate-400 uppercase tracking-widest select-none">
                <span>Core SEO Target Keywords</span>
                <span className="text-primary font-bold">Commas separated values</span>
              </div>
              <div className="relative group">
                <input
                  type="text"
                  value={keywords}
                  onChange={(e) => setKeywords(e.target.value)}
                  className="w-full font-bold text-xs glass-input rounded-xl pl-4 pr-12 py-3.5 text-primary border border-slate-200 bg-white/30 focus:bg-white/80 transition-all font-mono"
                  placeholder="e.g. fitness app, health coach, plan generator"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 material-symbols-outlined text-primary/60 text-base leading-none">vpn_key</span>
              </div>
            </div>

            {/* Real-time suggested dynamic keyword seeds */}
            <div className="space-y-2 pt-1">
              <span className="text-[9px] font-mono font-extrabold text-slate-400 uppercase tracking-widest block select-none">Recommended ASO Seeds (Tap to add)</span>
              <div className="flex flex-wrap gap-1.5 select-none">
                {SUGGESTED_KEYWORDS_TEMPLATES.map((seed, idy) => {
                  const isAlreadyUsed = keywordList.some(k => k.toLowerCase() === seed.word.toLowerCase());
                  return (
                    <button
                      key={idy}
                      type="button"
                      onClick={() => handleKeywordAdd(seed.word)}
                      disabled={isAlreadyUsed}
                      className={`text-[10px] font-bold px-2.5 py-1.5 rounded-xl border flex items-center gap-1 transition-all leading-none ${
                        isAlreadyUsed
                          ? 'opacity-40 bg-slate-100 border-slate-200 text-slate-455 cursor-not-allowed'
                          : 'bg-white/60 hover:bg-primary/5 border-slate-200/60 hover:border-primary/20 text-slate-600 hover:text-primary cursor-pointer active:scale-95'
                      }`}
                    >
                      <span>{seed.word}</span>
                      <span className="text-[8px] font-mono opacity-50 px-1 py-0.1 bg-slate-50 border border-slate-100 rounded">V: {seed.volume}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Description text area */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-[10px] font-mono font-extrabold text-slate-400 uppercase tracking-widest select-none">
                <span>Full Listing Description</span>
                <span className="text-slate-405 font-semibold font-mono">{description.length}/4000 limit</span>
              </div>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={4000}
                className="w-full font-semibold text-xs glass-input rounded-xl px-4 py-3.5 h-64 resize-none leading-relaxed text-slate-700 border border-slate-200 bg-white/30 focus:bg-white/80 transition-all text-left"
                placeholder="Describe your premium features, breakdown, schedules, and active workflows in beautiful structured tags..."
              />
            </div>

            {/* Footer triggers */}
            <div className="flex flex-col sm:flex-row justify-between items-center gap-4 pt-3 select-none">
              <button
                type="button"
                onClick={() => {
                  setTitle(selectedApp.name);
                  setSubtitle(selectedApp.subtitle);
                  setDescription(selectedApp.description);
                  setKeywords(selectedApp.keywords.join(', '));
                  triggerToast('Draft listings reset successfully', 'info');
                }}
                className="w-full sm:w-auto px-5 py-3 bg-slate-100 hover:bg-slate-205 text-slate-600 font-bold text-xs rounded-xl transition-all cursor-pointer border border-slate-200"
              >
                Reset Listings
              </button>
              
              <div className="flex gap-2.5 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={optimizeWithGemini}
                  disabled={loading}
                  className="flex-1 sm:flex-none px-5 py-3 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 border border-indigo-200 text-xs font-black rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-xs">auto_awesome</span>
                  Optimize Description
                </button>
                <button
                  type="button"
                  onClick={saveManualListing}
                  className="flex-1 sm:flex-none px-6 py-3 bg-slate-900 overflow-hidden hover:bg-slate-800 text-white text-xs font-black rounded-xl shadow-md transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-xs text-emerald-400">done_all</span>
                  Save Active Changes
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar Reports & Visual Screenshots Uploader (5 columns) */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Mockup Simulator Frame toggle tab */}
          <div className="bg-white/40 p-1 rounded-2xl border border-white/60 flex relative shadow-xs select-none">
            <button
              onClick={() => {
                setActivePreviewTab('product');
                triggerToast('Previewing App product page', 'info');
              }}
              className={`flex-1 py-3 text-xs font-black rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer leading-none ${
                activePreviewTab === 'product'
                  ? 'bg-white shadow-md text-slate-800'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <span className="material-symbols-outlined text-sm leading-none">phone_iphone</span>
              Store Page Preview
            </button>
            <button
              onClick={() => {
                setActivePreviewTab('search');
                triggerToast('Previewing organic Search rankings SERP', 'info');
              }}
              className={`flex-1 py-3 text-xs font-black rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer leading-none ${
                activePreviewTab === 'search'
                  ? 'bg-white shadow-md text-slate-800'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <span className="material-symbols-outlined text-sm leading-none">search</span>
              Keyword SERP Mock
            </button>
          </div>

          {/* Interactive Live Mockup Device Frame */}
          <div className="bg-slate-950 rounded-[3rem] border-[10px] border-slate-900 p-4 relative shadow-2xl overflow-hidden min-h-[510px]">
            {/* Phone notch details */}
            <div className="absolute top-4 left-1/2 -translate-x-1/2 w-32 h-6 bg-slate-900 rounded-full z-40 flex items-center justify-center">
              <span className="w-2.5 h-2.5 rounded-full bg-slate-950 mr-4"></span>
              <span className="w-12 h-1 bg-slate-950 rounded-full"></span>
            </div>

            {/* Inner Phone Content */}
            <div className="bg-slate-50 min-h-[460px] max-h-[520px] rounded-[2rem] overflow-y-auto scrollbar-hide pt-6 text-slate-800 text-left relative z-20">
              {/* Native header style for selected OS Platform */}
              <div className="px-5 py-2.5 bg-white/95 sticky top-0 flex justify-between items-center border-b border-slate-100 z-30 select-none font-sans">
                <span className="text-[10px] font-black">9:41 AM</span>
                <div className="flex gap-1 items-center">
                  <span className="material-symbols-outlined text-[11px] leading-none">signal_cellular_4_bar</span>
                  <span className="material-symbols-outlined text-[11px] leading-none">wifi</span>
                  <span className="material-symbols-outlined text-[14px] leading-none">battery_5_bar</span>
                </div>
              </div>

              <AnimatePresence mode="wait">
                {activePreviewTab === 'product' ? (
                  /* 1. App Store Store Page Mockup rendering */
                  <motion.div
                    key="product-tab"
                    initial={{ opacity: 0, x: -15 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 15 }}
                    transition={{ duration: 0.25 }}
                    className="p-5 space-y-5"
                  >
                    {/* Top header row */}
                    <div className="flex items-start gap-4">
                      <PremiumAppIcon name={title} iconSymbol={selectedApp.iconName || 'edit'} className="w-18 h-18 shadow-md rounded-[20px] flex-shrink-0 border-white/40" />
                      <div className="min-w-0 flex-1 space-y-1">
                        <h4 className="font-headline font-black text-slate-900 text-sm sm:text-base leading-none truncate">{title || 'Premium App'}</h4>
                        <p className="text-[10px] font-bold text-slate-400 truncate leading-none mt-1">{subtitle || 'Your subtitle here'}</p>
                        <div className="flex items-center gap-2 pt-2 select-none">
                          <button className="px-5 py-1.5 rounded-full bg-primary hover:bg-primary-hover text-white font-black text-[9px] uppercase shadow-xs leading-none">
                            GET
                          </button>
                          <span className="text-[8px] font-bold text-slate-400 uppercase tracking-tight">In-App Purchase</span>
                        </div>
                      </div>
                    </div>

                    {/* Simulated Ratings grid */}
                    <div className="grid grid-cols-3 gap-2 divide-x divide-slate-100 py-2 border-y border-slate-100/60 text-center select-none font-semibold">
                      <div>
                        <p className="text-xs font-black text-slate-800 leading-none">4.9</p>
                        <span className="text-[8px] tracking-wide text-amber-500 font-black block mt-1">★★★★★</span>
                      </div>
                      <div>
                        <p className="text-xs font-black text-slate-800 leading-none">#10</p>
                        <span className="text-[8px] text-slate-400 uppercase font-black tracking-tight block mt-1">Category</span>
                      </div>
                      <div>
                        <p className="text-xs font-black text-slate-800 leading-none">4+</p>
                        <span className="text-[8px] text-slate-400 uppercase font-black tracking-tight block mt-1">Age</span>
                      </div>
                    </div>

                    {/* Horizontal Scrollable Screenshots Carousel */}
                    <div className="space-y-2 select-none">
                      <h5 className="text-[9px] font-mono font-extrabold text-slate-400 uppercase tracking-widest">Screenshots Carousel</h5>
                      {uploadedScreens.length === 0 ? (
                        <div className="h-32 bg-white/70 rounded-2xl border border-dashed border-slate-200/80 flex flex-col items-center justify-center p-4 text-center">
                          <span className="material-symbols-outlined text-slate-300 text-xl font-bold mb-1">image</span>
                          <span className="text-[9px] text-slate-400 font-bold block">No screenshots, upload below</span>
                        </div>
                      ) : (
                        <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
                          {uploadedScreens.map((src, i) => (
                            <div
                              key={i}
                              onClick={() => setSelectedScreenshotForLightbox(src)}
                              className="relative w-20 h-40 rounded-xl overflow-hidden border border-slate-100 flex-shrink-0 cursor-zoom-in hover:brightness-95 transition-all shadow-md group"
                            >
                              <img src={src} referrerPolicy="no-referrer" alt="iPhone Preview mockup" className="w-full h-full object-cover" />
                              <div className="absolute inset-0 bg-black/5 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs">
                                <span className="material-symbols-outlined text-[16px]">zoom_in</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* App Description view block */}
                    <div className="space-y-2">
                      <h5 className="text-[9px] font-mono font-extrabold text-slate-400 uppercase tracking-widest">Description Preview</h5>
                      <div className="p-4 bg-white border border-slate-100 rounded-2xl shadow-xs">
                        <p className="text-[10px] text-slate-600 leading-relaxed font-semibold whitespace-pre-line line-clamp-5">
                          {description || 'Provide listing description parameters inside the inputs to simulate organic app store keywords indexing.'}
                        </p>
                        <button className="text-[9px] font-bold text-primary mt-2 select-none leading-none">Read More</button>
                      </div>
                    </div>
                  </motion.div>
                ) : (
                  /* 2. Keyword SERP Search Mockup rendering */
                  <motion.div
                    key="search-tab"
                    initial={{ opacity: 0, x: 15 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -15 }}
                    transition={{ duration: 0.25 }}
                    className="p-4 space-y-4"
                  >
                    <div className="relative">
                      <input
                        disabled
                        type="text"
                        value={keywordList[0] || 'workout tracker'}
                        className="w-full bg-slate-100 rounded-xl py-2 pl-9 pr-3 text-[10px] font-bold text-slate-700 pointer-events-none border border-slate-200/50"
                      />
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-[13px] text-slate-400">search</span>
                    </div>

                    {/* Live Search Result Widget */}
                    <div className="bg-white rounded-[1.5rem] p-4 border border-slate-100 shadow-md space-y-3 mt-3">
                      {/* Top title area */}
                      <div className="flex gap-3 items-center">
                        <PremiumAppIcon name={title} iconSymbol={selectedApp.iconName || 'edit'} className="w-12 h-12 shadow-sm rounded-xl flex-shrink-0" />
                        <div className="min-w-0 flex-1">
                          <h4 className="text-[11px] font-black text-slate-900 truncate leading-tight">{title || 'Premium App'}</h4>
                          <p className="text-[9px] font-semibold text-slate-400 truncate mt-0.5 leading-none">{subtitle || 'Short tagline'}</p>
                          <div className="flex items-center gap-1 mt-1.5 font-mono text-[8px] font-bold text-slate-400">
                            <span className="text-amber-500 font-extrabold pb-0.5">★★★★★</span>
                            <span>•</span>
                            <span 
                              className="cursor-help font-bold text-slate-500 hover:text-slate-700 transition-colors"
                              title="Based on publicly available app store signals and install ranges."
                            >
                              Est. Reach: {getEstimatedRange(selectedApp.downloads || '10K')}
                            </span>
                          </div>
                        </div>
                        <button className="px-3.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-black text-[8px] uppercase tracking-wider leading-none">
                          GET
                        </button>
                      </div>

                      {/* Screenshot triplets mockup preview */}
                      <div className="grid grid-cols-3 gap-2 pt-1 font-semibold text-center select-none">
                        {uploadedScreens.map((src, i) => (
                          <div key={i} className="aspect-[9/16] rounded-xl overflow-hidden border border-slate-100 shadow-inner">
                            <img src={src} referrerPolicy="no-referrer" alt="Mock screenshot preview" className="w-full h-full object-cover pointer-events-none" />
                          </div>
                        )).slice(0, 3)}
                        {uploadedScreens.length < 3 && (
                          Array.from({ length: 3 - uploadedScreens.length }).map((_, missingIdx) => (
                            <div key={missingIdx} className="aspect-[9/16] bg-slate-50/50 rounded-xl border border-dashed border-slate-200/80 flex flex-col items-center justify-center p-1">
                              <span className="className material-symbols-outlined text-slate-300 text-xs mb-1">image</span>
                              <span className="text-[6px] font-mono text-slate-400 font-extrabold uppercase leading-tight">Asset Required</span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            
            {/* Phone Gloss Accent Shine */}
            <div className="absolute inset-y-0 right-0 w-1/3 bg-gradient-to-r from-transparent via-white/5 to-transparent pointer-events-none z-30 transform skew-x-12"></div>
          </div>

          {/* Organic Keyword Density Scan Report card */}
          <div className="glass-card p-6 rounded-[2rem] border-white/80 space-y-4 relative shadow-sm">
            <h3 className="font-headline font-black text-slate-800 text-sm flex items-center gap-2 select-none">
              <span className="material-symbols-outlined text-primary text-sm font-extrabold animate-pulse">timeline</span>
              ASO Crawler Keyword Density scanner
            </h3>

            <div className="space-y-3">
              {dynamicKeywordCounts.length === 0 ? (
                <div className="text-center p-5 bg-slate-50/50 border border-slate-200/40 rounded-2xl text-[11px] text-slate-450 font-bold leading-relaxed select-none">
                  Inject searchable keyword strings above to run crawlers and check compliance thresholds.
                </div>
              ) : (
                dynamicKeywordCounts.map((rep, idx) => {
                  let alertLevel: 'safe' | 'low' | 'excess' = 'safe';
                  if (rep.count === 0) alertLevel = 'low';
                  else if (rep.count > 6) alertLevel = 'excess';

                  return (
                    <div key={idx} className="flex justify-between items-center text-xs p-3.5 bg-white/45 border border-slate-100 rounded-xl hover:bg-white/70 transition-all shadow-xs">
                      <div className="space-y-0.5">
                        <span className="font-bold text-slate-800 font-mono">#{rep.keyword}</span>
                        {alertLevel === 'low' && (
                          <span className="text-[9px] text-amber-600 font-black flex items-center gap-0.5 leading-none">
                            <span className="w-1 h-1 rounded-full bg-amber-500 animate-pulse"></span>
                            Missing index penalty risk
                          </span>
                        )}
                        {alertLevel === 'excess' && (
                          <span className="text-[9px] text-rose-500 font-black flex items-center gap-0.5 leading-none">
                            <span className="w-1 h-1 rounded-full bg-rose-500 animate-ping"></span>
                            Keyword stuffing warning trigger
                          </span>
                        )}
                        {alertLevel === 'safe' && (
                          <span className="text-[9px] text-emerald-600 font-black flex items-center gap-0.5 leading-none">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                            ASO density optimal
                          </span>
                        )}
                      </div>
                      
                      <span className={`font-mono text-xs font-black min-w-[28px] h-7 px-2 rounded-lg flex items-center justify-center border shadow-xs select-none ${
                        alertLevel === 'low'
                          ? 'bg-amber-50 border-amber-200 text-amber-600'
                          : alertLevel === 'excess'
                          ? 'bg-rose-50 border-rose-200 text-rose-600'
                          : 'bg-primary/5 border-primary/15 text-primary'
                      }`}>
                        x{rep.count}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Screenshot Gallery simulator */}
          <div className="glass-card p-6 rounded-[2rem] border-white/80 space-y-4 shadow-sm">
            <h3 className="font-headline font-black text-slate-800 text-sm flex justify-between items-center select-none">
              <span>App Store Visual Deliverables ({uploadedScreens.length})</span>
            </h3>

            {/* Drop / Select container */}
            <div className="relative border border-dashed border-[#c7c4d7] hover:border-primary/50 rounded-2xl p-6 text-center bg-white/10 hover:bg-white/30 transition-all cursor-pointer group flex flex-col items-center">
              <input
                type="file"
                multiple
                accept="image/*"
                onChange={handleScreenshotUpload}
                className="absolute inset-0 opacity-0 cursor-pointer"
              />
              <span className="material-symbols-outlined text-3xl text-slate-400 group-hover:text-primary transition-colors font-bold mb-2">
                cloud_upload
              </span>
              <p className="text-xs font-bold text-slate-700">Drag & Drop visual panels</p>
              <p className="text-[9px] text-slate-400 font-bold mt-1">Accepts PNG, JPG, or HEIC visual drafts</p>
            </div>

            {/* Gallery list preview */}
            {uploadedScreens.length > 0 && (
              <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide select-none pt-2 border-t border-slate-100">
                {uploadedScreens.map((src, i) => (
                  <div key={i} className="relative w-20 h-40 rounded-2xl border border-white/80 overflow-hidden flex-shrink-0 shadow-md group transition-transform hover:scale-[1.02]">
                    <img src={src} referrerPolicy="no-referrer" alt="Screen Preview" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removeScreenshot(i)}
                      className="absolute top-2 right-2 w-6 h-6 bg-slate-900/70 hover:bg-slate-950 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer border border-white/10"
                    >
                      <span className="material-symbols-outlined text-[10px] font-bold leading-none">close</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}
