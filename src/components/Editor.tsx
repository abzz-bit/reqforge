import CodeMirror from "@uiw/react-codemirror";
import { json } from "@codemirror/lang-json";
import { useWorkspace } from "../state/useWorkspace";
export function Editor({
  value,
  onChange,
  readOnly = false,
  jsonMode = true,
}: {
  value: string;
  onChange?: (s: string) => void;
  readOnly?: boolean;
  jsonMode?: boolean;
}) {
  const p = useWorkspace((s) => s.data.preferences);
  const dark =
    p.theme === "dark" ||
    (p.theme === "system" &&
      matchMedia("(prefers-color-scheme: dark)").matches);
  return (
    <CodeMirror
      aria-label="Code editor"
      value={value}
      onChange={onChange}
      readOnly={readOnly}
      theme={dark ? "dark" : "light"}
      extensions={jsonMode ? [json()] : []}
      basicSetup={{ lineNumbers: true, foldGutter: true, tabSize: p.indent }}
      style={{ fontSize: p.fontSize }}
      minHeight="180px"
    />
  );
}
