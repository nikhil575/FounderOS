import React, { useState } from 'react';
import { AppModel, TabType } from '../types';
import PremiumAppIcon from './PremiumAppIcon';

interface NavbarProps {
  currentTab: TabType;
  setCurrentTab: (tab: TabType) => void;
  appsList: AppModel[];
  selectedApp: AppModel | null; // null while the first-ever apps fetch is in flight
  setSelectedApp: (app: AppModel) => void;
  onOpenAddApp: () => void;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;
  notificationsCount: number;
  onClearNotifications: () => void;
}

export default function Navbar({
  currentTab,
  setCurrentTab,
  appsList,
  selectedApp,
  setSelectedApp,
  onOpenAddApp,
  mobileMenuOpen,
  setMobileMenuOpen,
  notificationsCount,
  onClearNotifications
}: NavbarProps) {
  const [appDropdownOpen, setAppDropdownOpen] = useState(false);
  const [searchVal, setSearchVal] = useState('');

  const capitalizeTabName = (tab: string) => {
    if (tab === 'mission') return 'Mission Control';
    if (tab === 'approval') return 'Approval Center';
    if (tab === 'execution') return 'Execution Center';
    if (tab === 'aso') return 'Explore Dashboard';
    if (tab === 'reviews') return 'AI Review Insights';
    if (tab === 'keywords') return 'Keyword Intel';
    if (tab === 'launch') return 'AI Checklist & Launch Analyzer';
    if (tab === 'actions') return 'Future AI Actions';
    if (tab === 'games') return 'Game Performance Suite';
    return tab.charAt(0).toUpperCase() + tab.slice(1);
  };

  return (
    <nav className="fixed top-4 left-4 right-4 md:left-[20rem] md:right-8 rounded-2xl border-[1.5px] border-white/60 bg-white/40 backdrop-blur-[40px] shadow-[0_16px_40px_0_rgba(77,74,213,0.1),inset_0_1px_2px_rgba(255,255,255,0.9)] flex justify-between items-center px-3 md:px-8 py-2.5 md:py-3.5 z-50">
      {/* Mobile Sidebar Trigger & App Title */}
      <div className="flex items-center gap-1.5 md:gap-4">
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="md:hidden p-1.5 hover:bg-white/40 rounded-xl transition-all shrink-0"
        >
          <span className="material-symbols-outlined text-[22px] md:text-[24px]">
            {mobileMenuOpen ? 'close' : 'menu'}
          </span>
        </button>

        <div className="flex items-center gap-2">
          <span className="font-headline font-black text-lg text-primary tracking-tight hidden max-[400px]:hidden min-[500px]:inline whitespace-nowrap pb-0.5">
            {capitalizeTabName(currentTab)}
          </span>
        </div>
      </div>

      {/* Dynamic App Tracker Dropdown & global Actions */}
      <div className="flex items-center gap-1.5 md:gap-4 shrink-0">
        {/* Active App Tracker Dropdown */}
        <div className="relative shrink-0">
          <button
            onClick={() => setAppDropdownOpen(!appDropdownOpen)}
            className="flex items-center gap-1.5 px-2 py-1.5 md:px-4 md:py-2 rounded-xl text-[11px] md:text-xs font-bold glass-input cursor-pointer hover:bg-white/50 transition-all text-[#1a1c1f]"
          >
            {selectedApp ? (
              <>
                <PremiumAppIcon name={selectedApp.name} iconSymbol={selectedApp.iconName} className="w-4 h-4 shadow-xs shrink-0" />
                <span className="truncate max-w-[65px] min-[360px]:max-w-[90px] sm:max-w-[120px]">{selectedApp.name}</span>
              </>
            ) : (
              <>
                <span className="w-4 h-4 rounded bg-slate-300/60 animate-pulse shrink-0"></span>
                <span className="w-14 min-[360px]:w-20 sm:w-24 h-3 rounded bg-slate-300/60 animate-pulse"></span>
              </>
            )}
            <span className="material-symbols-outlined text-xs shrink-0">expand_more</span>
          </button>

          {appDropdownOpen && (
            <>
              <div
                className="fixed inset-0 z-10"
                onClick={() => setAppDropdownOpen(false)}
              ></div>
              <div className="absolute right-0 mt-2 w-56 rounded-xl border border-white/60 bg-white/90 backdrop-blur-xl shadow-2xl p-2 z-20">
                <p className="text-[10px] font-bold text-[#464554]/60 px-3 py-2 uppercase tracking-widest">
                  Tracked Apps
                </p>
                <div className="space-y-1">
                  {appsList.map((app) => (
                    <button
                      key={app.id}
                      onClick={() => {
                        setSelectedApp(app);
                        setAppDropdownOpen(false);
                      }}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-left transition-all ${
                        app.id === selectedApp?.id
                          ? 'bg-primary text-white font-bold'
                          : 'text-[#464554] hover:bg-white/60 hover:text-black'
                      }`}
                    >
                      <PremiumAppIcon name={app.name} iconSymbol={app.iconName} className="w-5 h-5 shadow-xs" />
                      <div className="flex-1 overflow-hidden">
                        <p className="truncate font-bold">{app.name}</p>
                        <p className="text-[9px] opacity-75 truncate">{app.category}</p>
                      </div>
                    </button>
                  ))}
                </div>
                <div className="border-t border-white/40 my-2 pt-1">
                  <button
                    onClick={() => {
                      onOpenAddApp();
                      setAppDropdownOpen(false);
                    }}
                    className="w-full text-center py-2 text-primary text-[11px] font-bold hover:bg-primary/10 rounded-lg transition-colors flex items-center justify-center gap-1.5"
                  >
                    <span className="material-symbols-outlined text-xs">add</span>
                    Add New Project
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Unified Search Input Box (for desktop) */}
        <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 glass-input rounded-full focus-within:ring-2 focus-within:ring-primary/30 transition-all">
          <span className="material-symbols-outlined text-on-surface-variant text-[18px]">search</span>
          <input
            type="text"
            value={searchVal}
            onChange={(e) => setSearchVal(e.target.value)}
            className="bg-transparent border-none focus:ring-0 text-xs w-28 xl:w-40 placeholder-[#464554]/60 font-medium"
            placeholder="Search keywords..."
          />
        </div>

        {/* Global CTAs */}
        <button
          onClick={onOpenAddApp}
          className="liquid-button p-2 sm:px-4 sm:py-2 rounded-full text-white font-bold text-xs flex items-center justify-center gap-1 shadow-md shrink-0 hidden sm:inline-flex"
        >
          <span className="material-symbols-outlined text-[18px] sm:text-sm">add</span>
          <span className="hidden sm:inline">Add Project</span>
        </button>

        {/* Notification Feed Button */}
        <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
          <button
            onClick={() => {
              setCurrentTab('alerts');
              onClearNotifications();
            }}
            className="p-1.5 hover:bg-white/40 rounded-full transition-all relative shrink-0"
          >
            <span className="material-symbols-outlined text-on-surface-variant text-[20px]">
              notifications
            </span>
            {notificationsCount > 0 && (
              <span className="absolute top-0.5 right-0.5 w-3.5 h-3.5 bg-[#ba1a1a] text-white text-[8px] font-bold rounded-full flex items-center justify-center animate-bounce">
                {notificationsCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setCurrentTab('settings')}
            className="p-1.5 hover:bg-white/40 rounded-full transition-all shrink-0 hidden sm:inline-flex"
          >
            <span className="material-symbols-outlined text-on-surface-variant text-[20px]">
              help_outline
            </span>
          </button>
        </div>
      </div>
    </nav>
  );
}