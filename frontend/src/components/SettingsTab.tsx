import React, { useState } from 'react';

interface SettingsTabProps {
  userName: string;
  setUserName: (name: string) => void;
  userEmail: string;
  setUserEmail: (email: string) => void;
}

type SettingsSection =
  | 'profile'
  | 'workspace'
  | 'team'
  | 'billing_plan'
  | 'notifications'
  | 'api_keys_webhooks'
  | 'integrations_services'
  | 'security'
  | 'theme_language'
  | 'usage_stats';

export default function SettingsTab({
  userName,
  setUserName,
  userEmail,
  setUserEmail,
}: SettingsTabProps) {
  const [activeSection, setActiveSection] = useState<SettingsSection>('profile');

  // Input states
  const [editName, setEditName] = useState(userName);
  const [editEmail, setEditEmail] = useState(userEmail);
  const [orgName, setOrgName] = useState('FitAI Labs Inc.');
  const [workspaceId, setWorkspaceId] = useState('ws_founder_912384');
  const [lang, setLang] = useState('English (US)');
  const [appThemeMode, setAppThemeMode] = useState('Premium Light (Liquid Glass)');
  const [webhookUrl, setWebhookUrl] = useState('https://api.fitalilabs.com/v1/webhooks/aso-updates');

  // Alert/Notifications state
  const [notifPush, setNotifPush] = useState(true);
  const [notifWeeklyMail, setNotifWeeklyMail] = useState(true);
  const [notifCriticalAlerts, setNotifCriticalAlerts] = useState(true);

  // Teams mock data
  const [teamMembers, setTeamMembers] = useState([
    { id: '1', name: 'Nik Patel', email: 'nik@applaunch.ai', role: 'Owner', initialized: true },
    { id: '2', name: 'Sarah Jenkins', email: 'sarah@fitalilabs.com', role: 'Developer', initialized: true },
    { id: '3', name: 'Leo Martinez', email: 'leo.m@fitalilabs.com', role: 'ASO Marketer', initialized: false },
  ]);
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [newMemberRole, setNewMemberRole] = useState('Developer');

  // API secret key list
  const [geminiKey, setGeminiKey] = useState('••••••••••••••••••••••••••••••••');
  const [showGeminiKey, setShowGeminiKey] = useState(false);

  // Integration Connection statuses
  const [playConsoleConnected, setPlayConsoleConnected] = useState(true);
  const [appStoreConnected, setAppStoreConnected] = useState(false);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setUserName(editName);
    setUserEmail(editEmail);
    alert('Profile parameters updated successfully.');
  };

  const handleSaveWorkspace = (e: React.FormEvent) => {
    e.preventDefault();
    alert('Workspace metadata saved successfully.');
  };

  const handleInviteTeam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemberEmail) return;
    setTeamMembers([
      ...teamMembers,
      {
        id: Date.now().toString(),
        name: newMemberEmail.split('@')[0],
        email: newMemberEmail,
        role: newMemberRole,
        initialized: false,
      },
    ]);
    setNewMemberEmail('');
    alert(`Invite sent to ${newMemberEmail} with role ${newMemberRole}.`);
  };

  const menuItems = [
    { id: 'profile' as SettingsSection, label: 'Profile', icon: 'person' },
    { id: 'workspace' as SettingsSection, label: 'Workspace', icon: 'splitscreen' },
    { id: 'team' as SettingsSection, label: 'Team Members', icon: 'groups' },
    { id: 'billing_plan' as SettingsSection, label: 'Billing & Plan', icon: 'credit_card' },
    { id: 'notifications' as SettingsSection, label: 'Notifications & Email', icon: 'notifications' },
    { id: 'api_keys_webhooks' as SettingsSection, label: 'API Keys & Webhooks', icon: 'key' },
    { id: 'integrations_services' as SettingsSection, label: 'Connected Services', icon: 'hub' },
    { id: 'security' as SettingsSection, label: 'Security', icon: 'shield_lock' },
    { id: 'theme_language' as SettingsSection, label: 'Theme & Language', icon: 'palette' },
    { id: 'usage_stats' as SettingsSection, label: 'Usage Statistics', icon: 'analytics' },
  ];

  return (
    <div className="space-y-8 animate-fade-up">
      {/* Header */}
      <div>
        <h2 className="font-headline text-lg sm:text-2xl font-black text-slate-800 tracking-tight">
          System Dashboard Control
        </h2>
        <p className="text-xs text-slate-500 font-bold">
          Configure connected platform credentials, subscription tiers, API hooks, and organization defaults
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left column Settings Sidebar */}
        <div className="lg:col-span-4 glass-card p-4 rounded-3xl border-white/60 bg-white/40 space-y-1.5">
          {menuItems.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveSection(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                  isActive
                    ? 'bg-primary text-white font-black shadow-[0_4px_15px_rgba(94,92,230,0.18)] border border-white/20'
                    : 'text-[#464554] hover:bg-white/45 hover:text-slate-800 font-semibold'
                }`}
              >
                <span className="material-symbols-outlined text-lg">{item.icon}</span>
                <span className="text-xs leading-none">{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Right column active section panel */}
        <div className="lg:col-span-8">
          <div className="glass-card p-8 rounded-[2.5rem] border-white/60 space-y-6 bg-white/70 shadow-xl min-h-[500px]">
            {/* PROFILE SECTION */}
            {activeSection === 'profile' && (
              <div className="space-y-6">
                <div>
                  <h3 className="font-headline font-bold text-slate-800 text-sm">Profile Settings</h3>
                  <p className="text-[11px] text-slate-500 font-bold mt-1">Update your professional profile credentials and email notifications destinations</p>
                </div>

                {/* Custom Profile Avatar Display Block */}
                <div className="flex items-center gap-4 p-4 rounded-2xl bg-white/50 border border-slate-100 shadow-xs animate-fade-in">
                  <div className="w-16 h-16 rounded-full overflow-hidden border border-slate-200/50 relative group">
                    <img
                      src="https://images.unsplash.com/photo-1464802686167-b939a6910659?auto=format&fit=crop&w=150&h=150&q=80"
                      alt={userName}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-800 text-xs">{userName}</h4>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">Primary Workspace Administrator</p>
                    <p className="text-[10px] text-[#4441cc] font-mono mt-0.5">Status: Active</p>
                  </div>
                </div>

                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-mono font-black text-[#464554] uppercase tracking-wider mb-1.5">Developer Name</label>
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="w-full text-xs font-semibold glass-input rounded-xl px-4 py-2.5"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-mono font-black text-[#464554] uppercase tracking-wider mb-1.5">Contact Email Address</label>
                      <input
                        type="email"
                        value={editEmail}
                        onChange={(e) => setEditEmail(e.target.value)}
                        className="w-full text-xs font-semibold glass-input rounded-xl px-4 py-2.5"
                        required
                      />
                    </div>
                  </div>

                  <div className="flex justify-end pt-2">
                    <button type="submit" className="px-5 py-2.5 bg-primary text-white rounded-xl text-xs font-bold shadow-md hover:brightness-110 active:scale-95 transition-all text-glow">
                      Save Profile
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* WORKSPACE SECTION */}
            {activeSection === 'workspace' && (
              <div className="space-y-6">
                <div>
                  <h3 className="font-headline font-bold text-slate-800 text-sm">Workspace Environment</h3>
                  <p className="text-[11px] text-slate-500 font-bold mt-1">Configure company structure tags, brand guidelines, and unique IDs</p>
                </div>

                <form onSubmit={handleSaveWorkspace} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-mono font-black text-[#464554] uppercase tracking-wider mb-1.5">Organization / Brand</label>
                      <input
                        type="text"
                        value={orgName}
                        onChange={(e) => setOrgName(e.target.value)}
                        className="w-full text-xs font-semibold glass-input rounded-xl px-4 py-2.5"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-mono font-black text-[#464554] uppercase tracking-wider mb-1.5">Workspace Unique ID</label>
                      <input
                        type="text"
                        value={workspaceId}
                        disabled
                        className="w-full text-xs font-semibold bg-slate-100/50 border border-slate-200/40 text-slate-400 rounded-xl px-4 py-2.5 cursor-not-allowed"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end pt-2">
                    <button type="submit" className="px-5 py-2.5 bg-primary text-white rounded-xl text-xs font-bold shadow-md hover:brightness-110 active:scale-95 transition-all text-glow">
                      Save Workspace
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* TEAM MEMBERS SECTION */}
            {activeSection === 'team' && (
              <div className="space-y-6">
                <div>
                  <h3 className="font-headline font-bold text-slate-800 text-sm">Team Members</h3>
                  <p className="text-[11px] text-slate-500 font-bold mt-1">Manage team roles, invite collaborative indices analysts, or remove developer accesses</p>
                </div>

                <div className="space-y-3 bg-white/40 p-4 border border-slate-200/15 rounded-2xl">
                  {teamMembers.map((member) => (
                    <div key={member.id} className="flex justify-between items-center bg-white/55 p-3 rounded-xl border border-slate-100">
                      <div className="min-w-0">
                        <p className="font-bold text-slate-800 text-xs truncate">{member.name}</p>
                        <p className="text-[10px] text-slate-400 font-bold truncate leading-none mt-1">{member.email}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[9px] font-mono font-black px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 uppercase">
                          {member.role}
                        </span>
                        <span className={`text-[9px] font-mono font-black px-2 py-0.5 rounded-full ${member.initialized ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-500'}`}>
                          {member.initialized ? 'Active' : 'Pending'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Invite form */}
                <form onSubmit={handleInviteTeam} className="border-t border-slate-200/50 pt-4 space-y-3">
                  <h4 className="text-[10px] font-mono font-black uppercase text-slate-400 tracking-wider">Invite Collaborative Partner</h4>
                  <div className="flex gap-2.5">
                    <input
                      type="email"
                      placeholder="e.g. partner@studio.com"
                      value={newMemberEmail}
                      onChange={(e) => setNewMemberEmail(e.target.value)}
                      className="flex-1 text-xs font-semibold glass-input rounded-xl px-4 py-2"
                    />
                    <select
                      value={newMemberRole}
                      onChange={(e) => setNewMemberRole(e.target.value)}
                      className="text-xs font-semibold glass-input rounded-xl px-3 bg-transparent"
                    >
                      <option value="Developer">Developer</option>
                      <option value="ASO Marketer">ASO Marketer</option>
                      <option value="Admin">Admin</option>
                    </select>
                    <button type="submit" className="px-4 py-2 bg-primary text-white text-xs font-bold rounded-xl shadow-sm hover:brightness-110 active:scale-95 transition-all text-glow">
                      Send Invite
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* BILLING & SUBSCRIPTION PLAN */}
            {activeSection === 'billing_plan' && (
              <div className="space-y-6">
                <div>
                  <h3 className="font-headline font-bold text-slate-800 text-sm">Billing & Subscription Plan</h3>
                  <p className="text-[11px] text-slate-500 font-bold mt-1">Monitor billing history indexes, update target banking details, or upgrade license parameters</p>
                </div>

                <div className="p-6 bg-gradient-to-tr from-primary/10 via-primary/5 to-transparent rounded-3xl border border-primary/20 space-y-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-[10px] font-mono font-black bg-primary/20 text-primary border border-primary/15 px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                        Active tier: PRO Growth Platform
                      </span>
                      <h4 className="font-headline font-black text-slate-800 text-xl tracking-tight mt-2">$49 / Month</h4>
                    </div>
                    <span className="text-[10px] font-bold text-[#464554] bg-white border border-slate-200 px-3 py-1 rounded-full shadow-sm">
                      Renewal date: July 20, 2026
                    </span>
                  </div>

                  <p className="text-[11px] text-[#464554] leading-relaxed font-semibold">
                    You have unlocked premium workspace privileges: unlimited indexed keywords, 24/7 competitive indicators tracks, automated API webhooks, and full on-demand Gemini AI summaries.
                  </p>
                </div>

                {/* Subsections & Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 bg-white/50 border border-slate-200/20 rounded-2xl space-y-2">
                    <span className="material-symbols-outlined text-primary text-sm font-bold">payments</span>
                    <h5 className="font-bold text-xs text-slate-800">Primary Payment Instrument</h5>
                    <p className="text-[11px] text-slate-400 font-mono font-bold">Visa card ending down in •••• 4022</p>
                  </div>
                  <div className="p-4 bg-white/50 border border-slate-200/20 rounded-2xl space-y-2">
                    <span className="material-symbols-outlined text-primary text-sm font-bold">receipt_long</span>
                    <h5 className="font-bold text-xs text-slate-800">Latest Invoices</h5>
                    <p className="text-[11px] text-primary font-bold cursor-pointer hover:underline">Download June 2026 Invoice (PDF)</p>
                  </div>
                </div>
              </div>
            )}

            {/* NOTIFICATIONS & EMAIL PREFERENCES */}
            {activeSection === 'notifications' && (
              <div className="space-y-6">
                <div>
                  <h3 className="font-headline font-bold text-slate-800 text-sm">Notifications & Email Preferences</h3>
                  <p className="text-[11px] text-slate-500 font-bold mt-1">Manage where system logs, push indices, and telemetry statements are delivered</p>
                </div>

                <div className="space-y-4 pt-2">
                  <div className="flex justify-between items-center p-3 bg-white/40 border border-slate-100 rounded-xl">
                    <div>
                      <h4 className="text-xs font-bold text-slate-800">Receive Push Index Shift Alerts</h4>
                      <p className="text-[10px] text-slate-400 font-bold mt-0.5">Instant trigger alert if your store keywords shift ranks</p>
                    </div>
                    <button
                      onClick={() => setNotifPush(!notifPush)}
                      className={`w-11 h-6 rounded-full transition-colors flex items-center p-0.5 ${notifPush ? 'bg-primary' : 'bg-slate-200'}`}
                    >
                      <div className={`w-5 h-5 rounded-full bg-white transition-transform ${notifPush ? 'translate-x-5' : 'translate-x-0'}`}></div>
                    </button>
                  </div>

                  <div className="flex justify-between items-center p-3 bg-white/40 border border-slate-100 rounded-xl">
                    <div>
                      <h4 className="text-xs font-bold text-slate-800">Monthly/Weekly Strategy Digests</h4>
                      <p className="text-[10px] text-slate-400 font-bold mt-0.5">A comprehensive email PDF report compilation sent directly every weekend</p>
                    </div>
                    <button
                      onClick={() => setNotifWeeklyMail(!notifWeeklyMail)}
                      className={`w-11 h-6 rounded-full transition-colors flex items-center p-0.5 ${notifWeeklyMail ? 'bg-primary' : 'bg-slate-200'}`}
                    >
                      <div className={`w-5 h-5 rounded-full bg-white transition-transform ${notifWeeklyMail ? 'translate-x-5' : 'translate-x-0'}`}></div>
                    </button>
                  </div>

                  <div className="flex justify-between items-center p-3 bg-white/40 border border-slate-100 rounded-xl">
                    <div>
                      <h4 className="text-xs font-bold text-slate-800">Critical Competitive Alerts</h4>
                      <p className="text-[10px] text-slate-400 font-bold mt-0.5">High priority SMS or Webhook alert if competitors change brand headers</p>
                    </div>
                    <button
                      onClick={() => setNotifCriticalAlerts(!notifCriticalAlerts)}
                      className={`w-11 h-6 rounded-full transition-colors flex items-center p-0.5 ${notifCriticalAlerts ? 'bg-primary' : 'bg-slate-200'}`}
                    >
                      <div className={`w-5 h-5 rounded-full bg-white transition-transform ${notifCriticalAlerts ? 'translate-x-5' : 'translate-x-0'}`}></div>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* API KEYS & WEBHOOK CONFIGURATION */}
            {activeSection === 'api_keys_webhooks' && (
              <div className="space-y-6">
                <div>
                  <h3 className="font-headline font-bold text-slate-800 text-sm">API Keys & Webhooks Configuration</h3>
                  <p className="text-[11px] text-slate-500 font-bold mt-1">Configure Gemini server-side environment secrets or connect custom outbound Webhooks</p>
                </div>

                {/* Gemini API Section */}
                <div className="p-4 bg-white/45 border border-slate-100 rounded-2xl space-y-3">
                  <span className="text-[10px] font-mono font-black text-slate-400 uppercase tracking-widest block">Gemini AI Key Platform Access</span>
                  <div className="flex gap-2">
                    <input
                      type={showGeminiKey ? 'text' : 'password'}
                      value={geminiKey}
                      onChange={(e) => setGeminiKey(e.target.value)}
                      className="flex-1 text-xs font-mono font-semibold glass-input rounded-xl px-4 py-2"
                    />
                    <button
                      type="button"
                      onClick={() => setShowGeminiKey(!showGeminiKey)}
                      className="px-4 py-2 bg-slate-100 border border-slate-200 text-[#464554] rounded-xl text-xs font-semibold hover:bg-slate-200"
                    >
                      {showGeminiKey ? 'Hide' : 'Show'}
                    </button>
                  </div>
                  <p className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1.5 leading-none">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                    Verified: Secure Server-Side Proxy Connection Active
                  </p>
                </div>

                {/* Webhook Configuration */}
                <div className="p-4 bg-white/45 border border-slate-100 rounded-2xl space-y-3">
                  <span className="text-[10px] font-mono font-black text-slate-400 uppercase tracking-widest block">Outbound Webhooks URL</span>
                  <input
                    type="url"
                    value={webhookUrl}
                    onChange={(e) => setWebhookUrl(e.target.value)}
                    className="w-full text-xs font-mono font-semibold glass-input rounded-xl px-4 py-2.5"
                    placeholder="https://api.domain.com/webhooks"
                  />
                  <p className="text-[10px] text-[#464554] font-semibold leading-relaxed">
                    FounderOS will trigger automated JSON payloads to this address whenever key competitive intelligence rises or app indices shift patterns.
                  </p>
                </div>
              </div>
            )}

            {/* CONNECTED SERVICES & INTEGRATIONS */}
            {activeSection === 'integrations_services' && (
              <div className="space-y-6">
                <div>
                  <h3 className="font-headline font-bold text-slate-800 text-sm">Integrations & Connected Services</h3>
                  <p className="text-[11px] text-slate-500 font-bold mt-1">Connect directly with Google Play Console and App Store Connect for automated indices downloads</p>
                </div>

                <div className="space-y-4">
                  {/* Google Play Console */}
                  <div className="p-4.5 bg-white/55 border border-slate-100 rounded-2xl flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="p-3 bg-emerald-50 text-emerald-500 rounded-2xl material-symbols-outlined text-lg">
                        robot
                      </span>
                      <div>
                        <h4 className="text-xs font-black text-slate-800">Google Play Console</h4>
                        <p className="text-[10px] text-slate-500 font-bold leading-normal">Synchronize android metadata stats and reviews telemetry</p>
                      </div>
                    </div>
                    <div>
                      {playConsoleConnected ? (
                        <div className="flex items-center gap-2">
                          <span className="text-[9px] font-mono font-black bg-emerald-100 text-emerald-600 px-2 py-1 rounded-md">CONNECTED</span>
                          <button
                            onClick={() => { setPlayConsoleConnected(false); alert('Google Play Console integration disabled.'); }}
                            className="text-slate-400 hover:text-red-500 material-symbols-outlined text-sm font-bold cursor-pointer"
                          >
                            delete
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => { setPlayConsoleConnected(true); alert('Google Play Console linked successfully.'); }}
                          className="px-3.5 py-1.5 bg-primary text-white text-[10px] font-bold rounded-lg shadow-sm hover:brightness-110 active:scale-95 transition-all"
                        >
                          Link Accounts
                        </button>
                      )}
                    </div>
                  </div>

                  {/* App Store Connect */}
                  <div className="p-4.5 bg-white/55 border border-slate-100 rounded-2xl flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="p-3 bg-blue-50 text-blue-500 rounded-2xl material-symbols-outlined text-lg">
                        phone_iphone
                      </span>
                      <div>
                        <h4 className="text-xs font-black text-slate-800">App Store Connect</h4>
                        <p className="text-[10px] text-slate-500 font-bold leading-normal">Track apple store listings parameters and conversion trends</p>
                      </div>
                    </div>
                    <div>
                      {appStoreConnected ? (
                        <div className="flex items-center gap-2">
                          <span className="text-[9px] font-mono font-black bg-emerald-100 text-emerald-600 px-2 py-1 rounded-md">CONNECTED</span>
                          <button
                            onClick={() => { setAppStoreConnected(false); alert('App Store Connect integration disabled.'); }}
                            className="text-slate-400 hover:text-red-500 material-symbols-outlined text-sm font-bold cursor-pointer"
                          >
                            delete
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => { setAppStoreConnected(true); alert('App Store Connect linked successfully.'); }}
                          className="px-3.5 py-1.5 bg-primary text-white text-[10px] font-bold rounded-lg shadow-md hover:brightness-110 active:scale-95 transition-all text-glow"
                        >
                          Link Accounts
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* SECURITY SECTION */}
            {activeSection === 'security' && (
              <div className="space-y-6">
                <div>
                  <h3 className="font-headline font-bold text-slate-800 text-sm">Platform Security</h3>
                  <p className="text-[11px] text-slate-500 font-bold mt-1">Setup multi-factor authentications credentials, lock idle monitors, and manage API token expirations</p>
                </div>

                <div className="space-y-4 pt-2">
                  <div className="flex justify-between items-center p-3 bg-white/40 border border-slate-100 rounded-xl">
                    <div>
                      <h4 className="text-xs font-bold text-slate-800">Two-Factor Authentication (2FA)</h4>
                      <p className="text-[10px] text-slate-400 font-bold leading-normal">Secure your active developer accounts access during listings modifications</p>
                    </div>
                    <span className="px-3 py-1 bg-amber-50 text-amber-600 rounded-full font-bold text-[9px] uppercase tracking-wider font-mono">
                      Not Configured
                    </span>
                  </div>

                  <div className="flex justify-between items-center p-3 bg-white/40 border border-slate-100 rounded-xl">
                    <div>
                      <h4 className="text-xs font-bold text-slate-800">Idle Session auto-locks</h4>
                      <p className="text-[10px] text-slate-400 font-bold leading-normal">Automatically log out accounts after 15 minutes of inactivity</p>
                    </div>
                    <span className="px-3 py-1 bg-emerald-50 text-emerald-600 rounded-full font-bold text-[9px] uppercase tracking-wider font-mono">
                      ACTIVE
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* THEME & LANGUAGE */}
            {activeSection === 'theme_language' && (
              <div className="space-y-6">
                <div>
                  <h3 className="font-headline font-bold text-slate-800 text-sm">Theme & Language</h3>
                  <p className="text-[11px] text-slate-500 font-bold mt-1">Configure layout scale multipliers, and locate global translation metrics</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-mono font-black text-[#464554] uppercase tracking-wider mb-1.5">System Default Accent Language</label>
                    <select
                      value={lang}
                      onChange={(e) => setLang(e.target.value)}
                      className="w-full text-xs font-semibold glass-input rounded-xl px-4 py-2.5 bg-transparent"
                    >
                      <option value="English (US)">English (US)</option>
                      <option value="German (DE)">German (DE)</option>
                      <option value="Japanese (JA)">Japanese (JA)</option>
                      <option value="Spanish (ES)">Spanish (ES)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-mono font-black text-[#464554] uppercase tracking-wider mb-1.5">Display Layout Presets</label>
                    <input
                      type="text"
                      value={appThemeMode}
                      disabled
                      className="w-full text-xs font-semibold bg-slate-100/50 border border-slate-200/40 text-slate-400 rounded-xl px-4 py-2.5 cursor-not-allowed"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* USAGE STATISTICS SECTION */}
            {activeSection === 'usage_stats' && (
              <div className="space-y-6">
                <div>
                  <h3 className="font-headline font-bold text-slate-800 text-sm">Usage Statistics</h3>
                  <p className="text-[11px] text-slate-500 font-bold mt-1">Check active telemetry usage rates, Gemini AI query capacities, and download tracks limits</p>
                </div>

                <div className="space-y-4">
                  {/* Item 1 */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-bold text-slate-700">Tracked Applications Listings</span>
                      <span className="font-mono text-slate-500 font-extrabold">2 / 10 Active Apps</span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-primary" style={{ width: '20%' }}></div>
                    </div>
                  </div>

                  {/* Item 2 */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-bold text-slate-700">Gemini AI Audit Pipeline Limit</span>
                      <span className="font-mono text-slate-500 font-extrabold">8,421 / 25,000 Queries</span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-primary to-purple-600" style={{ width: '33.6%' }}></div>
                    </div>
                  </div>

                  {/* Item 3 */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-bold text-slate-700">Keyword Index Daily Crawls</span>
                      <span className="font-mono text-slate-500 font-extrabold">428 / 5,000 Crawls</span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-500" style={{ width: '8.5%' }}></div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
