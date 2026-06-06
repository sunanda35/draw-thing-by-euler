import { EngineMode, Palette } from '../utils/presets';

export interface RenderParams {
  density: string;
  speed: string;
  weight: string;
  trails: string;
  renderStyle: string;
}

export interface RenderConfigs {
  mode: EngineMode;
  equations: {
    x?: string;
    y?: string;
    tMax?: string;
    u?: string;
    v?: string;
    wave?: string;
    fractal?: string;
  };
  params: RenderParams;
  palette: Palette;
}

export interface Particle {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  life: number;
  hueRatio: number;
}

export interface ComplexPoint {
  re: number;
  im: number;
}

export interface EpicycleVector extends ComplexPoint {
  freq: number;
  amp: number;
  phase: number;
}

export interface ParametricOrbit {
  vectors: EpicycleVector[];
  sourcePoints: ComplexPoint[];
  signature: string;
}
