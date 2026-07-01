'use client'

import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { useRouter, usePathname } from 'next/navigation';
import { NOTIFICATIONS_VIEW_ID } from '@/app/dashboard/dashboardView'
import Link from 'next/link';

interface BackButtonProps {
  to?: string;
  onClick?: () => void;
  className?: string;
}

const BackButton: React.FC<BackButtonProps> = ({ 
  to, 
  onClick, 
  className = '' 
}) => {
  const router = useRouter();
  const pathname = usePathname();

  const handleClick = () => {
    if (onClick) {
      onClick();
    } else if (to) {
      // 🔥 CRITICAL: Cleanup browser state before navigation
      if (to.includes('/skill/pronunciation')) {
        // Reset any zoom/scale changes from previous page
        document.body.style.removeProperty('zoom');
        document.body.style.removeProperty('transform');
        document.documentElement.style.removeProperty('zoom');
        document.documentElement.style.removeProperty('transform');
      }
      if (to === '/skill' && pathname.startsWith('/skill/')) {
        try {
          localStorage.removeItem('lastSkillPath');
        } catch {}
      }
      router.push(to);
    } else {
      // Default behavior: go back to previous page or dashboard
      if (pathname.startsWith('/skill/pronunciation')) {
        try {
          localStorage.removeItem('lastSkillPath');
        } catch {}
        router.push('/skill');
      } else if (pathname.includes('/skill/')) {
        router.push('/skill');
      } else if (pathname === '/skill') {
        router.push(`/dashboard?view=${encodeURIComponent(NOTIFICATIONS_VIEW_ID)}`);
      } else {
        router.back();
      }
    }
  };

  const content = (
    <>
      <div className="relative">
        <div className="absolute inset-0 bg-cyber-cyan/20 rounded-full blur-md group-hover:bg-cyber-cyan/40 transition-colors"></div>
        <div className="relative w-10 h-10 rounded-full border border-cyber-cyan/60 flex items-center justify-center bg-white/50 group-hover:border-cyber-cyan group-hover:shadow-[0_0_20px_rgba(190,41,236,0.6)] transition-all duration-300">
          <ArrowLeft className="w-5 h-5 text-cyber-cyan group-hover:text-white transition-colors" />
        </div>
      </div>
      <span className="font-mono text-sm uppercase tracking-wider">Back</span>
    </>
  );

  const buttonClasses = `flex items-center gap-3 text-cyber-cyan hover:text-cyber-cyan/80 transition-all duration-300 group relative ${className}`;

  return (
    <button 
      onClick={handleClick}
      className={buttonClasses}
    >
      {content}
    </button>
  );
};

export default BackButton;

