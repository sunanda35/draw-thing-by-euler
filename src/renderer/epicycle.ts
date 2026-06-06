import * as math from 'mathjs';
import { MathParser } from '../utils/parser';
import { ComplexPoint, EpicycleVector, ParametricOrbit, RenderConfigs } from './types';

const SAMPLE_COUNT = 256;
const MAX_VECTORS = 24;

function resolveTMax(tMaxFormula: string | undefined) {
  try {
    const result = math.evaluate(tMaxFormula || "2 * pi");
    return typeof result === "number" && Number.isFinite(result) ? result : 2 * Math.PI;
  } catch {
    return 2 * Math.PI;
  }
}

function normalizePoints(points: ComplexPoint[]) {
  const center = points.reduce(
    (acc, point) => {
      acc.re += point.re;
      acc.im += point.im;
      return acc;
    },
    { re: 0, im: 0 }
  );

  center.re /= points.length || 1;
  center.im /= points.length || 1;

  let maxRadius = 0;
  const centered = points.map((point) => {
    const re = point.re - center.re;
    const im = point.im - center.im;
    maxRadius = Math.max(maxRadius, Math.hypot(re, im));
    return { re, im };
  });

  const scale = maxRadius > 0 ? 1 / maxRadius : 1;
  return centered.map((point) => ({
    re: point.re * scale,
    im: point.im * scale
  }));
}

function coefficientFor(points: ComplexPoint[], freq: number): EpicycleVector {
  let re = 0;
  let im = 0;
  const count = points.length;

  for (let n = 0; n < count; n++) {
    const angle = (-Math.PI * 2 * freq * n) / count;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const point = points[n];
    re += point.re * cos - point.im * sin;
    im += point.re * sin + point.im * cos;
  }

  re /= count;
  im /= count;

  return {
    re,
    im,
    freq,
    amp: Math.hypot(re, im),
    phase: Math.atan2(im, re)
  };
}

export function buildParametricOrbit(
  configs: RenderConfigs,
  compiled: { x: math.EvalFunction | null; y: math.EvalFunction | null },
  signature: string
): ParametricOrbit | null {
  if (!compiled.x || !compiled.y) return null;

  const tMax = resolveTMax(configs.equations.tMax);
  const scope = {
    t: 0,
    T: 0,
    pi: Math.PI,
    PI: Math.PI,
    e: Math.E,
    E: Math.E
  };

  const rawPoints: ComplexPoint[] = [];
  for (let i = 0; i < SAMPLE_COUNT; i++) {
    const t = (i / SAMPLE_COUNT) * tMax;
    scope.t = t;
    scope.T = t;
    rawPoints.push({
      re: MathParser.evaluateNumeric(compiled.x, scope),
      im: MathParser.evaluateNumeric(compiled.y, scope)
    });
  }

  const sourcePoints = normalizePoints(rawPoints);
  const vectors: EpicycleVector[] = [{ re: 0, im: 0, freq: 0, amp: 0, phase: 0 }];

  for (let freq = -SAMPLE_COUNT / 2; freq <= SAMPLE_COUNT / 2; freq++) {
    if (freq === 0) continue;
    vectors.push(coefficientFor(sourcePoints, freq));
  }

  const strongest = vectors
    .filter((vector) => vector.freq !== 0 && vector.amp > 0.001)
    .sort((a, b) => b.amp - a.amp)
    .slice(0, MAX_VECTORS);

  return {
    vectors: strongest,
    sourcePoints,
    signature
  };
}
