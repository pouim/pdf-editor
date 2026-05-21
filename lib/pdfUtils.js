"use client";

import * as pdfjsLib from "pdfjs-dist/build/pdf";
import workerSrc from "pdfjs-dist/build/pdf.worker.min.js?url";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

if (typeof window !== "undefined") {
  pdfjsLib.GlobalWorkerOptions.workerSrc = workerSrc;
}

/**
 * Load a PDF from an ArrayBuffer and return page metadata at scale 1.
 */
export async function loadPdf(arrayBuffer) {
  const copy = arrayBuffer.slice(0); // pdf.js detaches the buffer
  const pdf = await pdfjsLib.getDocument({ data: copy }).promise;
  const pages = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({ scale: 1 });
    pages.push({
      index: i,
      width: viewport.width,
      height: viewport.height,
      pageObject: page,
    });
  }
  return { pdf, pages };
}

/**
 * Render a single PDF page into a canvas element at the given scale.
 */
export async function renderPage(page, canvas, scale) {
  const viewport = page.getViewport({ scale });
  const ctx = canvas.getContext("2d");
  const ratio = Math.max(window.devicePixelRatio || 1, 1);
  canvas.width = Math.floor(viewport.width * ratio);
  canvas.height = Math.floor(viewport.height * ratio);
  canvas.style.width = `${viewport.width}px`;
  canvas.style.height = `${viewport.height}px`;
  const transform = ratio !== 1 ? [ratio, 0, 0, ratio, 0, 0] : null;
  const task = page.render({ canvasContext: ctx, viewport, transform });
  await task.promise;
}

export function readFileAsArrayBuffer(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsArrayBuffer(file);
  });
}

export function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/** Load an HTML image and resolve with its natural width/height. */
export function getImageDimensions(dataUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = reject;
    img.src = dataUrl;
  });
}

function hexToRgb(hex) {
  let h = (hex || "#000000").replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h, 16);
  return {
    r: ((n >> 16) & 255) / 255,
    g: ((n >> 8) & 255) / 255,
    b: (n & 255) / 255,
  };
}

async function embedImage(pdfDoc, dataUrl) {
  const isPng = dataUrl.startsWith("data:image/png");
  const base64 = dataUrl.split(",")[1];
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  return isPng ? pdfDoc.embedPng(bytes) : pdfDoc.embedJpg(bytes);
}

/**
 * Export the edited PDF using pdf-lib.
 * Coordinates in annotations are in pdf.js base coords (top-left origin,
 * pixels at scale 1), matching the dimensions returned by loadPdf().
 */
export async function exportPdf({ originalBuffer, pages, annotationsByPage }) {
  const pdfDoc = await PDFDocument.load(originalBuffer.slice(0));
  const helvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const helveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const helveticaOblique = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);
  const timesRoman = await pdfDoc.embedFont(StandardFonts.TimesRoman);
  const timesBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);
  const courier = await pdfDoc.embedFont(StandardFonts.Courier);
  const courierBold = await pdfDoc.embedFont(StandardFonts.CourierBold);

  const pickFont = (family, bold, italic) => {
    if (family === "Times") return bold ? timesBold : timesRoman;
    if (family === "Courier") return bold ? courierBold : courier;
    if (italic && !bold) return helveticaOblique;
    return bold ? helveticaBold : helvetica;
  };

  const pdfPages = pdfDoc.getPages();

  for (let pageIdx = 0; pageIdx < pdfPages.length; pageIdx++) {
    const pdfPage = pdfPages[pageIdx];
    const baseMeta = pages[pageIdx];
    const annots = annotationsByPage[pageIdx + 1] || [];
    const pdfWidth = pdfPage.getWidth();
    const pdfHeight = pdfPage.getHeight();
    const sx = pdfWidth / baseMeta.width;
    const sy = pdfHeight / baseMeta.height;

    for (const a of annots) {
      const x = a.x * sx;
      const w = a.width * sx;
      const h = a.height * sy;
      const yTop = a.y * sy;
      const y = pdfHeight - yTop - h;

      if (a.type === "text") {
        const color = hexToRgb(a.color || "#000000");
        const font = pickFont(a.fontFamily, a.fontWeight === "bold", a.fontStyle === "italic");
        const fontSize = (a.fontSize || 16) * sy;
        const lineHeight = fontSize * 1.2;
        const lines = (a.text || "").split("\n");
        // Baseline of first line ~ top + ascent (we approximate with fontSize * 0.8 from top)
        let cursorY = pdfHeight - yTop - fontSize * 0.85;
        for (const line of lines) {
          pdfPage.drawText(line, {
            x,
            y: cursorY,
            size: fontSize,
            font,
            color: rgb(color.r, color.g, color.b),
          });
          cursorY -= lineHeight;
        }
      } else if (a.type === "image" || a.type === "signature") {
        if (!a.dataUrl) continue;
        const img = await embedImage(pdfDoc, a.dataUrl);
        pdfPage.drawImage(img, { x, y, width: w, height: h });
      } else if (a.type === "rect") {
        const stroke = hexToRgb(a.color || "#000000");
        const fillObj = a.fill ? hexToRgb(a.fill) : null;
        pdfPage.drawRectangle({
          x,
          y,
          width: w,
          height: h,
          borderColor: rgb(stroke.r, stroke.g, stroke.b),
          borderWidth: a.strokeWidth || 2,
          color: fillObj ? rgb(fillObj.r, fillObj.g, fillObj.b) : undefined,
        });
      } else if (a.type === "ellipse") {
        const stroke = hexToRgb(a.color || "#000000");
        const fillObj = a.fill ? hexToRgb(a.fill) : null;
        pdfPage.drawEllipse({
          x: x + w / 2,
          y: y + h / 2,
          xScale: w / 2,
          yScale: h / 2,
          borderColor: rgb(stroke.r, stroke.g, stroke.b),
          borderWidth: a.strokeWidth || 2,
          color: fillObj ? rgb(fillObj.r, fillObj.g, fillObj.b) : undefined,
        });
      } else if (a.type === "draw") {
        if (!a.points || a.points.length < 2) continue;
        const stroke = hexToRgb(a.color || "#000000");
        const sw = a.strokeWidth || 2;
        // Points are stored in local (annotation) coords; transform to PDF coords.
        const pts = a.points.map((p) => ({
          x: x + p.x * sx,
          y: pdfHeight - (yTop + p.y * sy),
        }));
        for (let i = 1; i < pts.length; i++) {
          pdfPage.drawLine({
            start: pts[i - 1],
            end: pts[i],
            thickness: sw,
            color: rgb(stroke.r, stroke.g, stroke.b),
          });
        }
      }
    }
  }

  return pdfDoc.save();
}
