# Kitchen

Static recipe library. Open `index.html` after extracting the entire folder; no build, account, or server needed. YouTube thumbnails require internet and fall back to local illustrated covers. Saved recipes, shopping selections and checks are local to each browser.

## GitHub Pages setup

This repository is `OathPros/recipes`. In Settings > Pages, choose GitHub Actions. Run the Deploy Kitchen to GitHub Pages workflow for initial deployment. The prospective URL is https://oathpros.github.io/recipes/ after successful deployment.

## Add a recipe

Paste the extracted recipe and source URL in ChatGPT, then ask it to publish to your connected GitHub repository. Follow `AGENTS.md`. Each recipe has its own HTML page and catalogue entry, so filters and search automatically include it. GitHub Pages deploys the updated branch. No index edits needed.

The combined shopping list merges matching ingredient labels and units (with a few explicit aliases). Different units and substitutions remain separate rather than guessing conversions. Individual pages retain their existing recipe controls. The chicken recipe has no original video URL in the supplied source.

## Weekly planner

Open `planner/` from the homepage or use Plan on a recipe card. Add a batch with a cook date and yield (1–12 portions), then assign numbered portions to breakfast, lunch or dinner slots. A portion cannot be assigned twice. Weekly groceries count each selected batch once, scaled to its full yield; earlier batches are excluded by default but can be included. Planner and grocery checks are browser-local. Cook dates and allocations can span weeks; freeze portions intended for later use and follow food-safe storage guidance.

Kitchen recipe collection · static site hosted from the root of `main`.

## URLs
Use `planner/` and `recipes/<slug>/` for clean links. Legacy `.html` URLs redirect and preserve query parameters.
