"use client";

import { useEffect, useRef, useState } from "react";
import { readFileAsDataURL } from "@/lib/pdfUtils";
import { CloseIcon, UploadIcon } from "./Icons";

/**
 * Modal for creating a signature: draw it with the mouse/touch, or
 * upload any image (PNG with transparency works great).
 */
export default function SignatureModal({ onCancel, onConfirm }) {
  const [tab, setTab] = useState("draw"); // 'draw' | 'upload'
  const canvasRef = useRef(null);
  const [hasInk, setHasInk] = useState(false);
  const drawing = useRef(false);
  const last = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ratio = Math.max(window.devicePixelRatio || 1, 1);
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    canvas.width = w * ratio;
    canvas.height = h * ratio;
    const ctx = canvas.getContext("2d");
    ctx.scale(ratio, ratio);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2.5;
  }, [tab]);

  const getPos = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const onDown = (e) => {
    e.preventDefault();
    canvasRef.current.setPointerCapture(e.pointerId);
    drawing.current = true;
    last.current = getPos(e);
  };

  const onMove = (e) => {
    if (!drawing.current) return;
    const p = getPos(e);
    const ctx = canvasRef.current.getContext("2d");
    ctx.beginPath();
    ctx.moveTo(last.current.x, last.current.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    last.current = p;
    if (!hasInk) setHasInk(true);
  };

  const onUp = () => {
    drawing.current = false;
  };

  const clearPad = () => {
    const c = canvasRef.current;
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, c.width, c.height);
    setHasInk(false);
  };

  const exportDrawn = () => {
    // Trim transparent margin so the signature isn't tiny inside a huge box
    const src = canvasRef.current;
    const ctx = src.getContext("2d");
    const data = ctx.getImageData(0, 0, src.width, src.height).data;
    let minX = src.width;
    let minY = src.height;
    let maxX = 0;
    let maxY = 0;
    for (let y = 0; y < src.height; y++) {
      for (let x = 0; x < src.width; x++) {
        const alpha = data[(y * src.width + x) * 4 + 3];
        if (alpha > 0) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX < minX || maxY < minY) return null;
    const pad = 6;
    minX = Math.max(0, minX - pad);
    minY = Math.max(0, minY - pad);
    maxX = Math.min(src.width - 1, maxX + pad);
    maxY = Math.min(src.height - 1, maxY + pad);
    const w = maxX - minX + 1;
    const h = maxY - minY + 1;
    const out = document.createElement("canvas");
    out.width = w;
    out.height = h;
    out.getContext("2d").drawImage(src, minX, minY, w, h, 0, 0, w, h);
    return out.toDataURL("image/png");
  };

  const confirmDrawn = () => {
    if (!hasInk) return;
    const dataUrl = exportDrawn();
    if (!dataUrl) return;
    onConfirm(dataUrl);
  };

  const onFileChosen = async (file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      alert("Please choose an image file (PNG, JPG, etc).");
      return;
    }
    const dataUrl = await readFileAsDataURL(file);
    onConfirm(dataUrl);
  };

  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <h2>Add a signature</h2>
            <p>Draw your signature or upload a PNG / image file.</p>
          </div>
          <button className="btn btn-ghost" onClick={onCancel} title="Close">
            <CloseIcon width={18} height={18} />
          </button>
        </div>

        <div className="tabs">
          <button
            className={`tab ${tab === "draw" ? "active" : ""}`}
            onClick={() => setTab("draw")}
          >
            Draw
          </button>
          <button
            className={`tab ${tab === "upload" ? "active" : ""}`}
            onClick={() => setTab("upload")}
          >
            Upload image
          </button>
        </div>

        {tab === "draw" ? (
          <>
            <canvas
              ref={canvasRef}
              className="signature-pad"
              onPointerDown={onDown}
              onPointerMove={onMove}
              onPointerUp={onUp}
              onPointerCancel={onUp}
            />
            <div className="modal-actions">
              <button className="btn btn-ghost" onClick={clearPad}>
                Clear
              </button>
              <div className="modal-actions-right">
                <button className="btn" onClick={onCancel}>
                  Cancel
                </button>
                <button
                  className="btn btn-primary"
                  onClick={confirmDrawn}
                  disabled={!hasInk}
                >
                  Add signature
                </button>
              </div>
            </div>
          </>
        ) : (
          <>
            <div
              className="upload-zone"
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                onFileChosen(e.dataTransfer.files?.[0]);
              }}
            >
              <div>
                <UploadIcon width={28} height={28} />
                <div style={{ marginTop: 8, fontWeight: 600 }}>
                  Click to upload or drop an image
                </div>
                <div style={{ fontSize: 12, marginTop: 4 }}>
                  PNG with transparency works best for signatures
                </div>
              </div>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => onFileChosen(e.target.files?.[0])}
            />
            <div className="modal-actions">
              <span />
              <div className="modal-actions-right">
                <button className="btn" onClick={onCancel}>
                  Cancel
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
