import React, { useState, useEffect } from 'react';
import { User, DeviceType, ThemeModeType, AccentColorKey } from './types';
import { MobileDeviceFrame } from './components/MobileDeviceFrame';
import { MobileSplashScreen } from './components/MobileSplashScreen';
import { MobileLoginScreen } from './components/MobileLoginScreen';
import { MobileShellScreen } from './components/MobileShellScreen';

export default function App() {
  // Mobile app frame & restoration state
  const [deviceType, setDeviceType] = useState<DeviceType>('iphone');
  const [isRestoring, setIsRestoring] = useState(true);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  // Centralized Theme & Accent State with LocalStorage Persistence
  const [themeMode, setThemeMode] = useState<ThemeModeType>(() => {
    const saved = localStorage.getItem('ntalk_theme_mode');
    return saved === 'light' || saved === 'dark' || saved === 'system' ? saved : 'system';
  });

  const [accentColor, setAccentColor] = useState<AccentColorKey>(() => {
    const saved = localStorage.getItem('ntalk_accent_color');
    return (saved as AccentColorKey) || 'default';
  });

  // Track system dark mode preference
  const [systemIsDark, setSystemIsDark] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => setSystemIsDark(e.matches);
    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, []);

  const isDarkTheme =
    themeMode === 'system' ? systemIsDark : themeMode === 'dark';

  // Persist Theme Mode
  const handleThemeModeChange = (mode: ThemeModeType) => {
    setThemeMode(mode);
    localStorage.setItem('ntalk_theme_mode', mode);
  };

  // Persist Accent Color
  const handleAccentColorChange = (accent: AccentColorKey) => {
    setAccentColor(accent);
    localStorage.setItem('ntalk_accent_color', accent);
  };

  // Update HTML root class for Tailwind dark mode
  useEffect(() => {
    const root = document.documentElement;
    if (isDarkTheme) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDarkTheme]);

  // Handle Login Authentication
  const handleLogin = async (email: string, pass: string, rememberMe: boolean) => {
    await new Promise((r) => setTimeout(r, 500));

    const cleanEmail = email.trim();
    if (!cleanEmail || pass.length < 4) {
      return {
        success: false,
        error: 'Please enter a valid email and password (minimum 4 characters).',
      };
    }

    const isMockAdmin = cleanEmail.toLowerCase().includes('admin');
    const localPart = cleanEmail.split('@')[0] || 'User';
    const formattedName = localPart
      .split(/[._-]/)
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');

    const userObj: User = {
      id: `usr_${Math.random().toString(36).slice(2, 9)}`,
      name: formattedName || 'Enterprise User',
      firstName: formattedName.split(' ')[0] || 'Enterprise',
      lastName: formattedName.split(' ')[1] || 'User',
      email: cleanEmail,
      userType: isMockAdmin ? 'admin' : 'internal_user',
      designation: isMockAdmin
        ? 'System Administrator'
        : 'Enterprise Intelligence Lead',
      databaseMasterId: 'db-master-001',
      version: '16',
    };

    setCurrentUser(userObj);
    return { success: true };
  };

  const handleLogout = async () => {
    await new Promise((r) => setTimeout(r, 250));
    setCurrentUser(null);
  };

  return (
    <div
      className={`h-screen w-screen flex flex-col ${
        isDarkTheme ? 'bg-[#09090B] text-zinc-100' : 'bg-[#EFECE6] text-zinc-900'
      } font-sans overflow-hidden transition-colors duration-200`}
    >
      {/* Main View Area */}
      <main className="flex-1 overflow-hidden flex flex-col p-0 sm:p-2">
        <MobileDeviceFrame
          deviceType={deviceType}
          onDeviceChange={setDeviceType}
          isDarkTheme={isDarkTheme}
        >
          {isRestoring ? (
            <MobileSplashScreen
              onComplete={() => setIsRestoring(false)}
              statusText={
                currentUser
                  ? 'Restoring secure token & user session...'
                  : 'Checking secure credentials...'
              }
            />
          ) : currentUser ? (
            <MobileShellScreen
              user={currentUser}
              onLogout={handleLogout}
              isDarkTheme={isDarkTheme}
              themeMode={themeMode}
              onThemeModeChange={handleThemeModeChange}
              accentColor={accentColor}
              onAccentColorChange={handleAccentColorChange}
            />
          ) : (
            <MobileLoginScreen
              onLogin={handleLogin}
              isDarkTheme={isDarkTheme}
              accentColor={accentColor}
            />
          )}
        </MobileDeviceFrame>
      </main>
    </div>
  );
}
