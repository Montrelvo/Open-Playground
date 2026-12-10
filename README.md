# Open Playground v0.1 — prototype
A local-first browser game authoring sandbox. No AI service or account required to play. This is a proposed foundation, not an accepted release.

## Run
Install Node.js 22+, then run `npm install`, `npm test`, `npm run dev`. Open the URL printed by Vite. For offline use after installation, run `npm run build` and serve the resulting dist directory locally. No remote asset requests are required by the prototype.

Use WASD/arrows to move and Space or Attack to hit the practice target. Import a self-contained GLB (maximum 20 MiB), edit the mechanic JSON or select a preset, and click Apply. Export a ZIP containing the module, game state and optional GLB; import it in a fresh session. AI authoring is manual: ask any assistant for JSON matching docs/MODULES.md, inspect it, then paste it. No external AI API integration yet.

See docs/ACCEPTANCE.md for Saturday's checks and docs/SOURCE-AUDIT.md for provenance. Source repositories are unchanged. No third-party game assets included. License selection for the public project is pending owner review.
