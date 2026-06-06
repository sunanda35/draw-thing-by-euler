import { RenderConfigs } from './types';
import * as math from 'mathjs';
import { MathParser } from '../utils/parser';

export function drawParametric(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  configs: RenderConfigs,
  compiled: { x: math.EvalFunction | null; y: math.EvalFunction | null },
  time: number,
  zoom: number,
  getColor: (ratio: number, alpha?: number) => string
) {
  if (!compiled.x || !compiled.y) return;

  const requestedDensity = parseInt(configs.params.density) || 2000;
  const strokeW = parseFloat(configs.params.weight) || 1.5;
  const style = configs.params.renderStyle || "neon-glow";
  const maxDensityByStyle: Record<string, number> = {
    "neon-glow": 1400,
    particles: 2200,
    mesh: 1200,
    "solid-fill": 1800
  };
  const maxDensity = maxDensityByStyle[style] || 1600;
  const density = Math.max(100, Math.min(maxDensity, requestedDensity));

  const tMin = 0;
  let tMax = 2 * Math.PI;

  try {
    tMax = math.evaluate(configs.equations.tMax || "2 * pi");
  } catch {
    tMax = 2 * Math.PI;
  }

  const step = tMax / density;
  const points: { x: number; y: number; ratio: number }[] = [];
  const scaleVal = (Math.min(w, h) / 4) * zoom;
  const scope = {
    t: 0,
    T: 0,
    pi: Math.PI,
    PI: Math.PI,
    e: Math.E,
    E: Math.E
  };

  for (let i = 0; i <= density; i++) {
    const t = tMin + i * step;
    const phase = time * 0.15;

    scope.t = t + phase;
    scope.T = scope.t;

    const rawX = MathParser.evaluateNumeric(compiled.x, scope);
    const rawY = MathParser.evaluateNumeric(compiled.y, scope);

    points.push({
      x: rawX * scaleVal,
      y: -rawY * scaleVal, // invert y for standard cartesian grid
      ratio: i / density
    });
  }

  ctx.lineWidth = strokeW;

  if (style === "neon-glow" || style === "solid-fill") {
    if (style === "neon-glow") {
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i++) {
        ctx.lineTo(points[i].x, points[i].y);
      }

      ctx.shadowBlur = 12;
      ctx.shadowColor = getColor(0.5, 0.8);
      ctx.lineWidth = strokeW * 3;
      ctx.strokeStyle = getColor(0.5, 0.22);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = style === "neon-glow" ? strokeW * 1.4 : strokeW;

    const segmentStep = style === "neon-glow" ? 2 : 1;
    for (let i = 0; i < points.length - 1; i += segmentStep) {
      const next = Math.min(i + segmentStep, points.length - 1);
      ctx.beginPath();
      ctx.moveTo(points[i].x, points[i].y);
      ctx.lineTo(points[next].x, points[next].y);

      const gradColor = getColor(points[i].ratio, style === "neon-glow" ? 0.3 : 0.8);
      ctx.strokeStyle = gradColor;
      ctx.stroke();
    }

    if (style === "neon-glow") {
      ctx.lineWidth = strokeW;

      for (let i = 0; i < points.length - 1; i += 2) {
        const next = Math.min(i + 2, points.length - 1);
        ctx.beginPath();
        ctx.moveTo(points[i].x, points[i].y);
        ctx.lineTo(points[next].x, points[next].y);
        ctx.strokeStyle = getColor(points[i].ratio, 0.95);
        ctx.stroke();
      }
    }

    // Solid Fill: Close outline and fill with radial alpha color
    if (style === "solid-fill" && points.length > 2) {
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i++) {
        ctx.lineTo(points[i].x, points[i].y);
      }
      ctx.closePath();
      ctx.fillStyle = getColor(0.5, 0.08);
      ctx.fill();
    }
  } else if (style === "particles") {
    const dotSize = strokeW * 1.5;
    ctx.shadowBlur = 0;

    for (let i = 0; i < points.length; i += 2) {
      const color = getColor(points[i].ratio, 0.8);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(points[i].x, points[i].y, dotSize, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (style === "mesh") {
    ctx.shadowBlur = 0;
    ctx.lineWidth = strokeW * 0.4;

    // Connect indices offset by a stepping interval
    let stepSpacing = 71;
    if (points.length < 500) stepSpacing = 19;

    for (let i = 0; i < points.length; i++) {
      const nextIdx = (i + stepSpacing) % points.length;
      ctx.beginPath();
      ctx.moveTo(points[i].x, points[i].y);
      ctx.lineTo(points[nextIdx].x, points[nextIdx].y);
      ctx.strokeStyle = getColor(points[i].ratio, 0.15);
      ctx.stroke();
    }
  }
}
