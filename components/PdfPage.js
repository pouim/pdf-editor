"use client";

import { useEffect, useRef, useState } from "react";
import { renderPage } from "@/lib/pdfUtils";
import Annotation from "./Annotation";

/**
 * Renders one PDF page + an overlay where annotations live and where
 * pointer events create new annotations based on the active tool.
 */
export default function PdfPage({
  page,
  scale,
  annotations,
  selectedId,
  activeTool,
  onSelect,
  onCreate,
  onChange,
  onDelete,
  onPageClick,
}) {
  const canvasRef = useRef(null);
  const overlayRef = useRef(null);
  const [drawing, setDrawing] = useState(null); // {type, ...} live preview

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (!canvasRef.current) return;
        await renderPage(page.pageObject, canvasRef.current, scale);
      } catch (e) {
        if (!cancelled) console.error("Render error:", e);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [page, scale]);

  // ---- Overlay interactions ----
  const getLocal = (e) => {
    const rect = overlayRef.current.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) / scale,
      y: (e.clientY - rect.top) / scale,
    };
  };

  const onPointerDown = (e) => {
    if (e.button !== 0) return;
    onPageClick(page.index);
    if (!activeTool || activeTool === "select") {
      onSelect(null);
      return;
    }
    const pt = getLocal(e);
    if (activeTool === "text") {
      const a = {
        type: "text",
        x: pt.x,
        y: pt.y,
        width: 200,
        height: 30,
        text: "Type here",
        color: "#1b1f2a",
        fontSize: 16,
        fontFamily: "Helvetica",
        fontWeight: "normal",
        fontStyle: "normal",
      };
      onCreate(page.index, a, { selectAndSwitchToSelect: true });
      return;
    }
    if (activeTool === "rect" || activeTool === "ellipse") {
      e.preventDefault();
      overlayRef.current.setPointerCapture(e.pointerId);
      setDrawing({
        type: activeTool,
        startX: pt.x,
        startY: pt.y,
        x: pt.x,
        y: pt.y,
        width: 0,
        height: 0,
        color: "#5b6cff",
        strokeWidth: 2,
      });
      return;
    }
    if (activeTool === "draw") {
      e.preventDefault();
      overlayRef.current.setPointerCapture(e.pointerId);
      setDrawing({
        type: "draw",
        minX: pt.x,
        minY: pt.y,
        maxX: pt.x,
        maxY: pt.y,
        rawPoints: [pt],
        color: "#1b1f2a",
        strokeWidth: 2,
      });
      return;
    }
  };

  const onPointerMove = (e) => {
    if (!drawing) return;
    const pt = getLocal(e);
    if (drawing.type === "rect" || drawing.type === "ellipse") {
      const x = Math.min(drawing.startX, pt.x);
      const y = Math.min(drawing.startY, pt.y);
      const w = Math.abs(pt.x - drawing.startX);
      const h = Math.abs(pt.y - drawing.startY);
      setDrawing({ ...drawing, x, y, width: w, height: h });
    } else if (drawing.type === "draw") {
      const pts = [...drawing.rawPoints, pt];
      const minX = Math.min(drawing.minX, pt.x);
      const minY = Math.min(drawing.minY, pt.y);
      const maxX = Math.max(drawing.maxX, pt.x);
      const maxY = Math.max(drawing.maxY, pt.y);
      setDrawing({ ...drawing, rawPoints: pts, minX, minY, maxX, maxY });
    }
  };

  const onPointerUp = (e) => {
    if (!drawing) return;
    if (drawing.type === "rect" || drawing.type === "ellipse") {
      if (drawing.width < 4 || drawing.height < 4) {
        setDrawing(null);
        return;
      }
      onCreate(page.index, {
        type: drawing.type,
        x: drawing.x,
        y: drawing.y,
        width: drawing.width,
        height: drawing.height,
        color: drawing.color,
        fill: null,
        strokeWidth: drawing.strokeWidth,
      }, { selectAndSwitchToSelect: true });
    } else if (drawing.type === "draw") {
      const pad = 4;
      const minX = drawing.minX - pad;
      const minY = drawing.minY - pad;
      const w = drawing.maxX - drawing.minX + pad * 2;
      const h = drawing.maxY - drawing.minY + pad * 2;
      if (drawing.rawPoints.length < 2) {
        setDrawing(null);
        return;
      }
      const localPts = drawing.rawPoints.map((p) => ({
        x: p.x - minX,
        y: p.y - minY,
      }));
      onCreate(page.index, {
        type: "draw",
        x: minX,
        y: minY,
        width: w,
        height: h,
        points: localPts,
        color: drawing.color,
        strokeWidth: drawing.strokeWidth,
      }, { selectAndSwitchToSelect: true });
    }
    setDrawing(null);
  };

  // Live drawing preview overlay
  let preview = null;
  if (drawing) {
    if (drawing.type === "rect" || drawing.type === "ellipse") {
      preview = (
        <div
          style={{
            position: "absolute",
            left: drawing.x * scale,
            top: drawing.y * scale,
            width: drawing.width * scale,
            height: drawing.height * scale,
            border: `${drawing.strokeWidth * scale}px solid ${drawing.color}`,
            borderRadius: drawing.type === "ellipse" ? "50%" : 0,
            pointerEvents: "none",
          }}
        />
      );
    } else if (drawing.type === "draw") {
      const d =
        "M " +
        drawing.rawPoints
          .map((p) => `${p.x * scale} ${p.y * scale}`)
          .join(" L ");
      preview = (
        <svg
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            overflow: "visible",
          }}
        >
          <path
            d={d}
            stroke={drawing.color}
            strokeWidth={drawing.strokeWidth * scale}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </svg>
      );
    }
  }

  return (
    <div className="page-wrap">
      <canvas ref={canvasRef} className="pdf-canvas" />
      <div
        ref={overlayRef}
        className={`overlay tool-${activeTool || "select"}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        {annotations.map((a) => (
          <Annotation
            key={a.id}
            annotation={a}
            scale={scale}
            selected={selectedId === a.id}
            onSelect={onSelect}
            onChange={(next) => onChange(page.index, next)}
            onDelete={(id) => onDelete(page.index, id)}
            toolActive={activeTool}
          />
        ))}
        {preview}
      </div>
    </div>
  );
}
