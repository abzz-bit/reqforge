import { z } from "zod";
const text = z.string().max(1000000);
const id = z.string().max(100);
const name = z.string().max(300);
const pair = z.object({
  id,
  key: text,
  value: text,
  enabled: z.boolean(),
  secret: z.boolean().optional(),
});
const pairs = z.array(pair).max(1000);
const request = z.object({
  id,
  name,
  method: z.enum(["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"]),
  url: text,
  params: pairs,
  headers: pairs,
  body: text,
  bodyType: z.enum(["none", "json", "text", "urlencoded", "multipart"]),
  form: pairs,
  auth: z.object({
    type: z.enum(["none", "bearer", "basic", "apikey", "custom"]),
    token: text,
    username: text,
    password: text,
    key: text,
    value: text,
    location: z.enum(["header", "query"]),
  }),
  timeout: z.number().min(100).max(300000),
  collectionId: id,
  folderId: id,
  favorite: z.boolean(),
  dirty: z.boolean(),
});
export const workspaceSchema = z.object({
  requests: z.array(request).max(1000),
  tabs: z.array(id).max(1000),
  activeId: id,
  collections: z
    .array(
      z.object({
        id,
        name,
        folders: z.array(z.object({ id, name, parentId: id })).max(1000),
      }),
    )
    .max(1000),
  environments: z.array(z.object({ id, name, variables: pairs })).max(1000),
  environmentId: id,
  history: z
    .array(
      z.object({
        id,
        method: z.string().max(20),
        url: text,
        status: z.number(),
        duration: z.number(),
        timestamp: z.string().max(100),
      }),
    )
    .max(500),
  preferences: z.object({
    theme: z.enum(["dark", "light", "system"]),
    fontSize: z.number().min(10).max(24),
    indent: z.union([z.literal(2), z.literal(4), z.literal(8)]),
    timeout: z.number().min(100).max(300000),
    layout: z.enum(["vertical", "horizontal"]),
    history: z.boolean(),
    persistSecrets: z.boolean(),
  }),
});
