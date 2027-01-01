# Getting started

VesselUI is a React component library with **one design and two renderers**: `@unspoken/vessel-ui` for React DOM and
`@unspoken/vessel-ui-native` for React Native (iOS, Android and the web through react-native-web). Both are driven by
`@unspoken/vessel-ui-core` — a pure TypeScript engine with the palettes, theme tokens, grid maths and icons.

This guide covers the DOM package; for the other one see [React Native](native.md). Everything here works the same in Vite, Next.js, Remix or any React 19 app; for tests and a server of your own see
[Tests and the server](#tests-and-the-server).

## Install

```bash
npm install @unspoken/vessel-ui          # React DOM
npm install @unspoken/vessel-ui-native   # React Native, with the peers of its guide
```

**Before the first release** the packages are not on npm yet. Build them and install the archives:

```bash
git clone https://github.com/polushkin-a/LazarusUI vessel-ui && cd vessel-ui
npm ci && npm run build
npm pack ./packages/core/dist ./packages/web/dist ./packages/native/dist
cd ../your-app
npm install ../vessel-ui/unspoken-vessel-ui-core-0.1.0.tgz ../vessel-ui/unspoken-vessel-ui-0.1.0.tgz
```

The packages hold ES modules, type declarations and CSS. Peer dependencies: `react` and `react-dom` 19+. There is no
CSS-in-JS runtime: every component imports its own plain CSS file, so your bundler has to handle CSS imports. Vite,
Next.js, webpack (with `css-loader`) and Parcel do. Only the CSS of the components you import ends up in your bundle.

In Next.js the components work from Server Components as they are: their modules are marked `'use client'`.

### Tests and the server

Node can't import CSS. Where it runs the packages by itself, not through your bundler, they have to be bundled too:

```ts
// Vitest: vitest.config.ts
export default defineConfig({ test: { server: { deps: { inline: [/@unspoken\/vessel-ui/] } } } })

// Vite with server rendering (Remix, React Router, your own server): vite.config.ts
export default defineConfig({ ssr: { noExternal: [/@unspoken\/vessel-ui/] } })

// Next.js with the Pages Router: next.config.js (the App Router needs nothing)
module.exports = { transpilePackages: ['@unspoken/vessel-ui'] }
```

A server that is started with plain `node` takes the build your bundler makes of it.

## Set up the theme

Wrap your app once. `VesselProvider` puts the theme's colours on a wrapper element as CSS variables (`fonts` also
loads the UI fonts, see [Fonts](#fonts)):

```tsx
import { createTheme, VesselProvider } from '@unspoken/vessel-ui'

const theme = createTheme({ palette: 'palenight', scheme: 'dark' })

export function App() {
  return (
    <VesselProvider theme={theme} fonts>
      <YourApp />
    </VesselProvider>
  )
}
```

Prefer the variables on `<html>` (so your own CSS outside the provider can read `var(--vsl-primary)` too)? Use the two
building blocks instead:

```tsx
import { VesselGlobalStyle, useThemeVars, getTheme } from '@unspoken/vessel-ui'

function App() {
  useThemeVars(getTheme('oceanic', 'light'), 'light')
  return (
    <>
      <VesselGlobalStyle fonts />
      <YourApp />
    </>
  )
}
```

## Use a component

```tsx
import { iconArrowForward } from '@unspoken/vessel-ui-core/icons'
import { Button, Stack, TextField } from '@unspoken/vessel-ui'

export function SignIn() {
  return (
    <Stack gap={16} width={360}>
      <TextField label="Email" type="email" />
      <Button block icon={iconArrowForward}>
        Continue
      </Button>
    </Stack>
  )
}
```

A bundler drops the components you don't import.

## Icons

Pass an icon itself: each one is its own export, and only those you import are bundled. Any 24×24 SVG path works too, and
so does an element of your own, `icon={<Lightning />}`.

```tsx
import { iconBolt } from '@unspoken/vessel-ui-core/icons'
;<Button icon={iconBolt}>Run</Button>
```

To write names instead, `icon="bolt"`, register the icons once, at startup. The glyphs the components draw by
themselves (close, chevrons, check, the status icons …) are registered already:

```tsx
import { iconBolt, iconRocketLaunch, registerIcons } from '@unspoken/vessel-ui-core/icons'

registerIcons({ bolt: iconBolt, rocket_launch: iconRocketLaunch, logo: 'M12 2 …' /* any 24×24 path */ })
```

A plain name is the outlined glyph; its filled form is `<name>_fill` (`iconBoltFill`). Selected tabs, segments, icon
buttons and icon cells, badges, alerts and toasts draw the filled one. Register both for an icon you use there
(`registerIcons({ home: iconHome, home_fill: iconHomeFill })`); without it the outlined glyph stays.

`import '@unspoken/vessel-ui/all-icons'` registers the whole set (about 180 KB, 60 KB gzipped). A name that is not registered
draws a generic glyph and logs a warning that says how to register it. The code samples on this site use names.

**Next.js (App Router):** components draw in the browser as well as on the server, so the registry has to be filled in
both. Register names in the client component around your app; an import in a server layout alone does nothing. An icon
passed itself needs none of this.

```tsx
// app/providers.tsx, rendered by app/layout.tsx around its children
'use client'
import '@unspoken/vessel-ui/all-icons' // or registerIcons({ … })

export function Providers({ children }: { children: ReactNode }) {
  return <VesselProvider theme={theme}>{children}</VesselProvider>
}
```

## Fonts

The UI faces are **Onest** and **Geist Mono**. Nothing is fetched from a third party by default: pass `fonts` to
`VesselProvider` (or render `<VesselGlobalStyle fonts />`) to load them from Google Fonts. Without it the stacks fall
back to system fonts; to self-host them or use your own families, set the font variables:

```tsx
<VesselProvider theme={theme} fontFamily="Inter, sans-serif" monoFamily="'JetBrains Mono', monospace">
```

## Next steps

- [Props, texts and links](props.md) — names every component shares, your language, router links.
- [Theming](theming.md) — palettes, light and dark, your own colours.
- [Customization](customization.md) — sizes, units, flex, typography, tokens, class names.
- [React Native](native.md) — the same controls and the touch grid on iOS and Android.
- [Components](https://polushkin-a.github.io/LazarusUI/#/components/button) — every component with live, editable examples.
