# Verification record — 2026-12-14

## Passed in the implementation environment

- npm run typecheck: strict TypeScript passed (after installing explicit @types/node and fixing Testing Library option typings).
- npm run lint: ESLint and React Hooks rules passed.
- npm test: 42 assertions/tests in 3 suites passed: 26 core tests, 11 real HTTP loopback tests, 5 React interaction tests.
- npm run build: production compilation passed with portable relative assets.
- npm audit --omit=dev: 0 vulnerabilities in the checked dependency snapshot. This is not a security guarantee.

Core tests cover all seven methods, query encoding, enabled rows, headers, five auth variants, Unicode Basic auth, JSON/text/urlencoded/multipart building, variable substitution, invalid URLs and schemes, cancellation, timeout, HTTP-error preservation, ambiguous network-error messaging, privacy sanitization, opt-in storage, import/export round trips, cyclic/invalid schema rejection, HTML active-content stripping and JSON formatting/validation. Network tests use actual Node Fetch against a temporary HTTP server; they do not mock successful network responses. UI tests exercise onboarding, request creation/edit/duplication, favorites, collection creation/deletion confirmation, environment creation, theme state and command palette shortcut under jsdom.

## Not passed / blocked

- Strawberry-controlled browser tabs at 127.0.0.1:4173 and localhost:4173 timed out although Vite printed that its preview server started. The failed tab was not used as evidence.
- Playwright could locate installed Chrome, but launching with its default sandbox temp profile failed with remote-debugging/data-directory and sandbox cache errors. Retrying with an explicit project-local profile hung until the execution timeout. The runner now has a 15-second launch timeout. No browser check or screenshot was marked as passed.
- Consequently real Chrome rendering, public API CORS compatibility, persistence across an actual browser refresh, copy/download permissions, HTML iframe behavior and desktop/mobile pixels need owner verification.
- No GitHub source push or deployment was performed. The parent workflow owns these tasks.

## Optional reproduction

Build first, then npm run test:browser on a normal Windows machine with Chrome. Set CHROME_PATH if necessary. The runner starts its own local static and HTTP fixture servers, uses a separate browser profile under qa-results/, and writes its real result to qa-results/browser-qa.json. Successful runs capture screenshots under docs/screenshots/. Review the script and results; do not infer success from the script merely existing.

Current preview artifact: reqforge-preview.html, generated from the production build. Local preview command: npm run preview -- --port 4173. Keep a normal web origin for realistic storage/CORS verification.
