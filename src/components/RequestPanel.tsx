import { useState } from "react";
import type { RequestDoc, Pair } from "../types";
import { PairGrid } from "./PairGrid";
import { Editor } from "./Editor";
import { formatJson } from "../utils/json";
export function RequestPanel({
  request,
  patch,
  onFile,
  notify,
}: {
  request: RequestDoc;
  patch: (v: Partial<RequestDoc>) => void;
  onFile: (id: string, f: File | undefined) => void;
  notify: (s: string) => void;
}) {
  const [tab, setTab] = useState("Params");
  const a = request.auth;
  const auth = (v: Partial<typeof a>) => patch({ auth: { ...a, ...v } });
  const rows = (key: "params" | "headers" | "form", v: Pair[]) =>
    patch({ [key]: v });
  return (
    <section className="request panel">
      <div className="toolbar">
        {["Params", "Authorization", "Headers", "Body", "Settings"].map((t) => (
          <button
            key={t}
            className={tab === t ? "selected" : ""}
            onClick={() => setTab(t)}
          >
            {t}
            {t === "Headers" && request.headers.length > 0 && (
              <span className="badge">{request.headers.length}</span>
            )}
          </button>
        ))}
      </div>
      <div className="request-content">
        {tab === "Params" && (
          <>
            <p className="hint">
              Query parameters are added to the URL when you send.
            </p>
            <PairGrid
              rows={request.params}
              onChange={(v) => rows("params", v)}
            />
          </>
        )}
        {tab === "Headers" && (
          <>
            <p className="hint">
              Browsers control restricted headers such as Cookie, Host and
              Origin.
            </p>
            <PairGrid
              rows={request.headers}
              onChange={(v) => rows("headers", v)}
            />
          </>
        )}
        {tab === "Authorization" && (
          <div className="auth">
            <label>
              Authentication
              <select
                value={a.type}
                onChange={(e) =>
                  auth({ type: e.target.value as typeof a.type })
                }
              >
                {[
                  ["none", "No authentication"],
                  ["bearer", "Bearer token"],
                  ["basic", "Basic authentication"],
                  ["apikey", "API key"],
                  ["custom", "Custom authorization header"],
                ].map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            <p className="hint">
              Credentials are kept in memory unless you explicitly enable local
              credential storage in Settings.
            </p>
            {a.type === "bearer" && (
              <label>
                Token
                <input
                  type="password"
                  value={a.token}
                  onChange={(e) => auth({ token: e.target.value })}
                />
              </label>
            )}
            {a.type === "basic" && (
              <>
                <label>
                  Username
                  <input
                    value={a.username}
                    onChange={(e) => auth({ username: e.target.value })}
                  />
                </label>
                <label>
                  Password
                  <input
                    type="password"
                    value={a.password}
                    onChange={(e) => auth({ password: e.target.value })}
                  />
                </label>
              </>
            )}
            {["apikey", "custom"].includes(a.type) && (
              <>
                <label>
                  Header / parameter name
                  <input
                    value={a.key}
                    onChange={(e) => auth({ key: e.target.value })}
                  />
                </label>
                <label>
                  Value
                  <input
                    type="password"
                    value={a.value}
                    onChange={(e) => auth({ value: e.target.value })}
                  />
                </label>
                {a.type === "apikey" && (
                  <label>
                    Add to
                    <select
                      value={a.location}
                      onChange={(e) =>
                        auth({ location: e.target.value as typeof a.location })
                      }
                    >
                      <option value="header">Header</option>
                      <option value="query">Query parameters</option>
                    </select>
                  </label>
                )}
              </>
            )}
          </div>
        )}
        {tab === "Body" && (
          <>
            <div className="body-tools">
              <select
                aria-label="Body type"
                value={request.bodyType}
                onChange={(e) =>
                  patch({ bodyType: e.target.value as RequestDoc["bodyType"] })
                }
              >
                {["none", "json", "text", "urlencoded", "multipart"].map(
                  (v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ),
                )}
              </select>
              {request.bodyType === "json" && (
                <button
                  onClick={() => {
                    try {
                      patch({ body: formatJson(request.body) });
                    } catch (e) {
                      notify(String(e));
                    }
                  }}
                >
                  Format JSON
                </button>
              )}
            </div>
            {["GET", "HEAD"].includes(request.method) && (
              <p className="hint">GET and HEAD requests do not send a body.</p>
            )}
            {["json", "text"].includes(request.bodyType) && (
              <Editor
                value={request.body}
                onChange={(body) => patch({ body })}
                jsonMode={request.bodyType === "json"}
              />
            )}
            {["multipart", "urlencoded"].includes(request.bodyType) && (
              <PairGrid
                rows={request.form}
                onChange={(v) => rows("form", v)}
                files={request.bodyType === "multipart"}
                onFile={onFile}
              />
            )}
            {request.bodyType === "none" && (
              <p className="hint">This request has no body.</p>
            )}
          </>
        )}
        {tab === "Settings" && (
          <div className="auth">
            <label>
              Request timeout (100–300000 ms)
              <input
                type="number"
                min="100"
                max="300000"
                value={request.timeout}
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
            <p className="hint">
              Fetch follows redirects. Cookies are never sent. Browser CORS
              policy is always respected. Request and response limit: 5 MiB.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
