import { safeHtmlPreview } from "../utils/html";
import { useState } from "react";
import type { Result } from "../types";
import { Editor } from "./Editor";
import { JsonTree } from "./JsonTree";
import { download } from "../utils/json";
export function ResponsePanel({
  result,
  loading,
  notify,
}: {
  result?: Result;
  loading: boolean;
  notify: (s: string) => void;
}) {
  const [view, setView] = useState("Pretty");
  const [search, setSearch] = useState("");
  let parsed: unknown;
  let pretty = result?.body ?? "";
  try {
    parsed = JSON.parse(pretty);
    pretty = JSON.stringify(parsed, null, 2);
  } catch {
    /* Non-JSON remains text. */
  }
  const copy = () =>
    navigator.clipboard
      .writeText(result?.body ?? "")
      .then(() => notify("Response copied"))
      .catch(() => notify("Clipboard not available"));
  return (
    <section className="response panel">
      <div className="section-title">
        <span>Response</span>
        {result && (
          <div className="metrics">
            <b
              className={
                result.status >= 400 || result.error ? "danger" : "success"
              }
            >
              {result.status || result.kind} {result.statusText}
            </b>
            <span>{Math.round(result.duration)} ms</span>
            <span>{(result.size / 1024).toFixed(2)} KB</span>
          </div>
        )}
      </div>
      <div className="toolbar">
        {["Pretty", "Raw", "Tree", "Headers", "HTML"].map((t) => (
          <button
            className={view === t ? "selected" : ""}
            key={t}
            onClick={() => setView(t)}
          >
            {t}
          </button>
        ))}
        <span className="spacer" />
        <button disabled={!result} onClick={copy}>
          Copy
        </button>
        <button
          disabled={!result}
          onClick={() =>
            download("response.txt", result?.body ?? "", "text/plain")
          }
        >
          Download
        </button>
      </div>
      {loading ? (
        <div className="empty">
          <div className="spinner" />
          Waiting for the server…
        </div>
      ) : !result ? (
        <div className="empty">
          <div className="response-symbol">↗</div>
          <h3>Ready when you are</h3>
          <p>Send a request to inspect the response.</p>
          <kbd>Ctrl + Enter</kbd>
        </div>
      ) : result.error ? (
        <div className="error-box">
          <h3>
            {result.kind === "network"
              ? "Request could not complete"
              : result.kind}
          </h3>
          <p>{result.error}</p>
        </div>
      ) : (
        <>
          <div className="response-search">
            <input
              aria-label="Search response"
              placeholder="Search response…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <span>
                {result.body.toLowerCase().split(search.toLowerCase()).length -
                  1}{" "}
                matches
              </span>
            )}
          </div>
          {view === "Headers" ? (
            <table>
              <tbody>
                {Object.entries(result.headers).map(([k, v]) => (
                  <tr key={k}>
                    <th>{k}</th>
                    <td>{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : view === "HTML" ? (
            <>
              <p className="hint">
                Isolated preview: scripts, forms, navigation, images and network
                connections are blocked.
              </p>
              <iframe
                title="Sandboxed HTML response"
                sandbox=""
                referrerPolicy="no-referrer"
                srcDoc={safeHtmlPreview(result.body)}
              />
            </>
          ) : view === "Tree" ? (
            parsed !== undefined ? (
              <div className="json-tree">
                <JsonTree value={parsed} />
              </div>
            ) : (
              <p className="hint">This response is not JSON.</p>
            )
          ) : (
            <Editor
              value={view === "Pretty" ? pretty : result.body}
              readOnly
              jsonMode={view === "Pretty"}
            />
          )}
        </>
      )}
    </section>
  );
}
