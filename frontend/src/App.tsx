import React, { useState, useEffect, lazy, Suspense, Component, ReactNode } from 'react';
import { TabType, AppModel, CompetitorItem, KeywordItem, AlertMessage } from './types';
import { motion, AnimatePresence } from 'motion/react';
import * as api from './services/api';

// Centralised Feature workspace imports.
// The shell (navbar/sidebar) and Overview's first viewport (BentoDashboard)
// load eagerly so the default landing tab paints instantly with no skeleton
// flash. BentoDashboard itself is now lightweight — it lazy-loads its own
// heavy below-the-fold sections (service hub, scrollytelling, competitors
// tracker, launch engine) internally, so making it eager here doesn't pull
// that weight into the initial bundle. Every other tab, including Mission
// Control, stays code-split and fetched on first visit.
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import BentoDashboard from './components/BentoDashboard';
import FounderLogo from './components/FounderLogo';
import CustomCursor from './components/CustomCursor';
import { appReadToModel, competitorReadToItem } from './services/api';

const MissionControl = lazy(() => import('./components/MissionControl'));
const ApprovalCenter = lazy(() => import('./components/ApprovalCenter'));
const ExecutionCenter = lazy(() => import('./components/ExecutionCenter'));
const MyApps = lazy(() => import('./components/MyApps'));
const LaunchAnalysis = lazy(() => import('./components/LaunchAnalysis'));
const CompetitorIntel = lazy(() => import('./components/CompetitorIntel'));
const ReviewIntel = lazy(() => import('./components/ReviewIntel'));
const KeywordIntel = lazy(() => import('./components/KeywordIntel'));
const AsoTools = lazy(() => import('./components/AsoTools'));
const GameIntel = lazy(() => import('./components/GameIntel'));
const AlertsCenter = lazy(() => import('./components/AlertsCenter'));
const Reports = lazy(() => import('./components/Reports'));
const SettingsTab = lazy(() => import('./components/SettingsTab'));
const FutureAiActions = lazy(() => import('./components/FutureAiActions'));
const AddNewProjectModal = lazy(() => import('./components/AddNewProjectModal'));

// Pulsing glass-card placeholder shown while a lazy tab chunk loads or the
// first-ever apps fetch is still in flight. Mirrors the bento layout so the
// page doesn't jump when real content arrives.
function TabSkeleton() {
  return (
    <div className="space-y-5 sm:space-y-8 animate-pulse" aria-hidden="true">
      {/* Mirrors the Overview hero card so the swap to real content barely moves layout */}
      <div className="glass-card rounded-[2rem] sm:rounded-[3rem] border-[1.5px] border-white/70 h-[420px] sm:h-[440px] lg:h-[500px] bg-white/50"></div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-8">
        <div className="glass-card rounded-[2rem] border-white/80 h-56 bg-white/50"></div>
        <div className="glass-card rounded-[2rem] border-white/80 h-56 bg-white/50"></div>
        <div className="glass-card rounded-[2rem] border-white/80 h-56 bg-white/50"></div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-8">
        <div className="glass-card rounded-[2rem] border-white/80 h-64 bg-white/50"></div>
        <div className="glass-card rounded-[2rem] border-white/80 h-64 bg-white/50"></div>
      </div>
    </div>
  );
}

// A tab render crash — or a failed lazy-chunk fetch on a flaky network — would
// otherwise white-screen the entire SPA (nothing above this catches it). This
// boundary contains the failure to the main content area and offers a reload.
// It renders its children untouched in the happy path, so the frozen UI is
// unchanged; the fallback only ever appears when a view is already broken. The
// boundary is keyed by currentTab at the call site, so switching tabs clears a
// prior error and lets navigation recover without a hard reload.
type TabErrorBoundaryProps = { children: ReactNode; key?: string | number };

class TabErrorBoundary extends Component<TabErrorBoundaryProps, { failed: boolean }> {
  // The project has no @types/react package, so the ambient Component type
  // exposes untyped members (and `key` isn't recognised as a built-in prop);
  // declare them explicitly for the compiler. React still strips `key`.
  declare props: TabErrorBoundaryProps;
  declare state: { failed: boolean };

  constructor(props: TabErrorBoundaryProps) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  render(): ReactNode {
    if (this.state.failed) {
      return (
        <div className="glass-card rounded-[2rem] sm:rounded-[3rem] border-[1.5px] border-white/70 p-8 sm:p-12 text-center">
          <p className="text-sm font-bold text-slate-600">Something went wrong loading this view.</p>
          <p className="text-xs text-slate-400 mt-1.5">This section hit a problem. Reloading usually fixes it.</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-5 px-5 py-2.5 rounded-full bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition-colors"
          >
            Reload
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  // 1. Core State Managers
  const [currentTab, setCurrentTab] = useState<TabType>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
  const [addAppModalOpen, setAddAppModalOpen] = useState(false);
  // Set by the Overview hero's CTAs; consumed once by Mission Control to
  // scroll straight to the AI brief, then cleared so a later plain nav click
  // doesn't inherit a stale scroll request.
  const [missionFocus, setMissionFocus] = useState<'brief' | null>(null);
  const openMissionControl = (focusBrief?: boolean) => {
    setCurrentTab('mission');
    setMissionFocus(focusBrief ? 'brief' : null);
  };

  // User Account profile states (restored from the local cache when present)
  const [userName, setUserName] = useState(() => api.loadCachedUserProfile()?.name ?? 'Nik Patel');
  const [userEmail, setUserEmail] = useState(() => api.loadCachedUserProfile()?.email ?? 'nik@applaunch.ai');
  const [isGuestMode] = useState(true);

  // Trackable registered apps - loaded from the backend (GET /api/v1/apps/).
  // Stale-while-revalidate: state hydrates synchronously from localStorage so
  // returning visitors see a full dashboard on first paint, then the fetch
  // below silently reconciles with the backend.
  const [appsList, setAppsList] = useState<AppModel[]>(
    () => (api.loadCachedApps() ?? []).map(appReadToModel)
  );
  const [selectedApp, setSelectedApp] = useState<AppModel | null>(() => {
    const cached = (api.loadCachedApps() ?? []).map(appReadToModel);
    const savedId = api.loadSelectedAppId();
    return cached.find((app) => app.id === savedId) ?? cached[0] ?? null;
  });
  const [appsLoading, setAppsLoading] = useState(true);
  const [appsError, setAppsError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const hadCache = api.loadCachedApps() !== null;
    setAppsLoading(true);
    setAppsError(null);
    api.listApps()
      .then((apps) => {
        if (cancelled) return;
        api.saveCachedApps(apps);
        const mapped = apps.map(appReadToModel);
        setAppsList(mapped);
        setSelectedApp((current) => {
          const stillExists = current && mapped.find((app) => app.id === current.id);
          return stillExists ?? mapped[0] ?? null;
        });
      })
      .catch((err) => {
        if (cancelled) return;
        // With cached data on screen, a failed background refresh stays silent;
        // the error state only exists when there is nothing to show instead.
        if (!hadCache) setAppsError(api.getFriendlyErrorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setAppsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Persist selection + profile so the next visit restores them instantly.
  useEffect(() => {
    api.saveSelectedAppId(selectedApp?.id ?? null);
  }, [selectedApp?.id]);

  useEffect(() => {
    api.saveCachedUserProfile({ name: userName, email: userEmail });
  }, [userName, userEmail]);

  // Handle active app updates reactively
  const handleUpdateActiveApp = (updatedApp: AppModel) => {
    setSelectedApp(updatedApp);
    const updatedList = appsList.map((app) => (app.id === updatedApp.id ? updatedApp : app));
    setAppsList(updatedList);

    api.updateApp(updatedApp.id, { name: updatedApp.name })
      .then(() => {
        addAlertNotification('App Updated', `Changes to "${updatedApp.name}" were saved.`, 'info');
      })
      .catch((err) => {
        addAlertNotification('Update Failed', api.getFriendlyErrorMessage(err), 'critical');
      });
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
    setAlerts((prev) => [freshAlert, ...prev]);
  };

  // Competitors for the selected app - loaded from GET /api/v1/competitors/?app_id=
  const [competitors, setCompetitors] = useState<CompetitorItem[]>([]);
  const [competitorsLoading, setCompetitorsLoading] = useState(false);
  const [competitorsError, setCompetitorsError] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedApp) {
      setCompetitors([]);
      return;
    }
    let cancelled = false;
    setCompetitorsLoading(true);
    setCompetitorsError(null);
    api.listCompetitors(selectedApp.id)
      .then((items) => {
        if (cancelled) return;
        setCompetitors(items.map(competitorReadToItem));
      })
      .catch((err) => {
        if (cancelled) return;
        setCompetitorsError(api.getFriendlyErrorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setCompetitorsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedApp?.id]);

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
    setCurrentTab('mission'); // land on Mission Control for the new app
  };

  // First-ever load (no cached apps yet): paint the full dashboard shell
  // immediately — navbar, sidebar, backdrop — with skeleton cards where the
  // data will land. The API fetch never blocks first paint.
  if (appsLoading && !selectedApp) {
    return (
      <div className="min-h-screen relative font-sans overflow-x-hidden bg-[#f2f2f7]">
        {/* The backdrop pellets are intentionally absent here: they are absolute-
            positioned with percentage offsets, so mounting them before the page
            reaches its final height makes them travel when content lands (large
            layout shift). They appear with the dashboard, exactly as before. */}
        <Navbar
          currentTab={currentTab}
          setCurrentTab={setCurrentTab}
          appsList={appsList}
          selectedApp={null}
          setSelectedApp={handleParentSelectApp}
          onOpenAddApp={() => setAddAppModalOpen(true)}
          mobileMenuOpen={mobileMenuOpen}
          setMobileMenuOpen={setMobileMenuOpen}
          notificationsCount={alerts.filter((a) => !a.read).length}
          onClearNotifications={() => setAlerts((prev) => prev.map((a) => ({ ...a, read: true })))}
        />

        <Sidebar
          currentTab={currentTab}
          setCurrentTab={setCurrentTab}
          selectedApp={null}
          onOpenUpgradeModal={() => setUpgradeModalOpen(true)}
          userName={userName}
          userEmail={userEmail}
          isGuestMode={isGuestMode}
        />

        <main className="md:ml-72 pt-[5.5rem] md:pt-32 px-3 md:px-8 pb-10 md:pb-16 min-h-screen relative z-10">
          <div className="w-full max-w-[1600px] mx-auto">
            <TabSkeleton />
          </div>
        </main>
      </div>
    );
  }

  if (appsError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f2f2f7] p-4">
        <div className="glass-card p-8 rounded-[2rem] border-white/80 text-center space-y-3 max-w-md">
          <span className="material-symbols-outlined text-[40px] text-[#ba1a1a]">error</span>
          <p className="text-sm font-black text-slate-800">Couldn't load your apps</p>
          <p className="text-xs font-semibold text-slate-500">{appsError}</p>
          <button
            onClick={() => window.location.reload()}
            className="liquid-button px-5 py-2.5 rounded-xl text-white font-extrabold text-xs mx-auto"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!selectedApp) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f2f2f7] p-4">
        <div className="glass-card p-8 rounded-[2rem] border-white/80 text-center space-y-4 max-w-md">
          <span className="material-symbols-outlined text-[40px] text-primary">rocket_launch</span>
          <p className="text-sm font-black text-slate-800">No apps tracked yet</p>
          <p className="text-xs font-semibold text-slate-500">Add your first app to start using FounderOS.</p>
          <button
            onClick={() => setAddAppModalOpen(true)}
            className="liquid-button px-5 py-2.5 rounded-xl text-white font-extrabold text-xs mx-auto"
          >
            Add New Project
          </button>
        </div>
        <Suspense fallback={null}>
          <AddNewProjectModal
            isOpen={addAppModalOpen}
            onClose={() => setAddAppModalOpen(false)}
            onAddProject={(added) => {
              api.createApp(added.name)
                .then((created) => {
                  const persisted: AppModel = { ...added, id: created.id };
                  setAppsList([persisted, ...appsList]);
                  setSelectedApp(persisted);
                })
                .catch((err) => {
                  addAlertNotification('Project Creation Failed', api.getFriendlyErrorMessage(err), 'critical');
                });
            }}
          />
        </Suspense>
      </div>
    );
  }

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
        onClearNotifications={() => setAlerts((prev) => prev.map((a) => ({ ...a, read: true })))}
      />

      {/* 3. Static Side Navigation Bar */}
      <Sidebar
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        selectedApp={selectedApp}
        onOpenUpgradeModal={() => setUpgradeModalOpen(true)}
        userName={userName}
        userEmail={userEmail}
        isGuestMode={isGuestMode} // Pass guest mode prop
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
                <span className="font-headline font-black text-lg text-primary tracking-tight">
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
                    { id: 'mission' as TabType, label: 'Mission Control', icon: 'flight_takeoff' },
                    { id: 'launch' as TabType, label: 'Launch Analysis', icon: 'rocket_launch' },
                    { id: 'reviews' as TabType, label: 'Review Intelligence', icon: 'star' },
                    { id: 'competitors' as TabType, label: 'Competitor Intelligence', icon: 'groups' },
                    { id: 'approval' as TabType, label: 'Approval Center', icon: 'fact_check' },
                    { id: 'execution' as TabType, label: 'Execution Center', icon: 'terminal' },
                    { id: 'apps' as TabType, label: 'My Apps', icon: 'apps' },
                    { id: 'aso' as TabType, label: 'ASO Editor', icon: 'edit_square' },
                    { id: 'keywords' as TabType, label: 'Keyword Intelligence', icon: 'key' },
                    { id: 'settings' as TabType, label: 'Settings', icon: 'settings' },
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
        <div className="w-full max-w-[1600px] mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentTab}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            >
              <TabErrorBoundary key={currentTab}>
              <Suspense fallback={<TabSkeleton />}>
              {currentTab === 'mission' && (
                <MissionControl
                  selectedApp={selectedApp}
                  userName={userName}
                  setCurrentTab={setCurrentTab}
                  competitors={competitors}
                  competitorsLoading={competitorsLoading}
                  competitorsError={competitorsError}
                  focusOn={missionFocus}
                  onFocusHandled={() => setMissionFocus(null)}
                />
              )}

              {currentTab === 'approval' && (
                <ApprovalCenter appsList={appsList} setCurrentTab={setCurrentTab} />
              )}

              {currentTab === 'execution' && (
                <ExecutionCenter appsList={appsList} />
              )}

              {currentTab === 'overview' && (
                <BentoDashboard
                  selectedApp={selectedApp}
                  competitors={competitors}
                  setCurrentTab={setCurrentTab}
                  onOpenUpgradeModal={() => setUpgradeModalOpen(true)}
                  onOpenMissionControl={openMissionControl}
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
                <CompetitorIntel
                  appId={selectedApp.id}
                  initialCompetitors={competitors}
                  isLoading={competitorsLoading}
                  loadError={competitorsError}
                />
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

              {currentTab === 'reviews' && <ReviewIntel selectedApp={selectedApp} />}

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
              </Suspense>
              </TabErrorBoundary>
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
      <Suspense fallback={null}>
        <AddNewProjectModal
          isOpen={addAppModalOpen}
          onClose={() => setAddAppModalOpen(false)}
          onAddProject={(added) => {
            api.createApp(added.name)
              .then((created) => {
                const persisted: AppModel = { ...added, id: created.id };
                setAppsList([persisted, ...appsList]);
                setSelectedApp(persisted); // Autofocus newly added
                addAlertNotification('Project Added', `"${added.name}" is ready to track. Head to Launch Analysis to run your first audit.`, 'info');
              })
              .catch((err) => {
                addAlertNotification('Project Creation Failed', api.getFriendlyErrorMessage(err), 'critical');
              });
          }}
        />
      </Suspense>

      {/* c. Dynamic Custom Directional & 360 Spin Cursor */}
      <CustomCursor />
    </div>
  );
}