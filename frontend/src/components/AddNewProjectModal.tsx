import React, { useState } from 'react';
import { AppModel } from '../types';
import { motion, AnimatePresence } from 'motion/react';

interface AddNewProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddProject: (project: AppModel) => void;
}

interface Competitor {
  name: string;
  category: string;
  icon: string;
}

export default function AddNewProjectModal({ isOpen, onClose, onAddProject }: AddNewProjectModalProps) {
  // --- Navigation & High Level Flow ---
  // Step 1: 'choice' (How would you like to start?)
  // Step 2: 'form_published' or 'form_prelaunch'
  const [startMethod, setStartMethod] = useState<'existing' | 'prelaunch' | null>(null);

  // --- Start Method 1: Existing Published App ---
  const [appStoreUrl, setAppStoreUrl] = useState('');
  const [playStoreUrl, setPlayStoreUrl] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const [importNotes, setImportNotes] = useState<string | null>(null);

  // --- Start Method 2: Pre-Launch Project ---
  // Section 1 — Basic Information
  const [projectName, setProjectName] = useState('');
  const [category, setCategory] = useState('');
  const [subcategory, setSubcategory] = useState('');
  const [platform, setPlatform] = useState<'iOS' | 'Android' | 'Both'>('Both');
  const [projectType, setProjectType] = useState<'Mobile App' | 'Game'>('Mobile App');

  // Section 2 — Assets
  const [appIconFile, setAppIconFile] = useState<File | null>(null);
  const [appIconPreview, setAppIconPreview] = useState<string>('');
  const [selectedIconPreset, setSelectedIconPreset] = useState<string>('g1'); // gradients fallback
  
  const iconPresets = [
    { id: 'g1', className: 'bg-gradient-to-tr from-[#4441cc] to-[#8718ba]', symbol: 'favorite' },
    { id: 'g2', className: 'bg-gradient-to-tr from-[#006970] to-[#00eefc]', symbol: 'rocket_launch' },
    { id: 'g3', className: 'bg-gradient-to-tr from-[#8718ba] to-[#e9b3ff]', symbol: 'sports_esports' },
    { id: 'g4', className: 'bg-gradient-to-tr from-[#ff5e62] to-[#ff9966]', symbol: 'workspace_premium' },
    { id: 'g5', className: 'bg-gradient-to-tr from-[#11998e] to-[#38ef7d]', symbol: 'self_improvement' },
  ];

  const [screenshots, setScreenshots] = useState<{ id: string; url: string; file?: File }[]>([]);
  const [promoBanner, setPromoBanner] = useState<File | null>(null);
  const [promoBannerPreview, setPromoBannerPreview] = useState<string>('');
  const [apkIpaFile, setApkIpaFile] = useState<File | null>(null);

  // Section 3 — Description
  const [shortDesc, setShortDesc] = useState('');
  const [longDesc, setLongDesc] = useState('');

  // Section 4 — Website & Links
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [figmaUrl, setFigmaUrl] = useState('');
  const [pitchDeckUrl, setPitchDeckUrl] = useState('');
  const [githubUrl, setGithubUrl] = useState('');

  // Section 5 — Competitors
  const defaultCompetitorSuggestions = [
    { name: 'MyFitnessPal', category: 'Health & Fitness', icon: 'favorite' },
    { name: 'Duolingo', category: 'Education', icon: 'school' },
    { name: 'Clash Royale', category: 'Games / Strategy', icon: 'swords' },
    { name: 'COD Mobile', category: 'Games / Action', icon: 'sports_esports' },
  ];
  const [addedCompetitors, setAddedCompetitors] = useState<Competitor[]>([]);
  const [newCompName, setNewCompName] = useState('');
  const [newCompCat, setNewCompCat] = useState('');
  const [showAddCompForm, setShowAddCompForm] = useState(false);

  // Section 6 — Target Audience Chips
  const audienceOptions = [
    'Fitness', 'Productivity', 'AI', 'Education', 'Finance', 'Health',
    'Lifestyle', 'RPG', 'Strategy', 'Casual', 'Multiplayer', 'Simulation'
  ];
  const [selectedAudience, setSelectedAudience] = useState<string[]>([]);

  // Section 7 — Launch Goals
  const launchGoalsOptions = [
    { id: 'aso', label: 'Improve ASO' },
    { id: 'metadata', label: 'Generate Metadata' },
    { id: 'keywords', label: 'Find Keywords' },
    { id: 'competitors_goal', label: 'Analyze Competitors' },
    { id: 'listing', label: 'Prepare Store Listing' },
    { id: 'screenshots_goal', label: 'Optimize Screenshots' },
    { id: 'reviews_goal', label: 'Track Reviews' },
    { id: 'score', label: 'Launch Readiness Score' },
  ];
  const [selectedGoals, setSelectedGoals] = useState<string[]>([]);

  // Active active section index for side navigation inside form
  const [activeFormTab, setActiveFormTab] = useState<number>(1);

  // Micro Toast Msg
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  // Auto-Fill App Upload Logic for Pre-launch
  const [isAutoFilling, setIsAutoFilling] = useState(false);
  const [autoFillStatus, setAutoFillStatus] = useState<string | null>(null);

  const handlePrelaunchFileUpload = (file: File) => {
    setIsAutoFilling(true);
    setAutoFillStatus("Reading uploaded package...");
    
    // Auto-populate the binary file in Section 2, if appropriate
    if (file.name.endsWith('.apk') || file.name.endsWith('.ipa')) {
      setApkIpaFile(file);
    }

    setTimeout(() => {
      setAutoFillStatus("Extracting manifest parameters...");
    }, 650);

    setTimeout(() => {
      setAutoFillStatus("Matching metadata schemas...");
    }, 1250);

    setTimeout(() => {
      let parsedName = file.name.replace(/\.[^/.]+$/, "").split('_')[0].split('-')[0];
      parsedName = parsedName.charAt(0).toUpperCase() + parsedName.slice(1);
      
      const isApk = file.name.endsWith('.apk');
      const isIpa = file.name.endsWith('.ipa');

      setProjectName(parsedName);
      if (isApk) {
        setPlatform('Android');
        setCategory('Productivity / Lifestyle');
        setShortDesc(`Android app binary listing for ${parsedName}`);
        setLongDesc(`Successfully analyzed Android binary build: ${file.name}. Configured with continuous Google Play services optimizations, organic index tracking, and localized search query targets.`);
      } else if (isIpa) {
        setPlatform('iOS');
        setCategory('Self Improvement / Habits');
        setShortDesc(`iOS app package listing for ${parsedName}`);
        setLongDesc(`Successfully analyzed iOS binary build: ${file.name}. Crafted with premium human design elements, layout rules, and Apple App Store criteria parameters.`);
      } else {
        setPlatform('Both');
        setCategory('Technology & Innovation');
        setShortDesc(`Draft schema listing for ${parsedName}`);
        setLongDesc(`Successfully parsed local draft meta file: ${file.name}. Full product descriptions, presets, and customized competitor track lists loaded.`);
      }

      setIsAutoFilling(false);
      setAutoFillStatus(null);
      showToast(`Auto-filled metadata from ${file.name}!`);
    }, 1850);
  };

  if (!isOpen) return null;

  // --- URL Matcher & Import Sim ---
  const handleImportApp = async () => {
    if (!appStoreUrl && !playStoreUrl) {
      showToast('Please provide at least one store URL.');
      return;
    }
    setIsImporting(true);
    setImportNotes('Initiating live crawlers...');

    // Simulate multi-step progress bar
    setTimeout(() => {
      setImportNotes('Retrieving platform metadata standards...');
    }, 1000);

    setTimeout(() => {
      setImportNotes('Isolating organic keyword configurations...');
    }, 2000);

    setTimeout(() => {
      // Logic for naming parsed from URLs
      let importedName = 'Simulated App';
      let parsedCat = 'Productivity';
      let parsedLogoBg = 'bg-gradient-to-tr from-[#006970] to-[#00eefc]';
      let parsedLogoSym = 'rocket_launch';

      if (appStoreUrl) {
        // e.g. https://apps.apple.com/us/app/duolingo-language-lessons/id570060107
        const parts = appStoreUrl.split('/app/');
        if (parts.length > 1) {
          const rawName = parts[1].split('/')[0];
          importedName = rawName.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
        } else {
          importedName = 'Apple Store Project';
        }
        parsedCat = 'Education';
        parsedLogoBg = 'bg-gradient-to-tr from-[#11998e] to-[#38ef7d]';
        parsedLogoSym = 'school';
      } else if (playStoreUrl) {
        // e.g. https://play.google.com/store/apps/details?id=com.duolingo
        const match = playStoreUrl.match(/[?&]id=([^&#]*)/);
        if (match && match[1]) {
          const parts = match[1].split('.');
          const rawName = parts[parts.length - 1];
          importedName = rawName.charAt(0).toUpperCase() + rawName.slice(1);
        } else {
          importedName = 'Play Store Project';
        }
        parsedCat = 'Analytics';
        parsedLogoBg = 'bg-gradient-to-tr from-[#ff5e62] to-[#ff9966]';
        parsedLogoSym = 'bar_chart';
      }

      const importedProject: AppModel = {
        id: 'imported_' + Math.random().toString(36).substr(2, 9),
        name: importedName,
        subtitle: 'Optimization dashboard loaded with existing store crawlers',
        description: `Imported successfully from remote store url. All metrics, categories and reviews are synchronizing continuously.`,
        category: parsedCat,
        platform: appStoreUrl && playStoreUrl ? 'Both' : appStoreUrl ? 'iOS' : 'Android',
        rating: 4.7,
        reviewsCount: '840+',
        downloads: '25K+',
        downloadsTrend: 12.4,
        revenue: '$14.2K',
        revenueTrend: 8.9,
        avgRatingTrend: 0.1,
        conversionRate: '11.2%',
        conversionRateTrend: 4.2,
        iconBg: parsedLogoBg,
        iconName: parsedLogoSym,
        keywords: ['education', 'learning', 'daily goals', 'index metrics', 'smart builder'],
        screenshots: [
          'https://lh3.googleusercontent.com/aida-public/AB6AXuBCYWIfswP7O2N6TEaJztUoEbOqm8V_Kgy-sLyrNL6BFBPzmm1ggeJggKpAvu56HYGUEiopAXWWOkuSSJvxzs6WoUp1jOVp4bKVUU2vc2LE96qiqHrfULHyVLjZRQ-JPoKjeNZ1NNWlAgZsXDYl9c4UViQG67kqDuzVEs5XOD6VTWhd0fcPwIdcGZao9VlZ2MVfqsh6hvyl9oSBtPcfTM4azyWVrAX7pDOrMQ9IVHBcrFOl6Ljeg_oGDYMO28J9J6AplxcJhVdVvmo',
          'https://lh3.googleusercontent.com/aida-public/AB6AXuB7WajAhgL_ixgnof1XWGMlKi6RlguJ7IcXBjRyeNPmwv0d9_jAo51nZV6bf8nYsJW_dMLMtMHv0n479U-BpaDFhfe6HVHvw2n4AHpR5zXo9qIKpwv2DH9AecTqQgyEevCuzzdQOTPTeCLegK0rmERIDKwQ85HIZLLF8y3h5ArFTD1uwcCapuC1mEtd2i7LdFiUgvzUaoJyA8XesfuZTjHtKI0K9kGgJA0NogChkL9FKPZ8rwU1ADnG4DH_G3kwm_29M0wx1Wrp75c'
        ]
      };

      onAddProject(importedProject);
      setIsImporting(false);
      setImportNotes(null);
      showToast(`Imported ${importedName} successfully!`);
      handleResetAll();
      onClose();
    }, 3800);
  };

  // --- Drag & Drop Handlers ---
  const handleIconDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      setAppIconFile(file);
      setAppIconPreview(URL.createObjectURL(file));
      showToast('App Icon uploaded successfully!');
    }
  };

  const handleScreenshotsDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files) {
      const filesArray = Array.from(e.dataTransfer.files);
      const newScreenshots = filesArray.map((file: File) => ({
        id: Math.random().toString(),
        url: URL.createObjectURL(file),
        file
      }));
      setScreenshots(prev => [...prev, ...newScreenshots]);
      showToast(`Uploaded ${filesArray.length} screenshots!`);
    }
  };

  const handlePromoBannerDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      setPromoBanner(file);
      setPromoBannerPreview(URL.createObjectURL(file));
      showToast('Optional promotional banner added!');
    }
  };

  const handleApkDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setApkIpaFile(e.dataTransfer.files[0]);
      showToast('Build file (.apk/.ipa) recorded!');
    }
  };

  // --- Toggle List Selections ---
  const toggleAudienceChip = (chip: string) => {
    if (selectedAudience.includes(chip)) {
      setSelectedAudience(selectedAudience.filter(c => c !== chip));
    } else {
      setSelectedAudience([...selectedAudience, chip]);
    }
  };

  const toggleGoalCheckbox = (goalId: string) => {
    if (selectedGoals.includes(goalId)) {
      setSelectedGoals(selectedGoals.filter(g => g !== goalId));
    } else {
      setSelectedGoals([...selectedGoals, goalId]);
    }
  };

  // --- Add Competitor Manually ---
  const handleAddNewCompetitor = () => {
    if (!newCompName.trim()) {
      showToast('Please type a competitor name.');
      return;
    }
    const fresh: Competitor = {
      name: newCompName,
      category: newCompCat || 'Productivity',
      icon: 'star'
    };
    setAddedCompetitors([...addedCompetitors, fresh]);
    setNewCompName('');
    setNewCompCat('');
    setShowAddCompForm(false);
    showToast(`Added ${fresh.name} manually!`);
  };

  // --- Reset forms ---
  const handleResetAll = () => {
    setStartMethod(null);
    setAppStoreUrl('');
    setPlayStoreUrl('');
    setProjectName('');
    setCategory('');
    setSubcategory('');
    setPlatform('Both');
    setProjectType('Mobile App');
    setAppIconFile(null);
    setAppIconPreview('');
    setScreenshots([]);
    setPromoBanner(null);
    setPromoBannerPreview('');
    setApkIpaFile(null);
    setShortDesc('');
    setLongDesc('');
    setWebsiteUrl('');
    setFigmaUrl('');
    setPitchDeckUrl('');
    setGithubUrl('');
    setAddedCompetitors([]);
    setSelectedAudience([]);
    setSelectedGoals([]);
    setActiveFormTab(1);
  };

  // --- Save / Create Action triggers ---
  const handleCreateProject = () => {
    if (!projectName.trim()) {
      showToast('Please provide a Project Name in Section 1.');
      setActiveFormTab(1);
      return;
    }

    const matchedPreset = iconPresets.find(p => p.id === selectedIconPreset);
    const added: AppModel = {
      id: 'prelaunch_' + Math.random().toString(36).substr(2, 9),
      name: projectName,
      subtitle: shortDesc || 'Pre-Launch Project Workspace',
      description: longDesc || 'Detailed metadata, screenshots mapping and audience indices tracking are pending further customization.',
      category: category || 'Productivity',
      platform: platform,
      rating: 5.0,
      reviewsCount: '0 (Pre-launch)',
      downloads: '0 (Pre-launch)',
      downloadsTrend: 0,
      revenue: '$0',
      revenueTrend: 0,
      avgRatingTrend: 0,
      conversionRate: '0%',
      conversionRateTrend: 0,
      iconBg: appIconPreview ? `bg-slate-900 border-white` : (matchedPreset?.className || 'bg-gradient-to-tr from-[#4441cc] to-[#8718ba]'),
      iconName: matchedPreset?.symbol || 'rocket_launch',
      keywords: selectedAudience.length > 0 ? selectedAudience : ['pre-launch', 'aso tuned'],
      screenshots: screenshots.length > 0 ? screenshots.map(s => s.url) : [
        'https://lh3.googleusercontent.com/aida-public/AB6AXuBCYWIfswP7O2N6TEaJztUoEbOqm8V_Kgy-sLyrNL6BFBPzmm1ggeJggKpAvu56HYGUEiopAXWWOkuSSJvxzs6WoUp1jOVp4bKVUU2vc2LE96qiqHrfULHyVLjZRQ-JPoKjeNZ1NNWlAgZsXDYl9c4UViQG67kqDuzVEs5XOD6VTWhd0fcPwIdcGZao9VlZ2MVfqsh6hvyl9oSBtPcfTM4azyWVrAX7pDOrMQ9IVHBcrFOl6Ljeg_oGDYMO28J9J6AplxcJhVdVvmo'
      ]
    };

    onAddProject(added);
    showToast(`Project "${projectName}" created successfully!`);
    handleResetAll();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-6 overflow-hidden">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-slate-950/40 backdrop-blur-md transition-opacity duration-300 z-10"
        onClick={onClose}
      />

      {/* Floating interactive micro toast inside modal container */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className="fixed top-6 left-1/2 -translate-x-1/2 z-50 glass-card px-5 py-3 rounded-xl border border-white/80 bg-white/95 shadow-xl text-slate-800 text-[11px] font-sans font-black flex items-center gap-2"
          >
            <span className="w-4 h-4 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center text-[10px] font-black border border-emerald-200">
              ✓
            </span>
            <span>{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Container */}
      <div className="w-full max-w-5xl h-[88vh] bg-white/70 backdrop-blur-2xl rounded-[2.5rem] border-1.5 border-white/80 shadow-2xl relative z-20 flex flex-col overflow-hidden animate-fade-up">
        
        {/* Modal Top Header Bar */}
        <div className="px-8 py-5 border-b border-slate-100 flex justify-between items-center bg-white/40 shrink-0">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shadow-3xs">
              <span className="material-symbols-outlined font-bold text-md animate-pulse">add_to_photos</span>
            </span>
            <div>
              <h2 className="font-headline font-black text-slate-850 text-base leading-none">
                Add New Project
              </h2>
              <p className="text-[10px] text-slate-400 font-bold tracking-wide mt-1">
                FounderOS Workspace Architect
              </p>
            </div>
          </div>

          <button 
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center transition-colors text-slate-450 hover:text-slate-850 cursor-pointer"
          >
            <span className="material-symbols-outlined text-md font-bold">close</span>
          </button>
        </div>

        {/* Modal Dynamic Content Body */}
        <div className="flex-1 overflow-hidden flex flex-col select-none">
          {startMethod === null ? (
            /* ================= STEP 1: CHOOSE MOOD ================= */
            <div className="flex-1 p-8 md:p-12 overflow-y-auto flex flex-col items-center justify-center max-w-3xl mx-auto w-full text-center space-y-10">
              
              <div className="space-y-3">
                <span className="text-[9px] font-mono font-black text-[#006970] bg-[#00eefc]/15 px-3 py-1 rounded-full uppercase tracking-widest inline-block">
                  Aesthetic Onboarding
                </span>
                <h3 className="font-headline font-black text-slate-850 text-2xl tracking-tight">
                  How would you like to start?
                </h3>
                <p className="text-xs text-slate-550 font-semibold max-w-md mx-auto leading-relaxed">
                  Import directly from existing published records or build a high-fidelity pre-launch draft workspace from scratch.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full mt-4">
                
                {/* Option 1: Existing Published App */}
                <motion.div
                  whileHover={{ y: -6, scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                  onClick={() => setStartMethod('existing')}
                  className="glass-card p-6 rounded-3xl border border-white/80 hover:border-indigo-300 hover:bg-white text-left cursor-pointer transition-all duration-300 flex flex-col justify-between group shadow-sm"
                >
                  <div className="space-y-4">
                    <span className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#006970] to-[#00eefc] text-white flex items-center justify-center text-xl font-bold p-2 shadow-sm">
                      <span className="material-symbols-outlined">captive_portal</span>
                    </span>
                    <div className="space-y-1">
                      <h4 className="font-headline font-black text-slate-850 text-sm group-hover:text-primary transition-colors">
                        Existing Published App
                      </h4>
                      <p className="text-[11px] text-slate-500 font-semibold leading-normal">
                        Provide your active App Store or Play Store URLs to crawl public indices and populate metadata reports instantly.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-[10px] font-mono font-black text-primary uppercase tracking-wider pt-6 mt-4 border-t border-slate-100">
                    <span>Configure Links</span>
                    <span className="material-symbols-outlined text-xs font-bold transition-transform group-hover:translate-x-1">arrow_right_alt</span>
                  </div>
                </motion.div>

                {/* Option 2: Pre-Launch Project */}
                <motion.div
                  whileHover={{ y: -6, scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                  onClick={() => setStartMethod('prelaunch')}
                  className="glass-card p-6 rounded-3xl border border-white/80 hover:border-indigo-300 hover:bg-white text-left cursor-pointer transition-all duration-300 flex flex-col justify-between group shadow-sm"
                >
                  <div className="space-y-4">
                    <span className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#4441cc] to-[#8718ba] text-white flex items-center justify-center text-xl font-bold p-2 shadow-sm animate-pulse">
                      <span className="material-symbols-outlined">rocket_launch</span>
                    </span>
                    <div className="space-y-1">
                      <h4 className="font-headline font-black text-slate-850 text-sm group-hover:text-primary transition-colors">
                        Pre-Launch Project
                      </h4>
                      <p className="text-[11px] text-slate-500 font-semibold leading-normal">
                        Create an interactive asset canvas. Customize app icons, screenshot mockups, target niches, and track simulated indices.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-[10px] font-mono font-black text-primary uppercase tracking-wider pt-6 mt-4 border-t border-slate-100">
                    <span>Initialize Architect</span>
                    <span className="material-symbols-outlined text-xs font-bold transition-transform group-hover:translate-x-1">arrow_right_alt</span>
                  </div>
                </motion.div>

              </div>

            </div>
          ) : startMethod === 'existing' ? (
            /* ================= WORKSPACE A: EXISTING PUBLISHED APP ================= */
            <div className="flex-1 p-8 md:p-12 overflow-y-auto flex flex-col items-center justify-center max-w-2xl mx-auto w-full space-y-8">
              
              <button 
                onClick={() => setStartMethod(null)}
                className="self-start flex items-center gap-1.5 text-[10px] font-mono font-black text-slate-450 uppercase transition-colors hover:text-slate-850 cursor-pointer"
              >
                <span className="material-symbols-outlined text-xs font-black">arrow_back</span>
                Change method
              </button>

              <div className="space-y-2 text-center select-none w-full">
                <span className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-slate-700 shadow-3xs mb-3">
                  <span className="material-symbols-outlined text-md font-bold text-slate-650">link_off</span>
                </span>
                <h3 className="font-headline font-black text-slate-850 text-base leading-none">
                  Existing Store Crawler Configuration
                </h3>
                <p className="text-xs text-slate-450 font-bold max-w-sm mx-auto leading-normal">
                  Paste the production links below to synchronize metadata frameworks.
                </p>
              </div>

              {isImporting ? (
                /* Import Shimmer Loader State */
                <div className="w-full bg-[#f8fafd] border border-slate-200/50 p-8 rounded-3xl flex flex-col items-center justify-center text-center space-y-4">
                  <div className="relative w-14 h-14 flex items-center justify-center">
                    <span className="material-symbols-outlined text-xl text-primary font-bold animate-spin">sync</span>
                    <div className="absolute inset-[-4px] rounded-full border-2 border-transparent border-t-primary animate-spin"></div>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs font-black text-slate-850 uppercase tracking-wider">
                      Crawling Application Stores
                    </p>
                    <p className="text-[10px] font-bold text-slate-400 font-mono">
                      {importNotes}
                    </p>
                  </div>
                </div>
              ) : (
                /* Inputs Form */
                <div className="space-y-5 w-full">
                  
                  {/* Apple App Store URL */}
                  <div>
                    <label className="block text-[10px] font-mono font-black text-slate-440 uppercase tracking-widest mb-1.5 pl-0.5">
                      Apple App Store URL
                    </label>
                    <div className="relative rounded-2xl overflow-hidden shadow-3xs">
                      <input
                        type="url"
                        value={appStoreUrl}
                        onChange={(e) => setAppStoreUrl(e.target.value)}
                        className="w-full text-xs font-semibold glass-input rounded-2xl px-4 py-4 border border-slate-250/30 bg-white/40 text-slate-800 focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
                        placeholder="https://apps.apple.com/us/app/..."
                      />
                    </div>
                  </div>

                  {/* Google Play Store URL */}
                  <div>
                    <label className="block text-[10px] font-mono font-black text-slate-440 uppercase tracking-widest mb-1.5 pl-0.5">
                      Google Play Store URL
                    </label>
                    <div className="relative rounded-2xl overflow-hidden shadow-3xs">
                      <input
                        type="url"
                        value={playStoreUrl}
                        onChange={(e) => setPlayStoreUrl(e.target.value)}
                        className="w-full text-xs font-semibold glass-input rounded-2xl px-4 py-4 border border-[#dddfe6] bg-white/40 text-slate-800 focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all animate-none"
                        placeholder="https://play.google.com/store/apps/details?id=..."
                      />
                    </div>
                  </div>

                  {/* Import App Trigger */}
                  <button
                    onClick={handleImportApp}
                    className="w-full py-4 bg-slate-900 hover:bg-slate-950 border border-slate-850 text-white text-xs font-black rounded-2xl shadow-md hover:shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2 group mt-4"
                  >
                    <span className="material-symbols-outlined text-sm text-[#00eefc]">dns</span>
                    <span>Import App</span>
                  </button>

                </div>
              )}

            </div>
          ) : (
            /* ================= WORKSPACE B: PRE-LAUNCH PROJECT (8 SECTIONS) ================= */
            <div className="flex-1 flex overflow-hidden">
              
              {/* Left Segment Navigation Bar inside Form */}
              <div className="w-56 border-r border-slate-100 bg-slate-50/50 p-4 space-y-1 overflow-y-auto hidden md:block select-none scrollbar-hide shrink-0">
                <button 
                  onClick={() => setStartMethod(null)}
                  className="flex items-center gap-1 text-[9px] font-mono font-black text-slate-450 uppercase transition-colors hover:text-slate-850 p-2 mb-4 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-xs font-black">arrow_back</span>
                  Change method
                </button>

                {[
                  { id: 1, label: '1. Basic Info', icon: 'info' },
                  { id: 2, label: '2. Custom Assets', icon: 'image' },
                  { id: 3, label: '3. Description', icon: 'description' },
                  { id: 4, label: '4. Website & Links', icon: 'link' },
                  { id: 5, label: '5. Competitors', icon: 'groups' },
                  { id: 6, label: '6. Target Audience', icon: 'ads_click' },
                  { id: 7, label: '7. Launch Goals', icon: 'flag' },
                  { id: 8, label: '8. AI Preview', icon: 'auto_awesome' },
                ].map((sec) => (
                  <button
                    key={sec.id}
                    onClick={() => setActiveFormTab(sec.id)}
                    className={`w-full text-left px-3 py-2.5 rounded-xl text-[11px] font-black tracking-tight leading-none flex items-center gap-2 transition-all cursor-pointer ${
                      activeFormTab === sec.id
                        ? 'bg-slate-900 text-white shadow-sm font-extrabold'
                        : 'text-slate-550 hover:bg-slate-100 hover:text-slate-800'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[14px]">{sec.icon}</span>
                    <span>{sec.label}</span>
                  </button>
                ))}
              </div>

              {/* Right Scrollable Liquid Workspace Body */}
              <div className="flex-1 p-6 md:p-8 overflow-y-auto space-y-8 bg-gradient-to-br from-white/20 via-indigo-50/10 to-pink-50/5 relative scroll-smooth scrollbar-hide">
                
                {/* Mobile Tab Swapper indicator (Visible on mobile only) */}
                <div className="flex md:hidden items-center justify-between bg-slate-100/55 p-2 rounded-2xl border mb-2 select-none">
                  <button
                    disabled={activeFormTab === 1}
                    onClick={() => setActiveFormTab(activeFormTab - 1)}
                    className="p-1 px-2.5 bg-white rounded-xl text-xs font-bold shadow-3xs disabled:opacity-50"
                  >
                    Back
                  </button>
                  <span className="text-[10px] font-mono font-black text-slate-800">
                    Tab {activeFormTab} of 8
                  </span>
                  <button
                    disabled={activeFormTab === 8}
                    onClick={() => setActiveFormTab(activeFormTab + 1)}
                    className="p-1 px-2.5 bg-white rounded-xl text-xs font-bold shadow-3xs disabled:opacity-50"
                  >
                    Next
                  </button>
                </div>

                {/* ANIMATED FORM CONTENT SECTIONS SWITCHER */}
                
                {/* --- Section 1: Basic Information --- */}
                {activeFormTab === 1 && (
                  <motion.div initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} className="space-y-5">
                    <div className="border-b border-slate-100 pb-3">
                      <h4 className="font-headline font-black text-slate-850 text-sm flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-primary text-sm font-black">info</span>
                        Section 1 — Basic Information
                      </h4>
                      <p className="text-[10px] text-slate-450 font-semibold mt-1">Configuring native root registry parameters for store discovery models.</p>
                    </div>

                    {/* Premium Upload Application Package option (Auto-fill) */}
                    <div className="space-y-2 select-none">
                      <span className="text-[10px] font-mono font-black text-[#5a5568] uppercase tracking-widest pl-0.5">
                        Upload App Binary or Meta Draft (Optional Auto-Fill)
                      </span>
                      {isAutoFilling ? (
                        <div className="bg-[#f8fafd] border border-dashed border-primary/40 rounded-2xl p-4 text-center flex flex-col items-center justify-center space-y-2 min-h-[90px]">
                          <span className="material-symbols-outlined text-primary font-bold text-sm animate-spin">sync</span>
                          <p className="text-[10px] font-black text-slate-850 uppercase tracking-wider">{autoFillStatus}</p>
                        </div>
                      ) : (
                        <div
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={(e) => {
                            e.preventDefault();
                            if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                              handlePrelaunchFileUpload(e.dataTransfer.files[0]);
                            }
                          }}
                          onClick={() => {
                            const input = document.createElement('input');
                            input.type = 'file';
                            input.accept = '.apk,.ipa,.json';
                            input.onchange = (e: any) => {
                              if (e.target.files && e.target.files[0]) {
                                handlePrelaunchFileUpload(e.target.files[0]);
                              }
                            };
                            input.click();
                          }}
                          className="bg-white/40 border-2 border-dashed border-slate-200 hover:border-primary/50 hover:bg-white/85 rounded-2xl p-4 text-center cursor-pointer transition-all duration-300 flex flex-col items-center justify-center space-y-1 min-h-[95px] group shadow-3xs"
                        >
                          <div className="flex items-center gap-1.5">
                            <span className="material-symbols-outlined text-slate-350 group-hover:text-primary transition-colors text-md">upload_file</span>
                            <span className="text-[11px] font-black text-slate-750 group-hover:text-primary transition-colors leading-relaxed">
                              Drag & drop or select an .apk, .ipa, or meta.json
                            </span>
                          </div>
                          <p className="text-[9.5px] font-semibold text-slate-450 leading-relaxed max-w-lg mx-auto">
                            Auto-fill your new project's name, subcategory, platform rules, and launch descriptors index directly from the package binary!
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-mono font-black text-slate-400 uppercase tracking-widest mb-1.5 pl-0.5">
                          Project Name *
                        </label>
                        <input
                          type="text"
                          value={projectName}
                          onChange={(e) => setProjectName(e.target.value)}
                          className="w-full text-xs font-semibold glass-input rounded-xl px-4 py-3 border focus:bg-white focus:border-primary transition-all"
                          placeholder="e.g. Routinia"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-mono font-black text-slate-400 uppercase tracking-widest mb-1.5 pl-0.5">
                          Primary Niche Category
                        </label>
                        <input
                          type="text"
                          value={category}
                          onChange={(e) => setCategory(e.target.value)}
                          className="w-full text-xs font-semibold glass-input rounded-xl px-4 py-3 border focus:bg-white focus:border-primary transition-all"
                          placeholder="e.g. Productivity"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-mono font-black text-slate-400 uppercase tracking-widest mb-1.5 pl-0.5">
                          Store Subcategory
                        </label>
                        <input
                          type="text"
                          value={subcategory}
                          onChange={(e) => setSubcategory(e.target.value)}
                          className="w-full text-xs font-semibold glass-input rounded-xl px-4 py-3 border focus:bg-white focus:border-primary transition-all"
                          placeholder="e.g. Daily Habits & Calendar Widgets"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-mono font-black text-slate-400 uppercase tracking-widest mb-1.5 pl-0.5">
                          Host platform
                        </label>
                        <select
                          value={platform}
                          onChange={(e) => setPlatform(e.target.value as 'iOS' | 'Android' | 'Both')}
                          className="w-full text-xs font-semibold glass-input rounded-xl px-4 py-3 border bg-white focus:border-primary transition-all"
                        >
                          <option value="Both">Both (iOS & Android)</option>
                          <option value="iOS">Apple App Store only (iOS)</option>
                          <option value="Android">Google Play Store only (Android)</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-mono font-black text-slate-400 uppercase tracking-widest mb-2 pl-0.5">
                        Project type
                      </label>
                      <div className="grid grid-cols-2 gap-3 max-w-sm">
                        {(['Mobile App', 'Game'] as const).map(t => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => setProjectType(t)}
                            className={`py-3 rounded-xl text-xs font-black tracking-wide border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                              projectType === t
                                ? 'bg-slate-900 border-slate-900 text-white font-extrabold shadow-sm'
                                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                            }`}
                          >
                            <span className="material-symbols-outlined text-sm leading-none">
                              {t === 'Game' ? 'sports_esports' : 'phone_iphone'}
                            </span>
                            <span>{t}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* --- Section 2: Assets Workspace --- */}
                {activeFormTab === 2 && (
                  <motion.div initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
                    <div className="border-b border-slate-100 pb-3">
                      <h4 className="font-headline font-black text-slate-850 text-sm flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-primary text-sm font-black">image</span>
                        Section 2 — Custom Store Assets
                      </h4>
                      <p className="text-[10px] text-slate-450 font-semibold mt-1">Configure layout, app icons colors, high-contrast mockup boundaries, and upload builds.</p>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      
                      {/* App Icon Upload and Preview */}
                      <div className="space-y-2">
                        <label className="block text-[10px] font-mono font-black text-slate-400 uppercase tracking-widest pl-0.5">
                          App Icon (PNG / JPG)
                        </label>
                        <div 
                          className="border-2 border-dashed border-slate-200 hover:border-primary/50 bg-white/40 rounded-2xl p-5 text-center cursor-pointer transition-colors flex flex-col items-center justify-center space-y-2 min-h-[140px]"
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={handleIconDrop}
                          onClick={() => {
                            const input = document.createElement('input');
                            input.type = 'file';
                            input.accept = 'image/*';
                            input.onchange = (e: any) => {
                              if (e.target.files?.[0]) {
                                const file = e.target.files[0];
                                setAppIconFile(file);
                                setAppIconPreview(URL.createObjectURL(file));
                                showToast('App Icon loaded successfully!');
                              }
                            };
                            input.click();
                          }}
                        >
                          <span className="material-symbols-outlined text-slate-400 text-md animate-bounce">upload_file</span>
                          <p className="text-[11px] text-slate-450 font-bold">Drag and drop file or click to browse</p>
                          <span className="text-[9px] text-slate-400 font-mono">Accepts JPG, PNG up to 10MB</span>
                        </div>
                      </div>

                      {/* Large Preview Card */}
                      <div className="glass-card p-4 rounded-2xl border-white bg-gradient-to-br from-indigo-50/30 to-pink-50/10 flex flex-col justify-between shadow-3xs min-h-[140px]">
                        <span className="text-[9px] font-mono font-black text-slate-400 uppercase tracking-widest mb-2 block">
                          Icon Preview Mode
                        </span>
                        
                        <div className="flex items-center gap-4">
                          {appIconPreview ? (
                            <img 
                              src={appIconPreview} 
                              alt="Uploaded Icon" 
                              className="w-16 h-16 rounded-2xl object-cover border border-slate-100 shadow-sm shrink-0"
                            />
                          ) : (
                            /* Fallback Icons Selector */
                            <div className="flex flex-wrap gap-2">
                              {iconPresets.map(preset => (
                                <button
                                  key={preset.id}
                                  type="button"
                                  onClick={() => setSelectedIconPreset(preset.id)}
                                  className={`w-11 h-11 rounded-[14px] ${preset.className} flex items-center justify-center text-white shrink-0 relative transition-transform hover:scale-105 cursor-pointer ${
                                    selectedIconPreset === preset.id ? 'ring-2 ring-slate-900 ring-offset-2' : ''
                                  }`}
                                >
                                  <span className="material-symbols-outlined text-xs font-bold leading-none select-none">
                                    {preset.symbol}
                                  </span>
                                </button>
                              ))}
                            </div>
                          )}
                          <div>
                            <p className="text-xs font-black text-slate-800 tracking-tight text-left">
                              {projectName || 'Routinia'}
                            </p>
                            <p className="text-[10px] text-slate-455 font-bold text-left">
                              {category || 'Productivity'} • {platform}
                            </p>
                          </div>
                        </div>

                        <span className="text-[8px] font-mono text-slate-400 mt-2 block border-t border-slate-100/40 pt-1 text-left">
                          Real-time App Store mockup renders auto-adopt this asset.
                        </span>
                      </div>

                    </div>

                    {/* Screenshots container */}
                    <div className="space-y-3">
                      <label className="block text-[10px] font-mono font-black text-slate-400 uppercase tracking-widest pl-0.5">
                        App Screenshots
                      </label>
                      <div 
                        className="border-2 border-dashed border-slate-200 hover:border-primary/50 bg-white/40 rounded-2xl p-6 text-center cursor-pointer transition-colors flex flex-col items-center justify-center space-y-2 min-h-[130px]"
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={handleScreenshotsDrop}
                        onClick={() => {
                          const input = document.createElement('input');
                          input.type = 'file';
                          input.multiple = true;
                          input.accept = 'image/*';
                          input.onchange = (e: any) => {
                            if (e.target.files) {
                              const filesArray = Array.from(e.target.files);
                              const newScreenshots = filesArray.map((file: any) => ({
                                id: Math.random().toString(),
                                url: URL.createObjectURL(file),
                                file
                              }));
                              setScreenshots(prev => [...prev, ...newScreenshots]);
                              showToast(`Uploaded ${filesArray.length} screenshots!`);
                            }
                          };
                          input.click();
                        }}
                      >
                        <span className="material-symbols-outlined text-slate-400 text-md">grid_view</span>
                        <p className="text-[11px] text-slate-450 font-bold">Drag & drop multiple mobile screenshot assets or click to browse</p>
                        <span className="text-[9px] text-slate-400 font-mono">Supported dimensions: 5.5", 6.5" and 6.7" frames</span>
                      </div>

                      {screenshots.length > 0 && (
                        <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-8 gap-3 pt-3 border-t border-slate-100">
                          {screenshots.map((s, idx) => (
                            <div key={s.id} className="relative aspect-[9/16] rounded-xl overflow-hidden border border-slate-200/50 shadow-3xs group">
                              <img src={s.url} alt="Screenshot" className="w-full h-full object-cover" />
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setScreenshots(screenshots.filter(sc => sc.id !== s.id));
                                  showToast('Removed asset mockup screenshot');
                                }}
                                className="absolute top-1 right-1 w-5 h-5 bg-black/60 hover:bg-black text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                              >
                                <span className="material-symbols-outlined text-[10px] font-bold">close</span>
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Promo Banner & APK/IPA upload */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      
                      <div className="space-y-2">
                        <label className="block text-[10px] font-mono font-black text-slate-400 uppercase tracking-widest pl-0.5">
                          Promotional Banner (Optional)
                        </label>
                        <div 
                          className="border-2 border-dashed border-slate-200 hover:border-primary/50 bg-white/40 rounded-xl p-4 text-center cursor-pointer transition-colors flex flex-col items-center justify-center space-y-1.5"
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={handlePromoBannerDrop}
                          onClick={() => {
                            const input = document.createElement('input');
                            input.type = 'file';
                            input.accept = 'image/*';
                            input.onchange = (e: any) => {
                              if (e.target.files?.[0]) {
                                const file = e.target.files[0];
                                setPromoBanner(file);
                                setPromoBannerPreview(URL.createObjectURL(file));
                                showToast('Promotional banner added!');
                              }
                            };
                            input.click();
                          }}
                        >
                          <span className="material-symbols-outlined text-slate-400 font-bold text-sm">filter_hdr</span>
                          <p className="text-[10px] text-slate-450 font-bold">1024 x 500 banner zone</p>
                        </div>
                        {promoBanner && (
                          <p className="text-[10px] font-bold text-emerald-500 pl-1">✓ {promoBanner.name}</p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <label className="block text-[10px] font-mono font-black text-slate-400 uppercase tracking-widest pl-0.5">
                          APK / IPA File (Optional)
                        </label>
                        <div 
                          className="border-2 border-dashed border-slate-200 hover:border-primary/50 bg-white/40 rounded-xl p-4 text-center cursor-pointer transition-colors flex flex-col items-center justify-center space-y-1.5"
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={handleApkDrop}
                          onClick={() => {
                            const input = document.createElement('input');
                            input.type = 'file';
                            input.accept = '.apk,.ipa';
                            input.onchange = (e: any) => {
                              if (e.target.files?.[0]) {
                                setApkIpaFile(e.target.files[0]);
                                showToast('Build file (.apk/.ipa) recorded!');
                              }
                            };
                            input.click();
                          }}
                        >
                          <span className="material-symbols-outlined text-slate-400 font-bold text-sm">build_circle</span>
                          <p className="text-[10px] text-slate-450 font-bold">Large upload zone for binary builds</p>
                        </div>
                        {apkIpaFile && (
                          <p className="text-[10px] font-bold text-emerald-500 pl-1">✓ {apkIpaFile.name}</p>
                        )}
                      </div>

                    </div>
                  </motion.div>
                )}

                {/* --- Section 3 — Description --- */}
                {activeFormTab === 3 && (
                  <motion.div initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} className="space-y-5">
                    <div className="border-b border-slate-100 pb-3">
                      <h4 className="font-headline font-black text-slate-850 text-sm flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-primary text-sm font-black">description</span>
                        Section 3 — Narrative Description
                      </h4>
                      <p className="text-[10px] text-slate-450 font-semibold mt-1">Configure user-facing text snippets for semantic optimization.</p>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <div className="flex justify-between items-center mb-1.5">
                          <label className="block text-[10px] font-mono font-black text-slate-400 uppercase tracking-widest pl-0.5">
                            Short Description / Tagline *
                          </label>
                          <span className="text-[10px] font-mono font-bold text-slate-400">{shortDesc.length} / 80 chars max</span>
                        </div>
                        <input
                          type="text"
                          value={shortDesc}
                          maxLength={80}
                          onChange={(e) => setShortDesc(e.target.value)}
                          className="w-full text-xs font-semibold glass-input rounded-xl px-4 py-3.5 border focus:bg-white focus:border-primary transition-all"
                          placeholder="e.g. Gorgeous aesthetic widgets for daily routine & streak visualizers."
                          required
                        />
                      </div>

                      <div>
                        <div className="flex justify-between items-center mb-1.5">
                          <label className="block text-[10px] font-mono font-black text-slate-400 uppercase tracking-widest pl-0.5">
                            Long Description / Body text
                          </label>
                          <span className="text-[10px] font-mono font-bold text-slate-400">{longDesc.length} / 4000 limit</span>
                        </div>
                        <textarea
                          value={longDesc}
                          maxLength={4000}
                          onChange={(e) => setLongDesc(e.target.value)}
                          className="w-full text-xs font-semibold glass-input rounded-xl px-4 py-3 h-32 resize-none leading-relaxed focus:bg-white focus:border-primary transition-all"
                          placeholder="List key user milestones, core features widgets, pricing matrices, and organic search term descriptions."
                        />
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* --- Section 4 — Website & Links --- */}
                {activeFormTab === 4 && (
                  <motion.div initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} className="space-y-5">
                    <div className="border-b border-slate-100 pb-3">
                      <h4 className="font-headline font-black text-slate-850 text-sm flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-primary text-sm font-black">link</span>
                        Section 4 — Website & Links
                      </h4>
                      <p className="text-[10px] text-slate-450 font-semibold mt-1">Configure digital coordination hooks for workspace cross-referencing.</p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-mono font-black text-slate-400 uppercase tracking-widest mb-1.5 pl-0.5">
                          Website URL (Optional)
                        </label>
                        <input
                          type="url"
                          value={websiteUrl}
                          onChange={(e) => setWebsiteUrl(e.target.value)}
                          className="w-full text-xs font-semibold glass-input rounded-xl px-4 py-3 border focus:bg-white focus:border-primary transition-all"
                          placeholder="https://..."
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-mono font-black text-slate-400 uppercase tracking-widest mb-1.5 pl-0.5">
                          Figma Project URL (Optional)
                        </label>
                        <input
                          type="url"
                          value={figmaUrl}
                          onChange={(e) => setFigmaUrl(e.target.value)}
                          className="w-full text-xs font-semibold glass-input rounded-xl px-4 py-3 border focus:bg-white focus:border-primary transition-all"
                          placeholder="https://figma.com/file/..."
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-mono font-black text-slate-400 uppercase tracking-widest mb-1.5 pl-0.5">
                          Pitch Deck URL (Optional)
                        </label>
                        <input
                          type="url"
                          value={pitchDeckUrl}
                          onChange={(e) => setPitchDeckUrl(e.target.value)}
                          className="w-full text-xs font-semibold glass-input rounded-xl px-4 py-3 border focus:bg-white focus:border-primary transition-all"
                          placeholder="https://notion.so/deck/..."
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-mono font-black text-slate-400 uppercase tracking-widest mb-1.5 pl-0.5">
                          GitHub Repo URL (Optional)
                        </label>
                        <input
                          type="url"
                          value={githubUrl}
                          onChange={(e) => setGithubUrl(e.target.value)}
                          className="w-full text-xs font-semibold glass-input rounded-xl px-4 py-3 border focus:bg-white focus:border-primary transition-all"
                          placeholder="https://github.com/.../..."
                        />
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* --- Section 5 — Competitors --- */}
                {activeFormTab === 5 && (
                  <motion.div initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} className="space-y-5">
                    <div className="border-b border-slate-100 pb-3">
                      <h4 className="font-headline font-black text-slate-850 text-sm flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-primary text-sm font-black">groups</span>
                        Section 5 — Competitors Radar
                      </h4>
                      <p className="text-[10px] text-slate-455 font-semibold mt-1">Configure competitor track modules to analyze rank overlaps on store launch.</p>
                    </div>

                    <div className="space-y-4">
                      {/* Suggestion tags to click and add instantly */}
                      <div className="space-y-1.5">
                        <span className="text-[10px] font-mono font-black text-slate-400 uppercase tracking-widest pl-0.5">
                          Quick Add Popular Benchmarks
                        </span>
                        
                        <div className="flex flex-wrap gap-2">
                          {defaultCompetitorSuggestions.map(cand => {
                            const isAlreadyAdded = addedCompetitors.some(c => c.name === cand.name);
                            return (
                              <button
                                key={cand.name}
                                type="button"
                                disabled={isAlreadyAdded}
                                onClick={() => {
                                  setAddedCompetitors([...addedCompetitors, cand]);
                                  showToast(`Added competitor: ${cand.name}`);
                                }}
                                className={`px-3 py-1.5 rounded-full text-[10px] font-black border tracking-wide transition-all uppercase flex items-center gap-1.5 cursor-pointer ${
                                  isAlreadyAdded 
                                    ? 'bg-slate-100 border-slate-100 text-slate-350 cursor-not-allowed'
                                    : 'bg-white border-slate-200/60 hover:border-slate-400 hover:bg-slate-50 text-slate-700'
                                }`}
                              >
                                <span className="material-symbols-outlined text-[10px]">{cand.icon === 'swords' ? 'gavel' : cand.icon}</span>
                                <span>{cand.name}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Manual Add Trigger Form */}
                      {showAddCompForm ? (
                        <div className="p-4 rounded-2xl border border-[#dddfe6] bg-slate-50/50 space-y-3.5 max-w-md animate-fade-in shadow-3xs">
                          <span className="text-[10px] font-mono font-black text-slate-400 uppercase tracking-widest block">
                            Manual Add Configuration
                          </span>
                          <div className="grid grid-cols-2 gap-3">
                            <input
                              type="text"
                              value={newCompName}
                              onChange={(e) => setNewCompName(e.target.value)}
                              placeholder="Competitor Name"
                              className="text-xs font-semibold px-3 py-2 bg-white border rounded-xl"
                            />
                            <input
                              type="text"
                              value={newCompCat}
                              onChange={(e) => setNewCompCat(e.target.value)}
                              placeholder="Category (e.g. Health)"
                              className="text-xs font-semibold px-3 py-2 bg-white border rounded-xl"
                            />
                          </div>
                          <div className="flex justify-end gap-2 text-[10px] font-mono font-black text-white shrink-0">
                            <button
                              type="button"
                              onClick={() => setShowAddCompForm(false)}
                              className="px-3 py-1.5 bg-slate-400 rounded-xl uppercase hover:bg-slate-500 cursor-pointer text-white"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={handleAddNewCompetitor}
                              className="px-3 py-1.5 bg-[#4441cc] rounded-xl uppercase hover:bg-[#5e5ce6] cursor-pointer text-white"
                            >
                              Save Competitor
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setShowAddCompForm(true)}
                          className="px-4 py-2 bg-slate-100 hover:bg-slate-200 border border-slate-250/30 text-slate-750 text-[10px] font-black uppercase tracking-wider rounded-xl transition-all flex items-center gap-1 cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-xs">add</span>
                          <span>+ Add Competitor</span>
                        </button>
                      )}

                      {/* Rendered Competitor Cards */}
                      {addedCompetitors.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                          {addedCompetitors.map((c, i) => (
                            <div 
                              key={i} 
                              className="flex items-center justify-between p-3.5 bg-white/60 rounded-2xl border border-slate-100 shadow-3xs"
                            >
                              <div className="flex items-center gap-3">
                                <span className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center text-primary text-xs shrink-0">
                                  <span className="material-symbols-outlined text-sm">
                                    {c.icon === 'swords' ? 'gavel' : c.icon}
                                  </span>
                                </span>
                                <div className="text-left">
                                  <h5 className="text-[11.5px] font-black text-slate-800 leading-none">{c.name}</h5>
                                  <p className="text-[9px] font-mono text-slate-400 mt-0.5 uppercase tracking-wide">{c.category}</p>
                                </div>
                              </div>
                              
                              <button
                                type="button"
                                onClick={() => {
                                  setAddedCompetitors(addedCompetitors.filter((_, idx) => idx !== i));
                                  showToast('Removed competitor tracking snapshot');
                                }}
                                className="w-7 h-7 rounded-full hover:bg-rose-50 hover:text-rose-600 flex items-center justify-center text-slate-400 transition-colors"
                              >
                                <span className="material-symbols-outlined text-xs">delete</span>
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                    </div>
                  </motion.div>
                )}

                {/* --- Section 6 — Target Audience Chips --- */}
                {activeFormTab === 6 && (
                  <motion.div initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
                    <div className="border-b border-slate-100 pb-3">
                      <h4 className="font-headline font-black text-slate-850 text-sm flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-primary text-sm font-black">ads_click</span>
                        Section 6 — Audience Niches Selection
                      </h4>
                      <p className="text-[10px] text-slate-455 font-semibold mt-1">Isolate demographic tags used inside cognitive search parsing vectors.</p>
                    </div>

                    <div className="space-y-2">
                      <label className="block text-[10px] font-mono font-black text-slate-400 uppercase tracking-widest pl-0.5">
                        Select Core Demographics
                      </label>
                      
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                        {audienceOptions.map(chip => {
                          const isSelected = selectedAudience.includes(chip);
                          return (
                            <button
                              key={chip}
                              type="button"
                              onClick={() => {
                                toggleAudienceChip(chip);
                                showToast(`${isSelected ? 'De-selected' : 'Selected'} niche ${chip.toUpperCase()}`);
                              }}
                              className={`py-3 px-4 rounded-2xl text-[10.5px] border tracking-wider font-extrabold uppercase transition-all duration-300 flex items-center justify-center gap-1.5 cursor-pointer ${
                                isSelected
                                  ? 'bg-slate-900 border-slate-900 text-white shadow-sm scale-102 font-extrabold'
                                  : 'bg-white/50 border-slate-200/60 hover:border-slate-400 hover:bg-slate-50 text-slate-700'
                              }`}
                            >
                              {isSelected && <span className="material-symbols-outlined text-[12px] font-bold">check</span>}
                              <span>{chip}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* --- Section 7 — Launch Goals --- */}
                {activeFormTab === 7 && (
                  <motion.div initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
                    <div className="border-b border-slate-100 pb-3">
                      <h4 className="font-headline font-black text-slate-850 text-sm flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-primary text-sm font-black">flag</span>
                        Section 7 — Launch Goals Checkbox Tracker
                      </h4>
                      <p className="text-[10px] text-slate-455 font-semibold mt-1">Enable focused tracking modules on your primary checklist console panel.</p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                      {launchGoalsOptions.map(goal => {
                        const isSelected = selectedGoals.includes(goal.id);
                        return (
                          <div
                            key={goal.id}
                            onClick={() => {
                              toggleGoalCheckbox(goal.id);
                              showToast(`Goal checkbox toggled: ${goal.label}`);
                            }}
                            className={`p-3.5 rounded-2xl border transition-all flex items-center gap-3 cursor-pointer select-none ${
                              isSelected
                                ? 'bg-indigo-50/50 border-indigo-250 shadow-3xs'
                                : 'bg-white/40 border-slate-100 hover:bg-white hover:border-slate-350'
                            }`}
                          >
                            <div className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                              isSelected ? 'bg-primary border-primary text-white' : 'border-slate-250 bg-white'
                            }`}>
                              {isSelected && <span className="material-symbols-outlined text-[14px] font-black">done</span>}
                            </div>
                            <span className="text-xs font-black text-slate-800 tracking-tight leading-single select-none">
                              {goal.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </motion.div>
                )}

                {/* --- Section 8 — AI Workspace Preview --- */}
                {activeFormTab === 8 && (
                  <motion.div initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
                    <div className="border-b border-slate-100 pb-3">
                      <span className="text-[9px] font-mono font-black text-[#5e5ce6] bg-indigo-50 px-2 py-0.5 rounded-md uppercase tracking-wider block w-max">
                        FUTURE PIPELINES PREVIEW
                      </span>
                      <h4 className="font-headline font-black text-slate-850 text-sm flex items-center gap-1.5 mt-1">
                        <span className="material-symbols-outlined text-primary text-sm font-black">auto_awesome</span>
                        Section 8 — Launch Studio AI Workspace
                      </h4>
                      <p className="text-[10px] text-slate-455 font-semibold mt-0.5">Previews of deep cognitive optimization modules awaiting project build deployment.</p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                      {[
                        { title: 'Metadata Studio', desc: 'Generate titles, subtitles and descriptions.', icon: 'text_snippet' },
                        { title: 'Keyword Intelligence', desc: 'Discover keyword opportunities.', icon: 'key' },
                        { title: 'Competitor Intelligence', desc: 'Monitor similar apps and games.', icon: 'groups' },
                        { title: 'Review Intelligence', desc: 'Track sentiment and feedback.', icon: 'comment' },
                        { title: 'Game Intelligence', desc: 'Analyze trends and top-performing games.', icon: 'sports_esports' },
                        { title: 'Launch Score', desc: 'Measure launch readiness.', icon: 'speed' },
                      ].map((item) => (
                        <div
                          key={item.title}
                          className="p-4 rounded-3xl bg-slate-50/70 border border-slate-200/40 relative select-none cursor-not-allowed opacity-80"
                        >
                          {/* Locked Badge Overlay */}
                          <div className="absolute top-3 right-4 flex items-center gap-1 text-[8px] font-mono font-black text-slate-440 uppercase bg-slate-100 px-2 py-0.5 rounded-md">
                            <span className="material-symbols-outlined text-[9px] font-bold">lock</span>
                            <span>Awaiting Build</span>
                          </div>

                          <div className="flex gap-3">
                            <span className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 text-xs shrink-0">
                              <span className="material-symbols-outlined text-sm leading-none">{item.icon}</span>
                            </span>
                            <div className="text-left space-y-0.5">
                              <h5 className="text-xs font-black text-slate-700 leading-tight">{item.title}</h5>
                              <p className="text-[10.5px] text-slate-450 font-semibold leading-relaxed">{item.desc}</p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}

              </div>
            </div>
          )}
        </div>

        {/* Modal Bottom Sticky Action Bar */}
        <div className="px-8 py-5 border-t border-slate-100 bg-slate-50 flex justify-between items-center shrink-0 select-none z-10">
          
          {startMethod === 'prelaunch' ? (
            /* Multi-step draft navigation footer buttons context */
            <>
              <button
                type="button"
                onClick={handleResetAll}
                className="px-5 py-3 border border-slate-250/20 text-[#464554] bg-white rounded-xl text-xs font-black hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Reset Setup
              </button>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    showToast('Draft project settings recorded offline.');
                    onClose();
                  }}
                  className="px-5 py-3 bg-white hover:bg-slate-50 border border-slate-250/20 text-slate-700 rounded-xl text-xs font-black transition-colors cursor-pointer"
                >
                  Save Draft
                </button>
                
                <button
                  type="button"
                  onClick={handleCreateProject}
                  className="liquid-button px-6 py-3 text-white rounded-xl text-xs font-black tracking-wide shadow-md flex items-center gap-1 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-xs text-[#00eefc]">add</span>
                  <span>Create Project</span>
                </button>
              </div>
            </>
          ) : (
            /* Standard fallback closed actions footers context */
            <>
              <div className="text-[10px] text-slate-450 font-mono font-bold uppercase tracking-wider block">
                Active Architecture: V3.2 Secure sandbox
              </div>
              
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 bg-slate-900 hover:bg-slate-950 border border-slate-850 text-white rounded-xl text-xs font-black tracking-wider transition-all cursor-pointer"
              >
                Close Onboarding
              </button>
            </>
          )}

        </div>

      </div>
    </div>
  );
}
