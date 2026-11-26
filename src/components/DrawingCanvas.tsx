"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Eraser, PenLine, Trash2 } from "lucide-react";

const PALETTE = [
  { name: "Azul Marino", hex: "#0F2A4A" },
  { name: "Amarillo Escolar", hex: "#FACC15" },
  { name: "Rojo", hex: "#DC2626" },
  { name: "Verde", hex: "#16A34A" },
  { name: "Negro", hex: "#111827" },
];

const STROKE_WIDTHS = [
  { label: "Fino", size: 3 },
  { label: "Medio", size: 6 },
  { label: "Grueso", size: 12 },
];

interface DrawingCanvasProps {
  onChange: (base64Png: string | null) => void;
  resetSignal?: number;
}

export function DrawingCanvas({ onChange, resetSignal = 0 }: DrawingCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const hasDrawnRef = useRef(false);

  const [activeColor, setActiveColor] = useState<string>(PALETTE[0].hex);
  const [strokeWidth, setStrokeWidth] = useState<number>(STROKE_WIDTHS[1].size);
  const [isEraser, setIsEraser] = useState<boolean>(false);
  const [hasDrawn, setHasDrawn] = useState<boolean>(false);

  const fillWhiteBackground = useCallback((ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }, []);

  const clearCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    fillWhiteBackground(ctx, canvas);
    hasDrawnRef.current = false;
    setHasDrawn(false);
    onChange(null);
  }, [fillWhiteBackground, onChange]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    fillWhiteBackground(ctx, canvas);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
  }, [fillWhiteBackground]);

  useEffect(() => {
    if (resetSignal > 0) {
      clearCanvas();
    }
  }, [resetSignal, clearCanvas]);

  const getCoordinates = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.setPointerCapture(e.pointerId);
    isDrawingRef.current = true;

    if (!hasDrawnRef.current) {
      hasDrawnRef.current = true;
      setHasDrawn(true);
    }

    const { x, y } = getCoordinates(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.strokeStyle = isEraser ? "#ffffff" : activeColor;
    ctx.lineWidth = isEraser ? strokeWidth * 2.5 : strokeWidth;
    // Dibuja un punto inicial por si solo hacen tap
    ctx.lineTo(x + 0.01, y + 0.01);
    ctx.stroke();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { x, y } = getCoordinates(e);
    ctx.strokeStyle = isEraser ? "#ffffff" : activeColor;
    ctx.lineWidth = isEraser ? strokeWidth * 2.5 : strokeWidth;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const finishStroke = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx?.closePath();

    if (hasDrawnRef.current) {
      onChange(canvas.toDataURL("image/png"));
    }
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Barra de herramientas táctil */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#f2f4f6] px-3 py-2.5 rounded-2xl border border-[#0F2A4A]/10">
        {/* Paleta de colores */}
        <div className="flex items-center gap-2" role="group" aria-label="Colores del pincel">
          {PALETTE.map((c) => {
            const selected = !isEraser && activeColor === c.hex;
            return (
              <button
                key={c.hex}
                type="button"
                title={c.name}
                aria-label={c.name}
                onClick={() => {
                  setIsEraser(false);
                  setActiveColor(c.hex);
                }}
                style={{ backgroundColor: c.hex }}
                className={`w-7 h-7 rounded-full transition-transform cursor-pointer shadow-sm ${
                  selected
                    ? "scale-115 ring-2 ring-offset-2 ring-[#0F2A4A]"
                    : "hover:scale-110"
                }`}
              />
            );
          })}
        </div>

        {/* Selector de grosor */}
        <div className="flex items-center gap-1 bg-white px-2 py-1 rounded-full shadow-xs">
          {STROKE_WIDTHS.map((w) => {
            const active = strokeWidth === w.size;
            return (
              <button
                key={w.label}
                type="button"
                onClick={() => setStrokeWidth(w.size)}
                className={`px-2.5 py-0.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                  active
                    ? "bg-[#0F2A4A] text-white"
                    : "text-[#4d4632] hover:bg-[#eceef0]"
                }`}
              >
                {w.label}
              </button>
            );
          })}
        </div>

        {/* Borrador y Limpiar */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsEraser((prev) => !prev)}
            className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold transition-colors cursor-pointer shadow-xs ${
              isEraser
                ? "bg-[#FACC15] text-[#0F2A4A]"
                : "bg-white text-[#0F2A4A] hover:bg-[#eceef0]"
            }`}
          >
            <Eraser className="w-3.5 h-3.5" />
            Borrador
          </button>

          <button
            type="button"
            onClick={clearCanvas}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-[#ffdad6] text-[#93000a] hover:opacity-90 transition-opacity cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Limpiar
          </button>
        </div>
      </div>

      {/* Área del lienzo HTML5 con touch-none */}
      <div className="relative w-full h-56 sm:h-64 rounded-2xl bg-white border-2 border-dashed border-[#0F2A4A]/20 overflow-hidden shadow-inner">
        <canvas
          ref={canvasRef}
          width={640}
          height={360}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishStroke}
          onPointerCancel={finishStroke}
          className="w-full h-full touch-none select-none cursor-crosshair block"
        />
        {!hasDrawn && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1.5 text-[#7f7660] text-sm">
            <PenLine className="w-5 h-5 text-[#0F2A4A]/40" />
            <span>Dibuja aquí con tu dedo o ratón</span>
          </div>
        )}
      </div>
    </div>
  );
}
