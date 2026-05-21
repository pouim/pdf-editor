"use client";

import { useEffect, useRef, useState } from "react";

/**
 * A draggable, resizable annotation rendered on top of a PDF page.
 *
 * Coordinates passed in are in pdf base coords (scale 1). The wrapping
 * page calls us with the `scale` so we can render at the right pixel size.
 */
export default function Annotation({
  annotation,
  scale,
  selected,
  onSelect,
  onChange,
  onDelete,
  toolActive,
}) {
  const ref = useRef(null);
  const [editing, setEditing] = useState(false);
  const dragState = useRef(null);

  const a = annotation;

  // Pixel size at current scale
  const left = a.x * scale;
  const top = a.y * scale;
  const width = a.width * scale;
  const height = a.height * scale;

  // -------- Drag move --------
  const onPointerDown = (e) => {
    if (editing) return;
    if (toolActive && toolActive !== "select") return;
    e.stopPropagation();
    onSelect(a.id);
    dragState.current = {
      mode: "move",
      startX: e.clientX,
      startY: e.clientY,
      origX: a.x,
      origY: a.y,
    };
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
  };

  const onPointerMove = (e) => {
    const ds = dragState.current;
    if (!ds) return;
    const dx = (e.clientX - ds.startX) / scale;
    const dy = (e.clientY - ds.startY) / scale;
    if (ds.mode === "move") {
      onChange({ ...a, x: ds.origX + dx, y: ds.origY + dy });
    } else if (ds.mode === "resize") {
      let nx = ds.origX;
      let ny = ds.origY;
      let nw = ds.origW;
      let nh = ds.origH;
      if (ds.corner.includes("e")) nw = Math.max(10, ds.origW + dx);
      if (ds.corner.includes("s")) nh = Math.max(10, ds.origH + dy);
      if (ds.corner.includes("w")) {
        nw = Math.max(10, ds.origW - dx);
        nx = ds.origX + dx;
        if (nw <= 10) nx = ds.origX + ds.origW - 10;
      }
      if (ds.corner.includes("n")) {
        nh = Math.max(10, ds.origH - dy);
        ny = ds.origY + dy;
        if (nh <= 10) ny = ds.origY + ds.origH - 10;
      }
      // For text, scale fontSize with height (keeps it readable)
      let extra = {};
      if (a.type === "text") {
        const ratio = nh / ds.origH;
        extra.fontSize = Math.max(6, Math.round((a.fontSize || 16) * ratio));
      }
      onChange({ ...a, x: nx, y: ny, width: nw, height: nh, ...extra });
    }
  };

  const onPointerUp = () => {
    dragState.current = null;
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerup", onPointerUp);
  };

  useEffect(
    () => () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
    },
    []
  );

  // -------- Resize --------
  const startResize = (corner) => (e) => {
    e.stopPropagation();
    e.preventDefault();
    onSelect(a.id);
    dragState.current = {
      mode: "resize",
      corner,
      startX: e.clientX,
      startY: e.clientY,
      origX: a.x,
      origY: a.y,
      origW: a.width,
      origH: a.height,
    };
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
  };

  // -------- Text editing --------
  const onDoubleClick = (e) => {
    if (a.type === "text") {
      e.stopPropagation();
      setEditing(true);
      setTimeout(() => {
        const el = ref.current;
        if (el) {
          el.focus();
          // Place cursor at end
          const range = document.createRange();
          range.selectNodeContents(el);
          range.collapse(false);
          const sel = window.getSelection();
          sel.removeAllRanges();
          sel.addRange(range);
        }
      }, 0);
    }
  };

  const onTextBlur = (e) => {
    setEditing(false);
    onChange({ ...a, text: e.currentTarget.innerText });
  };

  // -------- Render content per type --------
  let style = {
    left: `${left}px`,
    top: `${top}px`,
    width: `${width}px`,
    height: `${height}px`,
  };

  let content = null;

  if (a.type === "text") {
    style = {
      ...style,
      color: a.color || "#000",
      fontSize: `${(a.fontSize || 16) * scale}px`,
      fontFamily:
        a.fontFamily === "Times"
          ? "Times New Roman, serif"
          : a.fontFamily === "Courier"
          ? "Courier New, monospace"
          : "Helvetica, Arial, sans-serif",
      fontWeight: a.fontWeight || "normal",
      fontStyle: a.fontStyle || "normal",
    };
    content = a.text || "";
  } else if (a.type === "image" || a.type === "signature") {
    content = <img src={a.dataUrl} alt="" draggable={false} />;
  } else if (a.type === "rect") {
    style = {
      ...style,
      border: `${(a.strokeWidth || 2) * scale}px solid ${a.color || "#000"}`,
      background: a.fill || "transparent",
      borderRadius: 0,
    };
  } else if (a.type === "ellipse") {
    style = {
      ...style,
      border: `${(a.strokeWidth || 2) * scale}px solid ${a.color || "#000"}`,
      background: a.fill || "transparent",
      borderRadius: "50%",
    };
  } else if (a.type === "draw") {
    const pts = a.points || [];
    const d = pts.length
      ? "M " +
        pts
          .map((p) => `${p.x * scale} ${p.y * scale}`)
          .join(" L ")
      : "";
    content = (
      <svg>
        <path
          d={d}
          stroke={a.color || "#000"}
          strokeWidth={(a.strokeWidth || 2) * scale}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </svg>
    );
  }

  const showHandles = selected && (toolActive === "select" || !toolActive);
  const cursor = editing
    ? "text"
    : toolActive && toolActive !== "select"
    ? "default"
    : "move";

  const classes = ["annotation", a.type];
  if (selected) classes.push("selected");

  return (
    <div
      ref={ref}
      className={classes.join(" ")}
      style={{ ...style, cursor }}
      onPointerDown={onPointerDown}
      onDoubleClick={onDoubleClick}
      onBlur={a.type === "text" ? onTextBlur : undefined}
      contentEditable={a.type === "text" && editing}
      suppressContentEditableWarning
      spellCheck={false}
    >
      {content}
      {showHandles && (
        <>
          <span className="handle nw" onPointerDown={startResize("nw")} />
          <span className="handle ne" onPointerDown={startResize("ne")} />
          <span className="handle sw" onPointerDown={startResize("sw")} />
          <span className="handle se" onPointerDown={startResize("se")} />
          <button
            className="delete-btn"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onDelete(a.id);
            }}
            title="Delete"
          >
            ×
          </button>
        </>
      )}
    </div>
  );
}
