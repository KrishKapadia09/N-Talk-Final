import React, { ReactNode } from 'react';
import { DeviceType } from '../types';

interface Props {
  deviceType?: DeviceType;
  onDeviceChange?: (type: DeviceType) => void;
  isDarkTheme: boolean;
  children: ReactNode;
}

export const MobileDeviceFrame: React.FC<Props> = ({
  isDarkTheme,
  children,
}) => {
  return (
    <div className="w-full h-full flex flex-col items-center justify-center overflow-hidden bg-zinc-900 sm:bg-zinc-950/90">
      {/* Pure Edge-to-Edge Production Mobile Container */}
      <div
        className={`w-full max-w-md h-full flex flex-col overflow-hidden relative shadow-2xl ${
          isDarkTheme ? 'bg-[#0C0C0E] text-[#F4F4F6]' : 'bg-[#F8F7F4] text-[#1A1A1A]'
        }`}
      >
        {/* Native Mobile Status Bar */}
        <div className="pt-2 px-6 pb-1 flex items-center justify-between z-40 text-[12px] font-extrabold tracking-tight select-none shrink-0 opacity-90">
          <span>9:41</span>
          
          {/* Subtle Dynamic Island Notch Area */}
          <div className="w-24 h-5 bg-black/80 dark:bg-black rounded-full flex items-center justify-between px-2.5 shadow-xs">
            <div className="w-2 h-2 rounded-full bg-zinc-800" />
            <div className="w-2 h-2 rounded-full bg-blue-900/60" />
          </div>

          <div className="flex items-center gap-1.5 text-[10px]">
            <span>5G</span>
            <div className="w-5 h-2.5 border border-current rounded-xs p-0.5 flex items-center">
              <div className="h-full bg-current w-3/4 rounded-2xs" />
            </div>
          </div>
        </div>

        {/* Mobile Viewport Body */}
        <div className="flex-1 overflow-hidden flex flex-col relative">
          {children}
        </div>

        {/* Native Home Indicator Bar */}
        <div className="pb-2 pt-1 flex justify-center shrink-0 select-none bg-transparent">
          <div className="w-32 h-1 bg-zinc-400/40 dark:bg-zinc-600/40 rounded-full" />
        </div>
      </div>
    </div>
  );
};
