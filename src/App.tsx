import React, { useState, useRef, useMemo } from 'react';
import { Header } from './components/Header';
import { PresetGrid } from './components/PresetGrid';
import { EquationEditor } from './components/EquationEditor';
import { CanvasViewport } from './components/CanvasViewport';
import { DesignSystemPanel } from './components/DesignSystemPanel';
import { PRESETS, PALETTES, EngineMode } from './utils/presets';
import { MathRenderer } from './renderer';
import { RenderParams, RenderConfigs } from './renderer/types';
import { MathParser } from './utils/parser';

export const App: React.FC = () => {
  // Main coordinator reference
  const rendererRef = useRef<MathRenderer | null>(null);

  // Layout states
  const [activePresetId, setActivePresetId] = useState("eulers-identity");
  const [mode, setMode] = useState<EngineMode>("parametric");
  const [selectedPaletteId, setSelectedPaletteId] = useState("quantum-neon");
  const [renderStyle, setRenderStyle] = useState("vector-trace");
  const [posterMode, setPosterMode] = useState(true);
  const [isPlaying, setIsPlaying] = useState(true);
  const [zoom, setZoom] = useState(1.0);

  // Preset labels info
  const [presetName, setPresetName] = useState("Euler's Identity Spiral");
  const [presetInfo, setPresetInfo] = useState(
    "Euler's formula described as a complex orbital spiral. Adding harmonic phases (cos(8θ) and sin(10θ)) creates a gorgeous crown-like geometric orbit representing wave interference in the complex plane."
  );

  // Custom equation text inputs
  const [equations, setEquations] = useState<Record<string, string>>({
    x: "cos(t) * (1 + 0.15 * cos(8 * t))",
    y: "sin(t) * (1 + 0.15 * sin(8 * t))",
    tMax: "12 * pi",
    u: "sin(-1.4 * y) + 1.6 * cos(-1.4 * x)",
    v: "sin(1.6 * x) + 0.7 * cos(1.6 * y)",
    wave: "sin(x * 0.04 - t * 0.05) * 45 + sin(x * 0.08 + t * 0.03) * 20 + cos(x * 0.01 - t * 0.01) * 80",
    fractal: "z^2 + (-0.8 + 0.156 * i)"
  });

  // Slider parameters
  const [params, setParams] = useState<RenderParams>({
    density: "3000",
    speed: "0.8",
    weight: "1.2",
    trails: "15",
      renderStyle: "vector-trace"
  });

  // Load Preset config parameters
  const loadPreset = (presetId: string) => {
    const preset = PRESETS.find(p => p.id === presetId);
    if (!preset) return;

    setActivePresetId(presetId);
    setMode(preset.mode);
    setSelectedPaletteId(preset.defaultParams.palette);
    setRenderStyle(preset.defaultParams.renderStyle);
    setPresetName(preset.name);
    setPresetInfo(preset.info);
    setZoom(parseFloat(preset.defaultParams.scale) || 1.0);

    // Sync formulas
    setEquations(prev => ({
      ...prev,
      x: preset.defaultParams.eqX || prev.x,
      y: preset.defaultParams.eqY || prev.y,
      tMax: preset.defaultParams.tMax || prev.tMax,
      u: preset.defaultParams.eqU || prev.u,
      v: preset.defaultParams.eqV || prev.v,
      wave: preset.defaultParams.eqWave || prev.wave,
      fractal: preset.defaultParams.eqFractal || prev.fractal
    }));

    // Sync sliders
    setParams({
      density: preset.defaultParams.density,
      speed: preset.defaultParams.speed,
      weight: preset.defaultParams.weight,
      trails: preset.defaultParams.trails,
      renderStyle: preset.defaultParams.renderStyle
    });

    if (rendererRef.current) {
      rendererRef.current.resetViewport();
    }
  };

  // Compile full configs for the canvas renderer
  const renderConfigs = useMemo<RenderConfigs>(() => {
    const activePalette = PALETTES.find(p => p.id === selectedPaletteId) || PALETTES[0];
    
    // Pick the correct equations for current mode
    const activeEqs: Record<string, string> = {};
    if (mode === "parametric") {
      activeEqs.x = equations.x;
      activeEqs.y = equations.y;
      activeEqs.tMax = equations.tMax;
    } else if (mode === "flowfield") {
      activeEqs.u = equations.u;
      activeEqs.v = equations.v;
    } else if (mode === "waves") {
      activeEqs.wave = equations.wave;
    } else if (mode === "fractal") {
      activeEqs.fractal = equations.fractal;
    }

    return {
      mode,
      equations: activeEqs,
      params: {
        ...params,
        renderStyle
      },
      palette: activePalette
    };
  }, [mode, equations, params, renderStyle, selectedPaletteId]);

  // Sync mode slider limit ranges on mode switch
  const handleModeChange = (newMode: EngineMode) => {
    setMode(newMode);
    setRenderStyle(newMode === "parametric" ? "vector-trace" : "particles");
    setPresetName("Custom Art Design");
    setPresetInfo("You have custom edited equation parameters. Adjust styling sliders in the right panel to style your design.");
    
    // Set matching slider ranges
    let densityVal = newMode === "parametric" ? "1200" : "1200";
    if (newMode === "fractal") densityVal = "80";
    if (newMode === "waves") densityVal = "1500";

    setParams(prev => ({
      ...prev,
      density: densityVal,
      renderStyle: newMode === "parametric" ? "vector-trace" : "particles"
    }));
  };

  const handleEquationChange = (field: string, val: string) => {
    setEquations(prev => ({ ...prev, [field]: val }));
    setPresetName("Custom Art Design");
    setPresetInfo("You have custom edited equation parameters. Adjust styling sliders in the right panel to style your design.");
  };

  const handleParamChange = (paramKey: keyof RenderParams, val: string) => {
    setParams(prev => ({ ...prev, [paramKey]: val }));
  };

  // Randomize styling panel parameters
  const handleRandomize = () => {
    const randPalette = PALETTES[Math.floor(Math.random() * PALETTES.length)];
    setSelectedPaletteId(randPalette.id);

    const styles = mode === "parametric"
      ? ["vector-trace", "neon-glow", "particles", "mesh", "solid-fill"]
      : ["neon-glow", "particles", "mesh", "solid-fill"];
    const randStyle = styles[Math.floor(Math.random() * styles.length)];
    setRenderStyle(randStyle);

    const density = Math.floor(Math.random() * 4000) + 1000;
    const speed = (Math.random() * 2.0 + 0.2).toFixed(1);
    const weight = (Math.random() * 2.5 + 0.6).toFixed(1);
    const trails = Math.floor(Math.random() * 60) + 5;
    const scale = (Math.random() * 1.8 + 0.5).toFixed(2);

    setParams({
      density: mode === 'fractal' ? String(Math.floor(Math.random() * 100) + 30) : String(density),
      speed,
      weight,
      trails: String(trails),
      renderStyle: randStyle
    });

    setZoom(parseFloat(scale));
  };

  // Compose dynamic details label string for the poster footer
  const posterDetails = useMemo(() => {
    if (mode === "parametric") {
      return `Domain: t ∈ [0, ${equations.tMax}] | Points: ${parseInt(params.density).toLocaleString()}`;
    } else if (mode === "flowfield") {
      return `Vector System | Particles: ${parseInt(params.density).toLocaleString()} | Speed: ${params.speed}`;
    } else if (mode === "waves") {
      return `Fourier Waves | Projections: ${parseInt(params.density).toLocaleString()} layers`;
    } else if (mode === "fractal") {
      return `Complex Escape Map | Max Iterations: ${params.density}`;
    }
    return "";
  }, [mode, equations.tMax, params.density, params.speed]);

  // Compose dynamic catalog serial number string
  const posterSerial = useMemo(() => {
    const activePalette = PALETTES.find(p => p.id === selectedPaletteId) || PALETTES[0];
    const seedValue = Math.abs(parseInt(params.density) * parseFloat(params.weight)).toString(16).slice(0, 4).toUpperCase();
    return `#M-${mode.slice(0, 2).toUpperCase()}-${seedValue}-${activePalette.name.slice(0, 3).toUpperCase()}`;
  }, [mode, selectedPaletteId, params.density, params.weight]);

  // LaTeX representation for KaTeX typesetting in viewport
  const latexStr = useMemo(() => {
    if (mode === "parametric") {
      return `\\begin{cases} x(t) = ${MathParser.toLaTeX(equations.x || "")} \\\\ y(t) = ${MathParser.toLaTeX(equations.y || "")} \\end{cases}`;
    } else if (mode === "flowfield") {
      return `\\vec{V} = \\begin{pmatrix} ${MathParser.toLaTeX(equations.u || "")} \\\\ ${MathParser.toLaTeX(equations.v || "")} \\end{pmatrix}`;
    } else if (mode === "waves") {
      return `y(x,z,t) = ${MathParser.toLaTeX(equations.wave || "")}`;
    } else if (mode === "fractal") {
      return `z_{n+1} = ${MathParser.toLaTeX(equations.fractal || "")}`;
    }
    return "";
  }, [mode, equations]);

  const handleExportPNG = () => {
    if (rendererRef.current) {
      rendererRef.current.exportPNG(posterMode, presetName, posterDetails, posterSerial);
    }
  };

  const handleExportSVG = () => {
    if (rendererRef.current) {
      rendererRef.current.exportSVG();
    }
  };

  return (
    <div className="flex flex-col h-screen w-screen relative overflow-hidden select-none bg-base">
      <Header
        onRandomize={handleRandomize}
        posterMode={posterMode}
        onPosterModeToggle={setPosterMode}
      />

      <main className="flex flex-1 overflow-hidden relative flex-col lg:flex-row">
        {/* Left Sidebar: Formulas & Presets */}
        <aside className="w-full lg:w-[330px] bg-[#0d0f1c]/70 backdrop-blur-md border-r border-white/[0.07] flex flex-col gap-4 p-4 overflow-y-auto z-5 h-full shrink-0">
          <PresetGrid
            currentPresetId={activePresetId}
            onSelectPreset={loadPreset}
          />
          <EquationEditor
            mode={mode}
            onModeChange={handleModeChange}
            equations={equations}
            onEquationChange={handleEquationChange}
            presetName={presetName}
            presetInfo={presetInfo}
          />
        </aside>

        {/* Center: Canvas Viewport */}
        <CanvasViewport
          configs={renderConfigs}
          posterMode={posterMode}
          posterTitle={presetName}
          posterDetails={posterDetails}
          posterSerial={posterSerial}
          isPlaying={isPlaying}
          onStatusChange={setIsPlaying}
          zoom={zoom}
          onZoomChange={setZoom}
          latex={latexStr}
          rendererRef={rendererRef}
        />

        {/* Right Sidebar: Aesthetics Customizer */}
        <DesignSystemPanel
          selectedPaletteId={selectedPaletteId}
          onPaletteSelect={setSelectedPaletteId}
          renderStyle={renderStyle}
          onRenderStyleChange={setRenderStyle}
          params={params}
          onParamChange={handleParamChange}
          zoom={zoom}
          onZoomChange={setZoom}
          onExportPNG={handleExportPNG}
          onExportSVG={handleExportSVG}
          mode={mode}
        />
      </main>
    </div>
  );
};
export default App;
