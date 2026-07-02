'use client';

import React, { useState } from 'react';
import { Vibrate, Smartphone, Settings } from 'lucide-react';
import GlobalSfxButton from '../../../components/GlobalSfxButton';
import GlobalHapticButton from '../../../components/haptic/GlobalHapticButton';
import { audioManager } from '@/lib/audio/audioManager';
import { useHaptic } from '@/lib/haptic/useHaptic';
import { useTheme } from '@/contexts/ThemeContext';

export const HapticSettings: React.FC = () => {
  const { isSupported, isEnabled, enable, disable, triggerHaptic } = useHaptic();
  const [sfxEnabled, setSfxEnabled] = useState<boolean>(!!audioManager.enabled);
  const { theme, toggleTheme } = useTheme();
  const isDarkMode = theme === 'dark';
  const panelClass = isDarkMode ? 'bg-black border border-white/10 text-white' : 'bg-white border border-cyan-500/20';
  const titleClass = isDarkMode ? 'text-white' : 'text-cyan-900';
  const descriptionClass = isDarkMode ? 'text-slate-300' : 'text-cyan-700';
  const statusOnClass = isDarkMode ? 'text-cyan-300' : 'text-cyan-400';
  const statusOffClass = isDarkMode ? 'text-slate-400' : 'text-slate-500';
  const toggleButtonClass = isDarkMode
    ? 'rounded-full px-4 py-2 text-sm font-semibold transition bg-white/10 text-white hover:bg-white/15 border border-white/20'
    : 'rounded-full px-4 py-2 text-sm font-semibold transition bg-slate-950 text-white hover:bg-slate-800';

  const toggleSwitchClass = isDarkMode
    ? 'w-14 h-8 rounded-full p-1 transition-all duration-300 bg-slate-800 border border-slate-700 shadow-lg'
    : 'w-14 h-8 rounded-full p-1 transition-all duration-300 bg-slate-200 border border-slate-300 shadow-md';

  if (!isSupported) {
    return (
      <div className="bg-white border border-white/10 p-4 sm:p-6 rounded-xl backdrop-blur-sm">
        <h2 className="text-base sm:text-xl font-semibold text-white mb-2 font-display">Haptic Feedback</h2>
        <div className="flex items-center gap-3 text-white bg-white/40 p-3 rounded-lg border border-white/30">
          <Smartphone className="w-5 h-5" />
          <p className="text-xs sm:text-sm">Haptic feedback is not supported on your device or browser.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`${panelClass} p-4 sm:p-6 rounded-xl`}>
      <div className="space-y-6">
        <div className={`rounded-2xl p-4 sm:p-5 ${panelClass}`}>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className={`text-sm sm:text-base font-semibold font-display ${titleClass}`}>Haptic Feedback</h3>
              <p className={`text-xs sm:text-sm max-w-sm ${descriptionClass}`}>
                Enable tactile vibrations for buttons, cards, and interactions.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className={`text-sm font-semibold ${isEnabled ? statusOnClass : statusOffClass}`}>
                {isEnabled ? 'On' : 'Off'}
              </span>
              <GlobalHapticButton onToggle={(enabled) => {
                if (enabled) {
                  enable();
                  setTimeout(() => triggerHaptic('success'), 50);
                } else {
                  disable();
                }
              }} />
            </div>
          </div>
        </div>

        <div className={`rounded-2xl p-4 sm:p-5 ${panelClass}`}>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className={`text-sm sm:text-base font-semibold font-display ${titleClass}`}>Sound Effects</h3>
              <p className={`text-xs sm:text-sm max-w-sm ${descriptionClass}`}>
                Enable sound effects for UI interactions and audio cues.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className={`text-sm font-semibold ${sfxEnabled ? statusOnClass : statusOffClass}`}>
                {sfxEnabled ? 'On' : 'Off'}
              </span>
              <GlobalSfxButton onToggle={setSfxEnabled} />
            </div>
          </div>
        </div>

        <div className={`rounded-2xl p-4 sm:p-5 ${panelClass}`}>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className={`text-sm sm:text-base font-semibold font-display ${titleClass}`}>Theme Mode</h3>
              <p className={`text-xs sm:text-sm max-w-sm ${descriptionClass}`}>
                Toggle dark theme for the settings page background and card surfaces.
              </p>
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              className={`relative ${toggleSwitchClass} focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:ring-offset-2`}
              aria-label={isDarkMode ? 'Switch to light theme' : 'Switch to dark theme'}
            >
              <div className="flex items-center justify-center w-full h-full">
                <Settings
                  className={`w-3.5 h-3.5 transition-all duration-500 ease-in-out ${
                    isDarkMode
                      ? 'text-cyan-400 rotate-180'
                      : 'text-slate-600 rotate-0'
                  }`}
                />
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
