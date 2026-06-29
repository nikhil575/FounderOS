import React, { useState, useEffect } from 'react';
import { TabType, AppModel, CompetitorItem, KeywordItem, AlertMessage } from './types';
import { motion, AnimatePresence } from 'motion/react';

// Centralised Feature workspace imports
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import BentoDashboard from './components/BentoDashboard';
import MyApps from './components/MyApps';
import LaunchAnalysis from './components/LaunchAnalysis';
import CompetitorIntel from './components/CompetitorIntel';
import ReviewIntel from './components/ReviewIntel';
import KeywordIntel from './components/KeywordIntel';
import AsoTools from './components/AsoTools';
import GameIntel from './components/GameIntel';
import AlertsCenter from './components/AlertsCenter';
import Reports from './components/Reports';
import SettingsTab from './components/SettingsTab';
import FutureAiActions from './components/FutureAiActions';
import AddNewProjectModal from './components/AddNewProjectModal';
import FounderLogo from './components/FounderLogo';
import CustomCursor from './components/CustomCursor';

export default function App() {
  // 1. Core State Managers
  const [currentTab, setCurrentTab] = useState<TabType>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
  const [addAppModalOpen, setAddAppModalOpen] = useState(false);

  // User Account profile states
  const [userName, setUserName] = useState('Nik Patel');
  const [userEmail, setUserEmail] = useState('nik@applaunch.ai');

  // Trackable registered apps database
  const [appsList, setAppsList] = useState<AppModel[]>([
    {
      id: 'fitai',
      name: 'FitAI: Workout Planner',
      subtitle: 'AI-Powered Workouts & Meal Plans',
      description: 'FitAI is your custom AI fitness coach. Receive personalized workout plans, log daily activity, track your nutrition, and achieve your wellness goals faster with smart algorithms tailored for your body and lifestyle.',
      category: 'Health & Fitness',
      platform: 'Both',
      rating: 4.8,
      reviewsCount: '12K',
      downloads: '128.4K',
      downloadsTrend: 18.6,
      revenue: '$98.7K',
      revenueTrend: 22.4,
      avgRatingTrend: 0.3,
      conversionRate: '12.6%',
      conversionRateTrend: 7.5,
      iconBg: 'bg-gradient-to-br from-[#4441cc] to-[#8718ba]',
      iconName: 'favorite',
      keywords: ['workout', 'fitness coach', 'diet planner', 'ai fitness', 'health tracker', 'muscles log'],
      screenshots: [
        'https://lh3.googleusercontent.com/aida-public/AB6AXuBCYWIfswP7O2N6TEaJztUoEbOqm8V_Kgy-sLyrNL6BFBPzmm1ggeJggKpAvu56HYGUEiopAXWWOkuSSJvxzs6WoUp1jOVp4bKVUU2vc2LE96qiqHrfULHyVLjZRQ-JPoKjeNZ1NNWlAgZsXDYl9c4UViQG67kqDuzVEs5XOD6VTWhd0fcPwIdcGZao9VlZ2MVfqsh6hvyl9oSBtPcfTM4azyWVrAX7pDOrMQ9IVHBcrFOl6Ljeg_oGDYMO28J9J6AplxcJhVdVvmo',
        'https://lh3.googleusercontent.com/aida-public/AB6AXuB7WajAhgL_ixgnof1XWGMlKi6RlguJ7IcXBjRyeNPmwv0d9_jAo51nZV6bf8nYsJW_dMLMtMHv0n479U-BpaDFhfe6HVHvw2n4AHpR5zXo9qIKpwv2DH9AecTqQgyEevCuzzdQOTPTeCLegK0rmERIDKwQ85HIZLLF8y3h5ArFTD1uwcCapuC1mEtd2i7LdFiUgvzUaoJyA8XesfuZTjHtKI0K9kGgJA0NogChkL9FKPZ8rwU1ADnG4DH_G3kwm_29M0wx1Wrp75c',
        'https://lh3.googleusercontent.com/aida-public/AB6AXuCeR3PMjL8HnqpXmQQveHzid-ACsF9RwwmymJUYsgrL2NWT4L0tWaOcVysxDIOO5JCRiS0O5rDaMgy3jHVwVxjNX3bqUBLuHzX22o-kYnusKcU9f9ADI26oEUldwrbh2WeYUi0nzIZButfr12d2MBcVISWIIrC4jeitISToh3HDmZm6VchgRBx0WU_ARIDixQT1ZCYGXDihPgvaXjhljl3rv9V52F9TKKcMB693T6r6hODprEiBeIneYgHYp4Gsz3Q68CjUsPfbKgk'
      ]
    },
    {
      id: 'pocketrpg',
      name: 'Pocket RPG: Hero Guild',
      subtitle: 'Idle RPG Battle Adventure',
      description: 'Explore mystical dungeons, summon rare warriors, forge epic legendary equipment, and compete in multiplayer boss battles in this casual, highly immersive idle role-playing game.',
      category: 'Games / Role Playing',
      platform: 'Both',
      rating: 4.6,
      reviewsCount: '8.5K',
      downloads: '85.2K',
      downloadsTrend: 12.3,
      revenue: '$64.5K',
      revenueTrend: 14.8,
      avgRatingTrend: 0.2,
      conversionRate: '9.2%',
      conversionRateTrend: 5.1,
      iconBg: 'bg-gradient-to-br from-[#8718ba] to-[#e9b3ff]',
      iconName: 'sports_esports',
      keywords: ['idle rpg', 'hero guild', 'dungeon quest', 'dragon slayer', 'summon adventure', 'pixel battle'],
      screenshots: [
        'https://lh3.googleusercontent.com/aida-public/AB6AXuBCYWIfswP7O2N6TEaJztUoEbOqm8V_Kgy-sLyrNL6BFBPzmm1ggeJggKpAvu56HYGUEiopAXWWOkuSSJvxzs6WoUp1jOVp4bKVUU2vc2LE96qiqHrfULHyVLjZRQ-JPoKjeNZ1NNWlAgZsXDYl9c4UViQG67kqDuzVEs5XOD6VTWhd0fcPwIdcGZao9VlZ2MVfqsh6hvyl9oSBtPcfTM4azyWVrAX7pDOrMQ9IVHBcrFOl6Ljeg_oGDYMO28J9J6AplxcJhVdVvmo',
        'https://lh3.googleusercontent.com/aida-public/AB6AXuB7WajAhgL_ixgnof1XWGMlKi6RlguJ7IcXBjRyeNPmwv0d9_jAo51nZV6bf8nYsJW_dMLMtMHv0n479U-BpaDFhfe6HVHvw2n4AHpR5zXo9qIKpwv2DH9AecTqQgyEevCuzzdQOTPTeCLegK0rmERIDKwQ85HIZLLF8y3h5ArFTD1uwcCapuC1mEtd2i7LdFiUgvzUaoJyA8XesfuZTjHtKI0K9kGgJA0NogChkL9FKPZ8rwU1ADnG4DH_G3kwm_29M0wx1Wrp75c'
      ]
    }
  ]);

  // Selected focused app state (defaults to FitAI)
  const [selectedApp, setSelectedApp] = useState<AppModel>(appsList[0]);

  // Handle active app updates reactively
  const handleUpdateActiveApp = (updatedApp: AppModel) => {
    setSelectedApp(updatedApp);
    const updatedList = appsList.map((app) => (app.id === updatedApp.id ? updatedApp : app));
    setAppsList(updatedList);
  };

  // Add Custom App state form parameters
  const [newAppName, setNewAppName] = useState('');
  const [newSub, setNewSub] = useState('');
  const [newCat, setNewCat] = useState('Health & Fitness');
  const [newPlat, setNewPlat] = useState<'iOS' | 'Android' | 'Both'>('Both');
  const [newDesc, setNewDesc] = useState('');

  const submitAddApp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAppName.trim()) return;

    const added: AppModel = {
      id: Math.random().toString(),
      name: newAppName,
      subtitle: newSub || 'Automated AI Optimization pending',
      category: newCat,
      platform: newPlat,
      description: newDesc || 'Add descriptive logs to initiate launch audits.',
      rating: 5.0,
      reviewsCount: '0',
      downloads: '0K',
      downloadsTrend: 0,
      revenue: '$0K',
      revenueTrend: 0,
      avgRatingTrend: 0,
      conversionRate: '0%',
      conversionRateTrend: 0,
      iconBg: 'bg-gradient-to-br from-[#006970] to-[#00eefc]',
      iconName: 'rocket_launch',
      keywords: ['new app', 'ASO optimization'],
      screenshots: []
    };

    const expandedList = [added, ...appsList];
    setAppsList(expandedList);
    setSelectedApp(added); // Autofocus newly added
    setAddAppModalOpen(false);

    // Reset fields
    setNewAppName('');
    setNewSub('');
    setNewCat('Health & Fitness');
    setNewPlat('Both');
    setNewDesc('');

    // Trigger feedback notification
    addAlertNotification('App Added', `Successfully added "${newAppName}" to tracked FounderOS workspaces. Run an AI Launch check next!`, 'info');
  };

  // Central Notification state logs
  const [alerts, setAlerts] = useState<AlertMessage[]>([
    {
      id: 'a1',
      title: 'ASO Keyword Index Shift',
      message: 'Keyword "ai fitness planner" organic ranking increased from #12 to #4 over Apple App Store listings!',
      time: '12 mins ago',
      type: 'info',
      read: false
    },
    {
      id: 'a2',
      title: 'Critical Competitor Activity',
      message: 'Competitor "HealthyMe" optimized meta tag description characters index, potentially affecting keyword overlaps.',
      time: '2 hours ago',
      type: 'critical',
      read: false
    }
  ]);

  const addAlertNotification = (title: string, message: string, type: 'critical' | 'alert' | 'info') => {
    const freshAlert: AlertMessage = {
      id: Math.random().toString(),
      title,
      message,
      time: 'Just now',
      type,
      read: false
    };
    setAlerts([freshAlert, ...alerts]);
  };

  // Competitors database dynamically segmented based on the selected app's category
  const getCompetitorsForApp = (appId: string): CompetitorItem[] => {
    if (appId === 'fitai') {
      return [
        {
          id: 'c1',
          name: 'HealthyMe: Wellness Planner',
          category: 'Health & Fitness',
          rating: 4.7,
          reviewsCount: '14.2K',
          version: 'v3.8.4',
          lastUpdated: '6 days ago',
          releaseNotes: 'Integrated dark mode widget templates and patched local database indexing delay.',
          descriptionChanges: 'Added mentions of minimalist routine logs + calories counting.',
          screenshotUpdates: 'Updated screenshots with white device frames and premium shadow offsets.',
          latestSnapshotDate: 'June 21, 2026',
          estReach: '100K+',
          iconBg: 'bg-rose-100/40',
          iconSymbol: 'favorite'
        },
        {
          id: 'c3',
          name: 'Lifesum: Lifestyle tracker',
          category: 'General Fitness',
          rating: 4.5,
          reviewsCount: '92.5K',
          version: 'v5.2.1',
          lastUpdated: '3 days ago',
          releaseNotes: 'Optimized onboarding screens transition and fixed water logging widget crash.',
          descriptionChanges: 'Revised metadata descriptions for wellness goals tracking.',
          screenshotUpdates: 'Reformatted slide labeled with calorie planner summaries in German.',
          latestSnapshotDate: 'June 20, 2026',
          estReach: '10M+',
          iconBg: 'bg-orange-100/40',
          iconSymbol: 'self_improvement'
        },
        {
          id: 'c4',
          name: 'FitTrack: Workout Planner',
          category: 'Health & Fitness',
          rating: 4.6,
          reviewsCount: '28.4K',
          version: 'v2.14.0',
          lastUpdated: '1 week ago',
          releaseNotes: 'Performance tuning for workout logging database indexes and offline caching.',
          descriptionChanges: 'Expanded keyword inclusion for daily routines and custom training sets.',
          screenshotUpdates: 'Updated screenshots featuring direct fitness summary screens.',
          latestSnapshotDate: 'June 19, 2026',
          estReach: '500K+',
          iconBg: 'bg-emerald-100/40',
          iconSymbol: 'fitness_center'
        }
      ];
    } else {
      return [
        {
          id: 'c2',
          name: 'Synth Dash: Neon Runner',
          category: 'Rhythm Arcade Game',
          rating: 4.8,
          reviewsCount: '48.1K',
          version: 'v1.12.0',
          lastUpdated: '2 weeks ago',
          releaseNotes: 'Added 2 new high-frequency synth tracks and optimized canvas rendering latency.',
          descriptionChanges: 'Keyword updates for rhythm runners and custom game settings.',
          screenshotUpdates: 'Mockups updated to feature neon cyberpunk outline effects.',
          latestSnapshotDate: 'June 18, 2026',
          estReach: '1M+',
          iconBg: 'bg-amber-100/40',
          iconSymbol: 'sports_esports'
        },
        {
          id: 'c5',
          name: 'Tap Quest: Hero Adventure',
          category: 'Games / RPG',
          rating: 4.6,
          reviewsCount: '15.5K',
          version: 'v4.1.2',
          lastUpdated: '4 days ago',
          releaseNotes: 'Extended quest chapters, added double gold weekend systems and offline combat logs.',
          descriptionChanges: 'Revised description copy describing direct battle elements.',
          screenshotUpdates: 'Updated screens showcasing active summoning grids and level tiers.',
          latestSnapshotDate: 'June 22, 2026',
          estReach: '500K+',
          iconBg: 'bg-indigo-100/40',
          iconSymbol: 'sports_esports'
        },
        {
          id: 'c6',
          name: 'Raid Lords: Idle Guild',
          category: 'Games / RPG',
          rating: 4.5,
          reviewsCount: '110.8K',
          version: 'v12.3.0',
          lastUpdated: '10 days ago',
          releaseNotes: 'Fixed graphics performance bottlenecks, added legendary warrior cards and team trials.',
          descriptionChanges: 'Added RPG battle optimization tags.',
          screenshotUpdates: 'Promotional visual cards showing 5v5 boss arenas and equipment forging.',
          latestSnapshotDate: 'June 15, 2026',
          estReach: '10M+',
          iconBg: 'bg-rose-100/40',
          iconSymbol: 'sports_esports'
        }
      ];
    }
  };

  const competitors = getCompetitorsForApp(selectedApp.id);

  // Raw keywords dataset linked to app keywords
  const initialKeywords: KeywordItem[] = [
    { word: 'workout planner', difficulty: 45, volume: 82, rank: 3, trend: 'up' },
    { word: 'ai fitness coach', difficulty: 28, volume: 64, rank: 1, trend: 'up' },
    { word: 'meal programs', difficulty: 62, volume: 55, rank: 9, trend: 'steady' },
    { word: 'active calendar', difficulty: 32, volume: 48, rank: 12, trend: 'down' }
  ];

  // Background gradients are set to static positions for butter-smooth render performance on all screens and iframe viewports.

  // Sync selectedApp state changes in list back to active variables
  const handleParentSelectApp = (app: AppModel) => {
    setSelectedApp(app);
    setCurrentTab('overview'); // route overview first
  };

  return (
    <div className="min-h-screen relative font-sans overflow-x-hidden bg-[#f2f2f7]">
      {/* Premium Looping Backdrop Color Pellets */}
      <div className="absolute top-[10%] left-[-5%] w-[350px] sm:w-[500px] h-[350px] sm:h-[500px] rounded-full bg-primary/8 blur-[60px] sm:blur-[90px] pointer-events-none animate-pellet-primary z-0"></div>
      <div className="absolute bottom-[15%] right-[-5%] w-[400px] sm:w-[600px] h-[400px] sm:h-[600px] rounded-full bg-secondary/6 blur-[70px] sm:blur-[100px] pointer-events-none animate-pellet-secondary z-0"></div>
      <div className="absolute top-[45%] right-[10%] w-[300px] sm:w-[450px] h-[300px] sm:h-[450px] rounded-full bg-tertiary/6 blur-[60px] sm:blur-[80px] pointer-events-none animate-pellet-tertiary z-0"></div>

      {/* 2. Top Navigation Bar */}
      <Navbar
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        appsList={appsList}
        selectedApp={selectedApp}
        setSelectedApp={handleParentSelectApp}
        onOpenAddApp={() => setAddAppModalOpen(true)}
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
        notificationsCount={alerts.filter((a) => !a.read).length}
        onClearNotifications={() => setAlerts(alerts.map((a) => ({ ...a, read: true })))}
      />

      {/* 3. Static Side Navigation Bar */}
      <Sidebar
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        selectedApp={selectedApp}
        onOpenUpgradeModal={() => setUpgradeModalOpen(true)}
        userName={userName}
        userEmail={userEmail}
      />

      {/* 4. Responsive Mobile Drawer Override */}
      {mobileMenuOpen && (
        <>
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40 md:hidden"
            onClick={() => setMobileMenuOpen(false)}
          ></div>
          <div className="fixed top-0 left-0 h-screen w-72 bg-white/95 backdrop-blur-xl z-50 p-6 flex flex-col space-y-4 shadow-2xl animate-fade-in border-r border-slate-100 md:hidden">
            <div className="flex items-center justify-between border-b pb-4 mb-2">
              <div className="flex items-center gap-2">
                <FounderLogo size="sm" className="drop-shadow-sm" />
                <span className="font-headline font-black text-lg tracking-tight">
                  <span className="text-slate-900">Founder</span>
                  <span className="text-[#a855f7]">OS</span>
                </span>
              </div>
              <button
                className="p-1 hover:bg-slate-100 rounded-lg"
                onClick={() => setMobileMenuOpen(false)}
              >
                <span className="material-symbols-outlined text-lg">close</span>
              </button>
            </div>
            
            <nav className="flex-1 space-y-4 overflow-y-auto pr-1">
              <div>
                <h3 className="px-4 text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                  Core
                </h3>
                <div className="space-y-0.5">
                  {[
                    { id: 'overview' as TabType, label: 'Overview', icon: 'dashboard' },
                    { id: 'apps' as TabType, label: 'My Apps', icon: 'apps' },
                    { id: 'launch' as TabType, label: 'Launch Analysis', icon: 'rocket_launch' },
                    { id: 'aso' as TabType, label: 'ASO Editor', icon: 'edit_square' },
                    { id: 'reviews' as TabType, label: 'Review Intelligence', icon: 'star' },
                    { id: 'keywords' as TabType, label: 'Keyword Intelligence', icon: 'key' },
                    { id: 'competitors' as TabType, label: 'Competitor Intelligence', icon: 'groups' },
                  ].map((item) => (
                    <button
                      key={item.id}
                      onClick={() => {
                        setCurrentTab(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-4 py-2 rounded-xl transition-all ${
                        currentTab === item.id
                          ? 'bg-primary text-white font-bold'
                          : 'text-[#464554] hover:bg-slate-100'
                      }`}
                    >
                      <span className="material-symbols-outlined text-sm">{item.icon}</span>
                      <span className="text-xs font-bold leading-none">{item.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="px-4 text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                  Labs / Coming Soon
                </h3>
                <div className="space-y-0.5">
                  {[
                    { id: 'games' as TabType, label: 'Game Intelligence', icon: 'sports_esports' },
                    { id: 'actions' as TabType, label: 'Future AI Actions', icon: 'auto_awesome' },
                    { id: 'alerts' as TabType, label: 'Alerts Center', icon: 'notifications_active' },
                    { id: 'reports' as TabType, label: 'Upcoming Features', icon: 'analytics' },
                  ].map((item) => (
                    <button
                      key={item.id}
                      onClick={() => {
                        setCurrentTab(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-4 py-2 rounded-xl transition-all ${
                        currentTab === item.id
                          ? 'bg-primary text-white font-bold'
                          : 'text-[#464554] hover:bg-slate-100'
                      }`}
                    >
                      <span className="material-symbols-outlined text-sm">{item.icon}</span>
                      <span className="text-xs font-bold leading-none">{item.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </nav>

            <div className="mt-auto space-y-2">
              <button
                onClick={() => {
                  setAddAppModalOpen(true);
                  setMobileMenuOpen(false);
                }}
                className="w-full py-2.5 border border-primary text-primary hover:bg-primary/5 text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-1.5"
              >
                <span className="material-symbols-outlined text-sm">add</span>
                Add New Project
              </button>
              <button
                onClick={() => {
                  setUpgradeModalOpen(true);
                  setMobileMenuOpen(false);
                }}
                className="w-full py-2.5 bg-primary text-white text-xs font-black rounded-lg shadow-md"
              >
                Upgrade Workspace
              </button>
            </div>
          </div>
        </>
      )}

      {/* 5. Main Component Active Workspaces Route Handler */}
      <main className="md:ml-72 pt-[5.5rem] md:pt-32 px-3 md:px-8 pb-10 md:pb-16 min-h-screen relative z-10">
        <div className="max-w-7xl mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentTab}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            >
              {currentTab === 'overview' && (
                <BentoDashboard
                  selectedApp={selectedApp}
                  competitors={competitors}
                  setCurrentTab={setCurrentTab}
                  onOpenUpgradeModal={() => setUpgradeModalOpen(true)}
                />
              )}

              {currentTab === 'apps' && (
                <MyApps
                  appsList={appsList}
                  selectedApp={selectedApp}
                  onSelectApp={handleParentSelectApp}
                  onEditApp={handleUpdateActiveApp}
                  onAddNewApp={() => setAddAppModalOpen(true)}
                />
              )}

              {currentTab === 'launch' && (
                <LaunchAnalysis selectedApp={selectedApp} />
              )}

              {currentTab === 'competitors' && (
                <CompetitorIntel initialCompetitors={competitors} />
              )}

              {currentTab === 'aso' && (
                <AsoTools
                  selectedApp={selectedApp}
                  onUpdateApp={handleUpdateActiveApp}
                />
              )}

              {currentTab === 'keywords' && (
                <KeywordIntel initialKeywords={initialKeywords} />
              )}

              {currentTab === 'reviews' && <ReviewIntel />}

              {currentTab === 'games' && <GameIntel />}

              {currentTab === 'alerts' && (
                <AlertsCenter
                  initialAlerts={alerts}
                  onMarkRead={(id) => setAlerts(alerts.map((a) => (a.id === id ? { ...a, read: true } : a)))}
                  onClearAll={() => setAlerts([])}
                />
              )}

              {currentTab === 'reports' && (
                <Reports selectedApp={selectedApp} />
              )}

              {currentTab === 'actions' && (
                <FutureAiActions selectedApp={selectedApp} />
              )}

              {currentTab === 'settings' && (
                <SettingsTab
                  userName={userName}
                  setUserName={setUserName}
                  userEmail={userEmail}
                  setUserEmail={setUserEmail}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* 6. MODALS OVERLAYS */}
      {/* a. Pro Plan Upgrade Modal */}
      {upgradeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setUpgradeModalOpen(false)}></div>
          <div className="glass-card p-8 rounded-[2.5rem] border-white/80 max-w-md w-full relative z-10 text-center space-y-6 bg-white/70 shadow-2xl animate-fade-in">
            <span className="material-symbols-outlined text-[48px] text-primary animate-bounce font-bold">
              workspace_premium
            </span>
            <h3 className="font-headline font-black text-2xl text-slate-800 tracking-tight">Upgrade Workspace</h3>
            <p className="text-xs text-slate-500 font-semibold leading-relaxed">
              Unlock maximum indices tracks, premium multi-country translations, customized screenshot frames, and full real-time server telemetry.
            </p>

            <div className="bg-slate-50/50 p-4 rounded-2xl border border-slate-200/20 text-left space-y-2">
              <div className="flex gap-2 items-center text-xs font-bold text-slate-700">
                <span className="material-symbols-outlined text-primary text-lg">check</span>
                Unlimited App track list limits
              </div>
              <div className="flex gap-2 items-center text-xs font-bold text-slate-700">
                <span className="material-symbols-outlined text-primary text-lg">check</span>
                In-depth Gemini local keyword extraction
              </div>
              <div className="flex gap-2 items-center text-xs font-bold text-slate-700">
                <span className="material-symbols-outlined text-primary text-lg">check</span>
                24/7 competitor indices trackers
              </div>
            </div>

            <button
              onClick={() => {
                setUpgradeModalOpen(false);
                alert('FounderOS Premium Tier enabled.');
              }}
              className="w-full py-3 bg-primary hover:bg-primary-container text-white text-xs font-black rounded-xl shadow-lg hover:shadow-primary/25 cursor-pointer"
            >
              Enable Premium $49/mo
            </button>
          </div>
        </div>
      )}

      {/* b. Add Workspace App Modal */}
      <AddNewProjectModal
        isOpen={addAppModalOpen}
        onClose={() => setAddAppModalOpen(false)}
        onAddProject={(added) => {
          const expandedList = [added, ...appsList];
          setAppsList(expandedList);
          setSelectedApp(added); // Autofocus newly added
          addAlertNotification('Project Added', `Successfully added "${added.name}" as an active FounderOS workspace!`, 'info');
        }}
      />

      {/* c. Dynamic Custom Directional & 360 Spin Cursor */}
      <CustomCursor />
    </div>
  );
}
