import React from 'react';
import { TabType, AppModel } from '../types';
import FounderLogo from './FounderLogo';

interface SidebarProps {
  currentTab: TabType;
  setCurrentTab: (tab: TabType) => void;
  selectedApp: AppModel | null; // null while the first-ever apps fetch is in flight
  onOpenUpgradeModal: () => void;
  userName: string;
  userEmail: string;
  isGuestMode: boolean; // New prop for guest mode
}

export default function Sidebar({
  currentTab,
  setCurrentTab,
  selectedApp,
  onOpenUpgradeModal,
  userName,
  userEmail,
  isGuestMode
}: SidebarProps) {
  // Navigation tabs with direct icon correlation and title markers
  // Navigation groups with direct icon correlation and title markers
  const coreItems = [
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
  ];

  const labsItems = [
    { id: 'games' as TabType, label: 'Game Intelligence', icon: 'sports_esports' },
    { id: 'actions' as TabType, label: 'Future AI Actions', icon: 'auto_awesome' },
    { id: 'alerts' as TabType, label: 'Alerts Center', icon: 'notifications_active' },
    { id: 'reports' as TabType, label: 'Upcoming Features', icon: 'analytics' },
  ];

  return (
    <aside className="hidden md:flex flex-col h-screen p-5 space-y-4 w-72 fixed left-0 top-0 border-r-[1.5px] border-white/60 bg-white/30 backdrop-blur-[40px] shadow-[0_8px_40px_0_rgba(77,74,213,0.12),inset_1px_0_2px_rgba(255,255,255,0.8)] z-40">
      {/* Brand Header */}
      <div className="flex items-center gap-3 px-2 mb-2 mt-2">
        <FounderLogo size="md" className="drop-shadow-md" />
        <div>
          <h1 className="font-headline text-xl font-extrabold leading-none tracking-tight flex items-center">
            <span className="text-slate-900">Founder</span>
            <span className="text-[#a855f7]">OS</span>
          </h1>
          <p className="text-[9px] uppercase tracking-[0.16em] text-slate-500 mt-1.5 font-semibold">
            AI App Launch Suite
          </p>
        </div>
      </div>

      {/* Navigation list */}
      <nav className="flex-1 space-y-4 overflow-y-auto scrollbar-hide px-1">
        {/* Core Section */}
        <div>
          <h3 className="px-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
            Core
          </h3>
          <div className="space-y-1">
            {coreItems.map((item) => {
              const isActive = currentTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setCurrentTab(item.id)}
                  className={`w-full flex items-center gap-3 px-4 py-2 rounded-xl transition-all duration-300 ${
                    isActive
                      ? 'bg-primary text-white font-bold shadow-[0_4px_20px_rgba(94,92,230,0.3)] border border-white/30'
                      : 'text-[#464554] hover:text-[#1a1c1f] hover:bg-white/45'
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px]">{item.icon}</span>
                  <span className="font-sans text-xs tracking-wide font-semibold">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Labs / Coming Soon Section */}
        <div>
          <h3 className="px-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2 mt-2">
            Labs / Coming Soon
          </h3>
          <div className="space-y-1">
            {labsItems.map((item) => {
              const isActive = currentTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setCurrentTab(item.id)}
                  className={`w-full flex items-center gap-3 px-4 py-2 rounded-xl transition-all duration-300 ${
                    isActive
                      ? 'bg-primary text-white font-bold shadow-[0_4px_20px_rgba(94,92,230,0.3)] border border-white/30'
                      : 'text-[#464554] hover:text-[#1a1c1f] hover:bg-white/45'
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px]">{item.icon}</span>
                  <span className="font-sans text-xs tracking-wide font-semibold">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Footer Elements - Only show for authenticated users, hide in guest mode */}
      {!isGuestMode && (
        <div className="mt-auto pt-4 border-t border-white/30">
          {/* User Account Bar */}
          <div className="flex items-center gap-2 px-1">
            <div
              onClick={() => setCurrentTab('settings')}
              className="w-10 h-10 rounded-full bg-slate-950 overflow-hidden border border-slate-800 cursor-pointer hover:border-primary/50 transition-all flex items-center justify-center shrink-0 relative group"
            >
              <img
                src="https://images.unsplash.com/photo-1464802686167-b939a6910659?auto=format&fit=crop&w=150&h=150&q=80"
                alt={userName}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
              />
            </div>
            <div className="flex-1 overflow-hidden">
              <p
                onClick={() => setCurrentTab('settings')}
                className="font-bold text-sm truncate hover:text-primary cursor-pointer transition-colors"
              >
                {userName}
              </p>
              <p className="text-[10px] text-[#464554] truncate font-medium">{userEmail}</p>
            </div>
            <button
              onClick={() => setCurrentTab('settings')}
              className="p-1 text-[#464554] hover:text-primary transition-colors hover:bg-white/40 rounded-lg"
            >
              <span className="material-symbols-outlined text-[18px]">settings</span>
            </button>
          </div>
        </div>
      )}

      {/* Show guest indicator in guest mode */}
      {isGuestMode && (
        <div className="mt-auto pt-4 border-t border-white/30 text-center">
          <div className="flex items-center justify-center space-x-3">
            <span className="material-symbols-outlined text-[24px] text-primary/70">
              person
            </span>
            <span className="text-xs font-medium text-primary/70">Guest Mode</span>
          </div>
          <p className="text-xs text-[#464554]/60 mt-1">
            Some features limited. Sign in for full access.
          </p>
        </div>
      )}
    </aside>
  );
}