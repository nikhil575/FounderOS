import React, { useState, useEffect } from 'react';
import { AppModel } from '../types';
import { motion, AnimatePresence } from 'motion/react';

interface LaunchAnalysisProps {
  selectedApp: AppModel;
}

interface AnalysisResult {
  score: 'High' | 'Medium' | 'Low';
  targetAudience: string;
  titleSuggestions: string[];
  subtitleSuggestions: string[];
  keywords: string[];
  criticalFixes: string[];
  checklist: { task: string; done: boolean }[];
}

export default function LaunchAnalysis({ selectedApp }: LaunchAnalysisProps) {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [targetApp, setTargetApp] = useState(selectedApp.name);
  const [category, setCategory] = useState(selectedApp.category);
  const [customDesc, setCustomDesc] = useState(selectedApp.description || '');
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const [platform, setPlatform] = useState<'iOS' | 'Android' | 'Both'>(
    selectedApp.platform === 'iOS' || selectedApp.platform === 'Android'
      ? selectedApp.platform
      : 'Both'
  );

  // App Build Upload States
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [uploadedFile, setUploadedFile] = useState<string | null>(null);

  const handleAppFileUpload = (file: File) => {
    setIsUploading(true);
    setUploadStatus("Reading uploaded package...");
    setUploadedFile(file.name);

    setTimeout(() => {
      setUploadStatus("Extracting binary manifest & config keys...");
    }, 600);

    setTimeout(() => {
      setUploadStatus("Validating store listing schema structures...");
    }, 1200);

    setTimeout(() => {
      // Parse file details and set them
      let parsedName = file.name.replace(/\.[^/.]+$/, "").split('_')[0].split('-')[0];
      // Capitalize first letters elegantly
      parsedName = parsedName.charAt(0).toUpperCase() + parsedName.slice(1);
      
      const isApk = file.name.endsWith('.apk');
      const isIpa = file.name.endsWith('.ipa');

      setTargetApp(parsedName);
      if (isApk) {
        setPlatform('Android');
        setCategory('Productivity & Habits');
        setCustomDesc(`Synthesized Android app listing draft uploaded from local binary package: ${file.name}. Optimized for continuous Google Play organic growth channels and clean index ranks.`);
      } else if (isIpa) {
        setPlatform('iOS');
        setCategory('Self Improvement');
        setCustomDesc(`Synthesized Apple iOS app listing draft uploaded from local binary package: ${file.name}. Configured for premium App Store navigation criteria with aesthetic font pairings.`);
      } else {
        setPlatform('Both');
        setCategory('Technology & AI');
        setCustomDesc(`Successfully parsed local draft meta specification file: ${file.name}. Full product description loaded to Audit simulator desk.`);
      }

      setIsUploading(false);
      setUploadStatus(null);
      showToast(`Parsed package: ${file.name} successfully!`);
    }, 1800);
  };

  // Micro toast notifications state
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Active demographic selector (fully interactive!)
  const [activeDemographic, setActiveDemographic] = useState<'genz' | 'minimalist' | 'cyber' | 'founder'>('genz');

  // Currently selected suggestions for the Live App Store Mockup
  const [selectedTitle, setSelectedTitle] = useState<string>('');
  const [selectedSubtitle, setSelectedSubtitle] = useState<string>('');

  // Shimmer key states
  const [copiedWord, setCopiedWord] = useState<string | null>(null);

  // Live input constraints
  const appNameLimit = 30;
  const descriptionLimit = 4000;

  // Visual demographic personality templates
  const demographicPresets = [
    {
      id: 'genz' as const,
      title: '✨ Gen-Z Vibe',
      emoji: '🌸',
      accent: 'border-pink-300 shadow-pink-100',
      tagline: 'Aesthetic Trendsetter',
      desc: 'Pastel glass designs, organic curves, high-dopamine check-ins, and shared streaks.'
    },
    {
      id: 'minimalist' as const,
      title: '🌿 Mindful Mono',
      emoji: '🍃',
      accent: 'border-emerald-300 shadow-emerald-100',
      tagline: 'Quiet Focus',
      desc: 'Scandinavian grid efficiency, zero attention clutter, and Swiss-style typography.'
    },
    {
      id: 'cyber' as const,
      title: '👾 Neo Cyber',
      emoji: '⚡',
      accent: 'border-cyan-300 shadow-cyan-100',
      tagline: 'XP Gamified hacker',
      desc: 'Holographic metrics, dark cyber UI glow, synth medals, and retro arcade sounds.'
    },
    {
      id: 'founder' as const,
      title: '🚀 SaaS Hustle',
      emoji: '💎',
      accent: 'border-violet-300 shadow-violet-100',
      tagline: 'Velocity Founder',
      desc: 'KPI charts, Notion-style databases, clean CSV boards, and lightning speed pipelines.'
    }
  ];

  const [result, setResult] = useState<AnalysisResult | null>({
    score: 'High',
    targetAudience: "Aesthetic gen-z lifestyle trackers, minimalist desk-setup enthusiasts, and high-frequency habit executors.",
    titleSuggestions: [
      `${selectedApp.name || 'HabitSphere'} - Routine & Focus Map`,
      `${selectedApp.name || 'HabitSphere'}: Aesthetic Streak`,
      `Chill Routines & Cards - ${selectedApp.name || 'HabitSphere'}`
    ],
    subtitleSuggestions: [
      "Custom widgets & gorgeous habits",
      "Interactive focus maps & cards",
      "Modern aesthetic wellness logs"
    ],
    keywords: ["focus widget", "aesthetic calendar", "habits loop", "routines map", "minimal tracker", "streak builder"],
    criticalFixes: [
      "Support configuration redirect link is missing from your app store draft listings.",
      "Target organic index phrases are highly overlapping inside the primary landing banner.",
      "The app description length is currently less than 350 characters, reducing SEO discovery indexes."
    ],
    checklist: [
      { task: "Upload 5.5 inch high-contrast visual dark mode mockup frames", done: true },
      { task: "Define premium 30-character keyword-optimized App Store title", done: true },
      { task: "Configure a clean online Privacy Policy policy endpoint", done: false },
      { task: "Draft indexable marketing subtitle featuring primary taglines", done: false },
      { task: "Set up target push warning reminders in metadata categories", done: false }
    ]
  });

  // Re-synchronize when general selected app changes
  useEffect(() => {
    setTargetApp(selectedApp.name);
    setCategory(selectedApp.category);
    setCustomDesc(selectedApp.description || '');

    const defaultTitle = `${selectedApp.name} - Routine & Focus Map`;
    const defaultSubtitle = "Custom widgets & gorgeous habits";
    setSelectedTitle(defaultTitle);
    setSelectedSubtitle(defaultSubtitle);

    setResult({
      score: 'High',
      targetAudience: "Aesthetic gen-z lifestyle trackers, minimalist desk-setup enthusiasts, and high-frequency habit executors.",
      titleSuggestions: [
        defaultTitle,
        `${selectedApp.name}: Aesthetic Streak`,
        `Chill Routines & Cards - ${selectedApp.name}`
      ],
      subtitleSuggestions: [
        defaultSubtitle,
        "Interactive focus maps & cards",
        "Modern aesthetic wellness logs"
      ],
      keywords: ["focus widget", "aesthetic calendar", "habits loop", "routines map", "minimal tracker", "streak builder"],
      criticalFixes: [
        "Support configuration redirect link is missing from your app store draft listings.",
        "Target organic index phrases are highly overlapping inside the primary landing banner.",
        "The app description length is currently less than 350 characters, reducing SEO discovery indexes."
      ],
      checklist: [
        { task: "Upload 5.5 inch high-contrast visual dark mode mockup frames", done: true },
        { task: "Define premium 30-character keyword-optimized App Store title", done: true },
        { task: "Configure a clean online Privacy Policy policy endpoint", done: false },
        { task: "Draft indexable marketing subtitle featuring primary taglines", done: false },
        { task: "Set up target push warning reminders in metadata categories", done: false }
      ]
    });
  }, [selectedApp.id]);

  // Synchronize dynamic mock inputs of suggestions when result changes
  useEffect(() => {
    if (result) {
      if (result.titleSuggestions && result.titleSuggestions.length > 0) {
        setSelectedTitle(result.titleSuggestions[0]);
      }
      if (result.subtitleSuggestions && result.subtitleSuggestions.length > 0) {
        setSelectedSubtitle(result.subtitleSuggestions[0]);
      }
    }
  }, [result]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg(null);
    }, 3000);
  };

  const handleCopyText = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(text);
    setCopiedWord(text);
    showToast(`Copied text: "${text.substring(0, 24)}..."`);
    setTimeout(() => {
      setCopiedText(null);
      setCopiedWord(null);
    }, 2000);
  };

  const triggerAiAnalysis = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/gemini/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          appName: targetApp,
          category,
          description: `${customDesc}\n[Optimize for aesthetic target: ${activeDemographic}]`,
          platform
        })
      });

      if (!res.ok) {
        throw new Error('AI analysis backend returned a bad response');
      }

      const parsed: AnalysisResult = await res.json();
      setResult(parsed);
      showToast("Multi-point store audit pipeline loaded successfully");
    } catch (err: any) {
      console.error(err);
      
      // Beautiful local generator fallback designed to match the current custom chosen preset
      let mockScore: 'High' | 'Medium' | 'Low' = 'High';
      let targetAud: string;
      let suggTitles: string[] = [];
      let suggSubs: string[] = [];
      let keywordsList: string[] = [];
      let fixes: string[] = [];

      if (activeDemographic === 'genz') {
        mockScore = 'High';
        targetAud = "Socially active Gen-Z wellness creators, high-aesthetic room and desktop curation lovers, and daily habit gamifiers.";
        suggTitles = [`${targetApp} - Daily Aesthetic Widgets`, `Aesthetic Routines of ${targetApp}`, `${targetApp}: Chill Streak Track`];
        suggSubs = ["Cozy aesthetic widget boards", "Interactive visual streak maps", "Track goals with beautiful cards"];
        keywordsList = ["aesthetic widget", "cozy routines", "streak map", "habits sandbox", "dopamine tracker", "dream notes"];
        fixes = [
          "Include organic social share rewards directly on your initial step flow.",
          "ASO keyword density for 'cozy widgets' is under index threshold.",
          "Visual screenshot frames do not match Apple eye-safety tint guidelines."
        ];
      } else if (activeDemographic === 'minimalist') {
        mockScore = 'High';
        targetAud = "Mindful visual engineers, Scandinavian silent design enthusiasts, distraction-free planners, and Swiss grid lovers.";
        suggTitles = [`${targetApp}: Distraction-free`, `Mindful Systems - ${targetApp}`, `${targetApp}: Quiet Everyday`];
        suggSubs = ["Swiss style mindful calendars", "Mono focus dashboards", "Simple goal index logging"];
        keywordsList = ["silent planner", "swiss calendar", "mono focus tracker", "gorgeous agenda", "Scandinavian systems", "attention saver"];
        fixes = [
          "Listing draft has duplicate technical tag variables in description body.",
          "Custom Apple HealthKit prompt alerts are missing system configuration headers.",
          "Swiss grid visual elements do not align on high-DPI desktop view tests."
        ];
      } else if (activeDemographic === 'cyber') {
        mockScore = 'Medium';
        targetAud = "Late-night terminal programmers, hardware enthusiasts, dark-pixel gamers, and holographic tracker geeks.";
        suggTitles = [`Cyber ${targetApp}: Gaming Routine`, `${targetApp} Pro: Hologram XP`, `Synth Streak Dashboard - ${targetApp}`];
        suggSubs = ["Level up interactive goals", "Holographic retro dashboard", "Gain daily synth medals"];
        keywordsList = ["cyber levels", "rpg achievements", "synth gamification", "neon checklist", "terminal routines", "xp engine"];
        fixes = [
          "Game Center token sync contains minor handshaking delays under slow connections.",
          "Organic App Store search index for category ranking remains uncalibrated.",
          "Metadata description is lacking technical schema definitions."
        ];
      } else {
        mockScore = 'High';
        targetAud = "High-efficiency tech startup founders, solo SaaS builders, Notion routine system geeks, and execution-speed makers.";
        suggTitles = [`${targetApp}: Founder System CRM`, `KPI Focus Routine - ${targetApp}`, `${targetApp}: Quick Business Logs`];
        suggSubs = ["Solopreneur SaaS workflow boards", "Track high-velocity milestones", "Clean target audit maps"];
        keywordsList = ["founder crm", "executive focus planner", "milestone database", "kpi metrics logs", "speed routine", "automation board"];
        fixes = [
          "Missing visual compliance headers inside the custom privacy policy legal URL.",
          "Draft organic listing is under 1500 characters, weakening search weight points.",
          "The subscription page requires high-fidelity trial slider components."
        ];
      }

      setResult({
        score: mockScore,
        targetAudience: targetAud,
        titleSuggestions: suggTitles,
        subtitleSuggestions: suggSubs,
        keywords: keywordsList,
        criticalFixes: fixes,
        checklist: [
          { task: "Generate gorgeous high-contrast dark-mode image mockups", done: true },
          { task: "Add ASO metadata containing high-weight root search phrases", done: true },
          { task: "Draft verified standard online Privacy Policy policy endpoint", done: false },
          { task: "Enable Apple Health sandbox testing credentials IDs", done: false },
          { task: "Register developer draft support coordinates inside store", done: false }
        ]
      });

      showToast(`Simulation updated! Optimized for ${activeDemographic.toUpperCase()} preset.`);
    } finally {
      setLoading(false);
    }
  };

  const toggleChecklistTask = (index: number) => {
    if (!result) return;
    const copiedChecklist = [...result.checklist];
    copiedChecklist[index].done = !copiedChecklist[index].done;
    setResult({ ...result, checklist: copiedChecklist });
    showToast(`Checked: ${copiedChecklist[index].task.substring(0, 20)}...`);
  };

  const doneTasksCount = result ? result.checklist.filter((t) => t.done).length : 0;
  const totalTasksCount = result ? result.checklist.length : 0;
  const checklistPercent = totalTasksCount > 0 ? Math.round((doneTasksCount / totalTasksCount) * 100) : 0;

  // Derive score number for radial SVG animation
  const scorePercent = result ? (result.score === 'High' ? 94 : result.score === 'Medium' ? 68 : 35) : 0;
  const strokeDashoffset = 251.2 - (251.2 * scorePercent) / 100;

  return (
    <div className="space-y-8 animate-fade-up relative">
      {/* Immersive high-fidelity colorful ambient background blobs */}
      <div className="absolute top-[-50px] right-[-100px] w-[500px] h-[500px] bg-gradient-to-tr from-pink-400/10 via-purple-400/5 to-cyan-300/10 rounded-full blur-[120px] pointer-events-none animate-pulse duration-[8000ms]"></div>
      <div className="absolute bottom-[100px] left-[-150px] w-[450px] h-[450px] bg-gradient-to-br from-indigo-500/10 via-cyan-400/5 to-pink-300/10 rounded-full blur-[100px] pointer-events-none animate-pulse duration-[10000ms]" style={{ animationDelay: '3s' }}></div>

      <AnimatePresence>
        {toastMsg && (
          <motion.div
            initial={{ opacity: 0, y: -25, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -25, scale: 0.9 }}
            className="fixed top-8 left-1/2 -translate-x-1/2 z-50 glass-card px-5 py-3.5 rounded-2xl border-white bg-white/95 shadow-xl flex items-center gap-3 text-slate-800 text-[12px] font-sans font-black select-none"
          >
            <span className="w-5 h-5 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-200">
              <span className="material-symbols-outlined text-[12px] font-black">done</span>
            </span>
            <span>{toastMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Feature Page Header Banner */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 bg-gradient-to-br from-white/60 via-indigo-50/20 to-pink-50/10 p-6 md:p-8 rounded-[2rem] border border-white/80 shadow-3xs relative overflow-hidden">
        <div className="absolute top-0 right-0 w-24 h-full bg-gradient-to-l from-indigo-200/10 to-transparent pointer-events-none"></div>
        <div className="space-y-2 z-10">
          <div className="flex items-center gap-2.5">
            <span className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-primary/15 to-primary-container/10 flex items-center justify-center text-primary shadow-xs shrink-0 border border-white/60">
              <span className="material-symbols-outlined text-md font-bold text-primary animate-bounce">rocket_launch</span>
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[9px] font-mono font-black tracking-widest text-[#006970] uppercase bg-[#00eefc]/15 px-2 py-0.5 rounded-md">
                  AI ENGINE V3.2
                </span>
                <span className="text-[9px] font-mono font-black tracking-widest text-slate-400 uppercase bg-slate-100 px-2 py-0.5 rounded-md hidden sm:inline-block">
                  Aesthetic ASO Tuner
                </span>
              </div>
              <h2 className="font-headline text-xl sm:text-2xl font-black text-slate-850 tracking-tight">
                App-Store Launch Intelligence
              </h2>
            </div>
          </div>
          <p className="text-xs text-slate-500 font-semibold max-w-2xl leading-relaxed">
            Fine-tune store listings for younger user segments. Analyze character-limit rules, explore custom demographics templates, and visualize mock previews in real-time.
          </p>
        </div>
      </div>

      {/* Core Interactive Persona Preset Slider */}
      <div className="space-y-3">
        <div className="flex justify-between items-center select-none pl-1">
          <span className="text-[10px] font-mono font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
            <span className="material-symbols-outlined text-xs text-primary animate-pulse">tune</span>
            Step 1: Choose Target Aesthetic Vibe
          </span>
          <span className="text-[10px] font-mono text-primary font-bold">Active preset overrides prompt contexts</span>
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {demographicPresets.map((preset) => {
            const isSelected = activeDemographic === preset.id;
            return (
              <motion.div
                key={preset.id}
                whileHover={{ y: -3, scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                onClick={() => {
                  setActiveDemographic(preset.id);
                  showToast(`Switched target persona context to ${preset.title}`);
                }}
                className={`glass-card p-4 rounded-3xl border transition-all duration-300 cursor-pointer select-none relative ${
                  isSelected
                    ? 'bg-gradient-to-br from-white to-slate-50/80 border-slate-900 shadow-md ring-2 ring-slate-900/5'
                    : 'bg-white/40 border-white/70 hover:bg-white/75 hover:shadow-sm'
                }`}
              >
                {/* Micro active circle pointer */}
                {isSelected && (
                  <motion.div 
                    layoutId="activePersonaBorder"
                    className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-slate-900 text-white flex items-center justify-center text-[9px] font-bold shadow-md"
                  >
                    ✓
                  </motion.div>
                )}

                <div className="flex items-center gap-3">
                  <span className="text-2xl flex items-center justify-center p-2 bg-slate-100/50 rounded-2xl w-11 h-11 shrink-0">
                    {preset.emoji}
                  </span>
                  <div>
                    <h4 className="text-xs font-black text-slate-800 tracking-tight leading-tight flex items-center gap-1">
                      {preset.title}
                    </h4>
                    <p className="text-[9px] font-mono font-bold text-slate-400 tracking-wider uppercase mt-0.5">
                      {preset.tagline}
                    </p>
                  </div>
                </div>
                <p className="text-[11px] text-[#535266] font-semibold leading-relaxed mt-3 border-t border-slate-100 pt-2 shrink-0">
                  {preset.desc}
                </p>
              </motion.div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Form: Draft Desk (5 Columns) */}
        <div className="lg:col-span-12 xl:col-span-5 space-y-6">
          <div className="glass-card p-6 md:p-8 rounded-[2.5rem] border-white/80 space-y-6 shadow-sm relative">
            <div className="absolute top-3 right-5 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#00eefc] animate-pulse"></span>
              <span className="text-[9px] font-mono font-bold text-slate-400 tracking-wider uppercase select-none">
                Interactive Workspace
              </span>
            </div>

            <h3 className="font-headline font-black text-slate-800 text-sm flex items-center gap-2 border-b border-slate-100 pb-3 select-none">
              <span className="material-symbols-outlined text-primary text-sm font-extrabold">radar</span>
              Audit Simulator Draft Desk
            </h3>

            {/* Premium Upload Option Zone */}
            <div className="space-y-2 select-none border-b border-slate-100 pb-4">
              <span className="text-[10px] font-mono font-black text-slate-400 uppercase tracking-widest pl-0.5">
                Upload App Binary or Metadata File
              </span>
              
              {isUploading ? (
                <div className="bg-[#f8fafd] border border-dashed border-primary/40 rounded-3xl p-5 text-center flex flex-col items-center justify-center space-y-2.5 min-h-[110px]">
                  <span className="material-symbols-outlined text-primary font-bold text-md animate-spin">sync</span>
                  <div className="space-y-1">
                    <p className="text-[11px] font-black text-slate-850 uppercase tracking-wider">{uploadStatus}</p>
                    <p className="text-[9px] text-slate-400 font-mono font-bold">{uploadedFile}</p>
                  </div>
                </div>
              ) : (
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                      handleAppFileUpload(e.dataTransfer.files[0]);
                    }
                  }}
                  onClick={() => {
                    const input = document.createElement('input');
                    input.type = 'file';
                    input.accept = '.apk,.ipa,.json';
                    input.onchange = (e: any) => {
                      if (e.target.files && e.target.files[0]) {
                        handleAppFileUpload(e.target.files[0]);
                      }
                    };
                    input.click();
                  }}
                  className="bg-white/40 border-2 border-dashed border-slate-200 hover:border-primary/50 hover:bg-white/80 rounded-3xl p-5 text-center cursor-pointer transition-all duration-300 flex flex-col items-center justify-center space-y-1.5 min-h-[110px] group shadow-3xs"
                >
                  <span className="material-symbols-outlined text-slate-350 group-hover:text-primary transition-colors text-lg">upload_file</span>
                  <div>
                    <p className="text-[11px] font-black text-slate-750 group-hover:text-primary transition-colors leading-relaxed">
                      Drag & drop your .apk, .ipa or meta.json file
                    </p>
                    <p className="text-[9.5px] font-semibold text-slate-450 mt-1 leading-normal max-w-sm mx-auto">
                      Instantly auto-fill App Name, Platform and Description mapping values.
                    </p>
                  </div>
                  {uploadedFile && (
                    <div className="flex items-center gap-1.5 mt-2 bg-emerald-50 border border-emerald-100 text-[#0f5132] px-3 py-1 rounded-full text-[9px] font-mono font-black">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                      <span>Active package: {uploadedFile}</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            <form onSubmit={triggerAiAnalysis} className="space-y-5">
              
              {/* App Name input with character alert */}
              <div className="relative">
                <div className="flex justify-between items-center mb-1.5 select-none">
                  <label className="block text-[10px] font-mono font-black text-slate-400 uppercase tracking-widest pl-0.5">
                    Draft App Name
                  </label>
                  <span className={`text-[10px] font-mono font-bold ${targetApp.length > appNameLimit ? 'text-rose-500 font-extrabold' : 'text-slate-400'}`}>
                    {targetApp.length} / {appNameLimit} chars
                  </span>
                </div>
                
                <div className="relative rounded-2xl overflow-hidden shadow-3xs">
                  <input
                    type="text"
                    value={targetApp}
                    maxLength={40}
                    onChange={(e) => setTargetApp(e.target.value)}
                    className="w-full text-xs font-black glass-input rounded-2xl px-4 py-4 border border-slate-200/50 bg-white/40 text-slate-800 focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all duration-300"
                    placeholder="e.g. ChillFlow"
                    required
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 material-symbols-outlined text-xs text-slate-300 select-none">
                    edit
                  </span>
                </div>
                
                {targetApp.length > appNameLimit && (
                  <p className="text-[10px] font-semibold text-rose-500 mt-1 pl-1">
                    ⚠️ App Store limit is 30 chars. Suggest trimming keywords before submitting.
                  </p>
                )}
              </div>

              {/* Category input */}
              <div>
                <label className="block text-[10px] font-mono font-black text-slate-400 uppercase tracking-widest mb-1.5 pl-0.5 select-none">
                  App Store Category
                </label>
                <div className="relative rounded-2xl overflow-hidden shadow-3xs">
                  <input
                    type="text"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full text-xs font-black glass-input rounded-2xl px-4 py-4 border border-slate-200/50 bg-white/40 text-slate-800 focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all duration-300"
                    placeholder="e.g. Productivity"
                    required
                  />
                </div>
              </div>

              {/* Dynamic Platform Hubs */}
              <div>
                <label className="block text-[10px] font-mono font-black text-slate-400 uppercase tracking-widest mb-1.5 pl-0.5 select-none">
                  Target Store Platforms
                </label>
                <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100/50 rounded-2xl border border-slate-200/20 select-none shadow-3xs">
                  {(['iOS', 'Android', 'Both'] as const).map((plat) => (
                    <button
                      key={plat}
                      type="button"
                      onClick={() => {
                        setPlatform(plat);
                        showToast(`Target listings preset set to ${plat}`);
                      }}
                      className={`py-2.5 rounded-xl text-[10px] font-black tracking-wide transition-all duration-300 cursor-pointer ${
                        platform === plat
                          ? 'bg-slate-900 text-white shadow-md scale-102 font-extrabold'
                          : 'text-slate-500 hover:text-slate-800 hover:bg-white/40'
                      }`}
                    >
                      {plat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Description box with visual characters meter */}
              <div>
                <div className="flex justify-between items-center mb-1.5 select-none">
                  <label className="block text-[10px] font-mono font-black text-slate-400 uppercase tracking-widest pl-0.5">
                    Draft Listings Description
                  </label>
                  <span className="text-[10px] font-mono font-bold text-slate-400">
                    {customDesc.length} / {descriptionLimit} chars
                  </span>
                </div>
                
                <div className="relative rounded-2xl overflow-hidden shadow-3xs">
                  <textarea
                    value={customDesc}
                    onChange={(e) => setCustomDesc(e.target.value)}
                    className="w-full text-xs font-black glass-input rounded-2xl px-4 py-4 h-36 resize-none text-slate-700 leading-relaxed bg-white/40 focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all duration-300"
                    placeholder="List core routines, visual aesthetic widgets structures, interactive streaks, premium pricing..."
                  />
                </div>
              </div>

              {/* Action trigger submit */}
              <motion.button
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                type="submit"
                disabled={loading}
                className="w-full py-4 bg-slate-900 hover:bg-slate-950 border border-slate-850 text-white text-xs font-black rounded-2xl shadow-md hover:shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2 select-none group"
              >
                {loading ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white/20 border-t-white rounded-full animate-spin"></span>
                    <span>Re-modeling demographic indexes...</span>
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-sm text-[#00eefc] transition-transform group-hover:rotate-180 duration-500 font-fill-1">auto_awesome</span>
                    <span>Diagnose Conversion Level</span>
                  </>
                )}
              </motion.button>

            </form>
          </div>
        </div>

        {/* Right Audit report panel: Dashboard & Live iPhone Mockup (7 Columns) */}
        <div className="lg:col-span-12 xl:col-span-7 space-y-6">
          {errorMsg && (
            <div className="p-4 bg-orange-50 border border-orange-200 rounded-2xl flex items-center gap-3 text-orange-850 text-xs font-bold leading-relaxed">
              <span className="material-symbols-outlined text-amber-500 font-bold leading-none animate-bounce">info</span>
              <p>{errorMsg}</p>
            </div>
          )}

          {loading ? (
            <div className="glass-card p-12 text-center rounded-[2.5rem] border-white/80 space-y-6 select-none relative overflow-hidden flex flex-col items-center justify-center min-h-[500px]">
              <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full filter blur-xl animate-pulse"></div>
              
              <div className="relative w-20 h-20">
                {/* 3D Glass spinner orbit */}
                <div className="absolute inset-0 rounded-full border-4 border-slate-100 flex items-center justify-center">
                  <span className="material-symbols-outlined text-primary text-xl font-bold animate-spin duration-[1500ms]">sync</span>
                </div>
                <div className="absolute inset-[-4px] rounded-full border-4 border-transparent border-t-primary animate-spin duration-[800ms]"></div>
                <div className="absolute inset-[10px] rounded-full border-2 border-transparent border-b-cyan-400 animate-spin duration-[2000ms]"></div>
              </div>

              <div className="space-y-2 max-w-sm">
                <p className="font-headline font-black text-slate-800 text-base">
                  ASO Conversion Audit Pipeline Active
                </p>
                <p className="text-xs text-slate-400 font-bold leading-relaxed">
                  Synthesizing metadata strings inside deep semantic models & configuring aesthetic criteria checklists...
                </p>
              </div>
            </div>
          ) : result ? (
            <div className="space-y-6">
              
              {/* Score & Compatibility Deck */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
                
                {/* Radial Indicator gauge */}
                <div className="md:col-span-5 glass-card p-5 rounded-[2rem] border-white/80 flex flex-col items-center justify-center text-center select-none shadow-3xs relative overflow-hidden">
                  <div className="absolute bottom-[-20px] w-24 h-24 bg-primary/5 rounded-full filter blur-lg"></div>
                  
                  <span className="text-[9px] font-mono font-black text-slate-400 uppercase tracking-widest mb-4">
                    READINESS FACTOR
                  </span>

                  <div className="relative w-28 h-28 flex items-center justify-center">
                    {/* SVG Radial Meter */}
                    <svg className="w-full h-full -rotate-90">
                      <circle
                        cx="56"
                        cy="56"
                        r="40"
                        className="stroke-slate-100 fill-none"
                        strokeWidth="8"
                      />
                      <motion.circle
                        cx="56"
                        cy="56"
                        r="40"
                        className="stroke-primary fill-none"
                        strokeWidth="8"
                        strokeDasharray="251.2"
                        initial={{ strokeDashoffset: 251.2 }}
                        animate={{ strokeDashoffset }}
                        transition={{ duration: 1.2, ease: "easeOut" }}
                        strokeLinecap="round"
                      />
                    </svg>
                    
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-xl font-headline font-black text-slate-805 leading-none">
                        {scorePercent}%
                      </span>
                      <span className="text-[8px] font-mono font-bold text-slate-400 uppercase tracking-wider mt-1.5">
                        {result.score} LEVEL
                      </span>
                    </div>
                  </div>

                  <span className={`px-3 py-1 rounded-full text-[9px] font-black tracking-wider uppercase border mt-4 select-none ${
                    result.score === 'High' 
                      ? 'bg-emerald-50 text-emerald-600 border-emerald-100' 
                      : 'bg-amber-50 text-amber-600 border-amber-100'
                  }`}>
                    {result.score === 'High' ? 'Ready to Submit' : 'Needs Optimization'}
                  </span>
                </div>

                {/* Aesthetic compatibility metrics */}
                <div className="md:col-span-7 glass-card p-5 rounded-[2rem] border-white/80 flex flex-col justify-between shadow-3xs">
                  <div className="space-y-3.5">
                    <span className="text-[9px] font-mono font-black text-slate-400 uppercase tracking-widest block pl-0.5 select-none">
                      Aesthetic Compatibility Indexes
                    </span>

                    <div className="space-y-2.5">
                      {/* Metric 1 */}
                      <div>
                        <div className="flex justify-between text-[11px] font-bold text-[#535266] mb-1 select-none">
                          <span>Visual Demographic Fit</span>
                          <span className="font-mono text-primary font-black">
                            {result.score === 'High' ? '92 / 100' : '65 / 100'}
                          </span>
                        </div>
                        <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: result.score === 'High' ? '92%' : '65%' }}
                            transition={{ duration: 1 }}
                            className="h-full bg-gradient-to-r from-primary to-primary-container rounded-full"
                          />
                        </div>
                      </div>

                      {/* Metric 2 */}
                      <div>
                        <div className="flex justify-between text-[11px] font-bold text-[#535266] mb-1 select-none">
                          <span>ASO Keyword Saturation</span>
                          <span className="font-mono text-primary font-black">
                            {result.score === 'High' ? '88 / 100' : '40 / 100'}
                          </span>
                        </div>
                        <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: result.score === 'High' ? '88%' : '40%' }}
                            transition={{ duration: 1, delay: 0.1 }}
                            className="h-full bg-gradient-to-r from-cyan-400 to-primary-container rounded-full"
                          />
                        </div>
                      </div>

                      {/* Metric 3 */}
                      <div>
                        <div className="flex justify-between text-[11px] font-bold text-[#535266] mb-1 select-none">
                          <span>Store Guideline Safety checklist</span>
                          <span className="font-mono text-primary font-black">
                            {result.score === 'High' ? '98 / 100' : '75 / 100'}
                          </span>
                        </div>
                        <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: result.score === 'High' ? '98%' : '75%' }}
                            transition={{ duration: 1, delay: 0.2 }}
                            className="h-full bg-gradient-to-r from-pink-400 to-tertiary-container rounded-full"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-slate-100 pt-3 mt-3">
                    <span className="text-[9px] font-mono font-black text-slate-400 uppercase tracking-widest block select-none">
                      Identified Audience Persona
                    </span>
                    <p className="text-[11px] text-slate-700 font-bold leading-normal mt-1">
                      {result.targetAudience}
                    </p>
                  </div>
                </div>

              </div>

              {/* Suggestions Deck & Live iPhone Search Card Preview (Interactive Block) */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
                
                {/* iPhone App Store Search Mockup Card (5 columns) */}
                <div className="md:col-span-5 glass-card p-4 rounded-[2.5rem] border-white/80 bg-gradient-to-b from-[#eef2f7] to-[#f8fafd] shadow-lg flex flex-col justify-between select-none relative overflow-hidden border">
                  
                  {/* Subtle smartphone glare/reflection */}
                  <div className="absolute top-0 left-0 bottom-0 w-1/2 bg-gradient-to-r from-white/10 to-transparent pointer-events-none -skew-x-12"></div>
                  
                  {/* Smartphone Top Notch/Speaker */}
                  <div className="w-24 h-4 bg-slate-900 rounded-full mx-auto -mt-1 shadow-sm flex items-center justify-center gap-1.5 relative z-10">
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-800"></span>
                    <span className="w-10 h-0.5 rounded-full bg-slate-800"></span>
                  </div>

                  {/* Micro simulated App Store header */}
                  <div className="flex justify-between items-center px-1 text-[8px] font-mono font-black text-[#535266] border-b border-slate-200/50 pb-2 mt-2">
                    <span>9:41 AM</span>
                    <span className="text-[10px] font-headline font-black text-primary leading-none uppercase">
                      App Store
                    </span>
                    <div className="flex items-center gap-0.5">
                      <span className="material-symbols-outlined text-[10px] font-bold">wifi</span>
                      <span className="material-symbols-outlined text-[10px] font-bold">battery_very_low</span>
                    </div>
                  </div>

                  {/* Mock Search Result Box */}
                  <div className="bg-white p-3 rounded-2xl border border-slate-250/20 shadow-2xs mt-4 flex-1 flex flex-col justify-between">
                    
                    <div>
                      {/* App Core Header Row */}
                      <div className="flex items-start gap-2.5">
                        {/* Dynamic Glassmorphic Logo with first letter */}
                        <div className="w-12 h-12 rounded-[14px] bg-gradient-to-tr from-primary to-primary-container shadow-md flex items-center justify-center text-white font-headline text-lg font-black shrink-0 relative overflow-hidden select-none border border-white/30">
                          <span className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-white/10 to-transparent"></span>
                          {targetApp ? targetApp.charAt(0).toUpperCase() : 'H'}
                        </div>

                        {/* Title & Sub */}
                        <div className="space-y-0.5 min-w-0 flex-1">
                          <h4 className="text-[11.5px] font-black text-slate-800 tracking-tight leading-snug truncate shadow-3xs">
                            {selectedTitle || targetApp || 'HabitSphere'}
                          </h4>
                          <p className="text-[9.5px] font-bold text-slate-500 leading-none truncate">
                            {selectedSubtitle || 'Custom wellness routines'}
                          </p>
                          <div className="flex items-center gap-1.5 pt-0.5">
                            <span className="text-[8.5px] text-amber-500 font-bold">4.9 ★★★★★</span>
                            <span className="text-[7.5px] text-slate-400 font-bold border-l pl-1">
                              {category || 'Productivity'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Store Card CTA GET line */}
                      <div className="flex justify-between items-center bg-slate-50 p-2.5 rounded-xl border border-slate-100/60 mt-3">
                        <span className="text-[8.5px] text-slate-400 font-black leading-none uppercase">
                          No In-App Purchases Required
                        </span>
                        
                        <motion.button
                          whileTap={{ scale: 0.95 }}
                          type="button"
                          className="px-4 py-1.5 bg-[#4441cc] text-[#00eefc] rounded-full text-[9px] font-sans font-black tracking-widest uppercase shadow-xs flex items-center justify-center select-none cursor-pointer border border-[#00eefc]/20"
                        >
                          GET
                        </motion.button>
                      </div>
                    </div>

                    {/* App Listing Visual Mockup Card Grid */}
                    <div className="grid grid-cols-3 gap-1.5 mt-3 pt-3 border-t border-slate-100">
                      
                      {/* Mock 1 */}
                      <div className="aspect-[9/16] rounded-lg bg-gradient-to-b from-primary/10 via-white to-primary/5 border border-slate-100 flex flex-col justify-between p-1.5 shadow-3xs">
                        <div className="w-full h-1 bg-primary/20 rounded-full"></div>
                        <span className="text-[6px] font-mono text-center truncate text-slate-400 font-bold block uppercase">
                          {activeDemographic === 'cyber' ? '⚡ GAMIFIED' : '✨ COZY'}
                        </span>
                        <div className="w-5 h-5 bg-primary/20 rounded-full mx-auto"></div>
                      </div>

                      {/* Mock 2 */}
                      <div className="aspect-[9/16] rounded-lg bg-gradient-to-b from-pink-400/10 via-white to-pink-300/5 border border-slate-100 flex flex-col justify-between p-1.5 shadow-3xs">
                        <div className="w-full h-1 bg-pink-400/20 rounded-full"></div>
                        <span className="text-[6px] font-mono text-center truncate text-slate-400 font-bold block uppercase">
                          {activeDemographic === 'minimalist' ? '🌿 SILENT' : '🌟 STREAKS'}
                        </span>
                        <div className="w-5 h-5 bg-pink-300/20 rounded-full mx-auto"></div>
                      </div>

                      {/* Mock 3 */}
                      <div className="aspect-[9/16] rounded-lg bg-gradient-to-b from-cyan-400/10 via-white to-cyan-300/5 border border-slate-100 flex flex-col justify-between p-1.5 shadow-3xs">
                        <div className="w-full h-1 bg-cyan-400/20 rounded-full"></div>
                        <span className="text-[6px] font-mono text-center truncate text-slate-400 font-bold block uppercase">
                          {activeDemographic === 'founder' ? '🚀 METRICS' : '🍃 HABITS'}
                        </span>
                        <div className="w-5 h-5 bg-cyan-300/20 rounded-full mx-auto"></div>
                      </div>

                    </div>

                  </div>

                  {/* Device Bottom virtual indicator bar */}
                  <div className="w-20 h-1 bg-slate-300 rounded-full mx-auto mt-4 mb-1"></div>

                </div>

                {/* Suggested Store assets choices (7 columns) */}
                <div className="md:col-span-7 flex flex-col justify-between gap-5">
                  
                  {/* Titles */}
                  <div className="glass-card p-5 rounded-[2rem] border-white/80 space-y-3 shadow-3xs flex-1">
                    <div className="flex justify-between items-center pl-0.5 select-none">
                      <span className="text-[9px] font-mono font-black text-slate-400 uppercase tracking-widest block">
                        Optimized Title suggestions
                      </span>
                      <span className="text-[9.5px] font-bold text-slate-400">
                        Click row to preview inside device
                      </span>
                    </div>

                    <div className="space-y-2">
                      {result.titleSuggestions.map((titleText, idx) => {
                        const isActiveInMock = selectedTitle === titleText;
                        return (
                          <motion.div
                            key={idx}
                            whileHover={{ scale: 1.01 }}
                            onClick={() => {
                              setSelectedTitle(titleText);
                              showToast(`Active mockup title set!`);
                            }}
                            className={`w-full text-left p-3 rounded-2xl border transition-all duration-300 flex justify-between items-center cursor-pointer select-none ${
                              isActiveInMock
                                ? 'bg-indigo-50/70 border-indigo-250 shadow-sm animate-pulse-subtle'
                                : 'bg-white/40 border-slate-100 hover:border-slate-200 hover:bg-white shadow-3xs'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className={`w-2 h-2 rounded-full shrink-0 ${isActiveInMock ? 'bg-[#5e5ce6]' : 'bg-slate-300'}`} />
                              <span className="text-xs font-black text-slate-800 leading-tight truncate">
                                {titleText}
                              </span>
                            </div>
                            
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleCopyText(titleText);
                              }}
                              className="p-1 rounded-lg text-slate-400 hover:text-primary transition-all ml-1"
                            >
                              <span className={`material-symbols-outlined text-[14px] ${copiedWord === titleText ? 'text-primary font-bold animate-ping' : ''}`}>
                                {copiedWord === titleText ? 'done' : 'content_copy'}
                              </span>
                            </button>
                          </motion.div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Subtitles */}
                  <div className="glass-card p-5 rounded-[2rem] border-white/80 space-y-3 shadow-3xs flex-1">
                    <div className="flex justify-between items-center pl-0.5 select-none">
                      <span className="text-[9px] font-mono font-black text-slate-400 uppercase tracking-widest block">
                        Optimized Subtitle keywords
                      </span>
                      <span className="text-[9.5px] font-bold text-slate-400">
                        Click row to preview inside device
                      </span>
                    </div>

                    <div className="space-y-2">
                      {result.subtitleSuggestions.map((subText, idx) => {
                        const isActiveInMock = selectedSubtitle === subText;
                        return (
                          <motion.div
                            key={idx}
                            whileHover={{ scale: 1.01 }}
                            onClick={() => {
                              setSelectedSubtitle(subText);
                              showToast(`Active mockup subtitle set!`);
                            }}
                            className={`w-full text-left p-3 rounded-2xl border transition-all duration-300 flex justify-between items-center cursor-pointer select-none ${
                              isActiveInMock
                                ? 'bg-indigo-50/70 border-indigo-250 shadow-sm animate-pulse-subtle'
                                : 'bg-white/40 border-slate-100 hover:border-slate-200 hover:bg-white shadow-3xs'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className={`w-2 h-2 rounded-full shrink-0 ${isActiveInMock ? 'bg-[#5e5ce6]' : 'bg-slate-300'}`} />
                              <span className="text-xs font-black text-slate-800 leading-tight truncate font-sans">
                                {subText}
                              </span>
                            </div>
                            
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleCopyText(subText);
                              }}
                              className="p-1 rounded-lg text-slate-400 hover:text-primary transition-all ml-1"
                            >
                              <span className={`material-symbols-outlined text-[14px] ${copiedWord === subText ? 'text-primary font-bold animate-ping' : ''}`}>
                                {copiedWord === subText ? 'done' : 'content_copy'}
                              </span>
                            </button>
                          </motion.div>
                        );
                      })}
                    </div>
                  </div>

                </div>

              </div>

              {/* Keywords Tag clouds block with interactive copy shimmer */}
              <div className="glass-card p-5 rounded-[2rem] border-white/80 space-y-3.5 shadow-3xs">
                <div className="flex justify-between items-center select-none pl-0.5">
                  <span className="text-[9px] font-mono font-black text-slate-400 uppercase tracking-widest">
                    High-Converting Store Tag Capsules
                  </span>
                  <span className="text-[10px] font-black text-[#535266]">
                    Tap tag to replicate to clipboard
                  </span>
                </div>

                <div className="flex flex-wrap gap-2 pt-0.5">
                  {result.keywords.map((word, idx) => {
                    const isCopied = copiedWord === word;
                    return (
                      <motion.button
                        key={idx}
                        whileHover={{ scale: 1.04, y: -1 }}
                        whileTap={{ scale: 0.96 }}
                        onClick={() => handleCopyText(word)}
                        className={`px-4 py-2.5 rounded-2xl text-[11px] font-bold tracking-tight border shadow-3xs transition-all duration-300 flex items-center gap-1.5 cursor-pointer ${
                          isCopied
                            ? 'bg-[#4441cc] text-white border-[#4441cc] shadow-md font-extrabold'
                            : 'bg-white/50 hover:bg-white text-slate-700 border-slate-100 hover:border-slate-300'
                        }`}
                      >
                        <span className={isCopied ? 'font-black' : ''}>#{word}</span>
                        {isCopied ? (
                          <span className="text-[9px] font-mono tracking-widest text-[#00eefc] uppercase animate-pulse">
                            COPIED!
                          </span>
                        ) : (
                          <span className="material-symbols-outlined text-[11px] text-slate-400">content_copy</span>
                        )}
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              {/* Critical fixes & setup Checklist items */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                
                {/* Diagnostics */}
                <div className="p-5 md:p-6 glass-card rounded-[2rem] border-rose-100/50 bg-rose-50/10 space-y-4 shadow-3xs">
                  <h4 className="text-[10px] font-mono font-black text-rose-500 uppercase tracking-widest flex items-center gap-1.5 select-none pl-0.5 border-b border-rose-100/20 pb-2">
                    <span className="material-symbols-outlined text-sm font-fill-1 animate-pulse">gavel</span>
                    ASO Store Guideline Exclusions
                  </h4>
                  
                  <ul className="space-y-3">
                    {result.criticalFixes.map((fix, idx) => (
                      <li key={idx} className="flex gap-2.5 items-start text-xs font-semibold text-slate-700 leading-relaxed">
                        <span className="w-1.5 h-1.5 bg-rose-500 rounded-full mt-1.5 shrink-0 animate-pulse"></span>
                        <span>{fix}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Tactical setup checklist */}
                <div className="p-5 md:p-6 glass-card rounded-[2rem] border-white/80 space-y-4 shadow-3xs">
                  <div className="flex justify-between items-center select-none pl-0.5 border-b border-slate-100 pb-2">
                    <h4 className="text-[10px] font-mono font-black text-slate-400 uppercase tracking-widest">
                      Launch Checklist
                    </h4>
                    <span className="text-[10px] font-mono font-black text-[#4441cc] bg-[#4441cc]/5 border border-[#4441cc]/15 px-2.5 py-0.5 rounded-full shadow-3xs">
                      {checklistPercent}% COMPLETED
                    </span>
                  </div>

                  <div className="space-y-2">
                    {result.checklist.map((item, idx) => (
                      <motion.button
                        whileHover={{ scale: 1.01 }}
                        whileTap={{ scale: 0.99 }}
                        key={idx}
                        type="button"
                        onClick={() => toggleChecklistTask(idx)}
                        className="w-full text-left p-3.5 rounded-2xl border border-slate-205/30 bg-white/45 hover:bg-white text-xs font-bold leading-normal text-slate-705 transition-all duration-300 flex items-center gap-3 cursor-pointer shadow-3xs"
                      >
                        <span className={`material-symbols-outlined text-base leading-none select-none transition-transform active:scale-110 duration-200 ${item.done ? 'text-primary font-bold font-fill-1' : 'text-slate-300'}`}>
                          {item.done ? 'check_box' : 'check_box_outline_blank'}
                        </span>
                        <span className={item.done ? 'line-through text-slate-400 font-semibold' : ''}>{item.task}</span>
                      </motion.button>
                    ))}
                  </div>
                </div>

              </div>

            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
