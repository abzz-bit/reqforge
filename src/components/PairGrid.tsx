import type { Pair } from "../types";
import { pair } from "../utils/model";
import { sensitive } from "../utils/security";
export function PairGrid({
  rows,
  onChange,
  secrets = false,
  files,
  onFile,
}: {
  rows: Pair[];
  onChange: (v: Pair[]) => void;
  secrets?: boolean;
  files?: boolean;
  onFile?: (id: string, f: File | undefined) => void;
}) {
  const patch = (id: string, v: Partial<Pair>) =>
    onChange(rows.map((p) => (p.id === id ? { ...p, ...v } : p)));
  return (
    <div className="pair-grid">
      <div className="table-label">
        ENABLED / KEY <span>VALUE</span>
      </div>
      {rows.map((p) => (
        <div className="pair" key={p.id}>
          <input
            aria-label="Enabled"
            type="checkbox"
            checked={p.enabled}
            onChange={(e) => patch(p.id, { enabled: e.target.checked })}
          />
          <input
            aria-label="Key"
            placeholder="Key"
            value={p.key}
            onChange={(e) => patch(p.id, { key: e.target.value })}
          />
          <input
            aria-label="Value"
            type={p.secret || sensitive(p.key) ? "password" : "text"}
            placeholder="Value or {{variable}}"
            value={p.value}
            onChange={(e) => patch(p.id, { value: e.target.value })}
          />
          {secrets && (
            <label className="secret-label">
              <input
                type="checkbox"
                checked={!!p.secret}
                onChange={(e) => patch(p.id, { secret: e.target.checked })}
              />
              Secret
            </label>
          )}
          {files && (
            <input
              className="file-field"
              aria-label="Attach file"
              type="file"
              onChange={(e) => onFile?.(p.id, e.target.files?.[0])}
            />
          )}
          <button
            title="Remove row"
            onClick={() => onChange(rows.filter((x) => x.id !== p.id))}
          >
            ×
          </button>
        </div>
      ))}
      <button className="subtle" onClick={() => onChange([...rows, pair()])}>
        + Add row
      </button>
    </div>
  );
}
