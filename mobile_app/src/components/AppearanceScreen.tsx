import React from 'react';
import { ArrowLeft, Check, Sun, Moon, Laptop, Sparkles } from 'lucide-react';
import { ThemeModeType, AccentColorKey, ACCENT_COLORS } from '../types';

interface Props {
  onBack: () => void;
  isDarkTheme: boolean;
  themeMode: ThemeModeType;
  onThemeModeChange: (mode: ThemeModeType) => void;
  accentColor: AccentColorKey;
  onAccentColorChange: (accent: AccentColorKey) => void;
}

export const AppearanceScreen: React.FC<Props> = ({
  onBack,
  isDarkTheme,
  themeMode,
  onThemeModeChange,
  accentColor,
  onAccentColorChange,
}) => {
  const activeAccent = ACCENT_COLORS[accentColor] || ACCENT_COLORS.default;

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden text-left bg-[#F8F7F4] dark:bg-[#0C0C0E] transition-colors duration-200">
      {/* Sub-screen Navigation Header */}
      <div className="px-3.5 py-3 border-b border-[#E6E2D8] dark:border-[#33333D] bg-white/95 dark:bg-[#16161A]/95 backdrop-blur-md flex items-center gap-2 shrink-0">
        <button
          onClick={onBack}
          className="p-1.5 -ml-1 rounded-xl text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
          title="Back to Profile"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h3 className="font-extrabold text-xs text-zinc-900 dark:text-zinc-100">
            Appearance & Theme
          </h3>
          <p className="text-[10px] text-zinc-400 font-medium">
            Customize display mode and accent colors
          </p>
        </div>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5 max-w-md mx-auto w-full">
        {/* THEME MODE */}
        <div>
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-zinc-400 px-1 mb-2">
            Theme Mode
          </div>
          <div className="rounded-2xl bg-white dark:bg-[#16161A] border border-[#E6E2D8] dark:border-[#33333D] shadow-xs overflow-hidden divide-y divide-zinc-100 dark:divide-[#33333D]/60">
            {/* System Default */}
            <div
              onClick={() => onThemeModeChange('system')}
              className="px-4 py-3 flex items-center justify-between hover:bg-zinc-50 dark:hover:bg-zinc-800/40 transition cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <Laptop className="w-4 h-4 text-zinc-400" />
                <div>
                  <div className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
                    System Default
                  </div>
                  <div className="text-[10.5px] text-zinc-400">
                    Follow device system appearance
                  </div>
                </div>
              </div>
              <div
                className={`w-5 h-5 rounded-full flex items-center justify-center border transition-all ${
                  themeMode === 'system'
                    ? 'border-transparent text-white'
                    : 'border-zinc-300 dark:border-zinc-600'
                }`}
                style={{
                  backgroundColor: themeMode === 'system' ? activeAccent.color : 'transparent',
                }}
              >
                {themeMode === 'system' && <Check className="w-3 h-3 stroke-[3]" />}
              </div>
            </div>

            {/* Light Mode */}
            <div
              onClick={() => onThemeModeChange('light')}
              className="px-4 py-3 flex items-center justify-between hover:bg-zinc-50 dark:hover:bg-zinc-800/40 transition cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <Sun className="w-4 h-4 text-zinc-400" />
                <div>
                  <div className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
                    Light Mode
                  </div>
                  <div className="text-[10.5px] text-zinc-400">
                    Clean high-contrast light background
                  </div>
                </div>
              </div>
              <div
                className={`w-5 h-5 rounded-full flex items-center justify-center border transition-all ${
                  themeMode === 'light'
                    ? 'border-transparent text-white'
                    : 'border-zinc-300 dark:border-zinc-600'
                }`}
                style={{
                  backgroundColor: themeMode === 'light' ? activeAccent.color : 'transparent',
                }}
              >
                {themeMode === 'light' && <Check className="w-3 h-3 stroke-[3]" />}
              </div>
            </div>

            {/* Dark Mode */}
            <div
              onClick={() => onThemeModeChange('dark')}
              className="px-4 py-3 flex items-center justify-between hover:bg-zinc-50 dark:hover:bg-zinc-800/40 transition cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <Moon className="w-4 h-4 text-zinc-400" />
                <div>
                  <div className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
                    Dark Mode
                  </div>
                  <div className="text-[10.5px] text-zinc-400">
                    OLED-optimized dark surfaces
                  </div>
                </div>
              </div>
              <div
                className={`w-5 h-5 rounded-full flex items-center justify-center border transition-all ${
                  themeMode === 'dark'
                    ? 'border-transparent text-white'
                    : 'border-zinc-300 dark:border-zinc-600'
                }`}
                style={{
                  backgroundColor: themeMode === 'dark' ? activeAccent.color : 'transparent',
                }}
              >
                {themeMode === 'dark' && <Check className="w-3 h-3 stroke-[3]" />}
              </div>
            </div>
          </div>
        </div>

        {/* ACCENT COLOR */}
        <div>
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-zinc-400 px-1 mb-2">
            Accent Color
          </div>
          <div className="p-4 rounded-2xl bg-white dark:bg-[#16161A] border border-[#E6E2D8] dark:border-[#33333D] shadow-xs">
            <div className="flex items-center justify-between gap-1.5">
              {(Object.keys(ACCENT_COLORS) as AccentColorKey[]).map((key) => {
                const cfg = ACCENT_COLORS[key];
                const isSelected = accentColor === key;

                return (
                  <button
                    key={key}
                    onClick={() => onAccentColorChange(key)}
                    className="flex flex-col items-center gap-1.5 focus:outline-none group"
                  >
                    <div
                      className="w-10 h-10 rounded-full flex items-center justify-center text-white transition-all transform group-active:scale-95 shadow-xs"
                      style={{
                        backgroundColor: cfg.color,
                        boxShadow: isSelected
                          ? `0 0 0 3px ${isDarkTheme ? '#16161A' : '#FFFFFF'}, 0 0 0 5px ${cfg.color}`
                          : 'none',
                      }}
                    >
                      {isSelected && <Check className="w-4 h-4 stroke-[3]" />}
                    </div>
                    <span
                      className={`text-[10px] tracking-tight ${
                        isSelected
                          ? 'font-extrabold text-zinc-900 dark:text-zinc-100'
                          : 'font-medium text-zinc-400'
                      }`}
                    >
                      {cfg.name.split(' ')[0]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* REALISTIC PREVIEW */}
        <div>
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-zinc-400 px-1 mb-2">
            Preview
          </div>
          <div className="p-4 rounded-2xl bg-white dark:bg-[#16161A] border border-[#E6E2D8] dark:border-[#33333D] shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div
                  className="w-6 h-6 rounded-lg text-white flex items-center justify-center text-xs"
                  style={{ backgroundColor: activeAccent.color }}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                </div>
                <span className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
                  n-Talk Assistant
                </span>
              </div>
              <span
                className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                style={{
                  backgroundColor: isDarkTheme ? activeAccent.darkContainer : activeAccent.lightContainer,
                  color: activeAccent.color,
                }}
              >
                {activeAccent.name}
              </span>
            </div>

            <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
              Theme settings adapt buttons, tab highlights, and primary actions while keeping the layout clean and legible.
            </p>

            <div className="flex gap-2 pt-1">
              <button
                style={{ backgroundColor: activeAccent.color }}
                className="flex-1 py-2 px-3 rounded-xl text-white text-xs font-bold shadow-xs active:opacity-90 transition"
              >
                Send Query
              </button>
              <button className="py-2 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 text-xs font-semibold hover:bg-zinc-50 dark:hover:bg-zinc-800 transition">
                Cancel
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
