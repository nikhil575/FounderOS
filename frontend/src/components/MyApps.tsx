import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AppModel, getEstimatedRange } from '../types';
import PremiumAppIcon from './PremiumAppIcon';

interface MyAppsProps {
  appsList: AppModel[];
  selectedApp?: AppModel;
  onSelectApp: (app: AppModel) => void;
  onEditApp: (updatedApp: AppModel) => void;
  onAddNewApp: () => void;
}

export default function MyApps({
  appsList,
  selectedApp,
  onSelectApp,
  onEditApp,
  onAddNewApp,
}: MyAppsProps) {
  const [editingAppId, setEditingAppId] = useState<string | null>(null);
  const [editedName, setEditedName] = useState('');
  const [editedSubtitle, setEditedSubtitle] = useState('');
  const [editedCategory, setEditedCategory] = useState('');
  const [editedDesc, setEditedDesc] = useState('');
  const [editedPlatform, setEditedPlatform] = useState<'iOS' | 'Android' | 'Both'>('Both');

  const startEditing = (app: AppModel) => {
    setEditingAppId(app.id);
    setEditedName(app.name);
    setEditedSubtitle(app.subtitle);
    setEditedCategory(app.category);
    setEditedDesc(app.description);
    setEditedPlatform(app.platform);
  };

  const saveEditing = (id: string) => {
    const originalApp = appsList.find((a) => a.id === id);
    if (originalApp) {
      onEditApp({
        ...originalApp,
        name: editedName,
        subtitle: editedSubtitle,
        category: editedCategory,
        description: editedDesc,
        platform: editedPlatform,
      });
    }
    setEditingAppId(null);
  };

  return (
    <div className="space-y-8 animate-fade-up">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <h2 className="font-headline text-lg sm:text-2xl font-black text-slate-800 tracking-tight">
            Apps Management
          </h2>
          <p className="text-xs text-slate-500 font-bold">
            Audit, edit, and optimize target listings for active domains
          </p>
        </div>

        <button
          onClick={onAddNewApp}
          className="liquid-button px-5 py-2.5 rounded-xl text-white font-extrabold text-xs flex items-center gap-1 shadow-md max-w-fit active:scale-95"
        >
          <span className="material-symbols-outlined text-sm">add_circle</span>
          Add New Project
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <AnimatePresence mode="popLayout">
          {appsList.map((app) => {
            const isEditing = editingAppId === app.id;
            const isCurrentlySelected = selectedApp?.id === app.id;
            return (
              <motion.div
                layout
                key={app.id}
                initial={{ opacity: 0, scale: 0.95, y: 15 }}
                animate={{ opacity: 1, scale: isCurrentlySelected ? 1.01 : 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: -15 }}
                transition={{
                  type: 'spring',
                  stiffness: 300,
                  damping: 30,
                }}
                className={`relative bg-white/40 p-6 rounded-[2rem] flex flex-col justify-between space-y-4 border ${
                  isCurrentlySelected
                    ? 'border-primary bg-white/70 shadow-[0_12px_45px_rgba(77,74,213,0.15)] ring-1 ring-primary/30'
                    : 'border-white/60 hover:bg-white/60 hover:shadow-xl'
                }`}
              >
                {isCurrentlySelected && (
                  <div className="absolute top-4 right-4 flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary text-white font-extrabold text-[9px] uppercase tracking-wider shadow-sm select-none">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                    Active Tracker
                  </div>
                )}
                {/* Top Row: App Logo & Core Identifiers */}
                <div className="flex items-start gap-4">
                  <PremiumAppIcon name={app.name} iconSymbol={app.iconName} className="w-16 h-16 shadow-lg flex-shrink-0" />

                  <div className="flex-1 min-w-0">
                    {isEditing ? (
                      <div className="space-y-2">
                        <input
                          type="text"
                          value={editedName}
                          onChange={(e) => setEditedName(e.target.value)}
                          className="w-full text-xs font-bold glass-input rounded-lg px-2 py-1"
                          placeholder="App Name"
                        />
                        <input
                          type="text"
                          value={editedSubtitle}
                          onChange={(e) => setEditedSubtitle(e.target.value)}
                          className="w-full text-[11px] font-semibold glass-input rounded-lg px-2 py-1"
                          placeholder="App Subtitle"
                        />
                      </div>
                    ) : (
                      <div className="pr-20">
                        <h3 className="font-headline font-black text-slate-800 text-lg truncate leading-tight">
                          {app.name}
                        </h3>
                        <p className="text-xs text-slate-500 font-bold truncate mt-0.5">
                          {app.subtitle}
                        </p>
                      </div>
                    )}

                    <div className="flex items-center gap-2 mt-2">
                      {/* Platform Target Pill */}
                      <span className="px-2 py-0.5 rounded bg-primary/10 text-primary font-bold text-[9px] uppercase tracking-wider">
                        {app.platform}
                      </span>
                      <span className="text-[10px] text-slate-400 font-black">•</span>
                      {isEditing ? (
                        <input
                          type="text"
                          value={editedCategory}
                          onChange={(e) => setEditedCategory(e.target.value)}
                          className="text-[10px] text-slate-600 font-bold glass-input rounded-md px-1.5 py-0.5"
                          placeholder="Category"
                        />
                      ) : (
                        <span
                          className={`text-[11px] text-slate-500 font-bold ${app.category === 'Uncategorized' ? 'cursor-help' : ''}`}
                          title={app.category === 'Uncategorized' ? 'Click Edit to set a category.' : undefined}
                        >
                          {app.category}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Middle Row: Description */}
                <div className="pt-2">
                  <p className="text-[10px] font-mono text-slate-400 uppercase tracking-widest font-extrabold mb-1">
                    App Store Description
                  </p>
                  {isEditing ? (
                    <textarea
                      value={editedDesc}
                      onChange={(e) => setEditedDesc(e.target.value)}
                      className="w-full text-xs text-slate-600 glass-input rounded-lg px-3 py-2 h-24 font-semibold resize-none"
                      placeholder="Provide full description details..."
                    />
                  ) : (
                    <p className="text-xs text-slate-600 leading-relaxed font-semibold line-clamp-3 min-h-[54px]">
                      {app.description}
                    </p>
                  )}
                </div>

                {/* Bottom Statistics Row with customized icons */}
                <div className="grid grid-cols-4 gap-2.5 pt-3.5 border-t border-slate-200/40 text-center">
                  <div
                    className="p-2 bg-gradient-to-b from-white/30 to-white/10 rounded-2xl border border-white/60 shadow-xs cursor-help"
                    title={app.rating === 0 ? "No rating yet - this fills in once store data is connected." : undefined}
                  >
                    <p className="text-[8px] font-extrabold text-slate-400 uppercase font-mono tracking-wider">Rating</p>
                    <p className="text-xs font-extrabold text-slate-800 mt-1 flex items-center justify-center gap-0.5">
                      <span className="material-symbols-outlined text-amber-500 text-sm font-fill-1">star</span>
                      {app.rating}
                    </p>
                  </div>
                  <div
                    className="p-2 bg-gradient-to-b from-white/30 to-white/10 rounded-2xl border border-white/60 shadow-xs cursor-help"
                    title="Estimated from tracked download volume. Shows 0+ until store data is connected."
                  >
                    <p className="text-[8px] font-extrabold text-[#535266] uppercase font-mono tracking-wider">Est. Reach</p>
                    <p className="text-xs font-black text-slate-800 mt-1 flex items-center justify-center gap-0.5">
                      <span className="material-symbols-outlined text-indigo-500 text-sm">radar</span>
                      {getEstimatedRange(app.downloads)}
                    </p>
                  </div>
                  <div
                    className="p-2 bg-gradient-to-b from-white/30 to-white/10 rounded-2xl border border-white/60 shadow-xs cursor-help"
                    title={app.reviewsCount === '0' ? "No reviews yet - run Review Intelligence once a store account is connected." : undefined}
                  >
                    <p className="text-[8px] font-extrabold text-slate-400 uppercase font-mono tracking-wider">Reviews</p>
                    <p className="text-xs font-black text-slate-800 mt-1 flex items-center justify-center gap-0.5">
                      <span className="material-symbols-outlined text-teal-500 text-sm font-fill-1">reviews</span>
                      {app.reviewsCount}
                    </p>
                  </div>
                  <div
                    className="p-2 bg-gradient-to-b from-white/30 to-white/10 rounded-2xl border border-white/60 shadow-xs cursor-help"
                    title={app.keywords.length === 0 ? "No keywords yet - add them in the ASO Editor." : undefined}
                  >
                    <p className="text-[8px] font-extrabold text-slate-400 uppercase font-mono tracking-wider">Keywords</p>
                    <p className="text-xs font-black text-slate-800 mt-1 flex items-center justify-center gap-0.5">
                      <span className="material-symbols-outlined text-pink-500 text-sm">key</span>
                      {app.keywords.length}
                    </p>
                  </div>
                </div>

                {/* Action Buttons Row */}
                <div className="flex gap-2.5 pt-2">
                  {isCurrentlySelected ? (
                    <button
                      disabled
                      className="flex-1 py-2.5 rounded-xl bg-primary text-white font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-sm opacity-95 select-none"
                    >
                      <span className="material-symbols-outlined text-[14px]">check_circle</span>
                      Active Tracking
                    </button>
                  ) : (
                    <button
                      onClick={() => onSelectApp(app)}
                      className="flex-1 py-2.5 rounded-xl bg-primary/10 hover:bg-primary text-primary hover:text-white font-extrabold text-xs transition-all flex items-center justify-center gap-1.5 hover:shadow-md cursor-pointer active:scale-95"
                    >
                      <span className="material-symbols-outlined text-[14px]">track_changes</span>
                      Select & Track App
                    </button>
                  )}

                  {isEditing ? (
                    <button
                      onClick={() => saveEditing(app.id)}
                      className="px-5 py-2.5 bg-emerald-500 text-white rounded-xl font-bold text-xs shadow-md transition-all active:scale-95 hover:brightness-105"
                    >
                      Save
                    </button>
                  ) : (
                    <button
                      onClick={() => startEditing(app)}
                      className="px-5 py-2.5 border border-slate-200/60 bg-white/50 text-slate-600 hover:bg-white/90 hover:text-black rounded-xl font-bold text-xs transition-all active:scale-95 flex items-center gap-1"
                    >
                      <span className="material-symbols-outlined text-xs">edit</span>
                      Edit
                    </button>
                  )}
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}
