# Contributing

## Set up

Node 24 (`.nvmrc`) and npm.

```bash
npm ci
npm run docs          # the documentation site, http://localhost:8791
npm run demo          # the demo in a browser, http://localhost:8790
npm run demo:native   # the demo on a phone, through Expo
```

The apps use the TypeScript sources of the packages, so a change shows up at once, without a build.

## How the code is laid out

- **`packages/core` decides.** Where a tile lands, which day is next, what a typed number means: plain TypeScript, no
  dependencies, 100% covered by tests. State that both renderers share is a hook in `src/react`.
- **`packages/web` and `packages/native` draw.** A component has the same name, props and look in both. What a platform
  can't do is listed in [docs/native.md](docs/native.md).
- Styles of the web: [docs/STYLING.md](docs/STYLING.md). Names of props: [docs/props.md](docs/props.md).
- A file has at most 400 lines.

## A change

1. A fix comes with a test that fails without it.
2. A new component or prop goes into both renderers, the docs site (`apps/docs/src/content`) and the demo's Controls page.
3. A public name changes only with a line in [CHANGELOG.md](CHANGELOG.md), under **Unreleased**.
4. Before a pull request, what CI runs:

```bash
npm run typecheck && npm run check:examples
npx biome check --error-on-warnings . && npm run check:size
npm run test:coverage
npm run build && npm run build:check
```

The whole list, with what to look at by eye, is [docs/CHECKLIST.md](docs/CHECKLIST.md). After an edit of a generator, or
of what it reads, run `npm run icons` (icons) or `npm run css` (the theme's CSS). A new icon is a name in
`packages/core/src/icons/generate.mjs`.

Security patches of indirect dependencies are pinned in `overrides` of the root `package.json`, with the reason next to
them. Drop one when its package has moved on. `react` is pinned to the version the Expo SDK asks for.

## Release

Nothing is released by a push. A maintainer does it:

1. `npm run version:set 0.1.0` sets the version of every package and dates the **Unreleased** part of the changelog.
   Merge that like any change. A version with a dash (`0.2.0-beta.1`) goes out under the tag `next`, not `latest`.
2. GitHub → Actions → **Release** → Run workflow, on `main`. It runs the checks and shows what each package would
   publish. Read it.
3. Run it again with **publish** on. It publishes `core`, `web` and `native`, then makes a GitHub release with the
   changelog's text. If it stops halfway, run it once more: what is on npm already is left alone.

The packages belong to the npm organization `unspoken`. GitHub signs in to npm without a token, as the trusted publisher
of each package, and a package can name one only once it is on npm. So the first release goes out by hand, from a clean
`main` with its version set (step 1):

```bash
npm login                                      # an owner of the organization, with two-factor sign-in on
npm ci && npm run build && npm run build:check
node scripts/publish-packages.mjs              # shows what would go out
node scripts/publish-packages.mjs --publish
```

Then, once:

- create the environment `npm` on GitHub (Settings → Environments); a required reviewer there makes every release wait
  for a second look;
- run **Release** with **publish** on: it finds the packages on npm, and makes the GitHub release;
- drop the “before the first release” notes from `README.md` and `docs/getting-started.md`.

Right before the second release, and not earlier, name the publisher of each package (npm 11.15 or newer). npm drops one
that has published nothing within 48 hours; after its first release it stays.

```bash
for package in vessel-ui-core vessel-ui vessel-ui-native; do
  npm trust github @unspoken/$package --file release.yml --repo polushkin-a/LazarusUI --env npm --allow-publish
done
```

`repository.url` in the three `package.json` files must be the repository the workflow runs in, or npm refuses the
provenance statement.
