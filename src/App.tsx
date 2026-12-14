import { Command, Plus, Upload } from "lucide-react";
import { Sidebar } from "./layouts/Sidebar";
import { SavedRequestRow } from "./components/SavedRequestRow";
import { useCallback, useEffect, useRef, useState } from "react";

import type { RequestDoc, Result } from "./types";
import { useWorkspace } from "./state/useWorkspace";
import { newRequest, uid } from "./utils/model";
import { sanitizeUrl, sensitive } from "./utils/security";
import { buildRequest, executeRequest } from "./services/http";
import {
  cloneRequest,
  exportWorkspace,
  mergeImported,
  parseImport,
} from "./storage/workspace";
import { download } from "./utils/json";
import { RequestPanel } from "./components/RequestPanel";
import { ResponsePanel } from "./components/ResponsePanel";
import { ToolsPage } from "./pages/ToolsPage";
import { SettingsPage } from "./pages/SettingsPage";
import { EnvironmentPage } from "./pages/EnvironmentPage";
export default function App() {
  const { data: d, update, replace, storageError } = useWorkspace();
  const [page, setPage] = useState("workspace");
  const [collapsed, setCollapsed] = useState(false);
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState("");
  const [palette, setPalette] = useState(false);
  const [command, setCommand] = useState("");
  const [results, setResults] = useState<Record<string, Result>>({});
  const [running, setRunning] = useState<string[]>([]);
  const [historyMethod, setHistoryMethod] = useState("ALL");
  const controllers = useRef(new Map<string, AbortController>());
  const files = useRef<Record<string, Record<string, File>>>({});
  const input = useRef<HTMLInputElement>(null);
  const active = d.requests.find((r) => r.id === d.activeId);
  const notify = useCallback((s: string) => setToast(s), []);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 5000);
    return () => clearTimeout(timer);
  }, [toast]);
  useEffect(() => {
    const m = matchMedia("(prefers-color-scheme: dark)");
    const apply = () =>
      (document.documentElement.dataset.theme =
        d.preferences.theme === "system"
          ? m.matches
            ? "dark"
            : "light"
          : d.preferences.theme);
    apply();
    m.addEventListener("change", apply);
    return () => m.removeEventListener("change", apply);
  }, [d.preferences.theme]);
  const open = useCallback(
    (id: string) => {
      update((s) => ({
        ...s,
        tabs: s.tabs.includes(id) ? s.tabs : [...s.tabs, id],
        activeId: id,
      }));
      setPage("workspace");
    },
    [update],
  );
  const create = useCallback(
    (overrides: Partial<RequestDoc> = {}) => {
      const req = newRequest({ timeout: d.preferences.timeout, ...overrides });
      update((s) => ({
        ...s,
        requests: [...s.requests, req],
        tabs: [...s.tabs, req.id],
        activeId: req.id,
      }));
      setPage("workspace");
    },
    [d.preferences.timeout, update],
  );
  const patch = useCallback(
    (v: Partial<RequestDoc>) =>
      update((s) => ({
        ...s,
        requests: s.requests.map((r) =>
          r.id === s.activeId ? { ...r, ...v, dirty: true } : r,
        ),
      })),
    [update],
  );
  const save = useCallback(() => {
    if (!active) return;
    let collectionId = active.collectionId;
    if (!collectionId) {
      collectionId = d.collections[0]?.id ?? uid();
      if (!d.collections.length)
        update((s) => ({
          ...s,
          collections: [
            { id: collectionId, name: "My collection", folders: [] },
          ],
        }));
    }
    patch({ collectionId });
    update((s) => ({
      ...s,
      requests: s.requests.map((r) =>
        r.id === s.activeId ? { ...r, dirty: false } : r,
      ),
    }));
    notify(
      "Request saved. Sensitive fields and bodies remain memory-only by default.",
    );
  }, [active, d.collections, notify, patch, update]);
  const send = useCallback(async () => {
    if (!active || controllers.current.has(active.id)) return;
    const env = d.environments.find((e) => e.id === d.environmentId);
    let endpoint = "";
    try {
      endpoint = buildRequest(active, env, files.current[active.id]).url;
    } catch (e) {
      notify(e instanceof Error ? e.message : "Invalid request");
      return;
    }
    const controller = new AbortController();
    controllers.current.set(active.id, controller);
    setRunning((s) => [...s, active.id]);
    const result = await executeRequest(
      active,
      env,
      controller,
      files.current[active.id],
    );
    controllers.current.delete(active.id);
    setRunning((s) => s.filter((id) => id !== active.id));
    setResults((s) => ({ ...s, [active.id]: result }));
    if (d.preferences.history)
      update((s) => ({
        ...s,
        history: [
          {
            id: uid(),
            method: active.method,
            url: sanitizeUrl(endpoint, [
              active.auth.token,
              active.auth.username,
              active.auth.password,
              active.auth.value,
              ...(env?.variables.filter((v) => v.secret || sensitive(v.key)).map((v) => v.value) ??
                []),
            ]),
            status: result.status,
            duration: result.duration,
            timestamp: new Date().toISOString(),
          },
          ...s.history,
        ].slice(0, 500),
      }));
  }, [
    active,
    d.environmentId,
    d.environments,
    d.preferences.history,
    notify,
    update,
  ]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      if (e.key === "Enter") {
        e.preventDefault();
        void send();
      }
      if (e.key.toLowerCase() === "s" && active) {
        e.preventDefault();
        save();
      }
      if (e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPalette((v) => !v);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [send, save, active]);
  const remove = (id: string) => {
    if (!confirm("Delete this request?")) return;
    controllers.current.get(id)?.abort();
    update((s) => ({
      ...s,
      requests: s.requests.filter((r) => r.id !== id),
      tabs: s.tabs.filter((t) => t !== id),
      activeId: s.activeId === id ? "" : s.activeId,
    }));
  };
  const close = (id: string) => {
    const req = d.requests.find((r) => r.id === id);
    if (
      req?.dirty &&
      !confirm(
        "Close this tab with unsaved changes? The draft remains in the workspace.",
      )
    )
      return;
    update((s) => ({
      ...s,
      tabs: s.tabs.filter((t) => t !== id),
      activeId:
        s.activeId === id
          ? (s.tabs.filter((t) => t !== id).at(-1) ?? "")
          : s.activeId,
    }));
  };
  const importFile = async (file?: File) => {
    if (!file) return;
    try {
      if (file.size > 10 * 1024 * 1024)
        throw new Error("Import exceeds 10 MiB");
      const imported = parseImport(await file.text());
      update((s) => mergeImported(s, imported));
      notify(
        "Imported. Postman auth, scripts and tests are not executed or imported.",
      );
    } catch (e) {
      notify("Import failed: " + String(e));
    }
  };
  const requestRow = (r: RequestDoc) => (
    <SavedRequestRow key={r.id} request={r} onOpen={open} />
  );
  const matches = (r: RequestDoc) =>
    (r.name + " " + r.url).toLowerCase().includes(search.toLowerCase());
  return (
    <div className={"app " + (collapsed ? "sidebar-collapsed" : "")}>
      <Sidebar
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        search={search}
        setSearch={setSearch}
        page={page}
        setPage={setPage}
        create={create}
        open={open}
        onImport={() => input.current?.click()}
      />

      <main>
        <header className="topbar">
          <span>
            Personal workspace{" "}
            <span className="muted">
              / {page === "workspace" ? "Request builder" : page}
            </span>
          </span>
          <div className="top-actions">
            <select
              aria-label="Active environment"
              value={d.environmentId}
              onChange={(e) =>
                update((s) => ({ ...s, environmentId: e.target.value }))
              }
            >
              <option value="">No environment</option>
              {d.environments.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
            </select>
            <button title="Command palette" onClick={() => setPalette(true)}>
              <Command size={15} />
              <kbd>Ctrl K</kbd>
            </button>
          </div>
        </header>
        <input
          type="file"
          accept=".json"
          ref={input}
          hidden
          onChange={(e) => {
            void importFile(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        {storageError && <div className="warning">{storageError}</div>}
        {page === "workspace" ? (
          <>
            <div className="tabs">
              {d.tabs.map((id) => {
                const r = d.requests.find((x) => x.id === id);
                return (
                  r && (
                    <div
                      className={id === d.activeId ? "tab active" : "tab"}
                      key={id}
                    >
                      <button onClick={() => open(id)}>
                        <span className={"method " + r.method.toLowerCase()}>
                          {r.method}
                        </span>
                        {r.name}
                        {r.dirty ? " •" : ""}
                      </button>
                      <button title="Close tab" onClick={() => close(id)}>
                        ×
                      </button>
                    </div>
                  )
                );
              })}
              <button title="New request" onClick={() => create()}>
                <Plus size={16} />
              </button>
            </div>
            {active ? (
              <>
                <div className="request-heading">
                  <input
                    aria-label="Request name"
                    value={active.name}
                    onChange={(e) => patch({ name: e.target.value })}
                  />
                  <button
                    onClick={() => {
                      const copy = cloneRequest(active);
                      update((s) => ({
                        ...s,
                        requests: [...s.requests, copy],
                      }));
                      open(copy.id);
                    }}
                  >
                    Duplicate
                  </button>
                  <button onClick={() => remove(active.id)}>Delete</button>
                  <button onClick={save}>
                    Save <kbd>Ctrl S</kbd>
                  </button>
                </div>
                <div className="urlbar">
                  <select
                    aria-label="HTTP method"
                    value={active.method}
                    onChange={(e) => patch({ method: e.target.value })}
                  >
                    {[
                      "GET",
                      "POST",
                      "PUT",
                      "PATCH",
                      "DELETE",
                      "HEAD",
                      "OPTIONS",
                    ].map((m) => (
                      <option key={m}>{m}</option>
                    ))}
                  </select>
                  <input
                    aria-label="Request URL"
                    placeholder="https://api.example.com/v1/users"
                    value={active.url}
                    onChange={(e) => patch({ url: e.target.value })}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") void send();
                    }}
                  />
                  {running.includes(active.id) ? (
                    <button
                      className="cancel"
                      onClick={() =>
                        controllers.current.get(active.id)?.abort()
                      }
                    >
                      Cancel
                    </button>
                  ) : (
                    <button className="primary" onClick={() => void send()}>
                      Send <span>↗</span>
                    </button>
                  )}
                </div>
                <div className="organize">
                  <select
                    aria-label="Collection"
                    value={active.collectionId}
                    onChange={(e) =>
                      patch({ collectionId: e.target.value, folderId: "" })
                    }
                  >
                    <option value="">Draft / unsaved</option>
                    {d.collections.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Folder"
                    value={active.folderId}
                    onChange={(e) => patch({ folderId: e.target.value })}
                  >
                    <option value="">Collection root</option>
                    {d.collections
                      .find((c) => c.id === active.collectionId)
                      ?.folders.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.name}
                        </option>
                      ))}
                  </select>
                  <span className="spacer" />
                  <button
                    title="Toggle workspace layout"
                    onClick={() =>
                      update((s) => ({
                        ...s,
                        preferences: {
                          ...s.preferences,
                          layout:
                            s.preferences.layout === "vertical"
                              ? "horizontal"
                              : "vertical",
                        },
                      }))
                    }
                  >
                    {d.preferences.layout === "vertical"
                      ? "▥ Side by side"
                      : "▤ Stacked"}
                  </button>
                </div>
                <div className={"split " + d.preferences.layout}>
                  <RequestPanel
                    key={active.id}
                    request={active}
                    patch={patch}
                    notify={notify}
                    onFile={(id, f) => {
                      files.current[active.id] ??= {};
                      if (f) files.current[active.id][id] = f;
                      else delete files.current[active.id][id];
                    }}
                  />
                  <ResponsePanel
                    result={results[active.id]}
                    loading={running.includes(active.id)}
                    notify={notify}
                  />
                </div>
              </>
            ) : (
              <div className="welcome">
                <div className="eyebrow">YOUR LOCAL API WORKBENCH</div>
                <h1>
                  Good APIs start
                  <br />
                  with a better request.
                </h1>
                <p>
                  Build, send, inspect. A focused workspace for the
                  <br />
                  details that make your APIs work.
                </p>
                <div className="welcome-actions">
                  <button className="primary" onClick={() => create()}>
                    <Plus size={16} />
                    Create a request
                  </button>
                  <button onClick={() => input.current?.click()}>
                    <Upload size={16} />
                    Import collection
                  </button>
                </div>
                <div className="welcome-grid">
                  <section>
                    <h3>QUICK START</h3>
                    {d.requests.slice(0, 4).map((r) => (
                      <button key={r.id} onClick={() => open(r.id)}>
                        <span className={"method " + r.method.toLowerCase()}>
                          {r.method}
                        </span>
                        {r.name}
                        <span className="spacer" />↗
                      </button>
                    ))}
                  </section>
                  <section>
                    <h3>RECENT ACTIVITY</h3>
                    {d.history.length ? (
                      d.history.slice(0, 4).map((h) => (
                        <button
                          key={h.id}
                          onClick={() =>
                            create({
                              url: h.url,
                              method: h.method,
                              name: "From history",
                            })
                          }
                        >
                          {h.method} {h.url}
                          <span className="muted">{h.status || "Failed"}</span>
                        </button>
                      ))
                    ) : (
                      <p>
                        No requests sent yet.
                        <br />
                        Your next discovery starts here.
                      </p>
                    )}
                  </section>
                </div>
                <div className="welcome-shortcuts">
                  <span>
                    <kbd>Ctrl ↵</kbd> Send request
                  </span>
                  <span>
                    <kbd>Ctrl S</kbd> Save request
                  </span>
                  <span>
                    <kbd>Ctrl K</kbd> Commands
                  </span>
                </div>
                <div className="privacy-note">
                  ◇ Local-first by design. No account. No telemetry. Your
                  workspace stays in this browser.
                </div>
              </div>
            )}
          </>
        ) : page === "settings" ? (
          <SettingsPage
            notify={notify}
            replace={replace}
            exportData={() =>
              download("reqforge-workspace.json", exportWorkspace(d))
            }
          />
        ) : page === "environments" ? (
          <EnvironmentPage />
        ) : page === "json" ? (
          <ToolsPage notify={notify} />
        ) : page === "favorites" ? (
          <div className="page">
            <h1>Favorites</h1>
            <p className="hint">
              Your frequently used requests, one click away.
            </p>
            {d.requests.filter((r) => r.favorite && matches(r)).map(requestRow)}
            {!d.requests.some((r) => r.favorite) && (
              <p className="empty">
                Star a request in the sidebar to pin it here.
              </p>
            )}
          </div>
        ) : (
          <div className="page">
            <div className="section-title">
              <h1>Request history</h1>
              <button
                onClick={() => {
                  if (confirm("Clear all request history?"))
                    update((s) => ({ ...s, history: [] }));
                }}
              >
                Clear history
              </button>
            </div>
            <p className="hint">
              URLs are sanitized. Credentials, request bodies and responses are
              never recorded in history.
            </p>
            <select
              aria-label="Filter history method"
              value={historyMethod}
              onChange={(e) => setHistoryMethod(e.target.value)}
            >
              {[
                "ALL",
                "GET",
                "POST",
                "PUT",
                "PATCH",
                "DELETE",
                "HEAD",
                "OPTIONS",
              ].map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
            {d.history
              .filter(
                (h) =>
                  (historyMethod === "ALL" || h.method === historyMethod) &&
                  h.url.toLowerCase().includes(search.toLowerCase()),
              )
              .map((h) => (
                <div className="history-row" key={h.id}>
                  <button
                    onClick={() =>
                      create({
                        name: "From history",
                        url: h.url,
                        method: h.method,
                      })
                    }
                  >
                    <span className="method">{h.method}</span>
                    {h.url}
                  </button>
                  <span>{h.status || "Failed"}</span>
                  <span>{Math.round(h.duration)} ms</span>
                  <time>{new Date(h.timestamp).toLocaleString()}</time>
                  <button
                    title="Delete history entry"
                    onClick={() => {
                      if (confirm("Delete history entry?"))
                        update((s) => ({
                          ...s,
                          history: s.history.filter((x) => x.id !== h.id),
                        }));
                    }}
                  >
                    ×
                  </button>
                </div>
              ))}
          </div>
        )}
        <footer className="statusbar">
          <span>
            <i /> All systems local
          </span>
          <span>Browser Fetch · CORS respected</span>
          <span className="spacer" />
          <span>ReqForge / v1.0.0</span>
        </footer>
      </main>
      {toast && (
        <div role="status" className="toast">
          {toast}
          <button title="Dismiss notification" onClick={() => setToast("")}>
            ×
          </button>
        </div>
      )}
      {palette && (
        <div className="modal-backdrop" onClick={() => setPalette(false)}>
          <div
            className="command-palette"
            role="dialog"
            aria-label="Command palette"
            onClick={(e) => e.stopPropagation()}
          >
            <input
              autoFocus
              placeholder="Type a command or request name…"
              value={command}
              onChange={(e) => setCommand(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") setPalette(false);
              }}
            />
            {[
              ["New request", () => create()],
              ["JSON tools", () => setPage("json")],
              ["Settings", () => setPage("settings")],
              ["Environments", () => setPage("environments")],
              ...d.requests.map((r) => [r.name, () => open(r.id)]),
            ]
              .filter(([name]) =>
                String(name).toLowerCase().includes(command.toLowerCase()),
              )
              .map(([name, action]) => (
                <button
                  key={String(name)}
                  onClick={() => {
                    (action as () => void)();
                    setPalette(false);
                    setCommand("");
                  }}
                >
                  {String(name)}
                  <span>↵</span>
                </button>
              ))}
            <button onClick={() => setPalette(false)}>
              Close <kbd>Esc</kbd>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
