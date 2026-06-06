// Math Parser utility for AethelMath Studio using local packages
import * as math from 'mathjs';
import katex from 'katex';

type MathScope = Record<string, unknown>;
type ComplexResult = { isComplex: true; re: number };

const isComplexResult = (value: unknown): value is ComplexResult => {
  return (
    typeof value === 'object' &&
    value !== null &&
    'isComplex' in value &&
    (value as { isComplex?: unknown }).isComplex === true &&
    're' in value &&
    typeof (value as { re?: unknown }).re === 'number'
  );
};

export const MathParser = {
  // Compile a formula string safely, returns compiled EvalFunction or null
  compile: function(formulaStr: string): math.EvalFunction | null {
    if (!formulaStr || formulaStr.trim() === "") return null;
    try {
      const sanitized = this.sanitizeFormula(formulaStr);
      return math.compile(sanitized);
    } catch (error) {
      console.warn("Math compilation error:", error);
      return null;
    }
  },

  // Sanitize equation inputs (e.g., mapping theta to t, substituting golden ratio)
  sanitizeFormula: function(formulaStr: string): string {
    return formulaStr
      .replace(/\btheta\b/g, "t") // map theta to t for standard polar/parametric
      .replace(/\bphi\b/g, "((1 + sqrt(5)) / 2)"); // substitute golden ratio
  },

  // Safe evaluation of a compiled math expression with scope
  evaluate: function(compiledNode: math.EvalFunction | null, scope: MathScope, realOnly = true): unknown {
    if (!compiledNode) return 0;
    try {
      // Add default constants to scope
      const fullScope = {
        pi: Math.PI,
        PI: Math.PI,
        e: Math.E,
        E: Math.E,
        phi: 1.618033988749895,
        i: math.complex(0, 1),
        ...scope
      };
      
      const result = compiledNode.evaluate(fullScope);
      
      // Handle complex number outputs if returned
      if (isComplexResult(result)) {
        return realOnly ? result.re : result;
      }
      
      return typeof result === 'number' ? result : Number(result);
    } catch {
      // Fail silently during rendering loops
      return 0;
    }
  },

  // Lightweight numeric evaluation for animation hot paths.
  evaluateNumeric: function(compiledNode: math.EvalFunction | null, scope: MathScope): number {
    if (!compiledNode) return 0;
    try {
      const result = compiledNode.evaluate(scope);
      if (typeof result === 'number') {
        return Number.isFinite(result) ? result : 0;
      }
      if (isComplexResult(result)) {
        return Number.isFinite(result.re) ? result.re : 0;
      }
      const numeric = Number(result);
      return Number.isFinite(numeric) ? numeric : 0;
    } catch {
      return 0;
    }
  },

  // Check if a formula has syntax errors and return error message or null
  validate: function(formulaStr: string): string | null {
    if (!formulaStr || formulaStr.trim() === "") {
      return "Equation cannot be empty";
    }
    try {
      const sanitized = this.sanitizeFormula(formulaStr);
      const compiled = math.compile(sanitized);
      
      // Test evaluation with a dummy scope
      const dummyScope = { 
        t: 1, 
        x: 1, 
        y: 1, 
        z: math.complex(0, 0), 
        i: math.complex(0, 1) 
      };
      compiled.evaluate(dummyScope);
      
      return null; // Valid
    } catch (error: unknown) {
      return error instanceof Error ? error.message : "Invalid equation"; // Return parser error message
    }
  },

  // Convert standard math expressions to LaTeX syntax for preview display
  toLaTeX: function(formulaStr: string): string {
    if (!formulaStr || formulaStr.trim() === "") return "";
    try {
      const sanitized = this.sanitizeFormula(formulaStr);
      const parsedNode = math.parse(sanitized);
      return parsedNode.toTex({ parenthesis: 'keep' });
    } catch {
      // Fallback
      return formulaStr
        .replace(/\*/g, " \\cdot ")
        .replace(/pi/gi, "\\pi")
        .replace(/theta/gi, "\\theta")
        .replace(/sqrt\((.*?)\)/g, "\\sqrt{$1}");
    }
  },

  // Render LaTeX using KaTeX directly into a string (returns HTML)
  renderToString: function(latexStr: string): string {
    try {
      return katex.renderToString(latexStr, {
        throwOnError: false,
        displayMode: true
      });
    } catch {
      return `<span class="text-red-400 font-code text-xs">${latexStr}</span>`;
    }
  }
};
