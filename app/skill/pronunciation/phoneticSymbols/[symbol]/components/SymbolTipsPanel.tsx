import React from 'react';
import { Lightbulb, ChevronDown } from 'lucide-react';

interface SymbolTipsPanelProps {
  isTipsOpen: boolean;
  setIsTipsOpen: React.Dispatch<React.SetStateAction<boolean>>;
  tips: string[];
}

export const SymbolTipsPanel: React.FC<SymbolTipsPanelProps> = ({
  isTipsOpen,
  setIsTipsOpen,
  tips,
}) => {
  return (
    <div className="w-full max-w-4xl mx-auto mt-6">
      <div
        className="symbol-detail-collapsible-panel bg-white/85 border border-white/60 hover:border-purple-500 transition-colors rounded-lg overflow-hidden shadow-[0_0_24px_rgba(168,85,247,0.15)] hover:shadow-[0_0_24px_rgba(168,85,247,0.25)]"
        style={{ '--panel-glow-rgb': '168, 85, 247' } as React.CSSProperties}
      >
        <button
          type="button"
          onClick={() => setIsTipsOpen((prev) => !prev)}
          data-tour="symbol-pronunciation-tips-section-toggle"
          className="w-full bg-white/5 px-4 py-2 border-b border-white/40 hover:border-purple-500 flex items-center justify-between gap-2 text-left hover:bg-white/10 transition-colors"
          aria-expanded={isTipsOpen}
        >
          <div className="flex items-center gap-2">
            <Lightbulb className="text-white" size={16} />
            <span className="ml-2 font-display text-[10px] md:text-xs text-white tracking-wider">PRONUNCIATION_TIPS</span>
          </div>
          <span className="symbol-detail-chevron-toggle text-white">
            <ChevronDown
              size={14}
              className={`symbol-detail-chevron-icon ${isTipsOpen ? 'is-open' : ''}`}
            />
          </span>
        </button>
        {isTipsOpen && (
          <div className="p-3 md:p-5 text-[11px] md:text-sm text-white leading-relaxed">
            {tips.length > 0 ? (
              <div className="space-y-2">
                {tips.map((tip, index) => (
                  <div key={index} className="flex gap-2 mb-2">
                    <span className="text-green-400 block">{index + 1}.</span>
                    <span>{tip}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-white">No pronunciation tips available.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
