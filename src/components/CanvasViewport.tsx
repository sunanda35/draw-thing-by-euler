import React, { useEffect, useRef, useMemo } from 'react';
import { MathRenderer } from '../renderer';
import { RenderConfigs } from '../renderer/types';
import { MathParser } from '../utils/parser';
import { Play, Pause, SkipForward, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';

interface CanvasViewportProps {
  configs: RenderConfigs;
  posterMode: boolean;
  posterTitle: string;
  posterDetails: string;
  posterSerial: string;
  isPlaying: boolean;
  onStatusChange: (playing: boolean) => void;
  zoom: number;
  onZoomChange: (z: number) => void;
  latex: string;
  rendererRef: React.MutableRefObject<MathRenderer | null>;
}

export const CanvasViewport: React.FC<CanvasViewportProps> = ({
  configs,
  posterMode,
  posterTitle,
  posterDetails,
  posterSerial,
  isPlaying,
  onStatusChange,
  zoom,
  onZoomChange,
  latex,
  rendererRef
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Math formula HTML string for poster footer
  const renderedMathHtml = useMemo(() => {
    return MathParser.renderToString(latex);
  }, [latex]);

  // Instantiate and bind renderer
  useEffect(() => {
    if (!canvasRef.current) return;

    const renderer = new MathRenderer(onZoomChange, onStatusChange);
    renderer.init(canvasRef.current);
    rendererRef.current = renderer;

    return () => {
      renderer.cleanup();
      rendererRef.current = null;
    };
  }, []);

  // Update configs in renderer whenever they change
  useEffect(() => {
    if (rendererRef.current) {
      rendererRef.current.setConfigs(configs);
    }
  }, [configs]);

  // Trigger play/pause transitions in renderer
  useEffect(() => {
    if (rendererRef.current) {
      if (isPlaying) {
        rendererRef.current.start();
      } else {
        rendererRef.current.pause();
      }
    }
  }, [isPlaying]);

  // Sync zoom value to renderer
  useEffect(() => {
    if (rendererRef.current && Math.abs(rendererRef.current.zoom - zoom) > 0.001) {
      rendererRef.current.setZoom(zoom);
    }
  }, [zoom]);

  // Handle resizing events
  useEffect(() => {
    const handleResize = () => {
      if (rendererRef.current) {
        rendererRef.current.resize();
      }
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const handleStep = () => {
    if (rendererRef.current) {
      rendererRef.current.time += 0.05;
      rendererRef.current.draw();
    }
  };

  const handleReset = () => {
    if (rendererRef.current) {
      rendererRef.current.resetViewport();
    }
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Poster Frame Container */}
      <div 
        className={`w-full max-w-[600px] max-h-[750px] aspect-[4/5] flex flex-col transition-all duration-300 ${
          posterMode 
            ? 'bg-[#0d0f18] border-[18px] border-white shadow-[0_25px_50px_-12px_rgba(0,0,0,0.8),inset_0_0_40px_rgba(0,0,0,0.3)] rounded-[2px] p-6 pb-4' 
            : 'bg-[#08090e] border border-white/[0.08] shadow-2xl rounded-xl p-0'
        }`}
      >
        {/* Canvas Wrap */}
        <div className={`flex-1 relative overflow-hidden bg-[#030408] ${
          posterMode ? 'border border-white/5 rounded-none' : 'rounded-xl'
        }`}>
          <canvas ref={canvasRef} id="generative-canvas" className="absolute top-0 left-0 w-full h-full block cursor-grab active:cursor-grabbing" />
        </div>

        {/* Poster Metadata (Visible in poster mode only) */}
        {posterMode && (
          <div className="flex flex-col gap-1.5 pt-4 text-white font-heading select-none">
            <div 
              className="text-sm tracking-wide font-medium text-center font-code opacity-95 flex items-center justify-center min-h-[30px]"
              dangerouslySetInnerHTML={{ __html: renderedMathHtml }}
            />
            <div className="h-[1px] bg-white/10 w-[60%] mx-auto" />
            
            <div className="flex justify-between items-baseline mt-1">
              <div className="text-sm font-bold tracking-[1.5px] uppercase">{posterTitle}</div>
              <div className="text-[9px] text-gray-500 font-code">{posterDetails}</div>
            </div>
            
            <div className="flex justify-between text-[7px] text-gray-600 tracking-[2px] uppercase mt-0.5">
              <span>AETHELMAN DESIGN STUDIO</span>
              <span className="font-code">{posterSerial}</span>
            </div>
          </div>
        )}
      </div>

      {/* Canvas Controls Overlay */}
      <div className="flex items-center gap-2 bg-[#0d0f1c]/85 backdrop-blur-md border border-white/[0.07] px-3 py-1.5 rounded-full shadow-2xl mt-5 z-20">
        <button
          onClick={() => onStatusChange(!isPlaying)}
          className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:bg-white/10 hover:text-white transition-all cursor-pointer"
          title={isPlaying ? "Pause Simulation" : "Play Simulation"}
        >
          {isPlaying ? <Pause className="w-4.5 h-4.5" /> : <Play className="w-4.5 h-4.5 text-accent" />}
        </button>

        <button
          onClick={handleStep}
          disabled={isPlaying}
          className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:bg-white/10 hover:text-white disabled:opacity-30 disabled:pointer-events-none transition-all cursor-pointer"
          title="Single Step Frame"
        >
          <SkipForward className="w-4.5 h-4.5" />
        </button>

        <button
          onClick={handleReset}
          className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:bg-white/10 hover:text-white transition-all cursor-pointer"
          title="Reset Viewport"
        >
          <RotateCcw className="w-4.5 h-4.5" />
        </button>

        <span className="w-[1px] h-4.5 bg-white/10 mx-1" />

        <button
          onClick={() => onZoomChange(zoom * 1.1)}
          className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:bg-white/10 hover:text-white transition-all cursor-pointer"
          title="Zoom In"
        >
          <ZoomIn className="w-4.5 h-4.5" />
        </button>

        <button
          onClick={() => onZoomChange(zoom * 0.9)}
          className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:bg-white/10 hover:text-white transition-all cursor-pointer"
          title="Zoom Out"
        >
          <ZoomOut className="w-4.5 h-4.5" />
        </button>

        <span className="w-[1px] h-4.5 bg-white/10 mx-1" />

        <span className={`text-[10px] uppercase tracking-widest font-bold font-heading px-2 ${
          isPlaying ? 'text-green-400' : 'text-amber-400'
        }`}>
          {isPlaying ? 'Running' : 'Paused'}
        </span>
      </div>
    </div>
  );
};
