export function formatJson(text: string, indent = 2) {
  return JSON.stringify(JSON.parse(text), null, indent);
}
export function jsonError(text: string) {
  try {
    JSON.parse(text);
    return "";
  } catch (e) {
    const message = e instanceof Error ? e.message : "Invalid JSON";
    const pos = /position (\d+)/.exec(message);
    return pos
      ? message +
          " (line " +
          text.slice(0, Number(pos[1])).split("\n").length +
          ")"
      : message;
  }
}
export function download(
  name: string,
  content: string,
  type = "application/json",
) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
