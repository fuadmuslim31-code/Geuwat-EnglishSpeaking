'use client';

import React, { useState, createContext, useContext } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { ChevronLeft, ChevronRight, Gauge, ChevronDown } from 'lucide-react';
import { getGlobalPlaybackSpeed, setGlobalPlaybackSpeed } from '@/lib/tts/speech';
import './ControlCenter.css';

interface ControlCenterProps {
  children?: React.ReactNode;
  topControls?: React.ReactNode;
  bottomControls?: React.ReactNode;
  title?: string;
  defaultOpen?: boolean;
}

// Section navigator type + context — exported so other components can consume it
export type SectionNavigator = { 
  openSection: (id: string, path?: string) => void;
  closeControlCenter: () => void;
};
export const SectionNavigatorContext = createContext<SectionNavigator | null>(null);

function cx(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(' ');
}

export function ControlCenter({
  children,
  topControls,
  bottomControls,
  title = 'CONTROL CENTER',
  defaultOpen = false,
}: ControlCenterProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [speed, setSpeed] = useState<number>(() => getGlobalPlaybackSpeed());
  const router = useRouter()
  const pathname = usePathname()

  const handleSpeedChange = (val: number) => {
    setSpeed(val);
    setGlobalPlaybackSpeed(val);
  };

  const closeControlCenter = () => setIsOpen(false);

  // Provide openSection to children
  const openSection = (id: string, path?: string) => {
    setIsOpen(false) // also close when opening a section
    try {
      const base = (path ?? pathname) || '/'
      const target = `${base.replace(/\/$/, '')}#${id}`
      router.push(target)
    } catch (err) {
      // ignore navigation errors
      console.error('openSection failed', err)
    }

    if (typeof window !== 'undefined') {
      try {
        window.dispatchEvent(new CustomEvent('at-lesson-jump-to-section', {
          detail: { sectionId: id },
        }))
      } catch {
        // ignore event dispatch failures
      }
    }
  }

  return (
    <SectionNavigatorContext.Provider value={{ openSection, closeControlCenter }}>
      <div
      data-control-center-root="true"
      className={cx(
        'fixed right-0 top-1/2 -translate-y-1/2 z-[100] transition-transform duration-300 ease-in-out flex shadow-[0_0_20px_rgba(255,255,255,0.8)]',
        isOpen ? 'translate-x-0' : 'translate-x-full'
      )}
    >
      {/* Toggle Tab */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-full bg-white border border-r-0 border-white/10 p-2 sm:p-3 rounded-l-lg transition-colors shadow-[-4px_0_10px_rgba(255,255,255,0.3)]"
        style={{ color: 'var(--color-cyan-primary)' }}
        onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--color-cyan-hover)'; }}
        onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--color-cyan-primary)'; }}
        aria-label={isOpen ? 'Close Control Center' : 'Open Control Center'}
      >
        {isOpen ? <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" /> : <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />}
      </button>

      {/* Panel Content */}
      <div className="bg-white border border-r-0 border-white/10 rounded-l-lg p-1.5 sm:p-3 w-[140px] sm:w-[165px] max-h-[80vh] overflow-y-auto">
        <h3 className="text-white text-center font-mono text-[8px] sm:text-[10px] tracking-widest font-bold mb-1.5 sm:mb-2.5 uppercase">
          {title}
        </h3>
        
        <div className="flex flex-col gap-2 sm:gap-3">
          {(topControls || children) && (
            <div className="flex flex-col gap-1.5 sm:gap-2">
              {topControls}
              {children}
            </div>
          )}

          {/* SPEED CONTROL */}
          <div className="flex items-center justify-between gap-1 sm:gap-2 pt-1.5 sm:pt-2.5 border-t border-white/10 mt-1">
            <span className="font-mono text-[7px] sm:text-[8.5px] tracking-wider text-white/45">SPEED</span>
            <div className="flex items-center gap-0.5 sm:gap-1 border border-white/10 rounded px-0.5 py-0 sm:px-1 sm:py-0.5 bg-white hover:border-cyan-500/30 transition-colors">
              <Gauge className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-white/45" />
              <select
                title="Playback Speed"
                className="bg-transparent border-none text-white font-mono text-[7.5px] sm:text-[8.5px] p-0 focus:ring-0 outline-none cursor-pointer appearance-none pr-3.5 sm:pr-4.5"
                value={speed}
                onChange={(e) => handleSpeedChange(Number(e.target.value))}
              >
                <option value={0.5} className="bg-white">0.5x</option>
                <option value={0.8} className="bg-white">0.8x</option>
                <option value={1} className="bg-white">1.0x</option>
                <option value={1.2} className="bg-white">1.2x</option>
                <option value={1.5} className="bg-white">1.5x</option>
              </select>
              <ChevronDown className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-white/40 -ml-2.5 sm:-ml-3.5 pointer-events-none" />
            </div>
          </div>

          {bottomControls && (
            <div className="flex flex-col gap-1.5 sm:gap-2 pt-1.5 sm:pt-2.5 border-t border-white/10 mt-1">
              {bottomControls}
            </div>
          )}
        </div>
      </div>
    </div>
    </SectionNavigatorContext.Provider>
  );
}

// Hook for consumers to access navigator (may return null if used outside provider)
export function useSectionNavigator() {
  return useContext(SectionNavigatorContext);
}

export default ControlCenter;
