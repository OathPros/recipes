# Kitchen recipe publishing contract

When the owner posts a recipe and requests publishing:
1. Preserve the original title, source link, quantities, serving size, steps and timings. Resolve divided quantities; flag estimates and safety corrections. Put scaled quantities directly into each cooking step. Use an existing recipe HTML page as the functional template (servings, shopping, timers, saved progress, print, `?view=shopping`, back link).
2. Create `recipes/<slug>/index.html` with a distinct localStorage key. No dependencies. All steps must reference dynamic quantity helpers. Include original source link if provided. Keep the warm minimal design.
3. Add/update exactly one entry in `catalog.js` (`window.RECIPES` array). Use a unique kebab-case ID, `title`, `description`, `prep`, `cook`, `marinate` (minimum required minutes, 0 if none), optional `marinateMax`, `difficulty` (integer 1–10, editorial), `serves`, `protein`, `cuisine`, `method`, `seasons` (Spring, Summer, Fall, Winter), `tags`, `video` (URL or null), optional `thumbnail` (original video thumbnail URL), `image` (local cover), `path`, `added` (ISO date), `shopping` (same grouped tuple arrays as page: [group, [[id, label, quantity, unit]]]). Total time = prep + cook + minimum required marinating; don't double-count overlapping steps. Use exact grocery quantities and units; use `whole` for discrete items to round up, `taste` for unspecified amounts.
4. Add a local cover in `images/` or use an owner-provided image. Label illustrative art as illustration. Do not invent a source link.
5. Verify unique IDs, existing paths, grocery totals, serving scaling, steps and source. Commit recipe page, cover and catalogue together. Do not edit index.html for routine recipe additions. Never overwrite other entries. Use a single atomic commit where possible; read the current branch and catalogue first.

Difficulty rubric: 1–2 minimal prep; 3–4 straightforward multiple steps; 5–6 moderate technique or coordination; 7–8 advanced technique; 9–10 expert. Seasons are suggested, not restrictions.

## Weekly planner compatibility

Keep `planner/index.html` and the homepage Plan links working. Each catalogue entry must retain a unique stable ID, base servings, shopping quantities and a recipe path that accepts `?servings=N` (1–12). Weekly grocery calculations scale once per selected batch, not once per scheduled meal.
## Clean URLs
Catalogue `path` must be `recipes/<slug>/` (trailing slash). Recipe HTML lives at `recipes/<slug>/index.html`; link back to `../../` and `../../planner/`, use favicon `../../favicon.svg`. No `.html` in navigation URLs. The old `.html` routes are compatibility redirects only.
