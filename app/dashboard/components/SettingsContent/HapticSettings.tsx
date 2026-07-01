'use client';

import React, { useState } from 'react';
import { Vibrate, Smartphone } from 'lucide-react';
import GlobalSfxButton from '../../../components/GlobalSfxButton';
import GlobalHapticButton from '../../../components/haptic/GlobalHapticButton';
import { audioManager } from '@/lib/audio/audioManager';
import { useHaptic } from '@/lib/haptic/useHaptic';

export const HapticSettings: React.FC = () => {
  const { isSupported, isEnabled, enable, disable, triggerHaptic } = useHaptic();
  const [sfxEnabled, setSfxEnabled] = useState<boolean>(!!audioManager.enabled);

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
    <div className="bg-white border border-cyan-500/20 p-4 sm:p-6 rounded-xl">
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-sm sm:text-base font-semibold text-cyan-900 font-display">Haptic Feedback</h3>
            <p className="text-xs sm:text-sm text-cyan-700 max-w-sm">
              Enable tactile vibrations for buttons, cards, and interactions.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className={`text-sm font-semibold ${isEnabled ? 'text-cyan-400' : 'text-slate-500'}`}>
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

        <div className="rounded-2xl border border-cyan-500/20 bg-white p-4 sm:p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-sm sm:text-base font-semibold text-cyan-900 font-display">Sound Effects</h3>
              <p className="text-xs sm:text-sm text-cyan-700 max-w-sm">
                Enable sound effects for UI interactions and audio cues.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className={`text-sm font-semibold ${sfxEnabled ? 'text-cyan-400' : 'text-slate-500'}`}>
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
