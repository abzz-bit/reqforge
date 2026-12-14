import { workspaceSchema } from "./schema";
import type { Workspace, RequestDoc } from "../types";
import { initialWorkspace, newRequest, uid, pair } from "../utils/model";
import { sanitizeWorkspace } from "../utils/security";
export const STORAGE_KEY = "reqforge.workspace.v1";
export function validateWorkspace(value: unknown): Workspace {
  const parsed = workspaceSchema.parse(value);
  if (new Set(parsed.requests.map((r) => r.id)).size !== parsed.requests.length)
    throw new Error("Duplicate request IDs");
  for (const c of parsed.collections) {
    for (const f of c.folders) {
      let parent = f.parentId;
      const seen = new Set([f.id]);
      while (parent) {
        if (seen.has(parent)) throw new Error("Cyclic folder structure");
        seen.add(parent);
        const ancestor = c.folders.find((x) => x.id === parent);
        if (!ancestor) throw new Error("Unknown parent folder");
        parent = ancestor.parentId;
      }
    }
  }
  return {
    ...parsed,
    preferences: { ...parsed.preferences, persistSecrets: false },
    tabs: parsed.tabs.filter((id) => parsed.requests.some((r) => r.id === id)),
  };
}
export function saveWorkspace(value: Workspace) {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(sanitizeWorkspace(value, value.preferences.persistSecrets)),
  );
}
export function loadWorkspace(): Workspace {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      const validated = validateWorkspace(parsed);
      validated.preferences.persistSecrets =
        parsed.preferences.persistSecrets === true;
      return validated;
    }
  } catch {
    /* Corrupt data never prevents opening the workspace. */
  }
  return initialWorkspace();
}
export function parseImport(text: string): Workspace {
  if (text.length > 10 * 1024 * 1024) throw new Error("Import exceeds 10 MiB");
  const v = JSON.parse(text);
  if (v.info && Array.isArray(v.item)) {
    if (!String(v.info.schema ?? "").includes("v2."))
      throw new Error("Only Postman collection v2.x is supported");
    const state = initialWorkspace();
    state.requests = [];
    state.collections = [
      {
        id: uid(),
        name: String(v.info.name ?? "Imported collection"),
        folders: [],
      },
    ];
    const c = state.collections[0];
    const visit = (items: unknown[], parent = "") => {
      for (const raw of items) {
        if (!raw || typeof raw !== "object")
          throw new Error("Invalid Postman item");
        const item = raw as Record<string, unknown>;
        if (Array.isArray(item.item)) {
          const f = {
            id: uid(),
            name: String(item.name ?? "Folder"),
            parentId: parent,
          };
          c.folders.push(f);
          visit(item.item, f.id);
        } else if (item.request) {
          const source = item.request as Record<string, unknown>;
          const u = source.url;
          const url =
            typeof u === "string"
              ? u
              : String((u as { raw?: string })?.raw ?? "");
          const req = newRequest({
            name: String(item.name ?? "Imported request"),
            url,
            method: String(source.method ?? "GET"),
            collectionId: c.id,
            folderId: parent,
          });
          if (Array.isArray(source.header))
            req.headers = source.header.map(
              (h: { key?: string; value?: string }) =>
                pair(String(h.key ?? ""), String(h.value ?? "")),
            );
          const body = source.body as
            { mode?: string; raw?: string } | undefined;
          if (body?.mode === "raw") {
            req.body = String(body.raw ?? "");
            req.bodyType = "text";
          }
          state.requests.push(req);
        }
      }
    };
    visit(v.item);
    return validateWorkspace(sanitizeWorkspace(state));
  }
  return validateWorkspace(v);
}
export function exportWorkspace(state: Workspace) {
  return JSON.stringify(
    sanitizeWorkspace({
      ...state,
      preferences: { ...state.preferences, persistSecrets: false },
    }),
    null,
    2,
  );
}
export function cloneRequest(req: RequestDoc) {
  return {
    ...structuredClone(req),
    id: uid(),
    name: req.name + " (copy)",
    dirty: true,
  };
}

export function mergeImported(
  current: Workspace,
  incoming: Workspace,
): Workspace {
  const collectionIds = new Map(incoming.collections.map((c) => [c.id, uid()]));
  const folderIds = new Map(
    incoming.collections.flatMap((c) =>
      c.folders.map((f) => [f.id, uid()] as const),
    ),
  );
  return {
    ...current,
    collections: [
      ...current.collections,
      ...incoming.collections.map((c) => ({
        ...c,
        id: collectionIds.get(c.id)!,
        folders: c.folders.map((f) => ({
          ...f,
          id: folderIds.get(f.id)!,
          parentId: folderIds.get(f.parentId) ?? "",
        })),
      })),
    ],
    requests: [
      ...current.requests,
      ...incoming.requests.map((r) => ({
        ...r,
        id: uid(),
        collectionId: collectionIds.get(r.collectionId) ?? "",
        folderId: folderIds.get(r.folderId) ?? "",
      })),
    ],
    environments: [
      ...current.environments,
      ...incoming.environments.map((e) => ({ ...e, id: uid() })),
    ],
  };
}
