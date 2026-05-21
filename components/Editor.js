"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  loadPdf,
  exportPdf,
  readFileAsArrayBuffer,
  readFileAsDataURL,
  getImageDimensions,
} from "@/lib/pdfUtils";
import PdfPage from "./PdfPage";
import Properties from "./Properties";
import SignatureModal from "./SignatureModal";
import {
  SelectIcon,
  TextIcon,
  ImageIcon,
  SignatureIcon,
  RectIcon,
  EllipseIcon,
  DrawIcon,
  DownloadIcon,
  UploadIcon,
  FileIcon,
  ZoomInIcon,
  ZoomOutIcon,
  UndoIcon,
  RedoIcon,
} from "./Icons";

const TOOLS = [
  { id: "select", label: "Select", Icon: SelectIcon },
  { id: "text", label: "Text", Icon: TextIcon },
  { id: "image", label: "Image", Icon: ImageIcon },
  { id: "signature", label: "Sign", Icon: SignatureIcon },
  { id: "rect", label: "Rect", Icon: RectIcon },
  { id: "ellipse", label: "Ellipse", Icon: EllipseIcon },
  { id: "draw", label: "Draw", Icon: DrawIcon },
];

let nextId = 1;
const newId = () => `a${nextId++}_${Date.now().toString(36)}`;

export default function Editor() {
  const [pdfBuffer, setPdfBuffer] = useState(null);
  const [filename, setFilename] = useState("");
  const [pages, setPages] = useState([]);
  const [annotationsByPage, setAnnotationsByPage] = useState({});
  const [activeTool, setActiveTool] = useState("select");
  const [selected, setSelected] = useState(null); // {pageIndex, id}
  const [currentPage, setCurrentPage] = useState(1);
  const [scale, setScale] = useState(1.25);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [showSignature, setShowSignature] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [toast, setToast] = useState(null);
  // history stacks for undo/redo (snapshots of annotationsByPage)
  const undoStack = useRef([]);
  const redoStack = useRef([]);

  const imageInputRef = useRef(null);
  const fileInputRef = useRef(null);
  const pageRefs = useRef({});

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 1800);
  };

  // ---------- Load / open ----------
  const handleFile = async (file) => {
    if (!file) return;
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      alert("Please choose a PDF file.");
      return;
    }
    setLoading(true);
    try {
      const buf = await readFileAsArrayBuffer(file);
      const { pages: pgs } = await loadPdf(buf);
      setPdfBuffer(buf);
      setPages(pgs);
      setAnnotationsByPage({});
      setSelected(null);
      setFilename(file.name);
      setCurrentPage(1);
      undoStack.current = [];
      redoStack.current = [];
    } catch (e) {
      console.error(e);
      alert("Could not open that PDF.");
    } finally {
      setLoading(false);
    }
  };

  // ---------- History ----------
  const pushHistory = useCallback((snapshot) => {
    undoStack.current.push(snapshot);
    if (undoStack.current.length > 80) undoStack.current.shift();
    redoStack.current = [];
  }, []);

  const snapshot = useCallback(
    () => JSON.parse(JSON.stringify(annotationsByPage)),
    [annotationsByPage]
  );

  const undo = () => {
    if (!undoStack.current.length) return;
    const last = undoStack.current.pop();
    redoStack.current.push(JSON.parse(JSON.stringify(annotationsByPage)));
    setAnnotationsByPage(last);
    setSelected(null);
  };
  const redo = () => {
    if (!redoStack.current.length) return;
    const next = redoStack.current.pop();
    undoStack.current.push(JSON.parse(JSON.stringify(annotationsByPage)));
    setAnnotationsByPage(next);
    setSelected(null);
  };

  // ---------- Annotations CRUD ----------
  const addAnnotation = (pageIndex, annotation, opts = {}) => {
    pushHistory(snapshot());
    const id = newId();
    setAnnotationsByPage((prev) => {
      const list = prev[pageIndex] || [];
      return { ...prev, [pageIndex]: [...list, { ...annotation, id }] };
    });
    if (opts.selectAndSwitchToSelect) {
      setSelected({ pageIndex, id });
      setActiveTool("select");
    } else {
      setSelected({ pageIndex, id });
    }
    return id;
  };

  const updateAnnotation = (pageIndex, next) => {
    setAnnotationsByPage((prev) => {
      const list = (prev[pageIndex] || []).map((a) => (a.id === next.id ? next : a));
      return { ...prev, [pageIndex]: list };
    });
  };

  // Wrap updates from input fields (color, size, etc) so each commit lands in history.
  const updateAnnotationCommit = (pageIndex, next) => {
    pushHistory(snapshot());
    updateAnnotation(pageIndex, next);
  };

  const deleteAnnotation = (pageIndex, id) => {
    pushHistory(snapshot());
    setAnnotationsByPage((prev) => ({
      ...prev,
      [pageIndex]: (prev[pageIndex] || []).filter((a) => a.id !== id),
    }));
    setSelected(null);
  };

  // ---------- Tool selection side-effects ----------
  const onPickTool = async (toolId) => {
    if (toolId === "image") {
      imageInputRef.current?.click();
      return;
    }
    if (toolId === "signature") {
      setShowSignature(true);
      return;
    }
    setActiveTool(toolId);
    if (toolId !== "select") setSelected(null);
  };

  // ---------- Image insertion (file picker) ----------
  const onImageChosen = async (file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      alert("Please choose an image file.");
      return;
    }
    const dataUrl = await readFileAsDataURL(file);
    insertImage(dataUrl, "image");
  };

  const insertImage = async (dataUrl, type = "image") => {
    const dims = await getImageDimensions(dataUrl);
    const page = pages.find((p) => p.index === currentPage) || pages[0];
    if (!page) return;
    // Fit into ~40% page width, preserve aspect ratio
    const maxW = page.width * 0.4;
    let w = dims.width;
    let h = dims.height;
    if (w > maxW) {
      const s = maxW / w;
      w *= s;
      h *= s;
    }
    const x = (page.width - w) / 2;
    const y = (page.height - h) / 2;
    addAnnotation(
      page.index,
      { type, dataUrl, x, y, width: w, height: h },
      { selectAndSwitchToSelect: true }
    );
  };

  // ---------- Export ----------
  const handleDownload = async () => {
    if (!pdfBuffer) return;
    setExporting(true);
    try {
      const bytes = await exportPdf({
        originalBuffer: pdfBuffer,
        pages,
        annotationsByPage,
      });
      const blob = new Blob([bytes], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      const stem = filename.replace(/\.pdf$/i, "") || "document";
      a.href = url;
      a.download = `${stem}-edited.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast("Downloaded edited PDF");
    } catch (e) {
      console.error(e);
      alert("Export failed: " + e.message);
    } finally {
      setExporting(false);
    }
  };

  // ---------- Keyboard shortcuts ----------
  useEffect(() => {
    const onKey = (e) => {
      const tag = (e.target.tagName || "").toLowerCase();
      const inField =
        tag === "input" ||
        tag === "textarea" ||
        e.target.isContentEditable;
      if (inField) return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z" && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if (
        ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z" && e.shiftKey) ||
        ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "y")
      ) {
        e.preventDefault();
        redo();
      } else if ((e.key === "Delete" || e.key === "Backspace") && selected) {
        e.preventDefault();
        deleteAnnotation(selected.pageIndex, selected.id);
      } else if (e.key === "Escape") {
        setSelected(null);
        setActiveTool("select");
      } else if (e.key === "v") setActiveTool("select");
      else if (e.key === "t") setActiveTool("text");
      else if (e.key === "r") setActiveTool("rect");
      else if (e.key === "o") setActiveTool("ellipse");
      else if (e.key === "d") setActiveTool("draw");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, annotationsByPage]);

  // ---------- Scroll to a page when picked from sidebar ----------
  const jumpToPage = (idx) => {
    setCurrentPage(idx);
    const el = pageRefs.current[idx];
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const selectedAnnotation = useMemo(() => {
    if (!selected) return null;
    const list = annotationsByPage[selected.pageIndex] || [];
    return list.find((a) => a.id === selected.id) || null;
  }, [selected, annotationsByPage]);

  // ---------- Render: dropzone state ----------
  if (!pdfBuffer) {
    return (
      <div className="app">
        <Topbar
          filename=""
          onDownload={null}
          exporting={false}
          onOpen={() => fileInputRef.current?.click()}
          scale={scale}
          setScale={setScale}
          canUndo={false}
          canRedo={false}
          onUndo={undo}
          onRedo={redo}
        />
        <div
          className="dropzone-wrap"
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            handleFile(e.dataTransfer.files?.[0]);
          }}
        >
          <div
            className={`dropzone ${dragging ? "dragging" : ""}`}
            onClick={() => fileInputRef.current?.click()}
          >
            <div className="drop-icon">
              <UploadIcon />
            </div>
            <h2>Drop a PDF here</h2>
            <p>Or click to choose a file from your computer</p>
            <button className="btn btn-primary">
              <FileIcon width={16} height={16} /> Open PDF
            </button>
            <div className="feature-tags">
              <span className="feature-tag">Text</span>
              <span className="feature-tag">Images</span>
              <span className="feature-tag">Signatures</span>
              <span className="feature-tag">Shapes</span>
              <span className="feature-tag">Freehand draw</span>
              <span className="feature-tag">100% in your browser</span>
            </div>
          </div>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/pdf,.pdf"
          hidden
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
        {loading && <div className="toast"><span className="spinner" /> Loading PDF…</div>}
      </div>
    );
  }

  // ---------- Render: full editor ----------
  return (
    <div className="app">
      <Topbar
        filename={filename}
        onOpen={() => fileInputRef.current?.click()}
        onDownload={handleDownload}
        exporting={exporting}
        scale={scale}
        setScale={setScale}
        canUndo={undoStack.current.length > 0}
        canRedo={redoStack.current.length > 0}
        onUndo={undo}
        onRedo={redo}
      />

      <div className="main">
        <nav className="sidebar">
          {TOOLS.map((t) => (
            <button
              key={t.id}
              className={`tool-btn ${activeTool === t.id ? "active" : ""}`}
              onClick={() => onPickTool(t.id)}
              title={t.label}
            >
              <t.Icon />
              <span>{t.label}</span>
            </button>
          ))}
        </nav>

        <div className="canvas-area">
          <div className="canvas-stack">
            {pages.map((p) => (
              <div
                key={p.index}
                ref={(el) => (pageRefs.current[p.index] = el)}
              >
                <PdfPage
                  page={p}
                  scale={scale}
                  annotations={annotationsByPage[p.index] || []}
                  selectedId={selected?.pageIndex === p.index ? selected.id : null}
                  activeTool={activeTool}
                  onSelect={(id) =>
                    id ? setSelected({ pageIndex: p.index, id }) : setSelected(null)
                  }
                  onCreate={addAnnotation}
                  onChange={updateAnnotation}
                  onDelete={deleteAnnotation}
                  onPageClick={(idx) => setCurrentPage(idx)}
                />
                <div className="page-label" style={{ textAlign: "center", marginTop: 8 }}>
                  Page {p.index} of {pages.length}
                </div>
              </div>
            ))}
          </div>
        </div>

        <Properties
          annotation={selectedAnnotation}
          onChange={(next) =>
            selected && updateAnnotationCommit(selected.pageIndex, next)
          }
          pages={pages}
          currentPage={currentPage}
          onJumpToPage={jumpToPage}
        />
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf,.pdf"
        hidden
        onChange={(e) => handleFile(e.target.files?.[0])}
      />
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          onImageChosen(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      {showSignature && (
        <SignatureModal
          onCancel={() => setShowSignature(false)}
          onConfirm={(dataUrl) => {
            setShowSignature(false);
            insertImage(dataUrl, "signature");
          }}
        />
      )}

      {toast && <div className="toast">{toast}</div>}
      {loading && (
        <div className="toast">
          <span className="spinner" /> Loading PDF…
        </div>
      )}
    </div>
  );
}

function Topbar({
  filename,
  onOpen,
  onDownload,
  exporting,
  scale,
  setScale,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
}) {
  return (
    <header className="topbar">
      <div className="topbar-left">
        <div className="brand">
          <span className="brand-icon">PDF</span>
          <span>Editor</span>
        </div>
        {filename && <span className="filename" title={filename}>{filename}</span>}
      </div>

      <div className="topbar-center">
        {onDownload && (
          <>
            <button
              className="btn btn-ghost"
              onClick={onUndo}
              disabled={!canUndo}
              title="Undo (⌘Z)"
            >
              <UndoIcon width={16} height={16} />
            </button>
            <button
              className="btn btn-ghost"
              onClick={onRedo}
              disabled={!canRedo}
              title="Redo (⌘⇧Z)"
            >
              <RedoIcon width={16} height={16} />
            </button>
            <span className="divider-vert" />
            <div className="zoom-controls">
              <button onClick={() => setScale((s) => Math.max(0.4, +(s - 0.1).toFixed(2)))}>
                <ZoomOutIcon width={14} height={14} />
              </button>
              <span className="zoom-label">{Math.round(scale * 100)}%</span>
              <button onClick={() => setScale((s) => Math.min(3, +(s + 0.1).toFixed(2)))}>
                <ZoomInIcon width={14} height={14} />
              </button>
            </div>
          </>
        )}
      </div>

      <div className="topbar-right">
        <button className="btn" onClick={onOpen}>
          <FileIcon width={16} height={16} /> Open
        </button>
        {onDownload && (
          <button className="btn btn-primary" onClick={onDownload} disabled={exporting}>
            {exporting ? (
              <>
                <span className="spinner" /> Exporting…
              </>
            ) : (
              <>
                <DownloadIcon width={16} height={16} /> Download
              </>
            )}
          </button>
        )}
      </div>
    </header>
  );
}
