import React from 'react';
import { PRESETS, Preset } from '../utils/presets';
import { Library, Wind, Waves, Binary, Compass } from 'lucide-react';

interface PresetGridProps {
  currentPresetId: string;
  onSelectPreset: (presetId: string) => void;
}

export const PresetGrid: React.FC<PresetGridProps> = ({
  currentPresetId,
  onSelectPreset
}) => {
  return (
    <section className="glass rounded-xl flex flex-col overflow-hidden transition-all duration-300 hover:border-white/[0.12] h-[45%]">
      <div className="px-4 py-3 border-b border-white/[0.07] bg-black/15 flex items-center gap-2">
        <Library className="w-4 h-4 text-cyanAccent" />
        <h2 className="text-xs font-semibold uppercase tracking-wider text-white font-heading">Preset Formulas</h2>
      </div>

      <div className="p-3 overflow-y-auto flex-1 scroll-smooth">
        <div className="flex flex-col gap-2.5">
          {PRESETS.map((preset: Preset) => {
            const isActive = preset.id === currentPresetId;
            
            // Determine icons
            let ModeIcon = Compass;
            if (preset.mode === "flowfield") ModeIcon = Wind;
            if (preset.mode === "waves") ModeIcon = Waves;
            if (preset.mode === "fractal") ModeIcon = Binary;

            return (
              <button
                key={preset.id}
                onClick={() => onSelectPreset(preset.id)}
                className={`w-full text-left bg-white/[0.02] border border-white/[0.07] rounded-lg p-3 cursor-pointer flex flex-col gap-1.5 transition-all duration-200 hover:bg-white/[0.07] hover:border-white/[0.18] hover:translate-y-[-1px] ${
                  isActive ? 'bg-purple-500/[0.12] border-accent shadow-[0_0_10px_rgba(168,85,247,0.2)]' : ''
                }`}
              >
                <div className="flex justify-between items-center w-full">
                  <span className={`font-semibold font-heading text-xs text-white ${isActive ? 'text-accent' : ''}`}>
                    {preset.name}
                  </span>
                  <span className={`text-[9px] px-2 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1 font-heading ${
                    isActive ? 'bg-accent text-white' : 'bg-white/10 text-gray-400'
                  }`}>
                    <ModeIcon className="w-2.5 h-2.5" />
                    {preset.mode}
                  </span>
                </div>
                <div className={`font-code text-[10px] overflow-hidden text-ellipsis whitespace-nowrap w-full ${
                  isActive ? 'text-gray-200' : 'text-cyanAccent'
                }`}>
                  {preset.latex.replace(/\\\\/g, "\\")}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
