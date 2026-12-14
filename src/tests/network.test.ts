// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { buildRequest, executeRequest } from "../services/http";
import { newRequest, pair } from "../utils/model";
let origin = "";
const server = createServer(async (req, res) => {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk);
  if (req.url === "/slow") await new Promise((r) => setTimeout(r, 500));
  if (req.url === "/missing") res.statusCode = 404;
  res.setHeader("Content-Type", "application/json");
  res.end(
    JSON.stringify({
      method: req.method,
      headers: req.headers,
      url: req.url,
      body: Buffer.concat(chunks).toString(),
    }),
  );
});
beforeAll(async () => {
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  origin = "http://127.0.0.1:" + (server.address() as AddressInfo).port;
});
afterAll(async () => {
  server.closeAllConnections();
  await new Promise<void>((r) => server.close(() => r()));
});
describe("real HTTP over loopback (not browser CORS)", () => {
  it.each(["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"])(
    "executes %s using real fetch",
    async (method) => {
      const r = await executeRequest(
        newRequest({
          method,
          url: origin + "/echo",
          headers: [pair("X-Test", "works")],
        }),
        undefined,
        new AbortController(),
      );
      expect(r.status).toBe(200);
      if (method === "HEAD") expect(r.body).toBe("");
      else {
        expect(JSON.parse(r.body).method).toBe(method);
        expect(JSON.parse(r.body).headers["x-test"]).toBe("works");
      }
    },
  );
  it("sends real JSON and query parameters", async () => {
    const d = newRequest({
      url: origin + "/echo",
      method: "POST",
      bodyType: "json",
      body: '{"real":true}',
      params: [pair("q", "a b")],
    });
    const r = await executeRequest(d, undefined, new AbortController());
    const data = JSON.parse(r.body);
    expect(data.body).toBe('{"real":true}');
    expect(data.url).toBe("/echo?q=a+b");
  });
  it("returns inspectable HTTP error", async () => {
    const r = await executeRequest(
      newRequest({ url: origin + "/missing" }),
      undefined,
      new AbortController(),
    );
    expect(r.status).toBe(404);
    expect(r.kind).toBe("http");
  });
  it("aborts a real slow request on timeout", async () => {
    const r = await executeRequest(
      newRequest({ url: origin + "/slow", timeout: 100 }),
      undefined,
      new AbortController(),
    );
    expect(r.kind).toBe("timeout");
  });
  it("builds actual UTF-8 basic auth", () => {
    const d = newRequest({ url: origin });
    d.auth = { ...d.auth, type: "basic", username: "ü", password: "p" };
    expect(buildRequest(d).init.headers.get("Authorization")).toBe(
      "Basic w7w6cA==",
    );
  });
});
