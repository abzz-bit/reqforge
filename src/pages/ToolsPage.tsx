import { useState } from "react";
import { Editor } from "../components/Editor";
import { JsonTree } from "../components/JsonTree";
import { download, formatJson, jsonError } from "../utils/json";
import { useWorkspace } from "../state/useWorkspace";
export function ToolsPage({ notify }: { notify: (s: string) => void }) {
  const [text, setText] = useState(
    '{\n  "workspace": "ReqForge",\n  "ready": true\n}',
  );
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [tree, setTree] = useState(false);
  const indent = useWorkspace((s) => s.data.preferences.indent);
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    /* Invalid input is edited as text. */
  }
  const transform = (compact = false) => {
    try {
      setText(formatJson(text, compact ? 0 : indent));
      setError("");
      notify(compact ? "JSON minified" : "JSON formatted");
    } catch (e) {
      setError(String(e));
    }
  };
  return (
    <div className="page">
      <div className="eyebrow">DEVELOPER UTILITIES</div>
      <h1>JSON workbench</h1>
      <p className="hint">
        Validate and shape JSON locally. Nothing leaves your browser.
      </p>
      <div className="toolbar">
        <button onClick={() => transform()}>Format</button>
        <button onClick={() => transform(true)}>Minify</button>
        <button
          onClick={() => {
            const e = jsonError(text);
            setError(e);
            if (!e) notify("Valid JSON");
          }}
        >
          Validate
        </button>
        <button onClick={() => setTree(!tree)}>
          {tree ? "Editor" : "Tree view"}
        </button>
        <button
          onClick={() =>
            navigator.clipboard
              .writeText(text)
              .then(() => notify("Copied JSON"))
              .catch(() => notify("Clipboard unavailable"))
          }
        >
          Copy
        </button>
        <button onClick={() => download("document.json", text)}>
          Download
        </button>
        <button onClick={() => setError("")}>Clear errors</button>
      </div>
      <div className="response-search">
        <input
          aria-label="Search JSON"
          placeholder="Search JSON…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {search && (
          <span>
            {text.toLowerCase().split(search.toLowerCase()).length - 1} matches
          </span>
        )}
      </div>
      {error && (
        <div role="alert" className="error-box">
          {error}
        </div>
      )}
      {tree ? (
        parsed !== undefined ? (
          <div className="json-tree">
            <JsonTree value={parsed} />
          </div>
        ) : (
          <p className="error-box">Enter valid JSON to inspect its tree.</p>
        )
      ) : (
        <Editor value={text} onChange={setText} />
      )}
    </div>
  );
}
