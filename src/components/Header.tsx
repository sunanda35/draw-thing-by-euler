import React from 'react';
import { Sparkles, Frame } from 'lucide-react';

interface HeaderProps {
  onRandomize: () => void;
  posterMode: boolean;
  onPosterModeToggle: (enabled: boolean) => void;
}

export const Header: React.FC<HeaderProps> = ({
  onRandomize,
  posterMode,
  onPosterModeToggle
}) => {
  return (
    <header className="flex items-center justify-between px-6 h-[70px] border-b border-white/[0.07] bg-[#0a0b14]/85 backdrop-blur-md z-10">
      <div className="flex items-center gap-3">
        <div className="text-3xl font-light font-heading bg-gradient-to-r from-accent to-cyanAccent bg-clip-text text-transparent">
          ∮
        </div>
        <div className="font-heading">
          <h1 className="text-xl font-bold tracking-tight text-white leading-none">AethelMath</h1>
          <span className="text-[10px] text-gray-400 uppercase tracking-[2px]">Math-to-Design Studio</span>
        </div>
      </div>

      <div className="flex items-center gap-5">
        <button
          onClick={onRandomize}
          className="flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold rounded-md border border-white/[0.07] bg-white/[0.04] text-white hover:bg-white/[0.09] hover:border-white/[0.18] transition-all font-heading"
          title="Randomize Parameters"
        >
          <Sparkles className="w-3.5 h-3.5 text-cyanAccent" /> Randomize
        </button>

        <div className="flex items-center gap-3">
          <label htmlFor="toggle-poster" className="text-xs text-gray-400 flex items-center gap-1.5 cursor-pointer font-heading">
            <Frame className="w-3.5 h-3.5" /> Poster Frame
          </label>
          <div className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              id="toggle-poster"
              checked={posterMode}
              onChange={(e) => onPosterModeToggle(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-10 h-[22px] bg-white/10 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[3px] after:left-[3px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-accent"></div>
          </div>
        </div>
      </div>
    </header>
  );
};
