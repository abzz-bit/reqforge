# ReqForge

A local-first REST API workbench built with React, TypeScript and browser Fetch. No registration, proxy, telemetry, paid API, or database server. The interface uses compact charcoal surfaces, restrained indigo accents, a request workspace and a resizable response inspector.

Repository: https://github.com/abzz-bit/reqforge (created by the project owner; this source has not been pushed by the implementation agent).
Live demo: **not deployed or verified yet**. Do not treat a file preview or source download as a deployment.

## Quick start

Requires Node.js 22.12+ (Node 24.15 tested) and npm.

```sh
npm ci
npm run dev
```

Open the URL Vite prints. Select **List users** under Starter APIs, then **Send**. Public test API availability and CORS are controlled by their operators. To test your own server, ensure it allows your local origin.

## Commands

| Command              | Purpose                                                      |
| -------------------- | ------------------------------------------------------------ |
| npm run dev          | Local development, loopback binding                          |
| npm run typecheck    | Strict TypeScript, including tests                           |
| npm run lint         | ESLint + React Hooks rules                                   |
| npm test             | Unit, React interaction and real Node HTTP integration tests |
| npm run build        | Type check and production assets in dist/                    |
| npm run preview      | Serve production build locally                               |
| npm run preview:file | Create self-contained reqforge-preview.html after a build    |
| npm run test:browser | Local Chrome browser checks and screenshots; see QA notes    |

## Implemented

- GET, POST, PUT, PATCH, DELETE, HEAD and OPTIONS through actual Fetch; query rows, headers, JSON/text/form-urlencoded/multipart, optional file attachments, timeout and AbortController cancellation.
- Auth: none, Bearer, UTF-8 Basic, API key in header/query, arbitrary custom auth header. Credential fields masked by default.
- Multiple request tabs, rename, duplication, save state, close confirmation, collection/folder assignment, favorites and searchable saved requests. Create/rename/delete collections and nested folders, with destructive confirmations.
- Response status, measured elapsed time, byte size, pretty/raw JSON, lazy bounded collapsible tree, exposed response headers, scriptless sanitized HTML iframe, content match counts, copy and download. CodeMirror also offers its native find panel (Ctrl/Cmd+F while focused).
- Sanitized history with timestamps, method filter, reopen, delete and clear; no response bodies or request payloads in history.
- Development, Testing, Staging and Production environments; create, rename, delete, activate and edit variables; double-curly substitution and unresolved-variable errors before send. Mark private variables Secret.
- JSON validate, format, minify, copy, download, match count search and lazy tree; CodeMirror syntax highlighting and folding.
- Dark/light/system theme, editor font size, indentation, default timeout, stacked/side-by-side panels with native resize handles, history toggle and credential storage consent.
- Workspace persistence, sanitized collection/workspace export, collision-safe import, Postman v2.x folder/URL/method/header imports, command palette, toast messages, onboarding, responsive navigation, Ctrl/Cmd+Enter, Ctrl/Cmd+S and Ctrl/Cmd+K.

## Privacy model — read before adding credentials

By default, live credentials and all request bodies/form values remain **memory-only**. Browser storage receives redacted recognized secret headers/parameters, sanitized URL credentials/query values and redacted secret environment variables. Closing or refreshing the page therefore loses these fields: this is intentional, not a reliable secret backup. Non-sensitive preferences, URLs, collections, workspace tabs and ordinary variables persist.

You can explicitly enable unencrypted credential/body persistence in Settings after a consent dialog. This is not a secure vault: any person or script with browser-profile/origin access can read it. Do not use a shared hosting origin or shared computer for sensitive work. Exports always redact credentials and omit request bodies/form values even when local credential storage is opted in. API-key query values and secret environment substitutions are additionally removed from history. Response bodies remain memory-only, but copying/downloading responses exports their raw content and may disclose server-returned secrets.

Redaction is defense in depth, **not universal secret detection**. Arbitrary tokens embedded in path segments, unrecognized header names, ordinary variables or custom text cannot always be recognized. Use Authorization controls and mark environment secrets explicitly; review exports before sharing. No request values are logged to console. No remote fonts or application telemetry are loaded.

## Network and security boundaries

- Browser Fetch only. No server-side credentials, backend proxy, SSRF relay or CORS bypass.
- Requests omit browser cookies. Restricted request headers and response headers are browser/server controlled; Set-Cookie and non-exposed headers cannot be inspected.
- HTTP error statuses retain their bodies for inspection. Timeout and cancellation are labeled separately. Generic network errors explicitly explain that CORS, DNS, TLS and offline errors cannot reliably be distinguished.
- HTTP(S) URLs only; embedded URL userinfo is rejected. Mixed content, private-network access and origin restrictions remain subject to the browser. Do not send credentials to untrusted servers or redirects.
- 5 MiB body/response bound; 10 MiB imported file bound. Responses stream with a byte limit. Imported workspaces use a bounded Zod schema and reject cyclic folders. JSON tree is lazy, max 20 levels and 100 children per branch; raw/download retains the original document.
- React escapes displayed data. HTML responses are stripped of active elements, handlers and navigation attributes, then rendered with an empty sandbox and restrictive CSP. Scripts are never executed. This preview intentionally does not render external resources or interactive content.

## Architecture

- src/components — editor, pair grid, request/response inspector, JSON tree and saved rows
- src/layouts — sidebar and collection/folder navigation
- src/pages — settings, environments and JSON utilities
- src/services/http.ts — request construction and execution
- src/state — Zustand workspace state
- src/storage — bounded schemas, persistence, import/export and ID remapping
- src/types — shared strict data models
- src/utils — IDs, privacy sanitization, JSON/download and HTML isolation
- src/tests — core, React interaction and real HTTP integration suites
- scripts — optional browser QA and portable preview generation

Storage and execution are separated so an optional future sync adapter can be added without changing the request builder. Runtime stack: React, TypeScript, Vite, Zustand, Zod, CodeMirror and Lucide. The interface uses custom CSS/components rather than Tailwind/shadcn; no unused component framework is included.

## Quality status and honest limits

Latest automated run: **42 tests passed** (26 core/privacy/schema/HTML tests, 11 real loopback HTTP tests, 5 React interaction tests), ESLint passed, strict typecheck passed and production build passed. See docs/QA.md for precise verification and blockers.

Real browser QA and screenshots could **not** be completed in the Strawberry Windows sandbox: loopback browser tabs timed out; local Chrome remote-debugging initialization failed or hung despite an isolated profile. A reproducible browser runner is included but is not reported as passed. Node real-network tests do not establish browser CORS compatibility or visual correctness. Theme state and core navigation are covered by jsdom tests, not pixel-level verification.

Pending/limited: independently verify desktop/mobile visuals, keyboard/editor focus behavior, browser refresh/storage and cross-origin requests in a normal browser; capture genuine screenshots; complete deployed-origin smoke tests. No OAuth, cookie sessions, WebSocket/gRPC, scripting/test runner, collection runner, cloud sync, drag-and-drop folder moves, or Postman script execution. Postman auth/scripts/tests/form modes beyond raw are not imported; imported raw bodies are intentionally stripped by export-safe import. Search inputs count matching content; CodeMirror find provides navigation/highlights. Panel sizes are resizable but resize positions do not persist. No screenshot is fabricated.

## Deployment

See docs/DEPLOYMENT.md. Vite uses base './' for relative assets. Serve dist/ over HTTPS using any static host. No environment variables or secrets are required. The generated reqforge-preview.html is a convenience inspection file, not a verified deployment; file-origin storage and CORS vary by browser. All workspace routes are in-memory, so no rewrite rules are needed.

## License

MIT. Contributions welcome; see CONTRIBUTING.md.
