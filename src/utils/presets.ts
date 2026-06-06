// Presets data and types for AethelMath Studio

export interface PresetParams {
  eqX?: string;
  eqY?: string;
  tMin?: string;
  tMax?: string;
  tStep?: string;
  eqU?: string;
  eqV?: string;
  eqWave?: string;
  eqFractal?: string;
  scale: string;
  palette: string;
  renderStyle: string;
  density: string;
  speed: string;
  weight: string;
  trails: string;
}

export type EngineMode = 'parametric' | 'flowfield' | 'waves' | 'fractal';

export interface Preset {
  id: string;
  name: string;
  latex: string;
  mode: EngineMode;
  info: string;
  defaultParams: PresetParams;
}

export interface Palette {
  id: string;
  name: string;
  colors: string[];
}

export const PRESETS: Preset[] = [
  {
    id: "eulers-identity",
    name: "Euler's Identity Spiral",
    latex: "e^{i\\theta} = \\cos(\\theta) + i\\sin(\\theta)",
    mode: "parametric",
    info: "Euler's formula described as a complex orbital spiral. Adding harmonic phases (cos(8θ) and sin(10θ)) creates a gorgeous crown-like geometric orbit representing wave interference in the complex plane.",
    defaultParams: {
      eqX: "cos(t) * (1 + 0.15 * cos(8 * t))",
      eqY: "sin(t) * (1 + 0.15 * sin(8 * t))",
      tMin: "0",
      tMax: "12 * pi",
      tStep: "0.01",
      scale: "1.8",
      palette: "quantum-neon",
      renderStyle: "vector-trace",
      density: "1200",
      speed: "0.8",
      weight: "1.2",
      trails: "15"
    }
  },
  {
    id: "butterfly-curve",
    name: "Butterfly Curve",
    latex: "r = e^{\\sin(\\theta)} - 2\\cos(4\\theta) + \\sin^5\\left(\\frac{2\\theta-\\pi}{24}\\right)",
    mode: "parametric",
    info: "Discovered by Temple H. Fay, this polar curve generates a beautiful butterfly wing pattern using exponential, trigonometric, and power functions nested together.",
    defaultParams: {
      eqX: "(exp(sin(t)) - 2 * cos(4 * t) + sin((2*t - pi) / 24)^5) * cos(t)",
      eqY: "(exp(sin(t)) - 2 * cos(4 * t) + sin((2*t - pi) / 24)^5) * sin(t)",
      tMin: "0",
      tMax: "12 * pi",
      tStep: "0.005",
      scale: "0.85",
      palette: "sunset-glow",
      renderStyle: "solid-fill",
      density: "4500",
      speed: "1.0",
      weight: "0.8",
      trails: "0"
    }
  },
  {
    id: "golden-spiral",
    name: "Fibonacci / Golden Spiral",
    latex: "r(\\theta) = a \\cdot e^{b\\theta} \\quad (b \\approx 0.306)",
    mode: "parametric",
    info: "A logarithmic spiral whose growth factor is related to the golden ratio φ. It appears everywhere in nature, from seashells and hurricanes to spiral galaxies.",
    defaultParams: {
      eqX: "0.05 * exp(0.12 * t) * cos(t)",
      eqY: "0.05 * exp(0.12 * t) * sin(t)",
      tMin: "0",
      tMax: "24 * pi",
      tStep: "0.01",
      scale: "0.9",
      palette: "obsidian-gold",
      renderStyle: "mesh",
      density: "4000",
      speed: "0.5",
      weight: "1.0",
      trails: "10"
    }
  },
  {
    id: "maurer-rose",
    name: "Maurer Rose",
    latex: "r = \\sin(n \\theta) \\quad (n = 6, d = 71)",
    mode: "parametric",
    info: "A Maurer rose consists of a set of 360 lines connecting 360 points on a rose curve. The geometric interference patterns form a stunning crystalline mandala structure.",
    defaultParams: {
      eqX: "sin(6 * t * 71 * pi / 180) * cos(t * 71 * pi / 180)",
      eqY: "sin(6 * t * 71 * pi / 180) * sin(t * 71 * pi / 180)",
      tMin: "0",
      tMax: "360",
      tStep: "1",
      scale: "2.2",
      palette: "emerald-forest",
      renderStyle: "mesh",
      density: "360",
      speed: "0.2",
      weight: "0.6",
      trails: "20"
    }
  },
  {
    id: "clifford-flow",
    name: "Clifford Flow Field",
    latex: "\\vec{V}(x,y) = \\begin{pmatrix} \\sin(a y) + c \\cos(a x) \\\\ \\sin(b x) + d \\cos(b y) \\end{pmatrix}",
    mode: "flowfield",
    info: "A vector field derived from the Clifford chaotic attractor. Particles trace paths along a continuous vector field, carving out high-dimensional fluid-like ribbons in space.",
    defaultParams: {
      eqU: "sin(-1.4 * y) + 1.6 * cos(-1.4 * x)",
      eqV: "sin(1.6 * x) + 0.7 * cos(1.6 * y)",
      scale: "1.0",
      palette: "quantum-neon",
      renderStyle: "particles",
      density: "5000",
      speed: "1.2",
      weight: "1.2",
      trails: "12"
    }
  },
  {
    id: "quantum-vortex",
    name: "Quantum Turbulence Field",
    latex: "\\nabla \\times \\vec{\\Psi} = \\vec{V}(x, y, t)",
    mode: "flowfield",
    info: "Simulates wave equations and quantum vortices. The vector fields rotate and warp space, producing vortex eddies where particles converge in beautiful spiral filaments.",
    defaultParams: {
      eqU: "sin(y * 2) - 0.05 * x * sin(t * 0.1)",
      eqV: "cos(x * 2) - 0.05 * y * cos(t * 0.1)",
      scale: "1.1",
      palette: "aurora",
      renderStyle: "particles",
      density: "6000",
      speed: "1.5",
      weight: "1.0",
      trails: "8"
    }
  },
  {
    id: "harmonic-waves",
    name: "Fourier Wave Harmonics",
    latex: "y(x,t) = \\sum_{n=1}^{N} A_n \\sin(k_n x - \\omega_n t)",
    mode: "waves",
    info: "Layered sinusoidal wave harmonics representing audio frequencies or surface water wave equations. Plotted in depth projection to build a glowing wireframe terrain landscape.",
    defaultParams: {
      eqWave: "sin(x * 0.04 - t * 0.05) * 45 + sin(x * 0.08 + t * 0.03) * 20 + cos(x * 0.01 - t * 0.01) * 80",
      scale: "1.0",
      palette: "ethereal-slate",
      renderStyle: "neon-glow",
      density: "1500",
      speed: "1.0",
      weight: "1.2",
      trails: "0"
    }
  },
  {
    id: "julia-fractal",
    name: "Julia Set (c = -0.8 + 0.156i)",
    latex: "z_{n+1} = z_n^2 + (-0.8 + 0.156i)",
    mode: "fractal",
    info: "A boundary in the complex plane mapped by iterating a quadratic polynomial. Points that remain bounded are colored by convergence speed, revealing an infinite self-similar spiral lattice.",
    defaultParams: {
      eqFractal: "z^2 + (-0.8 + 0.156 * i)",
      scale: "1.1",
      palette: "sunset-glow",
      renderStyle: "solid-fill",
      density: "150",
      speed: "0.2",
      weight: "1.0",
      trails: "0"
    }
  }
];

export const PALETTES: Palette[] = [
  {
    id: "quantum-neon",
    name: "Quantum Neon",
    colors: ["#a855f7", "#06b6d4", "#ec4899", "#3b82f6"]
  },
  {
    id: "sunset-glow",
    name: "Sunset Glow",
    colors: ["#f97316", "#ef4444", "#ec4899", "#eab308"]
  },
  {
    id: "obsidian-gold",
    name: "Obsidian Gold",
    colors: ["#fbbf24", "#d97706", "#fef08a", "#1e1b4b"]
  },
  {
    id: "emerald-forest",
    name: "Forest Emerald",
    colors: ["#10b981", "#059669", "#34d399", "#06b6d4"]
  },
  {
    id: "aurora",
    name: "Aurora Borealis",
    colors: ["#2dd4bf", "#4ade80", "#6366f1", "#a855f7"]
  },
  {
    id: "ethereal-slate",
    name: "Ethereal Slate",
    colors: ["#f3f4f6", "#9ca3af", "#4b5563", "#1f2937"]
  }
];
