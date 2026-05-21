"use client";

/**
 * Right-hand panel that edits the properties of the currently selected
 * annotation. Falls back to a page list when nothing is selected.
 */
export default function Properties({
  annotation,
  onChange,
  pages,
  currentPage,
  onJumpToPage,
}) {
  if (!annotation) {
    return (
      <aside className="props">
        <h3>Pages</h3>
        <div className="pages-list">
          {pages.map((p) => (
            <div
              key={p.index}
              className={`page-thumb-row ${currentPage === p.index ? "active" : ""}`}
              onClick={() => onJumpToPage(p.index)}
            >
              <span>Page {p.index}</span>
              <span style={{ marginLeft: "auto" }}>
                {Math.round(p.width)}×{Math.round(p.height)}
              </span>
            </div>
          ))}
        </div>
        <p className="empty">
          Click a tool on the left to add something, or click an existing item to edit it.
        </p>
      </aside>
    );
  }

  const a = annotation;
  const set = (patch) => onChange({ ...a, ...patch });

  return (
    <aside className="props">
      <h3>{titleFor(a.type)}</h3>

      {a.type === "text" && (
        <>
          <div className="field">
            <label>Text</label>
            <textarea
              rows={3}
              value={a.text || ""}
              onChange={(e) => set({ text: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Font</label>
            <select
              value={a.fontFamily || "Helvetica"}
              onChange={(e) => set({ fontFamily: e.target.value })}
            >
              <option value="Helvetica">Helvetica</option>
              <option value="Times">Times</option>
              <option value="Courier">Courier</option>
            </select>
          </div>
          <div className="field-row">
            <div className="field">
              <label>Size</label>
              <input
                type="number"
                min={6}
                max={200}
                value={Math.round(a.fontSize || 16)}
                onChange={(e) => set({ fontSize: Number(e.target.value) })}
              />
            </div>
            <div className="field">
              <label>Color</label>
              <input
                type="color"
                value={a.color || "#000000"}
                onChange={(e) => set({ color: e.target.value })}
              />
            </div>
          </div>
          <div className="field-row">
            <div className="field">
              <label>Weight</label>
              <select
                value={a.fontWeight || "normal"}
                onChange={(e) => set({ fontWeight: e.target.value })}
              >
                <option value="normal">Normal</option>
                <option value="bold">Bold</option>
              </select>
            </div>
            <div className="field">
              <label>Style</label>
              <select
                value={a.fontStyle || "normal"}
                onChange={(e) => set({ fontStyle: e.target.value })}
              >
                <option value="normal">Normal</option>
                <option value="italic">Italic</option>
              </select>
            </div>
          </div>
        </>
      )}

      {(a.type === "rect" || a.type === "ellipse") && (
        <>
          <div className="field-row">
            <div className="field">
              <label>Stroke</label>
              <input
                type="color"
                value={a.color || "#000000"}
                onChange={(e) => set({ color: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Fill</label>
              <input
                type="color"
                value={a.fill || "#ffffff"}
                onChange={(e) => set({ fill: e.target.value })}
              />
            </div>
          </div>
          <div className="field">
            <label>
              <input
                type="checkbox"
                checked={!!a.fill}
                onChange={(e) =>
                  set({ fill: e.target.checked ? a.fill || "#ffffff" : null })
                }
                style={{ marginRight: 6 }}
              />
              Filled
            </label>
          </div>
          <div className="field">
            <label>Stroke width</label>
            <input
              type="number"
              min={0}
              max={20}
              step={1}
              value={a.strokeWidth || 2}
              onChange={(e) => set({ strokeWidth: Number(e.target.value) })}
            />
          </div>
        </>
      )}

      {a.type === "draw" && (
        <>
          <div className="field">
            <label>Stroke color</label>
            <input
              type="color"
              value={a.color || "#000000"}
              onChange={(e) => set({ color: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Stroke width</label>
            <input
              type="number"
              min={1}
              max={20}
              step={1}
              value={a.strokeWidth || 2}
              onChange={(e) => set({ strokeWidth: Number(e.target.value) })}
            />
          </div>
        </>
      )}

      {(a.type === "image" || a.type === "signature") && (
        <>
          <p style={{ color: "var(--muted)", fontSize: 12, marginTop: 0 }}>
            Drag the handles to resize. Drag the item to move it.
          </p>
        </>
      )}

      <div className="section-title">Position</div>
      <div className="field-row">
        <div className="field">
          <label>X</label>
          <input
            type="number"
            value={Math.round(a.x)}
            onChange={(e) => set({ x: Number(e.target.value) })}
          />
        </div>
        <div className="field">
          <label>Y</label>
          <input
            type="number"
            value={Math.round(a.y)}
            onChange={(e) => set({ y: Number(e.target.value) })}
          />
        </div>
      </div>
      <div className="field-row">
        <div className="field">
          <label>Width</label>
          <input
            type="number"
            value={Math.round(a.width)}
            onChange={(e) => set({ width: Math.max(5, Number(e.target.value)) })}
          />
        </div>
        <div className="field">
          <label>Height</label>
          <input
            type="number"
            value={Math.round(a.height)}
            onChange={(e) => set({ height: Math.max(5, Number(e.target.value)) })}
          />
        </div>
      </div>
    </aside>
  );
}

function titleFor(type) {
  switch (type) {
    case "text":
      return "Text";
    case "image":
      return "Image";
    case "signature":
      return "Signature";
    case "rect":
      return "Rectangle";
    case "ellipse":
      return "Ellipse";
    case "draw":
      return "Drawing";
    default:
      return "Item";
  }
}
