import { RenderConfigs, Particle } from './types';
import type * as math from 'mathjs';
import { MathParser } from '../utils/parser';

export function drawFlowField(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  configs: RenderConfigs,
  compiled: { u: math.EvalFunction | null; v: math.EvalFunction | null },
  particles: Particle[],
  initParticles: () => void,
  time: number,
  zoom: number,
  getColor: (ratio: number, alpha?: number) => string
) {
  if (!compiled.u || !compiled.v) return;

  const requestedCount = parseInt(configs.params.density) || 2000;
  const count = Math.max(100, Math.min(1800, requestedCount));

  // Re-initialize if the particle count changes mid-run
  if (particles.length !== count) {
    initParticles();
    return;
  }

  const strokeW = parseFloat(configs.params.weight) || 1.2;
  const style = configs.params.renderStyle || "particles";
  const flowSpeed = parseFloat(configs.params.speed) || 1.0;

  const boundary = 3.0; // boundary for respawning
  const scaleVal = (Math.min(w, h) / 4) * zoom;

  ctx.lineWidth = strokeW;
  if (style === "neon-glow") {
    ctx.shadowBlur = 6;
    ctx.shadowColor = getColor(0.5, 0.65);
  } else {
    ctx.shadowBlur = 0;
  }

  const scope = {
    x: 0,
    y: 0,
    t: time * 0.5,
    pi: Math.PI,
    PI: Math.PI,
    e: Math.E,
    E: Math.E
  };

  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];

    // Evaluate equations in current particle scope
    scope.x = p.x;
    scope.y = p.y;

    let dx = MathParser.evaluateNumeric(compiled.u, scope);
    let dy = MathParser.evaluateNumeric(compiled.v, scope);

    // Clamp speed to prevent huge jumps
    const mag = Math.sqrt(dx * dx + dy * dy);
    if (mag > 4) {
      dx = (dx / mag) * 4;
      dy = (dy / mag) * 4;
    }

    p.prevX = p.x;
    p.prevY = p.y;

    // Euler integration step
    const dt = 0.015 * flowSpeed;
    p.x += dx * dt;
    p.y += dy * dt;
    p.life--;

    // Render coordinates
    const px1 = p.prevX * scaleVal;
    const py1 = -p.prevY * scaleVal;
    const px2 = p.x * scaleVal;
    const py2 = -p.y * scaleVal;

    const velRatio = Math.min(1.0, mag / 3);
    const color = getColor(p.hueRatio * 0.6 + velRatio * 0.4, style === "neon-glow" ? 0.4 : 0.25);

    ctx.beginPath();

    if (style === "particles") {
      ctx.moveTo(px1, py1);
      ctx.lineTo(px2, py2);
      ctx.strokeStyle = color;
      ctx.stroke();
    } else if (style === "neon-glow") {
      ctx.moveTo(px1, py1);
      ctx.lineTo(px2, py2);
      ctx.strokeStyle = getColor(p.hueRatio, 0.6);
      ctx.stroke();
    } else if (style === "mesh") {
      ctx.fillStyle = color;
      ctx.arc(px2, py2, strokeW * 0.8, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(px2, py2, strokeW * 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Respawn dead or out-of-bound particles
    const outOfBounds = Math.abs(p.x) > boundary || Math.abs(p.y) > boundary;
    if (p.life <= 0 || outOfBounds) {
      p.x = (Math.random() - 0.5) * 4;
      p.y = (Math.random() - 0.5) * 4;
      p.prevX = p.x;
      p.prevY = p.y;
      p.life = Math.random() * 200 + 50;
    }
  }

  ctx.shadowBlur = 0;
}
