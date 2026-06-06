import { ParametricOrbit, RenderConfigs } from './types';

function pointAt(vectors: ParametricOrbit["vectors"], progress: number) {
  let x = 0;
  let y = 0;

  for (const vector of vectors) {
    const angle = Math.PI * 2 * vector.freq * progress + vector.phase;
    x += vector.amp * Math.cos(angle);
    y += vector.amp * Math.sin(angle);
  }

  return { x, y };
}

function drawArrowhead(
  ctx: CanvasRenderingContext2D,
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  size: number
) {
  const angle = Math.atan2(toY - fromY, toX - fromX);
  ctx.beginPath();
  ctx.moveTo(toX, toY);
  ctx.lineTo(toX - size * Math.cos(angle - Math.PI / 6), toY - size * Math.sin(angle - Math.PI / 6));
  ctx.lineTo(toX - size * Math.cos(angle + Math.PI / 6), toY - size * Math.sin(angle + Math.PI / 6));
  ctx.closePath();
  ctx.fill();
}

export function drawEpicycleConstruction(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  configs: RenderConfigs,
  orbit: ParametricOrbit | null,
  time: number,
  zoom: number,
  getColor: (ratio: number, alpha?: number) => string
) {
  if (!orbit || orbit.vectors.length === 0) return;

  const speed = parseFloat(configs.params.speed) || 0.8;
  const strokeW = parseFloat(configs.params.weight) || 1.2;
  const progress = ((time * 0.065 * speed) % 1 + 1) % 1;
  const scale = Math.min(w, h) * 0.33 * zoom;
  const traceColor = getColor(0.78, 0.95);
  const vectorColor = "rgba(245, 245, 245, 0.9)";
  const guideColor = getColor(0.18, 0.22);
  const faintGuide = getColor(0.55, 0.1);

  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.shadowBlur = 0;

  // Ghost of the full target curve.
  ctx.beginPath();
  for (let i = 0; i < orbit.sourcePoints.length; i++) {
    const point = orbit.sourcePoints[i];
    const x = point.re * scale;
    const y = -point.im * scale;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.strokeStyle = faintGuide;
  ctx.lineWidth = 0.75;
  ctx.stroke();

  // Live traced path.
  const traceSteps = 180;
  const traceWindow = 0.55;
  ctx.beginPath();
  for (let i = 0; i <= traceSteps; i++) {
    const localProgress = progress - traceWindow + (traceWindow * i) / traceSteps;
    const point = pointAt(orbit.vectors, ((localProgress % 1) + 1) % 1);
    const x = point.x * scale;
    const y = -point.y * scale;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.shadowBlur = 8;
  ctx.shadowColor = traceColor;
  ctx.strokeStyle = traceColor;
  ctx.lineWidth = strokeW * 1.6;
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Vector chain and guide circles.
  let originX = 0;
  let originY = 0;
  const vectorsToShow = orbit.vectors.slice(0, 14);

  for (let i = 0; i < vectorsToShow.length; i++) {
    const vector = vectorsToShow[i];
    const angle = Math.PI * 2 * vector.freq * progress + vector.phase;
    const radius = vector.amp * scale;
    const endX = originX + Math.cos(angle) * radius;
    const endY = originY - Math.sin(angle) * radius;
    const ratio = i / Math.max(1, vectorsToShow.length - 1);

    if (radius > 7) {
      ctx.beginPath();
      ctx.arc(originX, originY, radius, 0, Math.PI * 2);
      ctx.strokeStyle = i < 5 ? guideColor : getColor(ratio, 0.1);
      ctx.lineWidth = 0.75;
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.moveTo(originX, originY);
    ctx.lineTo(endX, endY);
    ctx.strokeStyle = vectorColor;
    ctx.lineWidth = Math.max(0.8, strokeW * (i < 5 ? 1.1 : 0.75));
    ctx.stroke();

    ctx.fillStyle = vectorColor;
    if (radius > 16) {
      drawArrowhead(ctx, originX, originY, endX, endY, Math.max(5, strokeW * 4));
    }

    ctx.beginPath();
    ctx.arc(endX, endY, i === vectorsToShow.length - 1 ? 4 : 2.5, 0, Math.PI * 2);
    ctx.fillStyle = i === vectorsToShow.length - 1 ? traceColor : "rgba(255,255,255,0.75)";
    ctx.fill();

    originX = endX;
    originY = endY;
  }

  // Connector from vector endpoint into the current drawn trace point.
  const current = pointAt(orbit.vectors, progress);
  ctx.beginPath();
  ctx.moveTo(originX, originY);
  ctx.lineTo(current.x * scale, -current.y * scale);
  ctx.strokeStyle = getColor(0.38, 0.45);
  ctx.lineWidth = 0.9;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(current.x * scale, -current.y * scale, 5, 0, Math.PI * 2);
  ctx.fillStyle = traceColor;
  ctx.fill();
}
