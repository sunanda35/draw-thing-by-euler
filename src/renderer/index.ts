import { ParametricOrbit, RenderConfigs, Particle } from './types';
import { MathParser } from '../utils/parser';
import * as math from 'mathjs';
import { drawParametric } from './drawParametric';
import { drawFlowField } from './drawFlowField';
import { drawWaves } from './drawWaves';
import { drawFractal } from './drawFractal';
import { buildParametricOrbit } from './epicycle';
import { drawEpicycleConstruction } from './drawEpicycleConstruction';

export class MathRenderer {
  canvas: HTMLCanvasElement | null = null;
  ctx: CanvasRenderingContext2D | null = null;
  animationId: number | null = null;
  isPlaying = true;
  time = 0;
  zoom = 1.0;
  panX = 0;
  panY = 0;
  isDragging = false;
  dragStart = { x: 0, y: 0 };

  // Callbacks to sync state back to React
  onZoomChange?: (z: number) => void;
  onStatusChange?: (running: boolean) => void;

  configs: RenderConfigs | null = null;
  particles: Particle[] = [];
  private equationSignature = "";
  private particleTargetCount = 0;
  private cleanupInteractions: (() => void) | null = null;
  private lastFrameTime = 0;
  private parsedPaletteKey = "";
  private parsedPalette: { r: number; g: number; b: number }[] = [];
  private colorStringCache = new Map<string, string>();
  private parametricOrbit: ParametricOrbit | null = null;

  compiled = {
    x: null as math.EvalFunction | null,
    y: null as math.EvalFunction | null,
    u: null as math.EvalFunction | null,
    v: null as math.EvalFunction | null,
    wave: null as math.EvalFunction | null,
    fractal: null as math.EvalFunction | null
  };

  constructor(
    onZoomChange?: (z: number) => void,
    onStatusChange?: (running: boolean) => void
  ) {
    this.onZoomChange = onZoomChange;
    this.onStatusChange = onStatusChange;
  }

  // Bind Canvas Element and events
  init(canvasElement: HTMLCanvasElement) {
    this.canvas = canvasElement;
    this.ctx = canvasElement.getContext("2d");

    this.resize();
    this.setupInteraction();
  }

  // Sync canvas size with high DPI pixel density
  resize() {
    if (!this.canvas || !this.ctx) return;
    const parent = this.canvas.parentNode as HTMLElement;
    if (!parent) return;

    const rect = parent.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    this.canvas.width = rect.width * dpr;
    this.canvas.height = rect.height * dpr;

    this.canvas.style.width = rect.width + "px";
    this.canvas.style.height = rect.height + "px";

    this.ctx.restore();
    this.ctx.save();
    this.ctx.scale(dpr, dpr);

    if (!this.isPlaying) {
      this.draw();
    }
  }

  // Interactive mouse events
  private setupInteraction() {
    if (!this.canvas) return;

    this.canvas.addEventListener("mousedown", (e) => {
      this.isDragging = true;
      this.dragStart.x = e.clientX - this.panX;
      this.dragStart.y = e.clientY - this.panY;
    });

    const handleMouseMove = (e: MouseEvent) => {
      if (!this.isDragging) return;
      this.panX = e.clientX - this.dragStart.x;
      this.panY = e.clientY - this.dragStart.y;
      if (!this.isPlaying) this.draw();
    };

    const handleMouseUp = () => {
      this.isDragging = false;
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);

    this.canvas.addEventListener("wheel", (e) => {
      e.preventDefault();
      const zoomFactor = e.deltaY < 0 ? 1.05 : 0.95;
      this.setZoom(this.zoom * zoomFactor);
    }, { passive: false });

    this.cleanupInteractions = () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }

  cleanup() {
    this.pause();
    this.cleanupInteractions?.();
    this.cleanupInteractions = null;
  }

  resetViewport() {
    this.zoom = 1.0;
    this.panX = 0;
    this.panY = 0;
    this.time = 0;
    this.particles = [];
    if (this.onZoomChange) this.onZoomChange(this.zoom);
    if (this.configs && this.configs.mode === 'flowfield') {
      this.initParticles();
    }
    if (!this.isPlaying) this.draw();
  }

  setZoom(z: number) {
    this.zoom = Math.max(0.05, Math.min(20, z));
    if (this.onZoomChange) this.onZoomChange(this.zoom);
    if (!this.isPlaying) this.draw();
  }

  // Update render parameters
  setConfigs(configs: RenderConfigs) {
    const modeChanged = !this.configs || this.configs.mode !== configs.mode;
    const previousParticleTarget = this.particleTargetCount;
    this.configs = configs;

    const equationsChanged = this.compileEquationsIfNeeded();

    if (this.configs.mode === "flowfield") {
      this.particleTargetCount = this.getParticleTargetCount();
    } else {
      this.particleTargetCount = 0;
    }

    if (
      this.configs.mode === "flowfield" &&
      (modeChanged || equationsChanged || previousParticleTarget !== this.particleTargetCount || this.particles.length === 0)
    ) {
      this.initParticles();
    }

    if (!this.isPlaying) {
      this.draw();
    }
  }

  private compileEquationsIfNeeded() {
    if (!this.configs) return false;
    const { mode, equations } = this.configs;
    const signature = JSON.stringify({ mode, equations });
    if (signature === this.equationSignature) {
      return false;
    }

    this.equationSignature = signature;

    if (mode === "parametric") {
      this.compiled.x = MathParser.compile(equations.x || "");
      this.compiled.y = MathParser.compile(equations.y || "");
      this.parametricOrbit = buildParametricOrbit(this.configs, this.compiled, signature);
    } else if (mode === "flowfield") {
      this.parametricOrbit = null;
      this.compiled.u = MathParser.compile(equations.u || "");
      this.compiled.v = MathParser.compile(equations.v || "");
    } else if (mode === "waves") {
      this.parametricOrbit = null;
      this.compiled.wave = MathParser.compile(equations.wave || "");
    } else if (mode === "fractal") {
      this.parametricOrbit = null;
      this.compiled.fractal = MathParser.compile(equations.fractal || "");
    }

    return true;
  }

  private getParticleTargetCount() {
    if (!this.configs) return 0;
    const requested = parseInt(this.configs.params.density) || 2000;
    return Math.max(100, Math.min(1800, requested));
  }

  initParticles() {
    if (!this.configs) return;
    const count = this.getParticleTargetCount();
    this.particleTargetCount = count;
    this.particles = [];

    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: (Math.random() - 0.5) * 4,
        y: (Math.random() - 0.5) * 4,
        prevX: 0,
        prevY: 0,
        life: Math.random() * 200 + 50,
        hueRatio: Math.random()
      });
      this.particles[i].prevX = this.particles[i].x;
      this.particles[i].prevY = this.particles[i].y;
    }
  }

  // Color Interpolator along selected Palette
  getColor(ratio: number, alpha = 1.0): string {
    if (!this.configs || !this.configs.palette || !this.configs.palette.colors.length) {
      return `rgba(255, 255, 255, ${alpha})`;
    }

    const colors = this.configs.palette.colors;
    const paletteKey = colors.join("|");
    if (paletteKey !== this.parsedPaletteKey) {
      this.parsedPaletteKey = paletteKey;
      this.colorStringCache.clear();
      this.parsedPalette = colors.map((hex) => ({
        r: parseInt(hex.slice(1, 3), 16),
        g: parseInt(hex.slice(3, 5), 16),
        b: parseInt(hex.slice(5, 7), 16)
      }));
    }

    if (colors.length === 1) {
      const color = this.parsedPalette[0];
      return `rgba(${color.r}, ${color.g}, ${color.b}, ${alpha})`;
    }

    const boundedRatio = Math.max(0, Math.min(1, ratio));
    const ratioBucket = Math.round(boundedRatio * 256);
    const alphaBucket = Math.round(alpha * 100) / 100;
    const cacheKey = `${ratioBucket}:${alphaBucket}`;
    const cached = this.colorStringCache.get(cacheKey);
    if (cached) return cached;

    const scaledRatio = (ratioBucket / 256) * (colors.length - 1);
    const idx = Math.floor(scaledRatio);
    const nextIdx = Math.min(idx + 1, colors.length - 1);
    const t = scaledRatio - idx;

    const c1 = this.parsedPalette[idx];
    const c2 = this.parsedPalette[nextIdx];

    const r = Math.round(c1.r + (c2.r - c1.r) * t);
    const g = Math.round(c1.g + (c2.g - c1.g) * t);
    const b = Math.round(c1.b + (c2.b - c1.b) * t);

    const color = `rgba(${r}, ${g}, ${b}, ${alphaBucket})`;
    this.colorStringCache.set(cacheKey, color);
    return color;
  }

  // Play/Pause simulation loop
  start() {
    this.isPlaying = true;
    this.lastFrameTime = 0;
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
    if (this.onStatusChange) this.onStatusChange(true);
    this.tick();
  }

  pause() {
    this.isPlaying = false;
    if (this.onStatusChange) this.onStatusChange(false);
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
  }

  private tick(timestamp = performance.now()) {
    if (!this.isPlaying) return;

    const frameInterval = this.getFrameInterval();
    if (timestamp - this.lastFrameTime >= frameInterval) {
      this.lastFrameTime = timestamp;
      this.draw();

      const speedMultiplier = this.configs ? parseFloat(this.configs.params.speed) || 1.0 : 1.0;
      this.time += 0.02 * speedMultiplier;
    }

    this.animationId = requestAnimationFrame((nextTimestamp) => this.tick(nextTimestamp));
  }

  private getFrameInterval() {
    if (!this.configs) return 1000 / 30;
    if (this.configs.mode === "fractal") return 1000 / 12;
    if (this.configs.mode === "flowfield") return 1000 / 24;
    return 1000 / 30;
  }

  draw() {
    if (!this.canvas || !this.ctx || !this.configs) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = this.canvas.width / dpr;
    const h = this.canvas.height / dpr;

    if (this.configs.mode === "flowfield" && this.isPlaying) {
      const decay = parseInt(this.configs.params.trails) || 10;
      const alpha = 0.01 + (100 - decay) * 0.0035;
      this.ctx.fillStyle = `rgba(6, 7, 13, ${alpha})`;
      this.ctx.fillRect(0, 0, w, h);
    } else {
      this.ctx.fillStyle = "#06070d";
      this.ctx.fillRect(0, 0, w, h);
    }

    const centerX = w / 2 + this.panX;
    const centerY = h / 2 + this.panY;

    this.ctx.save();
    this.ctx.translate(centerX, centerY);

    // Call individual modular drawing files
    switch (this.configs.mode) {
      case "parametric":
        if (this.configs.params.renderStyle === "vector-trace") {
          drawEpicycleConstruction(this.ctx, w, h, this.configs, this.parametricOrbit, this.time, this.zoom, this.getColor.bind(this));
        } else {
          drawParametric(this.ctx, w, h, this.configs, this.compiled, this.time, this.zoom, this.getColor.bind(this));
        }
        break;
      case "flowfield":
        drawFlowField(this.ctx, w, h, this.configs, this.compiled, this.particles, this.initParticles.bind(this), this.time, this.zoom, this.getColor.bind(this));
        break;
      case "waves":
        drawWaves(this.ctx, w, h, this.configs, this.compiled, this.time, this.zoom, this.getColor.bind(this));
        break;
      case "fractal":
        drawFractal(this.ctx, w, h, this.configs, this.compiled, this.time, this.zoom, this.panX, this.panY, this.getColor.bind(this));
        break;
    }

    this.ctx.restore();
  }

  // Poster download png generator
  exportPNG(includePosterFrame: boolean, posterTitle: string, posterDetails: string, posterSerial: string) {
    if (!this.configs) return;

    const exportCanvas = document.createElement("canvas");
    const exportCtx = exportCanvas.getContext("2d");
    if (!exportCtx) return;

    const oldCanvas = this.canvas;
    const oldCtx = this.ctx;

    if (includePosterFrame) {
      const w = 1800;
      const h = 2250;
      exportCanvas.width = w;
      exportCanvas.height = h;

      exportCtx.fillStyle = "#ffffff";
      exportCtx.fillRect(0, 0, w, h);

      const borderW = 54;
      const cardX = borderW;
      const cardY = borderW;
      const cardW = w - borderW * 2;
      const cardH = h - borderW * 2 - 90;

      exportCtx.fillStyle = "#0d0f18";
      exportCtx.fillRect(cardX, cardY, cardW, cardH);

      const innerCanvasW = cardW - 32;
      const innerCanvasH = cardH - 32;
      const artX = cardX + 16;
      const artY = cardY + 16;

      this.canvas = exportCanvas;
      this.ctx = exportCtx;

      exportCtx.save();
      exportCtx.translate(artX + innerCanvasW / 2, artY + innerCanvasH / 2);

      exportCtx.fillStyle = "#06070d";
      exportCtx.fillRect(-innerCanvasW / 2, -innerCanvasH / 2, innerCanvasW, innerCanvasH);

      exportCtx.beginPath();
      exportCtx.rect(-innerCanvasW / 2, -innerCanvasH / 2, innerCanvasW, innerCanvasH);
      exportCtx.clip();

      const oldZoom = this.zoom;
      this.zoom = oldZoom * 1.5;

      switch (this.configs.mode) {
        case "parametric":
          drawParametric(exportCtx, innerCanvasW, innerCanvasH, this.configs, this.compiled, this.time, this.zoom, this.getColor.bind(this));
          break;
        case "flowfield":
          this.initParticles();
          for (let i = 0; i < 80; i++) {
            drawFlowField(exportCtx, innerCanvasW, innerCanvasH, this.configs, this.compiled, this.particles, this.initParticles.bind(this), this.time, this.zoom, this.getColor.bind(this));
          }
          break;
        case "waves":
          drawWaves(exportCtx, innerCanvasW, innerCanvasH, this.configs, this.compiled, this.time, this.zoom, this.getColor.bind(this));
          break;
        case "fractal":
          drawFractal(exportCtx, innerCanvasW, innerCanvasH, this.configs, this.compiled, this.time, this.zoom, 0, 0, this.getColor.bind(this));
          break;
      }

      this.zoom = oldZoom;
      exportCtx.restore();

      // Restoring canvas
      this.canvas = oldCanvas;
      this.ctx = oldCtx;

      // Labels printing
      exportCtx.fillStyle = "#000000";
      exportCtx.font = "bold 32px 'Space Grotesk'";
      exportCtx.fillText(posterTitle.toUpperCase(), cardX + 16, cardY + cardH + 48);

      exportCtx.fillStyle = "#6b7280";
      exportCtx.font = "20px 'Fira Code'";
      exportCtx.fillText(posterDetails, cardX + 16, cardY + cardH + 80);

      exportCtx.textAlign = "right";
      exportCtx.fillText(posterSerial, w - cardX - 16, cardY + cardH + 48);

      exportCtx.fillStyle = "#9ca3af";
      exportCtx.font = "italic 16px 'Space Grotesk'";
      exportCtx.fillText("AETHELMAN GENERATIVE STUDIO", w - cardX - 16, cardY + cardH + 80);

    } else {
      if (!oldCanvas) return;
      const exportScale = 3.0;
      const w = oldCanvas.width * exportScale;
      const h = oldCanvas.height * exportScale;

      exportCanvas.width = w;
      exportCanvas.height = h;

      this.canvas = exportCanvas;
      this.ctx = exportCtx;

      exportCtx.save();
      exportCtx.translate(w / 2, h / 2);
      exportCtx.fillStyle = "#06070d";
      exportCtx.fillRect(-w / 2, -h / 2, w, h);

      const oldZoom = this.zoom;
      this.zoom = oldZoom * exportScale;

      switch (this.configs.mode) {
        case "parametric":
          drawParametric(exportCtx, w, h, this.configs, this.compiled, this.time, this.zoom, this.getColor.bind(this));
          break;
        case "flowfield":
          this.initParticles();
          for (let i = 0; i < 100; i++) {
            drawFlowField(exportCtx, w, h, this.configs, this.compiled, this.particles, this.initParticles.bind(this), this.time, this.zoom, this.getColor.bind(this));
          }
          break;
        case "waves":
          drawWaves(exportCtx, w, h, this.configs, this.compiled, this.time, this.zoom, this.getColor.bind(this));
          break;
        case "fractal":
          drawFractal(exportCtx, w, h, this.configs, this.compiled, this.time, this.zoom, 0, 0, this.getColor.bind(this));
          break;
      }

      this.zoom = oldZoom;
      exportCtx.restore();

      this.canvas = oldCanvas;
      this.ctx = oldCtx;
    }

    const url = exportCanvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.download = `aethelmath-${this.configs.mode}-${Date.now()}.png`;
    a.href = url;
    a.click();
  }

  // Export mathematical path curves as SVG vectors
  exportSVG() {
    if (!this.configs || this.configs.mode !== "parametric") {
      alert("SVG Vector Export is only supported in Parametric / Polar Curve Mode since it represents clean geometric line paths.");
      return;
    }

    const density = parseInt(this.configs.params.density) || 2000;
    const tMin = 0;
    let tMax = 2 * Math.PI;

    try {
      tMax = math.evaluate(this.configs.equations.tMax || "2 * pi");
    } catch {
      tMax = 2 * Math.PI;
    }

    const step = tMax / density;

    const svgW = 1000;
    const svgH = 1000;
    const scale = 400 * this.zoom;

    let pathData = "";

    for (let i = 0; i <= density; i++) {
      const t = tMin + i * step;
      const phase = this.time * 0.15;
      const scope = { t: t + phase, T: t + phase, pi: Math.PI };

      const rawX = MathParser.evaluateNumeric(this.compiled.x, scope);
      const rawY = MathParser.evaluateNumeric(this.compiled.y, scope);

      const sx = svgW / 2 + rawX * scale;
      const sy = svgH / 2 - rawY * scale;

      if (i === 0) {
        pathData += `M ${sx.toFixed(1)} ${sy.toFixed(1)} `;
      } else {
        pathData += `L ${sx.toFixed(1)} ${sy.toFixed(1)} `;
      }
    }

    const svgColor = this.configs.palette.colors[0] || "#a855f7";
    const svgString = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${svgW} ${svgH}" width="100%" height="100%">
  <rect width="100%" height="100%" fill="#06070d"/>
  <path d="${pathData}" fill="none" stroke="${svgColor}" stroke-width="${this.configs.params.weight}" stroke-linecap="round" stroke-linejoin="round" opacity="0.9"/>
</svg>`.trim();

    const blob = new Blob([svgString], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.download = `aethelmath-vector-${Date.now()}.svg`;
    a.href = url;
    a.click();
    URL.revokeObjectURL(url);
  }
}
