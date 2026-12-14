# Static deployment

No server, database, API key or environment file is needed. Never add private credentials to Vite environment variables: client build variables are public.

1. Run npm ci.
2. Run npm run lint, npm run typecheck, npm test and npm run build.
3. Upload the contents of dist/ (index.html and assets/) to an HTTPS static host. Keep the same folder structure. Vite base is './'; subdirectories are supported. There are no history-router rewrites.
4. Open the public URL. Verify React actually runs, create/save/reload a request, toggle themes and send a real CORS-enabled request. Inspect browser console and Network panel.
5. Verify storage does not contain test credentials with default preferences. Inspect a sanitized export. Verify HTML scripts do not execute and headers exposed by the API are visible.
6. Verify mobile navigation, response scrolling, cancellation, timeout and a failing endpoint from the deployed origin.
7. Only then record the verified live URL in README.

GitHub Pages: use any standard static-artifact action to upload dist after the checks above, or deploy from a dedicated build branch. GitHub Actions is not configured here to avoid publishing an unverified build without owner consent.

Optional source publishing after review: initialize git, commit source, set origin to https://github.com/abzz-bit/reqforge.git, then push the intended branch. Never add dist, node_modules, reqforge-preview.html or qa-results browser profiles to git.

A self-contained file preview can be generated with npm run preview:file after building. File-origin CORS and storage differ from HTTPS hosting. Publicly serving that generated file is not, by itself, evidence of functional deployment.

## Current deployment

Source: https://github.com/abzz-bit/reqforge (main). Live: https://abzz-bit.github.io/reqforge/. GitHub Pages is configured to serve the gh-pages branch root. Publish rebuilt dist contents to that branch after future source changes; pushing source to main alone does not rebuild the deployed assets. A hosted smoke check confirmed rendering, an actual public API GET, refresh persistence, theme switching and JSON export.
