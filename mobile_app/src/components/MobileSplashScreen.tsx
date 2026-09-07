import React, { useState, useEffect } from 'react';
import { Sparkles, ShieldCheck, ArrowRight, Database, FileText, Bot } from 'lucide-react';

interface Props {
  onComplete: () => void;
  statusText?: string;
}

export const MobileSplashScreen: React.FC<Props> = ({
  onComplete,
  statusText = 'Restoring secure enterprise session...',
}) => {
  const [showGetStarted, setShowGetStarted] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setShowGetStarted(true);
    }, 1200);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="flex-1 flex flex-col justify-between p-6 pt-12 pb-8 text-center animate-fade-in relative select-none bg-[#F8F7F4] dark:bg-[#0C0C0E]">
      {/* Top Brand & Glow */}
      <div className="flex-1 flex flex-col items-center justify-center">
        <div className="relative mb-5">
          <div className="absolute inset-0 rounded-3xl bg-amber-500/30 blur-2xl animate-pulse" />
          <div className="relative w-18 h-18 rounded-3xl bg-gradient-to-br from-amber-400 to-[#DE7F31] flex items-center justify-center text-white shadow-xl shadow-amber-500/25 border border-amber-300/40">
            <Sparkles className="w-9 h-9 animate-bounce" />
          </div>
        </div>

        <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-zinc-900 dark:text-zinc-100">
          n-Talk
        </h1>
        <p className="text-xs font-bold text-amber-600 dark:text-amber-400 uppercase tracking-widest mt-1">
          Your Enterprise AI Workspace
        </p>

        {/* 3 Core Value Pillars */}
        <div className="w-full max-w-xs mt-8 space-y-2.5 text-left">
          <div className="p-3 rounded-2xl bg-white dark:bg-[#16161A] border border-[#E6E2D8] dark:border-[#33333D] flex items-center gap-3 shadow-2xs">
            <div className="w-8 h-8 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center shrink-0">
              <Bot className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
                Ask Questions
              </div>
              <div className="text-[10px] text-zinc-500 dark:text-zinc-400">
                Natural conversational intelligence with markdown & citations
              </div>
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-white dark:bg-[#16161A] border border-[#E6E2D8] dark:border-[#33333D] flex items-center gap-3 shadow-2xs">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
              <Database className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
                Analyze Data
              </div>
              <div className="text-[10px] text-zinc-500 dark:text-zinc-400">
                Text-to-SQL query generation with charts & PostgreSQL studio
              </div>
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-white dark:bg-[#16161A] border border-[#E6E2D8] dark:border-[#33333D] flex items-center gap-3 shadow-2xs">
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
                Understand Documents
              </div>
              <div className="text-[10px] text-zinc-500 dark:text-zinc-400">
                Enterprise knowledge base retrieval with pgvector embeddings
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom CTA / Action */}
      <div className="w-full max-w-xs mx-auto space-y-3 pt-4">
        {showGetStarted ? (
          <button
            onClick={onComplete}
            className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-amber-500 to-[#DE7F31] hover:from-amber-600 hover:to-[#c86e26] text-white font-extrabold text-xs shadow-lg shadow-amber-500/25 flex items-center justify-center gap-2 transition-all transform active:scale-98 animate-slide-up"
          >
            <span>Get Started</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        ) : (
          <div className="flex items-center justify-center gap-2 py-3 text-xs font-semibold text-zinc-500 dark:text-zinc-400">
            <div className="w-4 h-4 border-2 border-amber-500/30 border-t-amber-500 rounded-full animate-spin" />
            <span>{statusText}</span>
          </div>
        )}

        <div className="flex items-center justify-center gap-1.5 text-[10px] font-medium text-zinc-400 dark:text-zinc-600">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
          <span>Hardware-Backed Biometric Security & OAuth 2.0</span>
        </div>
      </div>
    </div>
  );
};
