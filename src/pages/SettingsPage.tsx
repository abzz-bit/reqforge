import type { Workspace, Preferences } from "../types";
import { useWorkspace } from "../state/useWorkspace";
import { initialWorkspace } from "../utils/model";
import { parseImport } from "../storage/workspace";
export function SettingsPage({
  notify,
  replace,
  exportData,
}: {
  notify: (s: string) => void;
  replace: (s: Workspace) => void;
  exportData: () => void;
}) {
  const { data: d, update } = useWorkspace();
  const p = d.preferences;
  const patch = (v: Partial<Preferences>) =>
    update((s) => ({ ...s, preferences: { ...s.preferences, ...v } }));
  return (
    <div className="page settings-page">
      <div className="eyebrow">MAKE IT YOURS</div>
      <h1>Workspace settings</h1>
      <p className="hint">Preferences are saved locally in this browser.</p>
      <section>
        <h2>Appearance & editor</h2>
        <label>
          Theme
          <select
            value={p.theme}
            onChange={(e) =>
              patch({ theme: e.target.value as Preferences["theme"] })
            }
          >
            <option value="dark">Dark</option>
            <option value="light">Light</option>
            <option value="system">System</option>
          </select>
        </label>
        <label>
          Editor font size
          <input
            type="number"
            min="10"
            max="24"
            value={p.fontSize}
            onChange={(e) =>
              patch({
                fontSize: Math.max(10, Math.min(24, Number(e.target.value))),
              })
            }
          />
        </label>
        <label>
          Tab indentation
          <select
            value={p.indent}
            onChange={(e) => patch({ indent: Number(e.target.value) })}
          >
            {[2, 4, 8].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        <label>
          Workspace layout
          <select
            value={p.layout}
            onChange={(e) =>
              patch({ layout: e.target.value as Preferences["layout"] })
            }
          >
            <option value="vertical">Stacked</option>
            <option value="horizontal">Side by side</option>
          </select>
        </label>
      </section>
      <section>
        <h2>Requests & privacy</h2>
        <label>
          Default timeout (ms)
          <input
            type="number"
            min="100"
            max="300000"
            value={p.timeout}
            onChange={(e) =>
              patch({
                timeout: Math.max(
                  100,
                  Math.min(300000, Number(e.target.value)),
                ),
              })
            }
          />
        </label>
        <label>
          Keep sanitized request history
          <input
            type="checkbox"
            checked={p.history}
            onChange={(e) => patch({ history: e.target.checked })}
          />
        </label>
        <label>
          Store credentials & request bodies locally
          <input
            type="checkbox"
            checked={p.persistSecrets}
            onChange={(e) => {
              if (
                !e.target.checked ||
                confirm(
                  "Store secrets and request bodies in unencrypted browser storage? Anyone with access to this browser profile may read them. Exports remain redacted.",
                )
              )
                patch({ persistSecrets: e.target.checked });
            }}
          />
        </label>
        <p className="warning">
          Opt-in storage is not a secure vault. Default persistence redacts
          recognized sensitive fields and omits all bodies and form values.
          Arbitrary secrets in ordinary URLs or fields cannot always be
          identified: mark environment values as Secret.
        </p>
      </section>
      <section>
        <h2>Workspace data</h2>
        <div className="toolbar">
          <button onClick={exportData}>Export sanitized workspace</button>
          <label className="button">
            Import workspace
            <input
              type="file"
              accept=".json"
              hidden
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (file) {
                  try {
                    if (file.size > 10 * 1024 * 1024)
                      throw new Error("File exceeds 10 MiB");
                    const imported = parseImport(await file.text());
                    if (confirm("Replace this workspace with imported data?")) {
                      replace(imported);
                      notify("Workspace imported");
                    }
                  } catch (error) {
                    notify(String(error));
                  }
                }
                e.target.value = "";
              }}
            />
          </label>
          <button
            className="danger"
            onClick={() => {
              if (
                confirm(
                  "Clear all local ReqForge data and reset the workspace?",
                )
              ) {
                replace(initialWorkspace());
                notify("Workspace reset");
              }
            }}
          >
            Clear local data
          </button>
        </div>
        <p className="hint">
          Postman v2.x imports support nested folders, methods, URLs, headers
          and raw bodies. Scripts, tests, OAuth flows and Postman-specific
          settings are intentionally not executed. Imports redact credentials
          and bodies for safety.
        </p>
      </section>
      <section>
        <h2>Network model</h2>
        <p>
          Requests run directly from your browser using Fetch. The destination
          server must allow your origin with CORS. Network failures cannot
          reliably be labeled as CORS errors. Response headers are limited to
          those exposed by the server. No proxy or telemetry is used.
        </p>
      </section>
    </div>
  );
}
