import type { RequestDoc, Workspace } from "../types";
export const sensitive = (key: string) =>
  /authorization|cookie|password|passwd|secret|token|api[-_]?key|credential|session|access[-_]?key/i.test(
    key,
  );
export const REDACTED = "[REDACTED]";
export function sanitizeUrl(input: string, secrets: string[] = []) {
  try {
    const u = new URL(input);
    u.username = "";
    u.password = "";
    for (const k of [...u.searchParams.keys()])
      if (sensitive(k) || secrets.includes(u.searchParams.get(k) ?? ""))
        u.searchParams.set(k, REDACTED);
    u.hash = "";
    let output = u.toString();
    for (const secret of secrets.filter(Boolean)) {
      output = output
        .split(encodeURIComponent(secret))
        .join(REDACTED)
        .split(secret)
        .join(REDACTED);
    }
    return output;
  } catch {
    return input.replace(
      /([?&][^=&]*(?:token|key|secret|password)[^=&]*=)[^&]*/gi,
      "$1[REDACTED]",
    );
  }
}
export function safeRequest(req: RequestDoc): RequestDoc {
  return {
    ...req,
    url: sanitizeUrl(req.url, [
      req.auth.token,
      req.auth.password,
      req.auth.value,
      ...req.params
        .filter((p) => p.secret || sensitive(p.key))
        .map((p) => p.value),
    ]),
    headers: req.headers.map((p) => ({
      ...p,
      value: sensitive(p.key) || p.secret ? REDACTED : p.value,
    })),
    params: req.params.map((p) => ({
      ...p,
      value: sensitive(p.key) || p.secret ? REDACTED : p.value,
    })),
    form: req.form.map((p) => ({ ...p, value: REDACTED })),
    body: "",
    auth: { ...req.auth, token: "", username: "", password: "", value: "" },
  };
}
export function sanitizeWorkspace(
  state: Workspace,
  allowSecrets = false,
): Workspace {
  return {
    ...state,
    requests: allowSecrets ? state.requests : state.requests.map(safeRequest),
    environments: state.environments.map((e) => ({
      ...e,
      variables: e.variables.map((v) => ({
        ...v,
        value:
          !allowSecrets && (v.secret || sensitive(v.key))
            ? REDACTED
            : !allowSecrets && /^https?:\/\//i.test(v.value)
              ? sanitizeUrl(v.value)
              : v.value,
      })),
    })),
    history: state.history.map((h) => ({ ...h, url: sanitizeUrl(h.url) })),
  };
}
