'use client';

import React, { useState } from 'react';
import { Vibrate, Smartphone } from 'lucide-react';
import GlobalSfxButton from '../../../components/GlobalSfxButton';
import { audioManager } from '@/lib/audio/audioManager';
import { useHaptic } from '@/lib/haptic/useHaptic';

export const HapticSettings: React.FC = () => {
  const { isSupported, isEnabled, enable, disable, triggerHaptic } = useHaptic();
  const [sfxEnabled, setSfxEnabled] = useState<boolean>(!!audioManager.enabled);

  if (!isSupported) {
    return (
      <div className="bg-black/50 border border-slate-700/50 p-4 sm:p-6 rounded-xl backdrop-blur-sm">
        <h2 className="text-base sm:text-xl font-semibold text-white mb-2 font-display">Haptic Feedback</h2>
        <div className="flex items-center gap-3 text-slate-400 bg-slate-800/50 p-3 rounded-lg">
          <Smartphone className="w-5 h-5" />
          <p className="text-xs sm:text-sm">Haptic feedback is not supported on your device or browser.</p>
        </div>
      </div>
    );
  }

  const handleToggle = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      enable();
      // Use setTimeout to allow state to update and haptic to trigger
      setTimeout(() => triggerHaptic('success'), 50);
    } else {
      disable();
    }
  };

  return (
    <div className="bg-black/50 border border-purple-500/20 p-4 sm:p-6 rounded-xl backdrop-blur-sm">
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base sm:text-xl font-semibold text-white mb-1 font-display flex items-center gap-2">
              <Vibrate className="w-4 h-4 sm:w-5 sm:h-5 text-purple-400" />
              Haptic Feedback
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 max-w-sm">
              Enable tactile vibrations for buttons, cards, and interactions.
            </p>
          </div>

          <label className="relative inline-flex items-center cursor-pointer mt-1">
            <input
              type="checkbox"
              className="sr-only peer"
              checked={isEnabled}
              onChange={handleToggle}
            />
            <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
          </label>
        </div>

        <div className="rounded-2xl border border-slate-700/50 bg-slate-900/70 p-4 sm:p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-sm sm:text-base font-semibold text-white font-display">Sound Effects</h3>
              <p className="text-xs sm:text-sm text-slate-400 max-w-sm">
                Enable sound effects for UI interactions and audio cues.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className={`text-sm font-semibold ${sfxEnabled ? 'text-cyan-300' : 'text-slate-400'}`}>
                {sfxEnabled ? 'On' : 'Off'}
              </span>
              <GlobalSfxButton onToggle={setSfxEnabled} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
