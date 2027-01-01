# Checklist after every change

Work is **not done** until every section below is checked or the report names what was skipped and why.
Green CI only proves the code compiles and runs. It does not prove the code behaves as intended.

## 1. CI parity (run locally, all must pass)

| Check                                      | Command                                                                                     |
| ------------------------------------------ | ------------------------------------------------------------------------------------------- |
| Clean install, no high/critical advisories | `npm ci && npm audit --audit-level=high`                                                    |
| Types, every workspace (the demo included) | `npm run typecheck`                                                                         |
| Names in the docs' examples                | `npm run check:examples`                                                                    |
| Lint, warnings fail too                    | `npx biome check --error-on-warnings .`                                                     |
| 400-line cap on every tracked file         | `npm run check:size`                                                                        |
| Tests and coverage thresholds              | `npm run test:coverage`                                                                     |
| Docs site builds                           | `npm run docs:build`                                                                        |
| Demo exports for the web                   | `npm run export:web --workspace @unspoken/vessel-ui-demo`                                   |
| Pages site (docs + demo under `demo/`)     | `npm run pages:build`                                                                       |
| Packages build and work from an app        | `npm run build && npm run build:check`                                                      |
| Demo bundles for iOS and Android           | `npm run export:native --workspace @unspoken/vessel-ui-demo`                                |
| Gestures in a real browser                 | `node scripts/visual/gestures.mjs`                                                          |
| Native grid gestures (after `pages:build`) | `node scripts/visual/native-gestures.mjs`                                                   |
| No axe violations, docs and demo           | `DEMO_BASE_URL=/demo npm run pages:build && node scripts/visual/axe.mjs`                    |
| Generated files are up to date             | `npm run css && npm run icons && npm run api --workspace apps/docs && git diff --exit-code` |

The coverage thresholds in `vitest.config.ts` never go down to make a change pass.
`packages/core` stays at 100%.

## 2. Review the diff

- Run `/code-review` on the full diff (or the PR) **before** reporting, and fix or explain every finding.
- Read the whole diff yourself.
  - No leftover `console.log`, `debugger`, `TODO` without an owner, `.only` or `.skip`.
  - No commented-out code and no unused exports.
- Every removed feature was removed on purpose. Compare the behaviour of each replaced component with the old one:
  press and hover effects, animations, gestures, callbacks, defaults.
- Every new context, hook or scope reaches the place where it is read.
  For example, a provider wraps the consumer, and a dynamic scope (`withText`) is still active when its value is read during render.

## 3. Tests check behaviour, not just rendering

- Every bug fix has a test that **fails without the fix**: revert the fix, see the test go red, then restore the fix.
- A test asserts the visible result (text, style, transform, callback args), not just "renders without throwing".
- Coverage is a floor, not proof. A covered line with no assertion on its effect counts as untested.
- No test is skipped, weakened or deleted to get green.
- Time, randomness and locale are fixed in tests and fixtures (pass `now`, a seed or a dictionary). Never read `Date.now()` in a fixture path.

## 4. Interaction and states

Check each changed component in every state it can reach, not only the resting one.

- **Pointer:** press, hover, focus, long press, drag, swipe; release halfway; cancel; repeated taps.
- **Props:** with and without optional callbacks (`onTap`, `onTurn`, `onChange` …).
  Nothing gets stuck when a callback is missing.
- **Data states:** loading, empty, error, stale, offline, disabled, muted, permission needed.
- **Secondary views:** sheets, menus, dialogs, faders, pagers, pages after the first.
- **Prop changes:** a component reused with new props (another source, another unit, another size) resets what it measured or cached.
- **Remounts:** switching a setting (language, theme) does not throw away user state such as the page, the sheet or a scroll position.

## 5. Text and language

- No hard-coded user-facing text in a component. Every word a component writes itself is in `LABELS` (core) and comes
  from `useLabels`, so the provider and the component's `labels` can change it; sample text lives only in the demo and docs.
- **Pseudo pass:** render each changed component inside a provider with all of `LABELS`, and every text prop, set to a bracketed pseudo string
  (`[Ŝåṽé]`). Any text without brackets is a miss. Include menus, dialogs, toasts, tooltips, errors and the grid
  chrome.
- Logic never compares translated strings. Filter and branch on keys.
- **Long text:** the longest likely word and a long name in each language. Text clips, ellipsizes or wraps on purpose, and nothing else gets pushed out.
- **Cyrillic:** check the font actually covers it, with no fallback font.
- **No app references:** the library, the demo and the docs describe no particular product — no brand names, no
  app features, no screens of an app in comments, defaults or sample data.

## 6. Sizes and layout

- Grid items at the extremes the grid allows: 1×1, the widest, the tallest, a full page.
- Cell size at 48, 56, 80 and 128.
- Web: narrow (360 px) and wide (1440 px) viewports; zoom 200%.

## 7. Pixel parity

- Shoot every demo page (`?page=<id>`, both colour schemes) before and after the change and diff the shots:

  ```sh
  # Playwright + Chromium on Node's require path (cloud sessions have it; locally see the header of shoot.mjs)
  npm run export:web --workspace @unspoken/vessel-ui-demo   # → apps/demo/dist; copy it aside, once per side
  node scripts/visual/shoot.mjs <before-dist> <before-shots>
  node scripts/visual/shoot.mjs <after-dist> <after-shots>
  node scripts/visual/compare.mjs <before-shots> <after-shots> <diff-dir>
  ```

  For the "before" side, export the base branch (stash the change, export, pop).
- The shoot is deterministic (the page's clock is paused and stepped, CSS animations sit on one frame), so the compare
  counts any changed pixel. Every diff is either intended (named in the PR) or fixed: look at each strip
  (before | after | diff).
- Shoot the same build twice and compare: every shot must be the same (N/N). A diff between two shots of one build is
  motion the shoot does not hold still, and it hides real diffs; fix that first.
- CI does the same against the base branch on every pull request (job `visual`): it warns and attaches the strips.
- Light and dark themes, and at least one custom `createTheme` seed.

## 8. Data edge cases

Empty lists, one item, many items (overflow, paging), `null`/`undefined` fields, 0, negative numbers, huge numbers, `NaN`, long names, missing images and icons, unknown enum values, values out of range (clamped).

## 9. Accessibility

- Roles, names and states for every control (`aria-*` on web, `accessibilityRole` / `accessibilityLabel` / `accessibilityState` on native).
- Keyboard: tab order, focus visible, the APG keyboard tests pass, no focus traps.
- Contrast is at least AA in both themes, critical / alert colours included.
- Touch targets are at least 44 × 44.
- `prefers-reduced-motion` turns off non-essential motion.
- RTL: layout mirrors and sliders invert.

## 10. Platforms

- **Web components:** in the docs site.
- **Native through react-native-web:** in the demo.
- **Native on a device (Expo, iOS and Android):** this cannot run in the cloud container. Say so in the report and list what still needs a device check.

## 11. Public API and docs

- New public things are exported from the package `index.ts`. Removed or renamed ones are called out as breaking.
- Type declarations build, and the README and docs examples still compile and match the API.
- Docs updated for new props, dictionary keys and behaviour.

## 12. Git, PR and report

- Work only on the session branch. Commit messages say what and why.
- No secrets, personal data or model IDs in commits, PRs or code.
- The PR description lists the changes, every intended visual diff, and a test plan with real results.
- CI is green on the pushed head. Watch the PR and fix failures at the root.
- The final report says what was checked, what was **not** checked, and why. Never "done" without that.
