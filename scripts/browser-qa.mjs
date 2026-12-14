import { chromium } from "@playwright/test";
import { createServer } from "node:http";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { resolve, extname, join } from "node:path";
const root = resolve("dist");
const logs = [];
const app = createServer(async (req, res) => {
  try {
    const file = resolve(
      root,
      "." +
        new URL(req.url, "http://localhost").pathname.replace(
          /\/$/,
          "/index.html",
        ),
    );
    if (!file.startsWith(root)) throw Error();
    const body = await readFile(file);
    res.setHeader(
      "Content-Type",
      { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" }[
        extname(file)
      ] ?? "application/octet-stream",
    );
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end("Not found");
  }
});
const api = createServer(async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "*");
  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET,POST,PUT,PATCH,DELETE,HEAD,OPTIONS",
  );
  res.setHeader("Content-Type", "application/json");
  const parts = [];
  for await (const part of req) parts.push(part);
  if (req.url.startsWith("/slow"))
    await new Promise((r) => setTimeout(r, 1200));
  if (req.url.startsWith("/missing")) res.statusCode = 404;
  res.end(
    JSON.stringify({
      method: req.method,
      url: req.url,
      headers: req.headers,
      body: Buffer.concat(parts).toString(),
      message: "Real local HTTP response",
    }),
  );
});
await new Promise((r) => app.listen(4184, "127.0.0.1", r));
await new Promise((r) => api.listen(4185, "127.0.0.1", r));
let browser;
try {
  browser = await chromium.launchPersistentContext(
    resolve("qa-results/chrome-profile"),
    {
      viewport: { width: 1440, height: 1000 },
      executablePath:
        process.env.CHROME_PATH ??
        "C:/Program Files/Google/Chrome/Application/chrome.exe",
      headless: true,
      timeout: 15000,
    },
  );
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("http://127.0.0.1:4184");
  await page.getByRole("heading", { name: "Good APIs start" }).waitFor();
  await mkdir("docs/screenshots", { recursive: true });
  await page.screenshot({ path: "docs/screenshots/welcome-dark.png" });
  logs.push("Welcome rendered in production build");
  await page
    .getByRole("button", { name: "Create a request", exact: true })
    .click();
  await page
    .getByLabel("Request URL", { exact: true })
    .fill("http://127.0.0.1:4185/echo?token=PRIVATE_QA_TOKEN");
  await page.getByLabel("Request name", { exact: true }).fill("Browser QA");
  await page
    .getByRole("button", { name: "Send", exact: false })
    .filter({ hasText: "Send" })
    .click();
  await page.getByText("200 OK", { exact: true }).waitFor();
  logs.push("Real browser Fetch GET returned HTTP 200");
  await page.getByRole("button", { name: "Tree", exact: true }).click();
  await page.getByText("Real local HTTP response", { exact: false }).waitFor();
  await page.getByRole("button", { name: "Raw", exact: true }).click();
  await page.screenshot({ path: "docs/screenshots/workspace-dark.png" });
  const stored = await page.evaluate(() =>
    localStorage.getItem("reqforge.workspace.v1"),
  );
  if (stored.includes("PRIVATE_QA_TOKEN"))
    throw Error("Secret leaked into local storage");
  logs.push("Sensitive URL token absent from persisted workspace and history");
  await page
    .getByRole("button", { name: "Save", exact: false })
    .filter({ hasText: "Save" })
    .click();
  await page.reload();
  await page.getByLabel("Request name", { exact: true }).waitFor();
  if (
    (await page.getByLabel("Request name", { exact: true }).inputValue()) !==
    "Browser QA"
  )
    throw Error("Refresh persistence failed");
  logs.push("Open tabs and saved request persist after refresh");
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.getByLabel("Theme", { exact: true }).selectOption("light");
  await page.screenshot({ path: "docs/screenshots/settings-light.png" });
  if ((await page.locator("html").getAttribute("data-theme")) !== "light")
    throw Error("Light theme failed");
  logs.push("Light theme updates document");
  await page.getByLabel("Theme", { exact: true }).selectOption("dark");
  await page.getByRole("button", { name: "JSON tools", exact: true }).click();
  await page.getByRole("button", { name: "Validate", exact: true }).click();
  await page.getByRole("status").filter({ hasText: "Valid JSON" }).waitFor();
  await page.getByRole("button", { name: "Minify", exact: true }).click();
  await page.getByRole("button", { name: "Tree view", exact: true }).click();
  await page.getByText("workspace:", { exact: true }).waitFor();
  logs.push("JSON validate, minify and collapsible tree work");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Workspace", exact: true }).click();
  await page.screenshot({ path: "docs/screenshots/workspace-mobile.png" });
  if (
    await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)
  )
    throw Error("Mobile viewport horizontal overflow");
  logs.push("390px viewport fits without document overflow");
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page
    .getByLabel("Request URL", { exact: true })
    .fill("http://127.0.0.1:4185/missing");
  await page
    .getByRole("button", { name: "Send", exact: false })
    .filter({ hasText: "Send" })
    .click();
  await page.getByText("404 Not Found", { exact: true }).waitFor();
  logs.push("HTTP 404 remains inspectable, distinct from network error");
  await page
    .getByLabel("Request URL", { exact: true })
    .fill("http://127.0.0.1:4185/slow");
  await page
    .getByRole("button", { name: "Send", exact: false })
    .filter({ hasText: "Send" })
    .click();
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await page.getByText("Request cancelled.", { exact: true }).waitFor();
  logs.push("In-flight browser request cancellation works");
  if (errors.length) throw Error("Browser errors: " + errors.join("; "));
  logs.push("No uncaught browser page errors");
  await mkdir("qa-results", { recursive: true });
  await writeFile(
    "qa-results/browser-qa.json",
    JSON.stringify({ passed: true, checks: logs }, null, 2),
  );
  console.log(JSON.stringify({ passed: true, checks: logs }, null, 2));
} catch (e) {
  await mkdir("qa-results", { recursive: true });
  await writeFile(
    "qa-results/browser-qa.json",
    JSON.stringify({ passed: false, checks: logs, error: String(e) }, null, 2),
  );
  throw e;
} finally {
  await browser?.close();
  app.closeAllConnections();
  api.closeAllConnections();
  await new Promise((r) => app.close(r));
  await new Promise((r) => api.close(r));
}
