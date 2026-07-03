'use client'

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { LOCKED_TOPIC_IDS, TOPIC_ROUTES, TOPICS } from './constants';
import './pronunciation.css';
import Background from './components/Background';
import TopicCard from './components/TopicCard';
import BackButton from '../components/BackButton';
import Sidebar from '../components/skillSidebar/SkillSidebar';
import { Info, ChevronLeft, ChevronRight, Cpu, Lock, CheckCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useHaptic } from '@/lib/haptic/useHaptic';
import { useAudio } from '@/lib/audio/useAudio';

type TopicDetailTheme = {
  detailBorderLeft: string;
  detailBorder: string;
  hintBg: string;
  hintBorder: string;
  hintIcon: string;
  hintKicker: string;
};

// NOTE: Keep these as explicit strings so Tailwind can pick them up.
const TOPIC_DETAIL_THEMES: Record<string, TopicDetailTheme> = {
  phonetic: {
    detailBorderLeft: 'border-l-cyan-300',
    detailBorder: 'border-cyan-300/30',
    hintBg: 'bg-cyan-950/40',
    hintBorder: 'border-cyan-300/30',
    hintIcon: 'text-cyan-300',
    hintKicker: 'text-cyan-300',
  },
  alphabet: {
    detailBorderLeft: 'border-l-cyan-300',
    detailBorder: 'border-cyan-300/30',
    hintBg: 'bg-cyan-950/40',
    hintBorder: 'border-cyan-300/30',
    hintIcon: 'text-cyan-300',
    hintKicker: 'text-cyan-300',
  },
  stressing: {
    detailBorderLeft: 'border-l-cyan-300',
    detailBorder: 'border-cyan-300/30',
    hintBg: 'bg-cyan-900/30',
    hintBorder: 'border-cyan-300/30',
    hintIcon: 'text-cyan-300',
    hintKicker: 'text-cyan-300',
  },
  intonation: {
    detailBorderLeft: 'border-l-cyan-300',
    detailBorder: 'border-cyan-300/30',
    hintBg: 'bg-cyan-900/30',
    hintBorder: 'border-cyan-300/30',
    hintIcon: 'text-cyan-300',
    hintKicker: 'text-cyan-300',
  },
  'final-sound': {
    detailBorderLeft: 'border-l-cyan-300',
    detailBorder: 'border-cyan-300/30',
    hintBg: 'bg-cyan-950/40',
    hintBorder: 'border-cyan-300/30',
    hintIcon: 'text-cyan-300',
    hintKicker: 'text-cyan-300',
  },
  'american-t': {
    detailBorderLeft: 'border-l-[#ffffff]',
    detailBorder: 'border-white/30',
    hintBg: 'bg-white/25',
    hintBorder: 'border-white/30',
    hintIcon: 'text-[#6fb7ff]',
    hintKicker: 'text-[#9bd2ff]',
  },
  'linking-word': {
    detailBorderLeft: 'border-l-cyan-300',
    detailBorder: 'border-cyan-300/30',
    hintBg: 'bg-cyan-950/40',
    hintBorder: 'border-cyan-300/30',
    hintIcon: 'text-cyan-300',
    hintKicker: 'text-cyan-300',
  },
  contraction: {
    detailBorderLeft: 'border-l-cyan-300',
    detailBorder: 'border-cyan-300/30',
    hintBg: 'bg-cyan-950/35',
    hintBorder: 'border-cyan-300/30',
    hintIcon: 'text-cyan-300',
    hintKicker: 'text-cyan-300',
  },
  text: {
    detailBorderLeft: 'border-l-slate-500',
    detailBorder: 'border-white/30',
    hintBg: 'bg-white/50',
    hintBorder: 'border-white/30',
    hintIcon: 'text-white',
    hintKicker: 'text-white',
  },
  'reading-text': {
    detailBorderLeft: 'border-l-[#ffffff]',
    detailBorder: 'border-white/30',
    hintBg: 'bg-white/60',
    hintBorder: 'border-white/30',
    hintIcon: 'text-white',
    hintKicker: 'text-white',
  },
  'tongue-twister': {
    detailBorderLeft: 'border-l-cyan-300',
    detailBorder: 'border-cyan-300/30',
    hintBg: 'bg-cyan-950/40',
    hintBorder: 'border-cyan-300/30',
    hintIcon: 'text-cyan-300',
    hintKicker: 'text-cyan-300',
  },
};

const DEFAULT_DETAIL_THEME: TopicDetailTheme = {
  detailBorderLeft: 'border-l-cyan-300',
  detailBorder: 'border-cyan-300/30',
  hintBg: 'bg-cyan-950/40',
  hintBorder: 'border-cyan-300/30',
  hintIcon: 'text-cyan-300',
  hintKicker: 'text-cyan-300',
};

const Page: React.FC = () => {
  const { triggerHaptic } = useHaptic();
  const { triggerTap } = useAudio();
  const [selectedIndex, setSelectedIndex] = useState(() => {
    try {
      const saved = localStorage.getItem('pronunciationMenuLastIndex');
      if (saved !== null) {
        const index = parseInt(saved, 10);
        if (!isNaN(index) && index >= 0 && index < TOPICS.length && !LOCKED_TOPIC_IDS.includes(TOPICS[index].id)) {
          return index;
        }
      }
    } catch (e) {
      // ignore
    }
    return 0;
  });
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Save index to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('pronunciationMenuLastIndex', selectedIndex.toString());
    } catch (e) {
      // ignore
    }
  }, [selectedIndex]);

  const router = useRouter();
  
  // Ref for carousel container to handle scrolling
  const carouselRef = useRef<HTMLDivElement>(null);
  
  // Touch/swipe handling
  const touchStartX = useRef<number>(0);
  const touchEndX = useRef<number>(0);

  const selectedTopic = TOPICS[selectedIndex];
  const detailTheme = TOPIC_DETAIL_THEMES[selectedTopic?.id] ?? DEFAULT_DETAIL_THEME;
  
  // Check if selected topic is locked - useMemo to prevent re-renders
  const lockedTopics = useMemo(() => LOCKED_TOPIC_IDS, []);
  const isTopicLocked = lockedTopics.includes(selectedTopic.id);

  // Navigation function to open topic-specific pages
  const navigateToTopic = useCallback((topicId: string): void => {
    const route = TOPIC_ROUTES[topicId];
    if (route) {
      router.push(route);
    }
  }, [router]);

  const handleNav = useCallback((direction: 'left' | 'right') => {
    triggerTap();
    setSelectedIndex(prev => {
      let newIndex = prev;
      
      // Circular navigation - wrap around from end to start and vice versa
      if (direction === 'left') {
        newIndex = prev === 0 ? TOPICS.length - 1 : prev - 1;
      } else {
        newIndex = prev === TOPICS.length - 1 ? 0 : prev + 1;
      }
      
      // Skip locked topics during navigation with circular logic
      const newTopic = TOPICS[newIndex];
      if (lockedTopics.includes(newTopic.id)) {
        // Try next available topic in circular manner
        let attempts = 0;
        const maxAttempts = TOPICS.length;
        
        while (attempts < maxAttempts) {
          if (direction === 'left') {
            newIndex = newIndex === 0 ? TOPICS.length - 1 : newIndex - 1;
          } else {
            newIndex = newIndex === TOPICS.length - 1 ? 0 : newIndex + 1;
          }
          
          if (!lockedTopics.includes(TOPICS[newIndex].id)) {
            return newIndex;
          }
          
          attempts++;
        }
        
        // If all topics are locked (shouldn't happen), stay at current
        return prev;
      }
      
      return newIndex;
    });
  }, [lockedTopics, triggerTap]);

  // Calculate circular offset for carousel positioning (like game-links)
  const getCircularOffset = useCallback((index: number, selectedIndex: number, total: number) => {
    let offset = index - selectedIndex;
    const half = Math.floor(total / 2);
    if (offset > half) offset -= total;
    if (offset < -half) offset += total;
    return offset;
  }, []);

  // Handle touch/swipe gestures
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    touchEndX.current = e.touches[0].clientX;
  }, []);

  const handleTouchEnd = useCallback(() => {
    const swipeThreshold = 50; // minimum distance for swipe
    const diff = touchStartX.current - touchEndX.current;

    if (Math.abs(diff) > swipeThreshold) {
      if (diff > 0) {
        // Swiped left, go to next (right)
        handleNav('right');
      } else {
        // Swiped right, go to previous (left)
        handleNav('left');
      }
    }

    // Reset
    touchStartX.current = 0;
    touchEndX.current = 0;
  }, [handleNav, triggerHaptic, triggerTap]);

  const handleStartLearning = useCallback(() => {
    // Check if topic is locked before navigation.
    if (!isTopicLocked) {
      triggerHaptic('tap');
      navigateToTopic(selectedTopic.id);
    } else {
      // Optional: Show feedback for locked topics
      console.log(`Topic "${selectedTopic.title}" is locked`);
    }
  }, [isTopicLocked, selectedTopic.id, selectedTopic.title, navigateToTopic, triggerHaptic]);

  // Keyboard Navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') handleNav('left');
      if (e.key === 'ArrowRight') handleNav('right');
      if (e.key === 'Enter') {
        // Prevent Enter key on locked topics.
        if (!isTopicLocked) {
          handleStartLearning();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleNav, selectedTopic, isTopicLocked, handleStartLearning]);

  useEffect(() => {
    const handlePrevTopic = () => handleNav('left');
    const handleNextTopic = () => handleNav('right');

    window.addEventListener('app:gesture:pronunciation-topic-prev', handlePrevTopic);
    window.addEventListener('app:gesture:pronunciation-topic-next', handleNextTopic);
    window.addEventListener('actionPrevPronunciationTopic', handlePrevTopic);
    window.addEventListener('actionNextPronunciationTopic', handleNextTopic);

    return () => {
      window.removeEventListener('app:gesture:pronunciation-topic-prev', handlePrevTopic);
      window.removeEventListener('app:gesture:pronunciation-topic-next', handleNextTopic);
      window.removeEventListener('actionPrevPronunciationTopic', handlePrevTopic);
      window.removeEventListener('actionNextPronunciationTopic', handleNextTopic);
    };
  }, [handleNav]);

  // Clean up browser state when entering the pronunciation menu
  useEffect(() => {
    document.body.style.removeProperty('zoom');
    document.body.style.removeProperty('transform');
    document.documentElement.style.removeProperty('zoom');
    document.documentElement.style.removeProperty('transform');
  }, []);

  return (
    <div className="pronunciation-layout pronunciation-theme">
      <Background topic={selectedTopic} />
      
      {/* Back Button */}
      <div className="fixed top-4 left-4 z-50">
        <BackButton to="/skill" />
      </div>

      {/* Sidebar */}
      <Sidebar 
        isOpen={sidebarOpen} 
        onClose={() => setSidebarOpen(false)}
        showMenuButton={true}
        onMenuButtonClick={() => setSidebarOpen(true)}
      />

      {/* Main Layout Grid */}
      <div className="relative min-h-full flex flex-col pt-4 md:pt-8 pb-6 md:pb-12">
        
        {/* Upper Content Area */}
        <div className="flex-shrink-0 flex flex-col px-3 sm:px-6 md:px-12 lg:px-24 justify-center w-full z-10 py-3 sm:py-4">
          
          <div className="h-6 sm:h-7 md:h-8 mb-2 sm:mb-3 md:mb-4 mt-1 md:mt-0" />

          <h1
            className="font-display text-2xl md:text-3xl font-bold uppercase tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-white via-white to-white drop-shadow-lg mb-2 sm:mb-3 md:mb-4 leading-tight animate-slide-in"
            data-tour="pronunciation-title"
          >
            {selectedTopic.title}
          </h1>

          <div className="flex flex-col md:flex-row gap-3 md:gap-4 w-full items-stretch mb-4 md:mb-6">
            <div
              className={`glass-panel flex-1 p-2.5 sm:p-4 md:p-5 rounded-xl border border-transparent border-l-4 ${detailTheme.detailBorderLeft} ${detailTheme.detailBorder} animate-fade-in-up`}
            >
               <p className="text-[0.75rem] sm:text-sm md:text-base text-white font-light leading-relaxed h-full flex items-center">
                 {selectedTopic.description}
               </p>
            </div>

            {/* Learning Instructions Area */}
            <div
              className={`flex-1 p-2.5 sm:p-4 ${detailTheme.hintBg} border ${detailTheme.hintBorder} rounded-lg`}
            >
                  <div className="flex items-start gap-2 sm:gap-3 h-full">
                      <Info className={`${detailTheme.hintIcon} flex-shrink-0 mt-0.5 sm:mt-1`} size={16} />
                      <div className="flex flex-col justify-center">
                          <h4 className={`font-display text-xs md:text-sm ${detailTheme.hintKicker} uppercase tracking-widest mb-1 font-medium`}>How to Start</h4>
                          <p className="text-[0.75rem] sm:text-sm md:text-base text-white/90 leading-relaxed">
                            {isTopicLocked 
                              ? `Modul ${selectedTopic.title} saat ini terkunci. Silakan selesaikan modul yang tersedia terlebih dahulu.`
                              : `Klik ikon CPU di bawah untuk membuka halaman latihan ${selectedTopic.title.toLowerCase()}`
                            }
                          </p>
                      </div>
                  </div>
              </div>
          </div>
        </div>

        {/* Navigation Arrows (Visible on mobile/tablet mainly) */}
        <button onClick={() => handleNav('left')} className="absolute left-2 top-1/2 -translate-y-1/2 z-20 p-2 md:p-4 hover:bg-white/10 rounded-full transition md:hidden text-white/50 hover:text-white">
            <ChevronLeft size={28} />
        </button>
        <button onClick={() => handleNav('right')} className="absolute right-2 top-1/2 -translate-y-1/2 z-20 p-2 md:p-4 hover:bg-white/10 rounded-full transition md:hidden text-white/50 hover:text-white">
            <ChevronRight size={28} />
        </button>

        {/* Bottom Carousel */}
        <div className="flex-shrink-0 relative z-20">
            <div className="w-full h-px bg-gradient-to-r from-transparent via-white/20 to-transparent mb-3 sm:mb-4 md:mb-8"></div>
            
            <div className="mx-auto w-full max-w-[1400px]">
              <div
                  ref={carouselRef}
                  onTouchStart={handleTouchStart}
                  onTouchMove={handleTouchMove}
                  onTouchEnd={handleTouchEnd}
                  className="relative flex items-center justify-center gap-2 sm:gap-3 md:gap-6 px-3 sm:px-8 md:px-12 lg:px-16 pb-3 sm:pb-6 md:pb-8 lg:pb-12 h-[200px] sm:h-[220px] md:h-[240px] touch-pan-y"
                  data-tour="pronunciation-carousel"
              >
                  {TOPICS.map((topic, index) => {
                      const offset = getCircularOffset(index, selectedIndex, TOPICS.length);
                      const depth = Math.abs(offset);
                      const isActive = index === selectedIndex;
                      
                      return (
                          <TopicCard 
                              key={topic.id}
                              topic={topic}
                              isActive={isActive}
                              onClick={() => {
                                  setSelectedIndex(index);
                              }}
                              style={{
                                  '--offset': String(offset),
                                  '--depth': String(depth),
                                  '--scale': isActive ? '1' : String(Math.max(0.75, 1 - depth * 0.15)),
                                  '--z': String(isActive ? 40 : 20 - depth),
                                  '--op': isActive ? '1' : String(Math.max(0.4, 1 - depth * 0.25)),
                              } as React.CSSProperties}
                          />
                      );
                  })}
              </div>
            </div>
            
        </div>

        {/* Start Learning Button (below selected topic grid) */}
        <div className="mt-3 sm:mt-4 md:mt-6 flex flex-col items-center justify-center gap-4">
            {(() => {
              const isWhiteTopic = selectedTopic.color.includes('white');
              return (
                <button
                  onClick={handleStartLearning}
                  disabled={isTopicLocked}
                  data-tour="pronunciation-execute-button"
                  className={`relative w-20 h-20 sm:w-24 sm:h-24 bg-gradient-to-r ${selectedTopic.color} ${isWhiteTopic ? 'text-slate-950 border border-slate-200 shadow-[0_0_30px_rgba(15,23,42,0.12)]' : 'text-white shadow-[0_0_35px_rgba(255,255,255,0.35)]'} rounded-xl font-semibold text-sm transition-all transform hover:scale-105 inline-flex items-center justify-center overflow-hidden ${
                    isTopicLocked 
                      ? 'opacity-50 cursor-not-allowed' 
                      : ''
                  } before:absolute before:inset-[-20px] before:content-['']`}
                >
                  <Cpu className={`w-10 h-10 sm:w-12 sm:h-12 ${isWhiteTopic ? 'text-slate-950/90' : 'text-white/90'}`} />
                </button>
              );
            })()}
            
            <div className="text-center text-[10px] text-white font-mono hidden sm:block opacity-60">
                USE <span className="text-white/80 bg-white/80 px-1 py-0.5 rounded mx-1">&lt;-</span> <span className="text-white/80 bg-white/80 px-1 py-0.5 rounded mx-1">-&gt;</span> TO NAVIGATE • <span className="text-white/80 bg-white/80 px-1 py-0.5 rounded mx-1">ENTER</span> TO ENGAGE
            </div>
        </div>
      </div>
      
      {/* Decorative overlaid elements - hidden on small screens to reduce clutter */}
      <div className="fixed bottom-12 right-12 w-32 h-32 border-r-2 border-b-2 border-cyan-500/30 rounded-br-3xl pointer-events-none hidden md:block"></div>

    </div>
  );
};

export default Page;
