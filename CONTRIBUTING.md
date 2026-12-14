# Contributing

1. Use Node 22.12+ and npm ci.
2. Work on a focused feature branch. Keep request building, persistence and rendering separate.
3. Add regression tests for behavior changes, especially privacy and imports.
4. Run npm run lint, npm run typecheck, npm test and npm run build.
5. Where normal Chrome is available, run npm run test:browser. Set CHROME_PATH to your executable when needed. Do not claim browser checks passed if the environment blocked them.
6. Review diff and generated artifacts for secrets. Never commit node_modules, dist, runtime browser profiles, local workspace exports or credentials.
7. Open a pull request describing observable behavior, tests and limitations. Include genuine screenshots for UI work.

Security concerns: do not post live tokens or private responses in public issues. Reproduce using throwaway local fixtures. Keep browser CORS restrictions intact and never add an unrestricted request proxy.
