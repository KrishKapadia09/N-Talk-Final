import React from 'react';
import { User, AccentColorKey, ACCENT_COLORS } from '../types';
import { User as UserIcon, Mail, Shield, Database, Calendar, Hash, X } from 'lucide-react';

interface Props {
  user: User;
  onClose: () => void;
  accentColor?: AccentColorKey;
}

export const AccountInfoModal: React.FC<Props> = ({ user, onClose, accentColor = 'default' }) => {
  const activeAccent = ACCENT_COLORS[accentColor] || ACCENT_COLORS.default;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm bg-white dark:bg-[#16161A] rounded-3xl border border-[#E6E2D8] dark:border-[#33333D] p-5 text-left shadow-2xl animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h4 className="text-sm font-black text-zinc-900 dark:text-zinc-100">
            Account Information
          </h4>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2.5">
          <div className="p-3 rounded-2xl bg-zinc-50 dark:bg-zinc-900/80 border border-zinc-200/80 dark:border-zinc-800/80 space-y-1">
            <div className="text-[10px] uppercase font-bold text-zinc-400 flex items-center gap-1.5">
              <UserIcon className="w-3 h-3" /> Full Name
            </div>
            <div className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
              {user.name}
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-zinc-50 dark:bg-zinc-900/80 border border-zinc-200/80 dark:border-zinc-800/80 space-y-1">
            <div className="text-[10px] uppercase font-bold text-zinc-400 flex items-center gap-1.5">
              <Mail className="w-3 h-3" /> Email Address
            </div>
            <div className="text-xs font-bold text-zinc-800 dark:text-zinc-200 font-mono">
              {user.email}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="p-3 rounded-2xl bg-zinc-50 dark:bg-zinc-900/80 border border-zinc-200/80 dark:border-zinc-800/80 space-y-1">
              <div className="text-[10px] uppercase font-bold text-zinc-400 flex items-center gap-1.5">
                <Shield className="w-3 h-3" /> Role
              </div>
              <div className="text-xs font-bold capitalize text-zinc-800 dark:text-zinc-200">
                {user.userType === 'admin' ? 'Administrator' : 'Enterprise User'}
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-zinc-50 dark:bg-zinc-900/80 border border-zinc-200/80 dark:border-zinc-800/80 space-y-1">
              <div className="text-[10px] uppercase font-bold text-zinc-400 flex items-center gap-1.5">
                <Database className="w-3 h-3" /> PostgreSQL
              </div>
              <div className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
                v16 (pgvector)
              </div>
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-zinc-50 dark:bg-zinc-900/80 border border-zinc-200/80 dark:border-zinc-800/80 space-y-1">
            <div className="text-[10px] uppercase font-bold text-zinc-400 flex items-center gap-1.5">
              <Hash className="w-3 h-3" /> User ID
            </div>
            <div className="text-xs font-mono text-zinc-600 dark:text-zinc-400">
              {user.id}
            </div>
          </div>
        </div>

        <div className="mt-5">
          <button
            onClick={onClose}
            style={{
              background: `linear-gradient(135deg, ${activeAccent.gradientStart}, ${activeAccent.gradientEnd})`,
            }}
            className="w-full py-2.5 rounded-xl text-white text-xs font-bold shadow-xs active:scale-[0.99] transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
