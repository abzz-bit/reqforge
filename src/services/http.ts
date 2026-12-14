import type { Environment, RequestDoc, Result } from "../types";
import { jsonError } from "../utils/json";
export const MAX_BYTES = 5 * 1024 * 1024;
export function substitute(text: string, environment?: Environment) {
  const vars = new Map(
    environment?.variables
      .filter((v) => v.enabled)
      .map((v) => [v.key, v.value]),
  );
  return text.replace(/\{\{\s*([^{}]+?)\s*\}\}/g, (_, key: string) => {
    const value = vars.get(key);
    if (value === undefined || value === "[REDACTED]")
      throw new Error("Unresolved variable: " + key);
    return value;
  });
}
export function buildRequest(
  doc: RequestDoc,
  env?: Environment,
  files: Record<string, File> = {},
) {
  const sub = (s: string) => substitute(s, env);
  const url = new URL(sub(doc.url));
  if (!["http:", "https:"].includes(url.protocol))
    throw new Error("Only HTTP and HTTPS URLs are supported.");
  if (url.username || url.password)
    throw new Error(
      "Remove credentials from the URL; use Authorization instead.",
    );
  for (const p of doc.params)
    if (p.enabled && p.key) url.searchParams.append(sub(p.key), sub(p.value));
  const headers = new Headers();
  for (const p of doc.headers)
    if (p.enabled && p.key) headers.set(sub(p.key), sub(p.value));
  const a = doc.auth;
  if (a.type === "bearer")
    headers.set("Authorization", "Bearer " + sub(a.token));
  if (a.type === "basic") {
    const bytes = new TextEncoder().encode(
      sub(a.username) + ":" + sub(a.password),
    );
    headers.set(
      "Authorization",
      "Basic " +
        btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join("")),
    );
  }
  if (a.type === "custom") headers.set(sub(a.key), sub(a.value));
  if (a.type === "apikey") {
    if (a.location === "query") url.searchParams.set(sub(a.key), sub(a.value));
    else headers.set(sub(a.key), sub(a.value));
  }
  let body: BodyInit | undefined;
  if (!["GET", "HEAD"].includes(doc.method)) {
    if (doc.bodyType === "json") {
      body = sub(doc.body);
      const error = jsonError(body);
      if (error) throw new Error(error);
      if (!headers.has("Content-Type"))
        headers.set("Content-Type", "application/json");
    }
    if (doc.bodyType === "text") {
      body = sub(doc.body);
      if (!headers.has("Content-Type"))
        headers.set("Content-Type", "text/plain");
    }
    if (doc.bodyType === "urlencoded") {
      const data = new URLSearchParams();
      for (const p of doc.form)
        if (p.enabled && p.key) data.append(sub(p.key), sub(p.value));
      body = data;
      if (!headers.has("Content-Type"))
        headers.set("Content-Type", "application/x-www-form-urlencoded");
    }
    if (doc.bodyType === "multipart") {
      const data = new FormData();
      let size = 0;
      for (const p of doc.form)
        if (p.enabled && p.key) {
          const file = files[p.id];
          size += file?.size ?? new TextEncoder().encode(sub(p.value)).length;
          data.append(sub(p.key), file ?? sub(p.value));
        }
      if (size > MAX_BYTES) throw new Error("Request exceeds 5 MiB limit.");
      body = data;
      headers.delete("Content-Type");
    }
  }
  if (
    typeof body === "string" &&
    new TextEncoder().encode(body).length > MAX_BYTES
  )
    throw new Error("Request exceeds 5 MiB limit.");
  return {
    url: url.toString(),
    init: {
      method: doc.method,
      headers,
      body,
      credentials: "omit" as RequestCredentials,
      redirect: "follow" as RequestRedirect,
    },
  };
}
export async function executeRequest(
  doc: RequestDoc,
  env: Environment | undefined,
  controller: AbortController,
  files: Record<string, File> = {},
): Promise<Result> {
  const start = performance.now();
  let timedOut = false;
  const timer = setTimeout(
    () => {
      timedOut = true;
      controller.abort();
    },
    Math.min(300000, Math.max(100, doc.timeout)),
  );
  try {
    const built = buildRequest(doc, env, files);
    const response = await fetch(built.url, {
      ...built.init,
      signal: controller.signal,
    });
    const chunks: Uint8Array[] = [];
    let size = 0;
    const reader = response.body?.getReader();
    if (reader) {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > MAX_BYTES) {
          await reader.cancel();
          throw new Error("Response exceeds 5 MiB limit.");
        }
        chunks.push(value);
      }
    }
    const all = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
      all.set(chunk, offset);
      offset += chunk.length;
    }
    return {
      status: response.status,
      statusText: response.statusText,
      duration: performance.now() - start,
      size,
      headers: Object.fromEntries(response.headers),
      body: new TextDecoder().decode(all),
      kind: response.ok ? "success" : "http",
    };
  } catch (e) {
    const aborted = controller.signal.aborted;
    return {
      status: 0,
      statusText: "",
      duration: performance.now() - start,
      size: 0,
      headers: {},
      body: "",
      kind: aborted ? (timedOut ? "timeout" : "cancelled") : "network",
      error: aborted
        ? timedOut
          ? "Request timed out."
          : "Request cancelled."
        : e instanceof TypeError
          ? "Network request failed. The browser cannot distinguish CORS restrictions from DNS, TLS, offline, or other network failures. Check the browser Network panel and the API’s CORS policy."
          : e instanceof Error
            ? e.message
            : "Request failed.",
    };
  } finally {
    clearTimeout(timer);
  }
}
