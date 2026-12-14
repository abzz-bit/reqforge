export type Pair = {
  id: string;
  key: string;
  value: string;
  enabled: boolean;
  secret?: boolean;
};
export type Auth = {
  type: "none" | "bearer" | "basic" | "apikey" | "custom";
  token: string;
  username: string;
  password: string;
  key: string;
  value: string;
  location: "header" | "query";
};
export type RequestDoc = {
  id: string;
  name: string;
  method: string;
  url: string;
  params: Pair[];
  headers: Pair[];
  body: string;
  bodyType: "none" | "json" | "text" | "urlencoded" | "multipart";
  form: Pair[];
  auth: Auth;
  timeout: number;
  collectionId: string;
  folderId: string;
  favorite: boolean;
  dirty: boolean;
};
export type Collection = {
  id: string;
  name: string;
  folders: { id: string; name: string; parentId: string }[];
};
export type Environment = { id: string; name: string; variables: Pair[] };
export type HistoryItem = {
  id: string;
  method: string;
  url: string;
  status: number;
  duration: number;
  timestamp: string;
};
export type Result = {
  status: number;
  statusText: string;
  duration: number;
  size: number;
  headers: Record<string, string>;
  body: string;
  error?: string;
  kind?: string;
};
export type Preferences = {
  theme: "dark" | "light" | "system";
  fontSize: number;
  indent: number;
  timeout: number;
  layout: "vertical" | "horizontal";
  history: boolean;
  persistSecrets: boolean;
};
export type Workspace = {
  requests: RequestDoc[];
  tabs: string[];
  activeId: string;
  collections: Collection[];
  environments: Environment[];
  environmentId: string;
  history: HistoryItem[];
  preferences: Preferences;
};
