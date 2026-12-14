import { safeHtmlPreview } from "../utils/html";
// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { buildRequest, executeRequest, substitute } from "../services/http";
import { newRequest, pair, initialWorkspace } from "../utils/model";
import {
  exportWorkspace,
  loadWorkspace,
  parseImport,
  saveWorkspace,
} from "../storage/workspace";
import { sanitizeUrl } from "../utils/security";
import { formatJson, jsonError } from "../utils/json";
afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});
describe("request building", () => {
  it.each(["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"])(
    "supports %s",
    (method) => {
      expect(
        buildRequest(newRequest({ method, url: "https://example.com" })).init
          .method,
      ).toBe(method);
    },
  );
  it("encodes enabled query values and headers", () => {
    const r = buildRequest(
      newRequest({
        url: "https://example.com?a=1",
        params: [
          pair("q", "hello & world"),
          { ...pair("skip", "x"), enabled: false },
        ],
        headers: [pair("X-Test", "yes")],
      }),
    );
    expect(new URL(r.url).searchParams.get("q")).toBe("hello & world");
    expect(r.init.headers.get("X-Test")).toBe("yes");
    expect(r.url).not.toContain("skip");
  });
  it("substitutes variables and rejects unresolved ones", () => {
    const env = {
      id: "e",
      name: "dev",
      variables: [pair("base", "https://example.com")],
    };
    expect(substitute("{{base}}/x", env)).toBe("https://example.com/x");
    expect(() => substitute("{{missing}}", env)).toThrow("Unresolved");
  });
  it("rejects invalid protocols and URL credentials", () => {
    expect(() =>
      buildRequest(newRequest({ url: "javascript:alert(1)" })),
    ).toThrow();
    expect(() =>
      buildRequest(newRequest({ url: "https://user:pass@example.com" })),
    ).toThrow();
  });
  it("builds all auth modes", () => {
    const doc = newRequest({ url: "https://example.com" });
    doc.auth = { ...doc.auth, type: "bearer", token: "abc" };
    expect(buildRequest(doc).init.headers.get("Authorization")).toBe(
      "Bearer abc",
    );
    doc.auth = { ...doc.auth, type: "basic", username: "u", password: "p" };
    expect(buildRequest(doc).init.headers.get("Authorization")).toBe(
      "Basic dTpw",
    );
    doc.auth = {
      ...doc.auth,
      type: "apikey",
      key: "foo",
      value: "bar",
      location: "query",
    };
    expect(new URL(buildRequest(doc).url).searchParams.get("foo")).toBe("bar");
    doc.auth.location = "header";
    expect(buildRequest(doc).init.headers.get("foo")).toBe("bar");
    doc.auth.type = "custom";
    expect(buildRequest(doc).init.headers.get("foo")).toBe("bar");
  });
  it("supports json, text, urlencoded and multipart", () => {
    const d = newRequest({
      url: "https://example.com",
      method: "POST",
      bodyType: "json",
      body: '{"x":1}',
      form: [pair("a", "b")],
    });
    expect(buildRequest(d).init.headers.get("Content-Type")).toBe(
      "application/json",
    );
    d.body = "broken";
    expect(() => buildRequest(d)).toThrow();
    d.bodyType = "text";
    expect(buildRequest(d).init.body).toBe("broken");
    d.bodyType = "urlencoded";
    expect(String(buildRequest(d).init.body)).toBe("a=b");
    d.bodyType = "multipart";
    expect(buildRequest(d).init.body).toBeInstanceOf(FormData);
    d.method = "GET";
    expect(buildRequest(d).init.body).toBeUndefined();
  });
});
describe("HTTP lifecycle", () => {
  it("reads a real Response and distinguishes HTTP errors", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("not found", { status: 404 })),
    );
    const result = await executeRequest(
      newRequest({ url: "https://example.com" }),
      undefined,
      new AbortController(),
    );
    expect(result.status).toBe(404);
    expect(result.kind).toBe("http");
    expect(result.body).toBe("not found");
    expect(result.size).toBe(9);
  });
  it("reports ambiguous network failures honestly", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new TypeError("Failed to fetch")),
    );
    const result = await executeRequest(
      newRequest({ url: "https://example.com" }),
      undefined,
      new AbortController(),
    );
    expect(result.kind).toBe("network");
    expect(result.error).toContain("cannot distinguish CORS");
  });
  it.each([true, false])(
    "supports timeout and cancellation (timeout=%s)",
    async (timed) => {
      vi.stubGlobal(
        "fetch",
        vi.fn(
          (_u, init: RequestInit) =>
            new Promise((_, reject) =>
              init.signal?.addEventListener("abort", () =>
                reject(new DOMException("Aborted", "AbortError")),
              ),
            ),
        ),
      );
      const c = new AbortController();
      const pending = executeRequest(
        newRequest({ url: "https://example.com", timeout: 100 }),
        undefined,
        c,
      );
      if (!timed) c.abort();
      expect((await pending).kind).toBe(timed ? "timeout" : "cancelled");
    },
  );
});
describe("privacy and persistence", () => {
  it("strips credentials, queries, bodies and secrets from default storage and exports", () => {
    const s = initialWorkspace();
    const r = s.requests[0];
    r.url = "https://u:p@example.com?token=secret";
    r.auth.token = "TOP_SECRET";
    r.auth.type = "bearer";
    r.body = "PRIVATE_BODY";
    r.headers = [pair("Authorization", "Bearer secret")];
    s.environments[0].variables = [
      { ...pair("private", "SECRET_ENV"), secret: true },
    ];
    saveWorkspace(s);
    const data = localStorage.getItem("reqforge.workspace.v1")!;
    for (const secret of [
      "TOP_SECRET",
      "PRIVATE_BODY",
      "SECRET_ENV",
      "Bearer secret",
      "u:p",
    ])
      expect(data).not.toContain(secret);
    expect(loadWorkspace().requests).toHaveLength(2);
    s.preferences.persistSecrets = true;
    saveWorkspace(s);
    expect(localStorage.getItem("reqforge.workspace.v1")).toContain(
      "TOP_SECRET",
    );
    expect(exportWorkspace(s)).not.toContain("TOP_SECRET");
  });
  it("redacts custom query auth values", () => {
    expect(
      sanitizeUrl("https://example.com?custom=unusual", ["unusual"]),
    ).not.toContain("unusual");
  });
  it("recovers safely from corrupt storage", () => {
    localStorage.setItem("reqforge.workspace.v1", "{");
    expect(loadWorkspace().collections.length).toBeGreaterThan(0);
  });
  it("imports nested Postman v2 collections and rejects unsupported inputs", () => {
    const s = parseImport(
      JSON.stringify({
        info: {
          name: "Test",
          schema:
            "https://schema.getpostman.com/json/collection/v2.1.0/collection.json",
        },
        item: [
          {
            name: "Folder",
            item: [
              {
                name: "Request",
                request: { method: "GET", url: "https://example.com" },
              },
            ],
          },
        ],
      }),
    );
    expect(s.collections[0].folders).toHaveLength(1);
    expect(s.requests[0].folderId).toBe(s.collections[0].folders[0].id);
    expect(() => parseImport("{}")).toThrow();
    expect(() => parseImport("{")).toThrow();
  });
  it("round trips sanitized workspace exports", () => {
    const s = initialWorkspace();
    expect(parseImport(exportWorkspace(s)).requests.length).toBe(
      s.requests.length,
    );
  });
});
describe("JSON tools", () => {
  it("formats and minifies valid json", () => {
    expect(formatJson('{"x":1}', 0)).toBe('{"x":1}');
    expect(formatJson('{"x":1}')).toContain("\n");
    expect(jsonError('{"x":1}')).toBe("");
  });
  it("reports invalid json", () => expect(jsonError("{x}")).not.toBe(""));
});

describe("HTML isolation", () => {
  it("removes active content, navigation and handlers", () => {
    const html = safeHtmlPreview(
      '<script>alert(1)</script><meta http-equiv="refresh" content="0;url=https://evil.example"><a href="https://evil.example" onclick="alert(1)">safe text</a><iframe src="https://evil.example"></iframe>',
    );
    expect(html).not.toContain("<script");
    expect(html).not.toContain("<iframe");
    expect(html).not.toContain("onclick");
    expect(html).not.toContain("evil.example");
    expect(html).toContain("safe text");
    expect(html).toContain("default-src");
  });
  it("rejects invalid workspace values and cyclic folders", () => {
    const state = initialWorkspace();
    state.preferences.theme = "bad" as "dark";
    expect(() => parseImport(JSON.stringify(state))).toThrow();
    const s = initialWorkspace();
    s.collections[0].folders = [{ id: "a", name: "A", parentId: "a" }];
    expect(() => parseImport(JSON.stringify(s))).toThrow();
  });
});

it("redacts custom API query values with URL form encoding", () => {
  expect(
    sanitizeUrl("https://example.com?custom=foo+bar", ["foo bar"]),
  ).not.toContain("foo");
});
