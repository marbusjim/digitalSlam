"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Eraser, PenLine, Plus, Trash2, Undo2 } from "lucide-react";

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

// Cada paso guarda el lienzo completo (~1,2 MB), por eso el límite
const MAX_PASOS = 20;

interface Paso {
  imagen: ImageData;
  hasDrawn: boolean;
}

interface DrawingCanvasProps {
  onChange: (base64Png: string | null) => void;
}

export function DrawingCanvas({ onChange }: DrawingCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const hasDrawnRef = useRef(false);
  const historialRef = useRef<Paso[]>([]);
  const limpiarRef = useRef<HTMLButtonElement | null>(null);
  const deshacerRef = useRef<HTMLButtonElement | null>(null);

  const [activeColor, setActiveColor] = useState<string>(PALETTE[0].hex);
  const [strokeWidth, setStrokeWidth] = useState<number>(STROKE_WIDTHS[1].size);
  const [isEraser, setIsEraser] = useState<boolean>(false);
  const [hasDrawn, setHasDrawn] = useState<boolean>(false);
  const [pasos, setPasos] = useState(0);
  const [confirmando, setConfirmando] = useState(false);
  // Último color elegido en el selector; null mientras no se haya usado
  const [colorPropio, setColorPropio] = useState<string | null>(null);
  const propioActivo = !isEraser && colorPropio !== null && activeColor === colorPropio;

  const fillWhiteBackground = useCallback((ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }, []);

  // Guarda el estado actual antes de modificar el lienzo
  const guardarPaso = (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => {
    const historial = historialRef.current;
    historial.push({
      imagen: ctx.getImageData(0, 0, canvas.width, canvas.height),
      hasDrawn: hasDrawnRef.current,
    });
    if (historial.length > MAX_PASOS) historial.shift();
    setPasos(historial.length);
  };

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

  const deshacer = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || isDrawingRef.current) return;
    const paso = historialRef.current.pop();
    if (!paso) return;

    ctx.putImageData(paso.imagen, 0, 0);
    hasDrawnRef.current = paso.hasDrawn;
    setHasDrawn(paso.hasDrawn);
    setPasos(historialRef.current.length);
    setConfirmando(false);
    onChange(paso.hasDrawn ? canvas.toDataURL("image/png") : null);
  };

  const cancelarLimpieza = () => {
    setConfirmando(false);
    limpiarRef.current?.focus();
  };

  const confirmarLimpieza = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    guardarPaso(ctx, canvas);
    clearCanvas();
    setConfirmando(false);
    deshacerRef.current?.focus();
  };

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
    // Un segundo dedo no inicia otro trazo
    if (!e.isPrimary) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    setConfirmando(false);
    // Borrar sobre un lienzo vacío no cambia nada que deshacer
    if (hasDrawnRef.current || !isEraser) guardarPaso(ctx, canvas);

    canvas.setPointerCapture(e.pointerId);
    isDrawingRef.current = true;

    // El borrador solo no cuenta como dibujo: publicaría una imagen en blanco
    if (!hasDrawnRef.current && !isEraser) {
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
                aria-pressed={selected}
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

          {/* Cualquier otro color: selector nativo del dispositivo, invisible sobre la muestra */}
          <label
            title="Elegir otro color"
            style={{
              background: colorPropio ?? "conic-gradient(#ef4444, #f59e0b, #84cc16, #06b6d4, #6366f1, #ec4899, #ef4444)",
            }}
            className={`relative w-7 h-7 rounded-full flex items-center justify-center cursor-pointer shadow-sm transition-transform focus-within:outline-3 focus-within:outline-offset-4 focus-within:outline-[#0F2A4A] ${
              propioActivo
                ? "scale-115 ring-2 ring-offset-2 ring-[#0F2A4A]"
                : "hover:scale-110"
            }`}
          >
            <span aria-hidden="true" className="w-4 h-4 rounded-full bg-white text-[#0F2A4A] flex items-center justify-center shadow-xs">
              <Plus className="w-3 h-3" />
            </span>
            <input
              type="color"
              aria-label="Elegir otro color"
              value={colorPropio ?? "#ec4899"}
              // Volver a tocar la muestra recupera el último color elegido
              onClick={() => {
                setIsEraser(false);
                if (colorPropio) setActiveColor(colorPropio);
              }}
              onChange={(e) => {
                setIsEraser(false);
                setColorPropio(e.target.value);
                setActiveColor(e.target.value);
              }}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
          </label>
        </div>

        {/* Selector de grosor */}
        <div className="flex items-center gap-1 bg-white px-2 py-1 rounded-full shadow-xs" role="group" aria-label="Grosor">
          {STROKE_WIDTHS.map((w) => {
            const active = strokeWidth === w.size;
            return (
              <button
                key={w.label}
                type="button"
                onClick={() => setStrokeWidth(w.size)}
                aria-pressed={active}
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

        {/* Borrador, Deshacer y Limpiar */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsEraser((prev) => !prev)}
            aria-pressed={isEraser}
            className={`inline-flex items-center gap-1 px-2 sm:px-3 py-1 rounded-full text-xs font-bold transition-colors cursor-pointer shadow-xs ${
              isEraser
                ? "bg-[#FACC15] text-[#0F2A4A]"
                : "bg-white text-[#0F2A4A] hover:bg-[#eceef0]"
            }`}
          >
            <Eraser className="w-3.5 h-3.5" />
            Borrador
          </button>

          <button
            ref={deshacerRef}
            type="button"
            onClick={deshacer}
            disabled={pasos === 0}
            className="inline-flex items-center gap-1 px-2 sm:px-3 py-1 rounded-full text-xs font-bold bg-white text-[#0F2A4A] hover:bg-[#eceef0] transition-colors cursor-pointer shadow-xs disabled:opacity-50 disabled:cursor-default"
          >
            <Undo2 className="w-3.5 h-3.5" />
            Deshacer
          </button>

          <button
            ref={limpiarRef}
            type="button"
            onClick={() => setConfirmando(true)}
            disabled={!hasDrawn}
            className="inline-flex items-center gap-1 px-2 sm:px-3 py-1 rounded-full text-xs font-bold bg-[#ffdad6] text-[#93000a] hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50 disabled:cursor-default"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Limpiar
          </button>
        </div>
      </div>

      {confirmando && (
        <div
          role="alertdialog"
          aria-labelledby="confirmar-limpieza"
          onKeyDown={(e) => { if (e.key === "Escape") cancelarLimpieza(); }}
          className="flex flex-wrap items-center justify-between gap-2 bg-[#ffdad6] px-3 py-2.5 rounded-2xl"
        >
          <p id="confirmar-limpieza" className="text-xs font-bold text-[#93000a]">
            ¿Borrar todo el dibujo?
          </p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              autoFocus
              onClick={cancelarLimpieza}
              className="px-4 py-1.5 rounded-full text-xs font-bold bg-white text-[#0F2A4A] hover:bg-[#eceef0] transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={confirmarLimpieza}
              className="px-4 py-1.5 rounded-full text-xs font-bold bg-[#ba1a1a] text-white hover:opacity-90 transition-opacity cursor-pointer"
            >
              Sí, borrar
            </button>
          </div>
        </div>
      )}

      {/* Área del lienzo HTML5 con touch-none */}
      <div className="relative w-full aspect-[4/3] rounded-2xl bg-white border-2 border-dashed border-[#0F2A4A]/20 overflow-hidden shadow-inner">
        <canvas
          ref={canvasRef}
          width={640}
          height={480}
          role="img"
          aria-label="Lienzo para dibujar con el dedo o el ratón. Si prefieres no dibujar, escribe un mensaje o sube una foto."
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
