import React, { useMemo } from 'react';
import { MathParser } from '../utils/parser';
import { Variable } from 'lucide-react';
import { EngineMode } from '../utils/presets';

interface EquationEditorProps {
  mode: EngineMode;
  onModeChange: (mode: EngineMode) => void;
  equations: {
    x?: string;
    y?: string;
    tMax?: string;
    u?: string;
    v?: string;
    wave?: string;
    fractal?: string;
  };
  onEquationChange: (field: string, val: string) => void;
  presetName: string;
  presetInfo: string;
}

export const EquationEditor: React.FC<EquationEditorProps> = ({
  mode,
  onModeChange,
  equations,
  onEquationChange,
  presetName,
  presetInfo
}) => {
  // Compute LaTeX dynamically for rendering
  const latex = useMemo(() => {
    if (mode === "parametric") {
      const eqX = equations.x || "";
      const eqY = equations.y || "";
      return `\\begin{cases} x(t) = ${MathParser.toLaTeX(eqX)} \\\\ y(t) = ${MathParser.toLaTeX(eqY)} \\end{cases}`;
    } else if (mode === "flowfield") {
      const eqU = equations.u || "";
      const eqV = equations.v || "";
      return `\\vec{V} = \\begin{pmatrix} ${MathParser.toLaTeX(eqU)} \\\\ ${MathParser.toLaTeX(eqV)} \\end{pmatrix}`;
    } else if (mode === "waves") {
      const eqWave = equations.wave || "";
      return `y(x,z,t) = ${MathParser.toLaTeX(eqWave)}`;
    } else if (mode === "fractal") {
      const eqFractal = equations.fractal || "";
      return `z_{n+1} = ${MathParser.toLaTeX(eqFractal)}`;
    }
    return "";
  }, [mode, equations]);

  // Render HTML via KaTeX safely
  const renderedMathHtml = useMemo(() => {
    return MathParser.renderToString(latex);
  }, [latex]);

  // Validation errors
  const errors = useMemo(() => {
    const errs: Record<string, string | null> = {};
    if (mode === "parametric") {
      errs.x = MathParser.validate(equations.x || "");
      errs.y = MathParser.validate(equations.y || "");
      errs.tMax = MathParser.validate(equations.tMax || "");
    } else if (mode === "flowfield") {
      errs.u = MathParser.validate(equations.u || "");
      errs.v = MathParser.validate(equations.v || "");
    } else if (mode === "waves") {
      errs.wave = MathParser.validate(equations.wave || "");
    } else if (mode === "fractal") {
      errs.fractal = MathParser.validate(equations.fractal || "");
    }
    return errs;
  }, [mode, equations]);

  return (
    <section className="glass rounded-xl flex flex-col overflow-hidden transition-all duration-300 hover:border-white/[0.12] flex-1">
      <div className="px-4 py-3 border-b border-white/[0.07] bg-black/15 flex items-center gap-2">
        <Variable className="w-4 h-4 text-cyanAccent" />
        <h2 className="text-xs font-semibold uppercase tracking-wider text-white font-heading">Equation Editor</h2>
      </div>

      <div className="p-4 flex flex-col gap-4 overflow-y-auto flex-1">
        {/* Mode Selector */}
        <div className="flex flex-col gap-1.5">
          <label className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider font-heading">Visual Generator Mode</label>
          <select
            value={mode}
            onChange={(e) => onModeChange(e.target.value as EngineMode)}
            className="bg-black/30 border border-white/[0.07] rounded-md text-white px-3 py-2 text-sm outline-none transition-all focus:border-accent font-body"
          >
            <option value="parametric">Parametric / Polar Curve</option>
            <option value="flowfield">Vector Flow Field</option>
            <option value="waves">Function Wave Harmonics</option>
            <option value="fractal">Fractal / Complex System</option>
          </select>
        </div>

        {/* Dynamic Inputs depending on mode */}
        <div className="border-t border-white/[0.07] pt-4 flex flex-col gap-3">
          {mode === "parametric" && (
            <>
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider font-heading">Parametric Equations (in t)</label>
                <div className="flex items-center gap-2">
                  <span className="font-code text-xs text-gray-400 w-10">x(t) =</span>
                  <input
                    type="text"
                    value={equations.x || ''}
                    onChange={(e) => onEquationChange('x', e.target.value)}
                    className={`flex-1 bg-black/30 border rounded-md text-white px-3 py-2 text-xs font-body outline-none transition-all focus:border-accent ${
                      errors.x ? 'border-red-500/80 focus:border-red-500' : 'border-white/[0.07]'
                    }`}
                  />
                </div>
                {errors.x && <span className="text-[9px] text-red-400 font-code ml-12">{errors.x}</span>}
              </div>
              
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2">
                  <span className="font-code text-xs text-gray-400 w-10">y(t) =</span>
                  <input
                    type="text"
                    value={equations.y || ''}
                    onChange={(e) => onEquationChange('y', e.target.value)}
                    className={`flex-1 bg-black/30 border rounded-md text-white px-3 py-2 text-xs font-body outline-none transition-all focus:border-accent ${
                      errors.y ? 'border-red-500/80 focus:border-red-500' : 'border-white/[0.07]'
                    }`}
                  />
                </div>
                {errors.y && <span className="text-[9px] text-red-400 font-code ml-12">{errors.y}</span>}
              </div>

              <div className="flex flex-col gap-1.5 mt-1">
                <label className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider font-heading">Domain Upper Limit (tMax)</label>
                <input
                  type="text"
                  value={equations.tMax || ''}
                  onChange={(e) => onEquationChange('tMax', e.target.value)}
                  className={`w-full bg-black/30 border rounded-md text-white px-3 py-2 text-xs font-body outline-none transition-all focus:border-accent ${
                    errors.tMax ? 'border-red-500/80 focus:border-red-500' : 'border-white/[0.07]'
                  }`}
                />
                {errors.tMax && <span className="text-[9px] text-red-400 font-code">{errors.tMax}</span>}
              </div>
            </>
          )}

          {mode === "flowfield" && (
            <>
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider font-heading">Vector Forces (in x, y, t)</label>
                <div className="flex items-center gap-2">
                  <span className="font-code text-xs text-gray-400 w-6">u =</span>
                  <input
                    type="text"
                    value={equations.u || ''}
                    onChange={(e) => onEquationChange('u', e.target.value)}
                    className={`flex-1 bg-black/30 border rounded-md text-white px-3 py-2 text-xs font-body outline-none transition-all focus:border-accent ${
                      errors.u ? 'border-red-500/80 focus:border-red-500' : 'border-white/[0.07]'
                    }`}
                  />
                </div>
                {errors.u && <span className="text-[9px] text-red-400 font-code ml-8">{errors.u}</span>}
              </div>

              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2">
                  <span className="font-code text-xs text-gray-400 w-6">v =</span>
                  <input
                    type="text"
                    value={equations.v || ''}
                    onChange={(e) => onEquationChange('v', e.target.value)}
                    className={`flex-1 bg-black/30 border rounded-md text-white px-3 py-2 text-xs font-body outline-none transition-all focus:border-accent ${
                      errors.v ? 'border-red-500/80 focus:border-red-500' : 'border-white/[0.07]'
                    }`}
                  />
                </div>
                {errors.v && <span className="text-[9px] text-red-400 font-code ml-8">{errors.v}</span>}
              </div>
            </>
          )}

          {mode === "waves" && (
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider font-heading">Wave Height Function (in x, z, t)</label>
              <div className="flex items-center gap-2">
                <span className="font-code text-xs text-gray-400 w-16">y(x,z) =</span>
                <input
                  type="text"
                  value={equations.wave || ''}
                  onChange={(e) => onEquationChange('wave', e.target.value)}
                  className={`flex-1 bg-black/30 border rounded-md text-white px-3 py-2 text-xs font-body outline-none transition-all focus:border-accent ${
                    errors.wave ? 'border-red-500/80 focus:border-red-500' : 'border-white/[0.07]'
                  }`}
                />
              </div>
              {errors.wave && <span className="text-[9px] text-red-400 font-code ml-18">{errors.wave}</span>}
            </div>
          )}

          {mode === "fractal" && (
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider font-heading">Complex Mapping Function (z<sub>n+1</sub> = f(z))</label>
              <div className="flex items-center gap-2">
                <span className="font-code text-xs text-gray-400 w-12">f(z) =</span>
                <input
                  type="text"
                  value={equations.fractal || ''}
                  onChange={(e) => onEquationChange('fractal', e.target.value)}
                  className={`flex-1 bg-black/30 border rounded-md text-white px-3 py-2 text-xs font-body outline-none transition-all focus:border-accent ${
                    errors.fractal ? 'border-red-500/80 focus:border-red-500' : 'border-white/[0.07]'
                  }`}
                />
              </div>
              {errors.fractal && <span className="text-[9px] text-red-400 font-code ml-14">{errors.fractal}</span>}
            </div>
          )}
        </div>

        {/* Math Preview */}
        <div className="bg-black/40 border border-white/[0.07] rounded-md p-3 min-h-[60px] flex flex-col items-center justify-center relative math-preview-box">
          <span className="absolute top-1 left-2 text-[8px] uppercase tracking-wider text-gray-500 font-heading">LaTeX Preview</span>
          <div 
            className="text-base text-center overflow-x-auto w-full pt-1.5 text-white"
            dangerouslySetInnerHTML={{ __html: renderedMathHtml }}
          />
        </div>

        {/* Preset Info description */}
        <div className="bg-purple-500/[0.04] border-l-2 border-accent p-3 rounded-r-md">
          <h3 className="text-xs font-semibold text-white mb-0.5 font-heading">{presetName}</h3>
          <p className="text-[10px] text-gray-400 leading-normal font-body">{presetInfo}</p>
        </div>
      </div>
    </section>
  );
};
