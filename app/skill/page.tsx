'use client'

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Cpu, Loader2, Lock, CheckCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useAudio } from '@/lib/audio/useAudio';
import { useHaptic } from '@/lib/haptic/useHaptic';
import './styles/neon.css';
import BackButton from './components/BackButton';
import Sidebar from './components/skillSidebar/SkillSidebar';

const SkillType = {
  PRONUNCIATION: 'P',
  VOCABULARY: 'V',
  GRAMMAR: 'G',
  SPEAKING: 'S',
} as const;

type SkillType = typeof SkillType[keyof typeof SkillType];

interface SkillConfig {
  type: SkillType;
  label: string;
  color: 'cyan' | 'pink' | 'purple' | 'green';
  description: string;
  available: boolean;
}

const ACTIVE_SKILL_STORAGE_KEY = 'skill_active_selection_v1';
const SKILL_ROUTE_BY_TYPE: Record<SkillType, string> = {
  [SkillType.PRONUNCIATION]: '/skill/pronunciation',
  [SkillType.VOCABULARY]: '/skill/vocabulary',
  [SkillType.GRAMMAR]: '/skill/grammar',
  [SkillType.SPEAKING]: '/skill/speaking',
};

const SKILLS: SkillConfig[] = [
  { type: SkillType.PRONUNCIATION, label: 'PRONUNCIATION', color: 'purple', description: 'Master your accent', available: true },
  { type: SkillType.VOCABULARY, label: 'VOCABULARY', color: 'green', description: 'Expand your word bank', available: true },
  { type: SkillType.GRAMMAR, label: 'GRAMMAR', color: 'cyan', description: 'Perfect your structure', available: true },
  { type: SkillType.SPEAKING, label: 'SPEAKING', color: 'pink', description: 'Converse with confidence', available: true },
];

const VALID_SKILL_TYPES = new Set<SkillType>(Object.values(SkillType));

function readActiveSkillFromStorage(): SkillType | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(ACTIVE_SKILL_STORAGE_KEY);
    if (!raw) return null;
    return VALID_SKILL_TYPES.has(raw as SkillType) ? (raw as SkillType) : null;
  } catch {
    return null;
  }
}

function writeActiveSkillToStorage(next: SkillType) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ACTIVE_SKILL_STORAGE_KEY, next);
  } catch {
    // ignore storage errors
  }
}

// Color configuration function - defined once
const getColorConfig = (color: 'cyan' | 'pink' | 'purple' | 'green') => {
  switch(color) {
    case 'cyan': return { 
      text: 'text-neon-cyan', 
      border: 'border-neon-cyan', 
      glow: 'shadow-neon-cyan', 
      bg: 'bg-neon-cyan',
      softBg: 'bg-cyan-900/20',
      hex: '#00f3ff'
    };
    case 'pink': return { 
      text: 'text-neon-pink', 
      border: 'border-neon-pink', 
      glow: 'shadow-neon-pink', 
      bg: 'bg-neon-pink',
      softBg: 'bg-pink-900/20',
      hex: '#ff00ff'
    };
    case 'purple': return { 
      text: 'text-neon-purple', 
      border: 'border-neon-purple', 
      glow: 'shadow-neon-purple', 
      bg: 'bg-neon-purple',
      softBg: 'bg-purple-900/20',
      hex: '#ffffff'
    };
    case 'green': return { 
      text: 'text-neon-green', 
      border: 'border-neon-green', 
      glow: 'shadow-neon-green', 
      bg: 'bg-neon-green',
      softBg: 'bg-green-900/20',
      hex: '#39ff14'
    };
  }
};

function SkillMenuContent() {
  const router = useRouter();
  const [activeSkill, setActiveSkill] = useState<SkillType>(SkillType.PRONUNCIATION);
  const [loading, setLoading] = useState(false);
  const [accessDenied, setAccessDenied] = useState(false);
  const [accessGranted, setAccessGranted] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const initDelayTimerRef = useRef<number | null>(null);
  const navigateTimerRef = useRef<number | null>(null);
  const restoreSkillTimerRef = useRef<number | null>(null);
  const hasRestoredSkillRef = useRef(false);
  const activeConfig = SKILLS.find(s => s.type === activeSkill)!;
  const activeColor = getColorConfig(activeConfig.color);
  const isExecuteReady = !loading && !accessDenied && !accessGranted && activeConfig.available;
  const { triggerLoading, triggerLoadingStop } = useAudio()
  const { triggerHaptic } = useHaptic();
  const clearPendingNavigationTimers = useCallback(() => {
    if (initDelayTimerRef.current) {
      window.clearTimeout(initDelayTimerRef.current);
      initDelayTimerRef.current = null;
    }
    if (navigateTimerRef.current) {
      window.clearTimeout(navigateTimerRef.current);
      navigateTimerRef.current = null;
    }
  }, []);

  const handleStartLearning = () => {
    if (loading) return;

    if (!activeConfig.available) {
      setAccessDenied(true);
      return;
    }

    const destination = SKILL_ROUTE_BY_TYPE[activeSkill];
    if (!destination) return;

    clearPendingNavigationTimers();

    setLoading(true);
    setAccessDenied(false);
    setAccessGranted(false);

    // Instant navigation for better UX
    setLoading(false);
    setAccessGranted(true);
    triggerHaptic('tap');
    router.push(destination);
  };

  const handleSkillClick = (skill: SkillConfig) => {
    if (loading) return;

    if (skill.type === activeSkill && !loading) {
      handleStartLearning();
      return;
    }

    clearPendingNavigationTimers();
    setActiveSkill(skill.type);
    setAccessDenied(false);
    setAccessGranted(false);
    setLoading(false);
  };

  useEffect(() => {
    if (hasRestoredSkillRef.current) return;
    hasRestoredSkillRef.current = true;
    const savedSkill = readActiveSkillFromStorage();
    if (!savedSkill || savedSkill === SkillType.PRONUNCIATION) return;
    restoreSkillTimerRef.current = window.setTimeout(() => {
      setActiveSkill(savedSkill);
    }, 0);
  }, []);

  useEffect(() => {
    writeActiveSkillToStorage(activeSkill);
  }, [activeSkill]);

  useEffect(() => {
    return () => {
      clearPendingNavigationTimers();
      if (restoreSkillTimerRef.current) {
        window.clearTimeout(restoreSkillTimerRef.current);
        restoreSkillTimerRef.current = null;
      }
    };
  }, [clearPendingNavigationTimers]);

  return (
    <div className="skill-layout overflow-x-hidden flex flex-col relative font-sans">
      
      {/* --- BACKGROUND LAYERS --- */}
      {/* Base Grid */}
      <div className="fixed inset-0 bg-tech-grid opacity-20 pointer-events-none z-0"></div>
      
      {/* Scanline Effect */}
      <div className="fixed inset-0 tech-scanline opacity-10 pointer-events-none z-0"></div>
      
      {/* Vignette */}
      <div className="fixed inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,var(--page-bg)_100%)] opacity-80 pointer-events-none z-0"></div>

      {/* --- HUD OVERLAY --- */}
      <div className="fixed inset-0 pointer-events-none z-50 p-4 hidden md:block">
          {/* Top Left Bracket */}
          <div className="absolute top-8 left-8 w-16 h-16 border-t-2 border-l-2 rounded-tl-lg" style={{ borderColor: 'var(--page-border)', opacity: 0.5 }}></div>
          {/* Top Right Bracket */}
          <div className="absolute top-8 right-8 w-16 h-16 border-t-2 border-r-2 rounded-tr-lg" style={{ borderColor: 'var(--page-border)', opacity: 0.5 }}></div>
          {/* Bottom Left Bracket */}
          <div className="absolute bottom-8 left-8 w-16 h-16 border-b-2 border-l-2 rounded-bl-lg" style={{ borderColor: 'var(--page-border)', opacity: 0.5 }}></div>
          {/* Bottom Right Bracket */}
          <div className="absolute bottom-8 right-8 w-16 h-16 border-b-2 border-r-2 rounded-br-lg" style={{ borderColor: 'var(--page-border)', opacity: 0.5 }}></div>
          
          {/* Random Tech Decals removed */}
      </div>

      {/* --- HEADER --- */}
      <header className="relative z-10 w-full p-4 md:p-6 flex justify-between items-center border-b border-white/50 bg-white/20 backdrop-blur-sm" style={{ backgroundColor: 'var(--page-bg)', borderBottomColor: 'var(--page-border)' }}>
        <BackButton to="/dashboard" />
        <div className="flex-1"></div>
      </header>

      {/* Sidebar */}
      <Sidebar 
        isOpen={sidebarOpen} 
        onClose={() => setSidebarOpen(false)}
        showMenuButton={true}
        onMenuButtonClick={() => setSidebarOpen(true)}
      />

      {/* --- MAIN CONTENT --- */}
      <main className="relative z-10 flex-1 flex flex-col items-center pt-8 md:pt-12 px-4 pb-8">
        
        {/* Main Title Area */}
        <div className="text-center mb-10 md:mb-16 relative">
            <div className="inline-block border-b pb-2 mb-2" style={{ borderBottomColor: 'var(--page-border)' }}>
              <span className="text-xs font-mono tracking-[0.5em] uppercase" style={{ color: 'var(--body-text)' }}>Skill Selection</span>
            </div>
          <h1
            className="text-3xl sm:text-4xl md:text-6xl font-white font-display tracking-tight uppercase"
            data-tour="skill-title"
            style={{ color: 'var(--body-text)' }}
          >
            English<span style={{ color: 'var(--body-text)' }}>_Core</span>
          </h1>
          {/* Decorative lines under title */}
          <div className="w-24 h-1 mx-auto mt-4 relative overflow-hidden" style={{ backgroundColor: 'var(--page-border)' }}>
             <div className={`absolute top-0 left-0 w-full h-full ${activeConfig.color === 'cyan' ? 'bg-neon-cyan' : activeConfig.color === 'pink' ? 'bg-neon-pink' : activeConfig.color === 'green' ? 'bg-neon-green' : 'bg-neon-purple'} animate-scan`}></div>
          </div>
        </div>

        {/* Skill Selection Nodes */}
        <div className="flex justify-center gap-4 sm:gap-8 md:gap-12 mb-12 w-full max-w-4xl perspective-1000">
          {SKILLS.map((skill) => {
            const c = getColorConfig(skill.color);
            const isActive = activeSkill === skill.type;
            
            return (
              <div key={skill.type} className="relative flex flex-col items-center justify-center group z-20">
                
                {/* Mechanical Connection Line */}
                <div className={`absolute -top-8 w-px h-8 transition-all duration-300 ${isActive ? c.text : ''}`} style={{ backgroundColor: 'var(--page-border)' }}></div>

                <button
                  onClick={() => handleSkillClick(skill)}
                  data-tour={`skill-node-${
                    skill.type === SkillType.PRONUNCIATION
                      ? 'pronunciation'
                      : skill.type === SkillType.VOCABULARY
                        ? 'vocabulary'
                        : skill.type === SkillType.GRAMMAR
                          ? 'grammar'
                          : 'speaking'
                  }`}
                  className={`
                    relative w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24
                    flex items-center justify-center
                    transition-all duration-300
                    group cursor-pointer
                  `}
                >
                  {/* Rotating Outer Ring (Dashed) */}
                  <div 
                      className={`absolute inset-0 rounded-full border border-dashed opacity-60 transition-all duration-500
                      ${isActive ? 'animate-spin-slow opacity-100 ' + c.border : ''}`}
                      style={{ borderColor: 'var(--page-border)' }}
                  ></div>

                  {/* Counter Rotating Inner Ring */}
                  <div 
                      className={`absolute inset-1 rounded-full border border-dotted opacity-40 transition-all duration-500
                      ${isActive ? 'animate-spin-reverse opacity-80 ' + c.border : ''}`}
                      style={{ borderColor: 'var(--page-border)' }}
                  ></div>

                  {/* Core Button */}
                  <div className={`relative z-10 w-12 h-12 sm:w-16 sm:h-16 md:w-20 md:h-20 rounded-full bg-tech-panel border-2 flex items-center justify-center transition-all duration-300 ${isActive ? `scale-105 ${c.border} ${c.glow} ${c.text}` : ''}`}
                    style={!isActive ? { borderColor: 'var(--page-border)', color: 'var(--body-text)' } : undefined}>
                       {/* Core Glow */}
                       <div className={`absolute inset-0 rounded-full opacity-20 ${isActive ? c.bg : ''}`}></div>
                       
                       {/* Text */}
                       <span className="relative z-20 font-neon font-bold text-xl sm:text-3xl md:text-4xl drop-shadow-md">
                         {skill.type}
                       </span>
                  </div>
                  
                  {/* Active Indicators (Tiny Squares) */}
                  {isActive && (
                     <>
                       <div className={`absolute -right-1 top-1/2 w-1 h-1 ${c.bg} shadow-[0_0_5px_${c.hex}]`}></div>
                       <div className={`absolute -left-1 top-1/2 w-1 h-1 ${c.bg} shadow-[0_0_5px_${c.hex}]`}></div>
                       <div className={`absolute top-0 left-1/2 -translate-x-1/2 w-1 h-4 bg-gradient-to-b from-transparent to-${c.bg}`}></div>
                     </>
                  )}
                </button>

                {/* Label under button */}
                <div className={`mt-2 text-[10px] tracking-[0.2em] font-mono uppercase transition-colors duration-300 ${isActive ? c.text : ''}`} style={!isActive ? { color: 'var(--body-text)' } : undefined}>
                    Sys.{skill.type}
                </div>

              </div>
            );
          })}
        </div>

        {/* Dynamic Content Feed */}
        <div className="flex-1 w-full flex flex-col items-center relative">
             
              {/* Connection Line from buttons to content */}
              <div className="absolute top-[-2rem] left-1/2 -translate-x-1/2 w-px h-8" style={{ backgroundColor: 'var(--page-border)' }}></div>
             
             {/* Content Area - Empty State */}
             <div
               className="mt-8 md:mt-16 relative group cursor-pointer" 
               data-tour="skill-execute-button"
               onClick={handleStartLearning}
             >
               {isExecuteReady ? (
                 <div
                   className="pointer-events-none absolute -inset-1 skill-execute-outer-glow"
                   style={{
                     boxShadow: `0 0 22px ${activeColor.hex}66, 0 0 44px ${activeColor.hex}44`,
                   }}
                 />
               ) : null}
               <div className={`
                 relative overflow-hidden
                 clip-tech-panel
                 bg-tech-panel border border-white
                 px-10 py-6
                 transition-all duration-300
                 ${isExecuteReady ? 'skill-execute-card-glow' : ''}
                 ${!accessDenied ? `hover:border-opacity-50 ${getColorConfig(activeConfig.color).border}` : 'border-red-900/50'}
                 flex items-center gap-4
               `}
               style={
                 isExecuteReady
                   ? {
                       boxShadow: `0 0 0 1px ${activeColor.hex}66, 0 0 20px ${activeColor.hex}5a, 0 0 42px ${activeColor.hex}35`,
                     }
                   : undefined
               }>
                   {/* Scanline Overlay */}
                   <div className="absolute inset-0 bg-transparent opacity-10 pointer-events-none group-hover:opacity-20 bg-[linear-gradient(0deg,transparent_24%,rgba(255,255,255,.1)_25%,rgba(255,255,255,.1)_26%,transparent_27%,transparent_74%,rgba(255,255,255,.1)_75%,rgba(255,255,255,.1)_76%,rgba(255,255,255,.1)_77%,transparent),linear-gradient(90deg,transparent_24%,rgba(255,255,255,.1)_25%,rgba(255,255,255,.1)_26%,transparent_27%,transparent_74%,rgba(255,255,255,.1)_75%,rgba(255,255,255,.1)_76%,rgba(255,255,255,.1)_77%,transparent)] bg-[length:30px_30px]"></div>
                   {isExecuteReady ? (
                     <div
                       className="pointer-events-none absolute inset-0 skill-execute-edge-line"
                       style={{
                         borderColor: `${activeColor.hex}b5`,
                         boxShadow: `inset 0 0 16px ${activeColor.hex}88, inset 0 0 30px ${activeColor.hex}33`,
                       }}
                     />
                   ) : null}

                   <div className={`p-3 rounded border transition-colors ${!accessDenied && activeConfig.available ? `group-hover:${getColorConfig(activeConfig.color).border}` : ''}`} style={{ backgroundColor: 'var(--page-bg)', borderColor: 'var(--page-border)' }}>
                      {loading ? (
                        <Loader2 className={`animate-spin w-6 h-6 ${getColorConfig(activeConfig.color).text}`} />
                      ) : accessDenied ? (
                        <Lock className="w-6 h-6 text-red-500 animate-pulse" />
                      ) : accessGranted ? (
                        <CheckCircle className={`w-6 h-6 text-green-400 animate-pulse`} />
                      ) : !activeConfig.available ? (
                        <Lock className="w-6 h-6 text-white" />
                      ) : (
                        <Cpu className={`w-6 h-6 ${getColorConfig(activeConfig.color).text}`} />
                      )}
                   </div>
                   
                   <div className="flex flex-col">
                       <span className={`text-[10px] font-mono tracking-[0.2em] uppercase ${isExecuteReady ? 'skill-status-active-glow' : ''}`} style={!isExecuteReady ? { color: 'var(--body-text)' } : undefined}>
                           Status: {!activeConfig.available ? 'LOCKED' : accessGranted ? 'ACCESS GRANTED' : 'ACTIVE'}
                       </span>
                       <span className={`text-xl font-display tracking-wide transition-colors duration-300 ${isExecuteReady ? 'skill-execute-text-glow' : ''} ${accessDenied ? 'text-red-500' : accessGranted ? 'text-green-400' : activeConfig.available ? getColorConfig(activeConfig.color).text : ''}`} style={!isExecuteReady && !accessDenied && !accessGranted && activeConfig.available ? { color: 'var(--body-text)' } : undefined}>
                           {loading ? "INITIALIZING..." : (accessDenied ? "ACCESS DENIED" : accessGranted ? "ACCESS GRANTED" : activeConfig.available ? "EXECUTE" : "UNAVAILABLE")}
                       </span>
                   </div>

                   {/* Corner Decorations */}
                   <div className={`absolute top-0 right-0 w-3 h-3 border-t border-r opacity-50 ${accessDenied ? 'border-red-500' : accessGranted ? 'border-green-400' : activeConfig.available ? getColorConfig(activeConfig.color).border : ''}`} style={!accessDenied && !accessGranted && activeConfig.available ? { borderColor: 'var(--page-border)' } : undefined}></div>
                   <div className={`absolute bottom-0 left-0 w-3 h-3 border-b border-l opacity-50 ${accessDenied ? 'border-red-500' : accessGranted ? 'border-green-400' : activeConfig.available ? getColorConfig(activeConfig.color).border : ''}`} style={!accessDenied && !accessGranted && activeConfig.available ? { borderColor: 'var(--page-border)' } : undefined}></div>
               </div>
             </div>

             {/* Footer Status */}
             <div className="mt-12 flex items-center gap-3 opacity-60">
                 <div className={`w-4 h-4 ${activeConfig.color === 'cyan' ? 'bg-neon-cyan' : activeConfig.color === 'pink' ? 'bg-neon-pink' : activeConfig.color === 'green' ? 'bg-neon-green' : 'bg-neon-purple'} rounded-full animate-pulse`}></div>
                 <span className="font-mono text-xs tracking-widest uppercase">
                    System Processing: {activeConfig.label}
                 </span>
             </div>
        </div>
      </main>
    </div>
  );
};

export default function SkillMenu() {
  return <SkillMenuContent />;
}
