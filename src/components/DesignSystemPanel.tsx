import React from 'react';
import { PALETTES, Palette } from '../utils/presets';
import { Palette as PaletteIcon, Sliders, Download, Image, Code } from 'lucide-react';
import { RenderParams } from '../renderer/types';

interface DesignSystemPanelProps {
  selectedPaletteId: string;
  onPaletteSelect: (paletteId: string) => void;
  renderStyle: string;
  onRenderStyleChange: (style: string) => void;
  params: RenderParams;
  onParamChange: (paramKey: keyof RenderParams, val: string) => void;
  zoom: number;
  onZoomChange: (z: number) => void;
  onExportPNG: () => void;
  onExportSVG: () => void;
  mode: string;
}

export const DesignSystemPanel: React.FC<DesignSystemPanelProps> = ({
  selectedPaletteId,
  onPaletteSelect,
  renderStyle,
  onRenderStyleChange,
  params,
  onParamChange,
  zoom,
  onZoomChange,
  onExportPNG,
  onExportSVG,
  mode
}) => {
  return (
    <aside className="w-[320px] bg-[#0d0f1c]/70 backdrop-blur-md border-l border-white/[0.07] flex flex-col gap-4 p-4 overflow-y-auto z-5 h-full shrink-0">
      {/* Design System Card */}
      <section className="glass rounded-xl flex flex-col overflow-hidden transition-all duration-300 hover:border-white/[0.12]">
        <div className="px-4 py-3 border-b border-white/[0.07] bg-black/15 flex items-center gap-2">
          <PaletteIcon className="w-4 h-4 text-cyanAccent" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-white font-heading">Design System</h2>
        </div>

        <div className="p-4 flex flex-col gap-4">
          {/* Color Palettes Grid */}
          <div className="flex flex-col gap-2">
            <label className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider font-heading">Color Palette</label>
            <div className="grid grid-cols-3 gap-2">
              {PALETTES.map((pal: Palette) => {
                const isActive = pal.id === selectedPaletteId;
                return (
                  <button
                    key={pal.id}
                    onClick={() => onPaletteSelect(pal.id)}
                    className={`flex flex-col gap-1.5 p-2 rounded-md bg-white/[0.02] border transition-all hover:bg-white/[0.08] hover:border-white/[0.2] cursor-pointer text-left ${
                      isActive ? 'border-accent bg-purple-500/[0.08]' : 'border-white/[0.07]'
                    }`}
                  >
                    <div className="flex h-3 rounded-[3px] overflow-hidden">
                      {pal.colors.map((color, i) => (
                        <div
                          key={i}
                          className="flex-1 h-full"
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </div>
                    <span className={`text-[9px] text-center uppercase tracking-wider truncate block w-full ${
                      isActive ? 'text-white font-semibold' : 'text-gray-400'
                    }`}>
                      {pal.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Render Styles Select */}
          <div className="flex flex-col gap-1.5 mt-1">
            <label className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider font-heading">Render Style</label>
            <select
              value={renderStyle}
              onChange={(e) => onRenderStyleChange(e.target.value)}
              className="w-full bg-black/30 border border-white/[0.07] rounded-md text-white px-3 py-2 text-sm outline-none transition-all focus:border-accent font-body"
            >
              {mode === 'parametric' && (
                <option value="vector-trace">Euler Vectors (Live Construction)</option>
              )}
              <option value="neon-glow">Neon Flow (Glowing Lines)</option>
              <option value="particles">Cosmic Dust (Moving Particles)</option>
              <option value="mesh">Geometric Grid (Connected Vertices)</option>
              <option value="solid-fill">Ethereal Ribbons (Filled Curves)</option>
            </select>
          </div>
        </div>
      </section>

      {/* Sliders Tuning panel */}
      <section className="glass rounded-xl flex flex-col overflow-hidden transition-all duration-300 hover:border-white/[0.12] flex-1">
        <div className="px-4 py-3 border-b border-white/[0.07] bg-black/15 flex items-center gap-2">
          <Sliders className="w-4 h-4 text-cyanAccent" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-white font-heading">Fine Tuning</h2>
        </div>

        <div className="p-4 flex flex-col gap-4 overflow-y-auto flex-1">
          {/* Complexity Slider */}
          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between text-[11px] font-heading">
              <span className="font-medium text-gray-300">Complexity / Count</span>
              <span className="font-code text-cyanAccent">{parseInt(params.density).toLocaleString()}</span>
            </div>
            <input
              type="range"
              min={mode === 'fractal' ? '20' : mode === 'waves' ? '500' : '100'}
              max={mode === 'fractal' ? '200' : mode === 'waves' ? '3000' : '10000'}
              step={mode === 'fractal' ? '5' : mode === 'waves' ? '100' : '100'}
              value={params.density}
              onChange={(e) => onParamChange('density', e.target.value)}
              className="w-full"
            />
          </div>

          {/* Speed Slider */}
          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between text-[11px] font-heading">
              <span className="font-medium text-gray-300">Flow / Motion Speed</span>
              <span className="font-code text-cyanAccent">{parseFloat(params.speed).toFixed(1)}</span>
            </div>
            <input
              type="range"
              min="0"
              max="4"
              step="0.1"
              value={params.speed}
              onChange={(e) => onParamChange('speed', e.target.value)}
              className="w-full"
            />
          </div>

          {/* Line Weight Slider */}
          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between text-[11px] font-heading">
              <span className="font-medium text-gray-300">Stroke Thickness</span>
              <span className="font-code text-cyanAccent">{parseFloat(params.weight).toFixed(1)}px</span>
            </div>
            <input
              type="range"
              min="0.5"
              max="8"
              step="0.1"
              value={params.weight}
              onChange={(e) => onParamChange('weight', e.target.value)}
              className="w-full"
            />
          </div>

          {/* Motion Blur / Trails Slider */}
          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between text-[11px] font-heading">
              <span className="font-medium text-gray-300">Motion Blur / Trails</span>
              <span className="font-code text-cyanAccent">{params.trails}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              step="5"
              value={params.trails}
              onChange={(e) => onParamChange('trails', e.target.value)}
              className="w-full"
            />
          </div>

          {/* Equation Zoom Slider */}
          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between text-[11px] font-heading">
              <span className="font-medium text-gray-300">Equation Zoom Scale</span>
              <span className="font-code text-cyanAccent">{zoom.toFixed(2)}x</span>
            </div>
            <input
              type="range"
              min="0.1"
              max="10"
              step="0.05"
              value={zoom}
              onChange={(e) => onZoomChange(parseFloat(e.target.value))}
              className="w-full"
            />
          </div>
        </div>
      </section>

      {/* Export Section */}
      <section className="glass rounded-xl flex flex-col overflow-hidden transition-all duration-300 hover:border-white/[0.12] shrink-0">
        <div className="px-4 py-3 border-b border-white/[0.07] bg-black/15 flex items-center gap-2">
          <Download className="w-4 h-4 text-cyanAccent" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-white font-heading">Export Center</h2>
        </div>

        <div className="p-3 flex flex-col gap-2 select-none">
          <button
            onClick={onExportPNG}
            className="flex items-center justify-center gap-2 w-full py-2.5 rounded-md font-heading text-xs font-bold text-white bg-gradient-to-r from-accent to-cyanAccent hover:opacity-90 shadow-md hover:shadow-[0_0_20px_rgba(168,85,247,0.4)] cursor-pointer hover:translate-y-[-1px] transition-all"
          >
            <Image className="w-4.5 h-4.5" /> Export Premium PNG
          </button>
          
          <button
            onClick={onExportSVG}
            className="flex items-center justify-center gap-2 w-full py-2 text-xs font-bold font-heading rounded-md border border-white/[0.07] bg-white/[0.04] text-white hover:bg-white/[0.09] hover:border-white/[0.18] cursor-pointer transition-all"
          >
            <Code className="w-4.5 h-4.5 text-cyanAccent" /> Export Vector SVG
          </button>
          
          <p className="text-[9px] text-gray-500 text-center leading-normal mt-1">
            PNG captures the entire high-res design frame. Vector SVG downloads paths for print (Parametric Curve only).
          </p>
        </div>
      </section>
    </aside>
  );
};
