import React, { useState } from 'react';
import { Mail, Lock, Eye, EyeOff, Sparkles, AlertCircle, Shield, CheckCircle2, ArrowRight } from 'lucide-react';
import { AccentColorKey, ACCENT_COLORS } from '../types';

interface Props {
  onLogin: (email: string, pass: string, rememberMe: boolean) => Promise<{ success: boolean; error?: string }>;
  initialEmail?: string;
  isDarkTheme: boolean;
  accentColor?: AccentColorKey;
}

export const MobileLoginScreen: React.FC<Props> = ({
  onLogin,
  initialEmail = '',
  isDarkTheme,
  accentColor = 'default',
}) => {
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSent, setForgotSent] = useState(false);

  const activeAccent = ACCENT_COLORS[accentColor] || ACCENT_COLORS.default;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setErrorMessage('Please enter both your email and password.');
      return;
    }

    if (!cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await onLogin(cleanEmail, password, rememberMe);
      if (!res.success) {
        setErrorMessage(res.error || 'Invalid credentials. Please verify and try again.');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Unable to sign in. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail.trim()) return;
    setForgotSent(true);
    setTimeout(() => {
      setShowForgotModal(false);
      setForgotSent(false);
      setForgotEmail('');
    }, 2000);
  };

  return (
    <div className="flex-1 flex flex-col justify-between p-6 pt-12 pb-8 overflow-y-auto select-none">
      <div className="max-w-xs sm:max-w-sm mx-auto w-full flex flex-col items-center">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center mb-8">
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center text-white shadow-lg mb-3 border border-white/20"
            style={{
              background: `linear-gradient(135deg, ${activeAccent.gradientStart}, ${activeAccent.gradientEnd})`,
              boxShadow: `0 8px 20px ${activeAccent.color}40`,
            }}
          >
            <Sparkles className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-black tracking-tight text-zinc-900 dark:text-zinc-100">
            n-Talk AI
          </h1>
          <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 mt-1 max-w-[240px]">
            Enterprise AI Intelligence & PostgreSQL Studio
          </p>
        </div>

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="w-full space-y-4 text-left">
          {errorMessage && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs font-semibold flex items-center gap-2 animate-shake">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Email Field */}
          <div>
            <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">
              Email Address
            </label>
            <div className="relative flex items-center">
              <Mail className="w-4 h-4 text-zinc-400 absolute left-3.5 pointer-events-none" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@enterprise.com"
                autoComplete="email"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-white dark:bg-[#16161A] border border-[#E6E2D8] dark:border-[#33333D] text-sm font-medium focus:outline-none transition-all text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 shadow-2xs"
                style={{
                  boxShadow: email ? `0 0 0 2px ${activeAccent.color}` : undefined,
                }}
              />
            </div>
          </div>

          {/* Password Field */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300">
                Password
              </label>
              <button
                type="button"
                onClick={() => setShowForgotModal(true)}
                className="text-[11px] font-bold text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
              >
                Forgot?
              </button>
            </div>
            <div className="relative flex items-center">
              <Lock className="w-4 h-4 text-zinc-400 absolute left-3.5 pointer-events-none" />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                autoComplete="current-password"
                className="w-full pl-10 pr-10 py-3 rounded-xl bg-white dark:bg-[#16161A] border border-[#E6E2D8] dark:border-[#33333D] text-sm font-medium focus:outline-none transition-all text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 shadow-2xs"
                style={{
                  boxShadow: password ? `0 0 0 2px ${activeAccent.color}` : undefined,
                }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 p-1 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
                tabIndex={-1}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Remember me option */}
          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 cursor-pointer"
                style={{ accentColor: activeAccent.color }}
              />
              <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                Remember my login
              </span>
            </label>
          </div>

          {/* Sign In Button */}
          <button
            type="submit"
            disabled={isLoading}
            style={{
              background: `linear-gradient(135deg, ${activeAccent.gradientStart}, ${activeAccent.gradientEnd})`,
              boxShadow: `0 4px 14px ${activeAccent.color}40`,
            }}
            className="w-full mt-2 py-3.5 px-4 text-white rounded-xl font-bold text-sm active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer shadow-md"
          >
            {isLoading ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Signing In...</span>
              </>
            ) : (
              <>
                <span>Sign In</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      </div>

      {/* Security & Compliance Footer */}
      <div className="flex items-center justify-center gap-1.5 text-[11px] font-medium text-zinc-400 dark:text-zinc-500 pt-6">
        <Shield className="w-3.5 h-3.5" style={{ color: activeAccent.color }} />
        <span>Enterprise 256-bit Encrypted Session</span>
      </div>

      {/* Forgot Password Modal */}
      {showForgotModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowForgotModal(false)}
        >
          <div
            className="w-full max-w-sm bg-white dark:bg-[#16161A] rounded-3xl border border-[#E6E2D8] dark:border-[#33333D] p-5 text-left shadow-2xl animate-scale-in"
            onClick={(e) => e.stopPropagation()}
          >
            <h4 className="text-base font-extrabold text-zinc-900 dark:text-zinc-100 mb-1">
              Reset Password
            </h4>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-4">
              Enter your corporate email address to receive password reset instructions.
            </p>

            {forgotSent ? (
              <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-bold text-center">
                Instructions sent to {forgotEmail}
              </div>
            ) : (
              <form onSubmit={handleForgotSubmit} className="space-y-3">
                <input
                  type="email"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="name@enterprise.com"
                  className="w-full p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs font-medium focus:outline-none"
                  style={{
                    boxShadow: forgotEmail ? `0 0 0 2px ${activeAccent.color}` : undefined,
                  }}
                  required
                />
                <button
                  type="submit"
                  style={{
                    background: `linear-gradient(135deg, ${activeAccent.gradientStart}, ${activeAccent.gradientEnd})`,
                  }}
                  className="w-full py-2.5 rounded-xl text-white text-xs font-bold shadow-xs"
                >
                  Send Reset Link
                </button>
              </form>
            )}

            <div className="mt-3 text-right">
              <button
                type="button"
                onClick={() => {
                  setShowForgotModal(false);
                  setForgotSent(false);
                }}
                className="text-xs font-semibold text-zinc-400 hover:text-zinc-700"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
