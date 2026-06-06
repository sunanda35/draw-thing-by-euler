import { RenderConfigs } from './types';
import * as math from 'mathjs';
import { MathParser } from '../utils/parser';

export function drawWaves(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  configs: RenderConfigs,
  compiled: { wave: math.EvalFunction | null },
  time: number,
  zoom: number,
  getColor: (ratio: number, alpha?: number) => string
) {
  if (!compiled.wave) return;

  const density = parseInt(configs.params.density) || 1500;
  const strokeW = parseFloat(configs.params.weight) || 1.2;
  const style = configs.params.renderStyle || "neon-glow";

  const numLayers = 35; // depth layers
  const pointsPerLayer = Math.min(100, Math.floor(density / numLayers));

  const zSpacing = (Math.min(w, h) / 1.8) * zoom / numLayers;
  const stepX = (w * 0.8) / pointsPerLayer;

  ctx.lineWidth = strokeW;

  // 3D isometric projection angle
  const isoAngle = Math.PI / 6;
  const scope = {
    x: 0,
    z: 0,
    t: time * 2.0,
    pi: Math.PI,
    PI: Math.PI,
    e: Math.E,
    E: Math.E
  };

  // Back-to-front projection loop (Painters Algorithm for occlusion)
  for (let zIdx = numLayers - 1; zIdx >= 0; zIdx--) {
    const zVal = zIdx * zSpacing - (numLayers * zSpacing / 2);
    const zRatio = zIdx / numLayers;
    const points: { x: number; y: number; ratio: number }[] = [];

    for (let xIdx = 0; xIdx <= pointsPerLayer; xIdx++) {
      const mathX = (xIdx - pointsPerLayer / 2) * 6.0;

      scope.x = mathX;
      scope.z = zIdx;

      const heightVal = MathParser.evaluateNumeric(compiled.wave, scope);

      const screenX = (xIdx - pointsPerLayer / 2) * stepX * zoom;
      const screenY = heightVal * zoom;

      // Project onto 2D coordinate system
      const projX = screenX + zVal * Math.cos(isoAngle);
      const projY = -screenY + zVal * Math.sin(isoAngle) + 40; // offset down

      points.push({ x: projX, y: projY, ratio: xIdx / pointsPerLayer });
    }

    const layerColor = getColor(zRatio, 0.85);
    const fillGradient = getColor(zRatio, 0.08);

    if (style === "solid-fill") {
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i++) {
        ctx.lineTo(points[i].x, points[i].y);
      }
      ctx.lineTo(points[points.length - 1].x, h);
      ctx.lineTo(points[0].x, h);
      ctx.closePath();

      // Clear contents behind to occlude
      ctx.fillStyle = "#06070d";
      ctx.fill();

      // Apply gradient layer fill shading
      ctx.fillStyle = fillGradient;
      ctx.fill();
    }

    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i].x, points[i].y);
    }

    if (style === "neon-glow") {
      ctx.shadowBlur = 10;
      ctx.shadowColor = layerColor;
    }

    ctx.strokeStyle = layerColor;
    ctx.stroke();
    ctx.shadowBlur = 0;
  }
}
