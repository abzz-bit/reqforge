import type { RequestDoc, Pair, Workspace } from "../types";
export const uid = () => crypto.randomUUID();
export const pair = (key = "", value = ""): Pair => ({
  id: uid(),
  key,
  value,
  enabled: true,
});
export function newRequest(overrides: Partial<RequestDoc> = {}): RequestDoc {
  return {
    id: uid(),
    name: "Untitled request",
    method: "GET",
    url: "",
    params: [],
    headers: [],
    body: "",
    bodyType: "none",
    form: [],
    auth: {
      type: "none",
      token: "",
      username: "",
      password: "",
      key: "X-API-Key",
      value: "",
      location: "header",
    },
    timeout: 30000,
    collectionId: "",
    folderId: "",
    favorite: false,
    dirty: false,
    ...overrides,
  };
}
export function initialWorkspace(): Workspace {
  const c = uid();
  const a = newRequest({
    name: "List users",
    url: "https://jsonplaceholder.typicode.com/users",
    collectionId: c,
  });
  const b = newRequest({
    name: "Echo a JSON body",
    method: "POST",
    url: "https://httpbin.org/anything",
    bodyType: "json",
    body: JSON.stringify({ message: "Hello from ReqForge" }, null, 2),
    collectionId: c,
  });
  return {
    requests: [a, b],
    tabs: [],
    activeId: "",
    collections: [{ id: c, name: "Starter APIs", folders: [] }],
    environments: ["Development", "Testing", "Staging", "Production"].map(
      (name) => ({
        id: uid(),
        name,
        variables: [pair("base_url", "https://jsonplaceholder.typicode.com")],
      }),
    ),
    environmentId: "",
    history: [],
    preferences: {
      theme: "dark",
      fontSize: 13,
      indent: 2,
      timeout: 30000,
      layout: "vertical",
      history: true,
      persistSecrets: false,
    },
  };
}
