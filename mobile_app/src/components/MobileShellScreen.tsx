import React, { useState } from 'react';
import { User, MobileTab, ThemeModeType, AccentColorKey, ACCENT_COLORS } from '../types';
import { MobileSqlTab } from './MobileSqlTab';
import { MobileChatTab } from './MobileChatTab';
import { MobileDocumentsTab } from './MobileDocumentsTab';
import { AppearanceScreen } from './AppearanceScreen';
import { AccountInfoModal } from './AccountInfoModal';
import {
  MessageSquare,
  BarChart3,
  FileText,
  User as UserIcon,
  Sparkles,
  Sun,
  Moon,
  LogOut,
  Key,
  ChevronRight,
  ShieldCheck,
  Bell,
  Sliders,
  Palette,
  Info,
  Shield,
  Smartphone,
} from 'lucide-react';

interface Props {
  user: User;
  onLogout: () => void;
  isDarkTheme: boolean;
  themeMode: ThemeModeType;
  onThemeModeChange: (mode: ThemeModeType) => void;
  accentColor: AccentColorKey;
  onAccentColorChange: (accent: AccentColorKey) => void;
}

export const MobileShellScreen: React.FC<Props> = ({
  user,
  onLogout,
  isDarkTheme,
  themeMode,
  onThemeModeChange,
  accentColor,
  onAccentColorChange,
}) => {
  const [activeTab, setActiveTab] = useState<MobileTab>('chat');
  const [profileSubScreen, setProfileSubScreen] = useState<'main' | 'appearance'>('main');
  const [showAccountInfoModal, setShowAccountInfoModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passwordUpdated, setPasswordUpdated] = useState(false);
  const [hapticEnabled, setHapticEnabled] = useState(true);
  const [biometricsEnabled, setBiometricsEnabled] = useState(true);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);

  const activeAccent = ACCENT_COLORS[accentColor] || ACCENT_COLORS.default;

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden text-left bg-[#F8F7F4] dark:bg-[#0C0C0E] transition-colors duration-200">
      {/* Native Mobile App Header Bar (hidden when in Appearance sub-screen since it has its own back header) */}
      {!(activeTab === 'profile' && profileSubScreen === 'appearance') && (
        <header className="px-3.5 py-2.5 flex items-center justify-between border-b border-[#E6E2D8] dark:border-[#33333D] bg-white/95 dark:bg-[#16161A]/95 backdrop-blur-md shrink-0 z-20 transition-all">
          <div className="flex items-center gap-2">
            <div
              className="w-7 h-7 rounded-xl flex items-center justify-center text-white shadow-xs"
              style={{
                background: `linear-gradient(135deg, ${activeAccent.gradientStart}, ${activeAccent.gradientEnd})`,
              }}
            >
              <Sparkles className="w-3.5 h-3.5" />
            </div>
            <div>
              <h2 className="font-black text-xs tracking-tight text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                <span>n-Talk AI</span>
                <span
                  className="text-[9px] px-1.5 py-0.5 rounded-md font-bold"
                  style={{
                    backgroundColor: isDarkTheme ? activeAccent.darkContainer : activeAccent.lightContainer,
                    color: activeAccent.color,
                  }}
                >
                  Enterprise
                </span>
              </h2>
              <div className="text-[10px] text-zinc-400 font-medium">
                {activeTab === 'chat' && 'Conversation & Query Assistant'}
                {activeTab === 'sql' && 'PostgreSQL AI Query Studio'}
                {activeTab === 'documents' && 'Document Knowledge Base'}
                {activeTab === 'profile' && 'User Account & Preferences'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => {
                if (themeMode === 'system') {
                  onThemeModeChange(isDarkTheme ? 'light' : 'dark');
                } else if (themeMode === 'light') {
                  onThemeModeChange('dark');
                } else {
                  onThemeModeChange('light');
                }
              }}
              className="p-1.5 rounded-xl text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
              title={`Toggle Theme (Current: ${isDarkTheme ? 'Dark' : 'Light'})`}
            >
              {isDarkTheme ? (
                <Sun className="w-4 h-4" style={{ color: activeAccent.color }} />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>
          </div>
        </header>
      )}

      {/* Main Tab Body */}
      <div className="flex-1 overflow-hidden flex flex-col relative">
        {activeTab === 'chat' && <MobileChatTab accentColor={accentColor} />}
        {activeTab === 'sql' && <MobileSqlTab accentColor={accentColor} />}
        {activeTab === 'documents' && <MobileDocumentsTab accentColor={accentColor} />}

        {activeTab === 'profile' && (
          profileSubScreen === 'appearance' ? (
            <AppearanceScreen
              onBack={() => setProfileSubScreen('main')}
              isDarkTheme={isDarkTheme}
              themeMode={themeMode}
              onThemeModeChange={onThemeModeChange}
              accentColor={accentColor}
              onAccentColorChange={onAccentColorChange}
            />
          ) : (
            <div className="flex-1 overflow-y-auto p-4 space-y-4 max-w-md mx-auto w-full">
              {/* User Profile Card */}
              <div className="p-4 rounded-2xl bg-white dark:bg-[#16161A] border border-[#E6E2D8] dark:border-[#33333D] shadow-xs flex items-center gap-3.5">
                <div
                  className="w-12 h-12 rounded-full text-white flex items-center justify-center font-black text-base shadow-md shrink-0"
                  style={{
                    background: `linear-gradient(135deg, ${activeAccent.gradientStart}, ${activeAccent.gradientEnd})`,
                    boxShadow: `0 4px 14px ${activeAccent.color}33`,
                  }}
                >
                  {user.firstName
                    ? `${user.firstName[0]}${user.lastName?.[0] || ''}`.toUpperCase()
                    : user.name.slice(0, 2).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100 truncate">
                    {user.name || `${user.firstName} ${user.lastName}`}
                  </div>
                  <div className="text-xs text-zinc-500 dark:text-zinc-400 truncate font-mono">
                    {user.email}
                  </div>
                  <div className="mt-1 flex items-center gap-1.5">
                    <span
                      className="px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider"
                      style={{
                        backgroundColor: isDarkTheme ? activeAccent.darkContainer : activeAccent.lightContainer,
                        color: activeAccent.color,
                      }}
                    >
                      {user.userType === 'admin' ? 'Administrator' : 'Enterprise User'}
                    </span>
                    <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">
                      • Connected
                    </span>
                  </div>
                </div>
              </div>

              {/* ACCOUNT SECTION */}
              <div>
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-zinc-400 px-1 mb-1.5">
                  Account
                </div>
                <div className="rounded-2xl bg-white dark:bg-[#16161A] border border-[#E6E2D8] dark:border-[#33333D] shadow-xs overflow-hidden divide-y divide-zinc-100 dark:divide-[#33333D]/60">
                  <button
                    onClick={() => setShowAccountInfoModal(true)}
                    className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                  >
                    <div className="flex items-center gap-3">
                      <Info className="w-4 h-4 text-zinc-400" />
                      <span>Account Information</span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-zinc-400" />
                  </button>

                  <button
                    onClick={() => setShowPasswordModal(true)}
                    className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                  >
                    <div className="flex items-center gap-3">
                      <Key className="w-4 h-4 text-zinc-400" />
                      <span>Change Password</span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-zinc-400" />
                  </button>
                </div>
              </div>

              {/* APPEARANCE SECTION */}
              <div>
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-zinc-400 px-1 mb-1.5">
                  Appearance
                </div>
                <div className="rounded-2xl bg-white dark:bg-[#16161A] border border-[#E6E2D8] dark:border-[#33333D] shadow-xs overflow-hidden">
                  <button
                    onClick={() => setProfileSubScreen('appearance')}
                    className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                  >
                    <div className="flex items-center gap-3">
                      <Palette className="w-4 h-4 text-zinc-400" />
                      <div className="text-left">
                        <div>Appearance & Theme</div>
                        <div className="text-[10.5px] text-zinc-400 font-normal">
                          {themeMode === 'system' ? 'System Theme' : isDarkTheme ? 'Dark Mode' : 'Light Mode'} • {activeAccent.name}
                        </div>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-zinc-400" />
                  </button>
                </div>
              </div>

              {/* PREFERENCES SECTION */}
              <div>
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-zinc-400 px-1 mb-1.5">
                  Preferences
                </div>
                <div className="rounded-2xl bg-white dark:bg-[#16161A] border border-[#E6E2D8] dark:border-[#33333D] shadow-xs overflow-hidden divide-y divide-zinc-100 dark:divide-[#33333D]/60">
                  <div className="px-4 py-3.5 flex items-center justify-between text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    <div className="flex items-center gap-3">
                      <Bell className="w-4 h-4 text-zinc-400" />
                      <span>Push Notifications</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={notificationsEnabled}
                      onChange={(e) => setNotificationsEnabled(e.target.checked)}
                      className="cursor-pointer"
                      style={{ accentColor: activeAccent.color }}
                    />
                  </div>

                  <div className="px-4 py-3.5 flex items-center justify-between text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    <div className="flex items-center gap-3">
                      <Sliders className="w-4 h-4 text-zinc-400" />
                      <span>Haptic Feedback</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={hapticEnabled}
                      onChange={(e) => setHapticEnabled(e.target.checked)}
                      className="cursor-pointer"
                      style={{ accentColor: activeAccent.color }}
                    />
                  </div>
                </div>
              </div>

              {/* SECURITY SECTION */}
              <div>
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-zinc-400 px-1 mb-1.5">
                  Security
                </div>
                <div className="rounded-2xl bg-white dark:bg-[#16161A] border border-[#E6E2D8] dark:border-[#33333D] shadow-xs overflow-hidden divide-y divide-zinc-100 dark:divide-[#33333D]/60">
                  <div className="px-4 py-3.5 flex items-center justify-between text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    <div className="flex items-center gap-3">
                      <ShieldCheck className="w-4 h-4 text-zinc-400" />
                      <span>Biometric Unlock (Face ID)</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={biometricsEnabled}
                      onChange={(e) => setBiometricsEnabled(e.target.checked)}
                      className="cursor-pointer"
                      style={{ accentColor: activeAccent.color }}
                    />
                  </div>

                  <div className="px-4 py-3.5 flex items-center justify-between text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    <div className="flex items-center gap-3">
                      <Smartphone className="w-4 h-4 text-zinc-400" />
                      <div>
                        <div>Active Device Session</div>
                        <div className="text-[10px] text-zinc-400 font-normal">
                          Mobile Client • iOS / Android PWA
                        </div>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                      Active Now
                    </span>
                  </div>
                </div>
              </div>

              {/* LOGOUT */}
              <div className="pt-1">
                <button
                  onClick={onLogout}
                  className="w-full p-3.5 rounded-2xl bg-white dark:bg-[#16161A] border border-red-200/80 dark:border-red-950/80 hover:bg-red-500/10 text-xs font-bold text-red-600 transition flex items-center justify-between shadow-2xs"
                >
                  <div className="flex items-center gap-3">
                    <LogOut className="w-4 h-4" />
                    <span>Log Out of Enterprise Account</span>
                  </div>
                  <ChevronRight className="w-4 h-4 opacity-50" />
                </button>
              </div>
            </div>
          )
        )}
      </div>

      {/* Production Native Mobile Bottom Navigation Bar */}
      <nav className="h-15 border-t border-[#E6E2D8] dark:border-[#33333D] bg-white/95 dark:bg-[#16161A]/95 backdrop-blur-lg flex items-center justify-around px-1 shrink-0 z-20 select-none">
        <button
          onClick={() => {
            setActiveTab('chat');
            setProfileSubScreen('main');
          }}
          className={`flex flex-col items-center justify-center gap-0.5 flex-1 py-1 transition-all ${
            activeTab === 'chat'
              ? 'font-extrabold'
              : 'text-zinc-400 hover:text-zinc-600 dark:text-zinc-500'
          }`}
          style={{
            color: activeTab === 'chat' ? activeAccent.color : undefined,
          }}
        >
          <MessageSquare className="w-4.5 h-4.5" />
          <span className="text-[9.5px]">Chat</span>
        </button>

        <button
          onClick={() => {
            setActiveTab('sql');
            setProfileSubScreen('main');
          }}
          className={`flex flex-col items-center justify-center gap-0.5 flex-1 py-1 transition-all ${
            activeTab === 'sql'
              ? 'font-extrabold'
              : 'text-zinc-400 hover:text-zinc-600 dark:text-zinc-500'
          }`}
          style={{
            color: activeTab === 'sql' ? activeAccent.color : undefined,
          }}
        >
          <BarChart3 className="w-4.5 h-4.5" />
          <span className="text-[9.5px]">SQL AI</span>
        </button>

        <button
          onClick={() => {
            setActiveTab('documents');
            setProfileSubScreen('main');
          }}
          className={`flex flex-col items-center justify-center gap-0.5 flex-1 py-1 transition-all ${
            activeTab === 'documents'
              ? 'font-extrabold'
              : 'text-zinc-400 hover:text-zinc-600 dark:text-zinc-500'
          }`}
          style={{
            color: activeTab === 'documents' ? activeAccent.color : undefined,
          }}
        >
          <FileText className="w-4.5 h-4.5" />
          <span className="text-[9.5px]">Docs</span>
        </button>

        <button
          onClick={() => {
            setActiveTab('profile');
            setProfileSubScreen('main');
          }}
          className={`flex flex-col items-center justify-center gap-0.5 flex-1 py-1 transition-all ${
            activeTab === 'profile'
              ? 'font-extrabold'
              : 'text-zinc-400 hover:text-zinc-600 dark:text-zinc-500'
          }`}
          style={{
            color: activeTab === 'profile' ? activeAccent.color : undefined,
          }}
        >
          <UserIcon className="w-4.5 h-4.5" />
          <span className="text-[9.5px]">Profile</span>
        </button>
      </nav>

      {/* Account Info Modal */}
      {showAccountInfoModal && (
        <AccountInfoModal
          user={user}
          onClose={() => setShowAccountInfoModal(false)}
          accentColor={accentColor}
        />
      )}

      {/* Change Password Modal */}
      {showPasswordModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowPasswordModal(false)}
        >
          <div
            className="w-full max-w-sm bg-white dark:bg-[#16161A] rounded-3xl border border-[#E6E2D8] dark:border-[#33333D] p-5 text-left shadow-2xl animate-scale-in"
            onClick={(e) => e.stopPropagation()}
          >
            <h4 className="text-base font-extrabold text-zinc-900 dark:text-zinc-100 mb-1">
              Change Password
            </h4>
            <p className="text-xs text-zinc-500 mb-4">
              Enter your current password and choose a new secure password.
            </p>

            {passwordUpdated ? (
              <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-bold text-center">
                Password successfully updated!
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                    Current Password
                  </label>
                  <input
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full mt-1 p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs font-medium focus:outline-none"
                    style={{
                      boxShadow: currentPassword ? `0 0 0 2px ${activeAccent.color}` : undefined,
                    }}
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                    New Password
                  </label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full mt-1 p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs font-medium focus:outline-none"
                    style={{
                      boxShadow: newPassword ? `0 0 0 2px ${activeAccent.color}` : undefined,
                    }}
                  />
                </div>
              </div>
            )}

            <div className="flex gap-2 justify-end mt-6">
              <button
                onClick={() => {
                  setShowPasswordModal(false);
                  setPasswordUpdated(false);
                }}
                className="px-3 py-2 text-xs font-semibold text-zinc-500 hover:text-zinc-800"
              >
                Close
              </button>
              {!passwordUpdated && (
                <button
                  onClick={() => {
                    setPasswordUpdated(true);
                    setTimeout(() => {
                      setShowPasswordModal(false);
                      setPasswordUpdated(false);
                    }, 1200);
                  }}
                  disabled={!currentPassword || !newPassword}
                  style={{ backgroundColor: activeAccent.color }}
                  className="px-4 py-2 rounded-xl text-white text-xs font-bold shadow-xs disabled:opacity-40"
                >
                  Update Password
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
