import { RenderConfigs } from './types';
import * as math from 'mathjs';
import { MathParser } from '../utils/parser';

// Offscreen buffers to avoid GC allocations on every animation frame
let offscreenCanvas: HTMLCanvasElement | null = null;
let offscreenCtx: CanvasRenderingContext2D | null = null;
let offscreenImg: ImageData | null = null;

// Parse standard Julia formulas z^2 + (real + imag*i) to run native JS loops
function parseJuliaFormula(formula: string): { re: number; im: number } | null {
  try {
    const clean = formula.replace(/\s+/g, "");
    
    // Pattern matches: z^2+(re+im*i) or z^2+(re-im*i)
    const match = clean.match(/^z\^2\+\(([-+]?\d*\.?\d*)([-+]\d*\.?\d*)\*?i\)$/) ||
                  clean.match(/^z\^2\+([-+]?\d*\.?\d*)([-+]\d*\.?\d*)\*?i$/);
                  
    if (match) {
      const re = parseFloat(match[1]);
      const im = parseFloat(match[2]);
      if (!isNaN(re) && !isNaN(im)) {
        return { re, im };
      }
    }
  } catch {
    // Ignore and fallback
  }
  return null;
}

function toComplex(value: unknown): math.Complex {
  if (typeof value === "number" && Number.isFinite(value)) {
    return math.complex(value, 0);
  }

  if (
    typeof value === "object" &&
    value !== null &&
    "re" in value &&
    "im" in value &&
    typeof (value as { re?: unknown }).re === "number" &&
    typeof (value as { im?: unknown }).im === "number"
  ) {
    const complexValue = value as { re: number; im: number };
    return math.complex(complexValue.re, complexValue.im);
  }

  return math.complex(0, 0);
}

export function drawFractal(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  configs: RenderConfigs,
  compiled: { fractal: math.EvalFunction | null },
  time: number,
  zoom: number,
  panX: number,
  panY: number,
  getColor: (ratio: number, alpha?: number) => string
) {
  if (!compiled.fractal) return;

  const formulaStr = configs.equations.fractal || "";
  const parsedConstant = parseJuliaFormula(formulaStr);
  const isFastPath = parsedConstant !== null;

  // Capped resolution keeps escape-time rendering responsive on the main thread.
  const resolution = isFastPath ? 120 : 28;
  const aspect = 4 / 5;
  const gridW = resolution;
  const gridH = Math.round(resolution / aspect);

  // Initialize or resize offscreen buffers
  if (!offscreenCanvas) {
    offscreenCanvas = document.createElement("canvas");
  }

  if (offscreenCanvas.width !== gridW || offscreenCanvas.height !== gridH) {
    offscreenCanvas.width = gridW;
    offscreenCanvas.height = gridH;
    offscreenCtx = offscreenCanvas.getContext("2d");
    if (offscreenCtx) {
      offscreenImg = offscreenCtx.createImageData(gridW, gridH);
    }
  }

  if (!offscreenCtx || !offscreenImg) return;

  const data = offscreenImg.data;
  const maxIter = Math.min(60, parseInt(configs.params.density) || 60);

  const scale = 2.8 / zoom;
  const xOffset = -panX / (w / 2) * scale;
  const yOffset = panY / (h / 2) * scale;

  // Complex rotation constants for morph animations
  let animRe = 0;
  let animIm = 0;
  const animateSpeed = parseFloat(configs.params.speed) || 0.2;

  if (animateSpeed > 0) {
    const orbitRadius = 0.08 * Math.sin(time * 0.15 * animateSpeed);
    animRe = orbitRadius * Math.cos(time * 0.3);
    animIm = orbitRadius * Math.sin(time * 0.3);
  }

  // Pre-generate color cache
  const colorCache: { r: number; g: number; b: number }[] = [];
  for (let i = 0; i <= maxIter; i++) {
    const ratio = i / maxIter;
    const colStr = getColor(ratio, 1.0);
    const match = colStr.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
    if (match) {
      colorCache.push({
        r: parseInt(match[1]),
        g: parseInt(match[2]),
        b: parseInt(match[3])
      });
    } else {
      colorCache.push({ r: 0, g: 0, b: 0 });
    }
  }

  const c_re = parsedConstant ? parsedConstant.re + animRe : animRe;
  const c_im = parsedConstant ? parsedConstant.im + animIm : animIm;

  // Escape Time Loop
  for (let py = 0; py < gridH; py++) {
    const y = ((py / gridH) - 0.5) * scale + yOffset;

    for (let px = 0; px < gridW; px++) {
      const x = ((px / gridW) - 0.5) * scale * aspect + xOffset;
      const pixelIdx = (py * gridW + px) * 4;
      let iter = 0;

      if (isFastPath) {
        // FAST PATH: Native complex math evaluations (60fps)
        let z_re = x;
        let z_im = y;

        while (iter < maxIter) {
          const zr2 = z_re * z_re;
          const zi2 = z_im * z_im;
          
          if (zr2 + zi2 > 4.0) {
            break;
          }
          z_im = 2 * z_re * z_im + c_im;
          z_re = zr2 - zi2 + c_re;
          iter++;
        }

        if (iter < maxIter) {
          const log_zn = Math.log(z_re * z_re + z_im * z_im) / 2;
          const nu = Math.log(log_zn / Math.log(2)) / Math.log(2);
          let smoothIdx = Math.max(0, Math.floor(iter + 1 - nu));
          smoothIdx = Math.min(smoothIdx, maxIter);

          const col = colorCache[smoothIdx] || colorCache[0];
          data[pixelIdx] = col.r;
          data[pixelIdx + 1] = col.g;
          data[pixelIdx + 2] = col.b;
          data[pixelIdx + 3] = 255;
        } else {
          data[pixelIdx] = 3;
          data[pixelIdx + 1] = 4;
          data[pixelIdx + 2] = 8;
          data[pixelIdx + 3] = 255;
        }
      } else {
        // SLOW PATH: Safe low-res fallback for custom formulas using mathjs
        let z = math.complex(x, y);
        const animConst = math.complex(animRe, animIm);

        while (iter < maxIter) {
          const scope = {
            z: z,
            t: time,
            pi: Math.PI,
            i: math.complex(0, 1)
          };

          let nextZ = toComplex(MathParser.evaluate(compiled.fractal, scope, false));
          
          if (animConst) {
            nextZ = toComplex(math.add(nextZ, animConst));
          }

          z = nextZ;

          const re = z.re || 0;
          const im = z.im || 0;
          if (re * re + im * im > 4.0) {
            break;
          }
          iter++;
        }

        if (iter < maxIter) {
          const re = z.re || 0;
          const im = z.im || 0;
          const log_zn = Math.log(re * re + im * im) / 2;
          const nu = Math.log(log_zn / Math.log(2)) / Math.log(2);
          let smoothIdx = Math.max(0, Math.floor(iter + 1 - nu));
          smoothIdx = Math.min(smoothIdx, maxIter);

          const col = colorCache[smoothIdx] || colorCache[0];
          data[pixelIdx] = col.r;
          data[pixelIdx + 1] = col.g;
          data[pixelIdx + 2] = col.b;
          data[pixelIdx + 3] = 255;
        } else {
          data[pixelIdx] = 3;
          data[pixelIdx + 1] = 4;
          data[pixelIdx + 2] = 8;
          data[pixelIdx + 3] = 255;
        }
      }
    }
  }

  offscreenCtx.putImageData(offscreenImg, 0, 0);

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  // Upscale to canvas size
  ctx.drawImage(
    offscreenCanvas,
    -w / 2,
    -h / 2,
    w,
    h
  );
}
