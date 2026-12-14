import { useState } from "react";
export function JsonTree({
  value,
  label = "root",
  depth = 0,
}: {
  value: unknown;
  label?: string;
  depth?: number;
}) {
  const [open, setOpen] = useState(depth === 0);
  if (value && typeof value === "object") {
    if (depth >= 20)
      return (
        <p className="hint">
          Maximum tree depth reached. Use Raw to inspect deeper values.
        </p>
      );
    const entries = Object.entries(value);
    return (
      <details open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
        <summary>
          <b>{label}</b>{" "}
          <span className="muted">
            {Array.isArray(value) ? "Array" : "Object"} · {entries.length}
          </span>
        </summary>
        {open && (
          <div className="tree">
            {entries.slice(0, 100).map(([k, v]) => (
              <JsonTree key={k} value={v} label={k} depth={depth + 1} />
            ))}
            {entries.length > 100 && (
              <p className="hint">
                Showing the first 100 entries. Raw view and download contain the
                full document.
              </p>
            )}
          </div>
        )}
      </details>
    );
  }
  return (
    <div className="tree-leaf">
      <span>{label}: </span>
      <code>{JSON.stringify(value)}</code>
    </div>
  );
}
