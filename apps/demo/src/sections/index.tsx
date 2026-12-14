import { Pressable, Text, View } from 'react-native'
import {
  FONT,
  getTheme,
  Icon,
  ICON_PATHS,
  PALETTE_LIST,
  type Palette,
  type Scheme,
  type Theme,
  ThemeProvider,
} from '@lazarus-ui/native'
import { DesignSpecimen, DOM_AVAILABLE, DOM_SPECS, DomScope, GridDom, IconsDom, StatesDom, TokensDom } from '../dom'
import { P, Pane, Panes, Section } from '../kit'
import { ROWS } from '../parity/data'
import { GridNative } from './GridNative'
import { RN_SPECS } from './parityNative'
import { StatesNative } from './StatesNative'

const WEB_ONLY = 'React DOM renders in the web build of this demo (npm run demo).'

/** The DOM half of a section — or a note on native, where there is no DOM. */
function DomPane({ t, note, children }: { t: Theme; note?: string; children: React.ReactNode }) {
  return (
    <Pane t={t} label="React DOM" pkg="@lazarus-ui/web" note={DOM_AVAILABLE ? note : WEB_ONLY}>
      {DOM_AVAILABLE ? <DomScope t={t}>{children}</DomScope> : null}
    </Pane>
  )
}

const CODE = `// React Native (or react-native-web)
import { getTheme } from '@lazarus-ui/core'
import { GridView, usePager } from '@lazarus-ui/native/grid'
import { BarWidget } from '@lazarus-ui/tiles'
const t = getTheme('palenight', 'dark')
<BarWidget t={t} box={{ width: 164, height: 74 }} label="CPU temp" value={62} unit="°C" warn={75} crit={85} />

// React DOM
import { useThemeVars, LazarusGlobalStyle, Button, GridCanvas } from '@lazarus-ui/web'
useThemeVars(t)          // the theme as CSS vars on <html>
<LazarusGlobalStyle fonts />   // Google Fonts (opt-in)
<Button variant="filled">Save</Button>`

export function Overview({ t }: { t: Theme }) {
  const pkgs: [string, string][] = [
    [
      '@lazarus-ui/core',
      'Pure TS engine: 23 oklch palettes → Theme tokens, grid geometry, collisions + minimal-shift fit, paging, snap / one-cell resize math, chrome geometry, icon paths, web CSS. No React. 100% unit-covered.',
    ],
    [
      '@lazarus-ui/native',
      'React Native (iOS / Android / react-native-web): the tile surface and chrome, the full control set (one-for-one twins of the DOM controls — same names and props), and GridView — the paged gesture grid (gesture-handler + reanimated) with pager, edge-dwell flip, wiggle edit mode.',
    ],
    [
      '@lazarus-ui/tiles',
      'Ready-made tiles on top of the native package — metrics, media, voice, weather, clock, launchers — and the pure engine that picks each tile’s layout for its footprint (100% unit-covered).',
    ],
    [
      '@lazarus-ui/web',
      'React DOM (static CSS): ~40 controls (buttons, inputs, selects, sliders, faders, trees, toasts, dialogs…), the DOM chrome, and GridCanvas — the mouse grid with a <body> drag portal, red/green ghosts and page flips. Controls compares every one against its RN twin.',
    ],
  ]
  return (
    <Section
      t={t}
      title="Lazarus UI"
      intro="Tiles, controls and a paged drag-and-drop tile grid — one design, two renderers. Every page of this demo shows a capability in React Native and in React DOM side by side, both driven by the same pure engine, so a drop, a resize or a page flip lands identically on a phone and on the desktop."
    >
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>
        {pkgs.map(([name, body]) => (
          <View
            key={name}
            style={{ flexBasis: 300, flexGrow: 1, backgroundColor: t.s1, borderRadius: 24, padding: 20, gap: 8 }}
          >
            <Text style={{ fontFamily: FONT.monoBold, fontSize: 14, color: t.primary }}>{name}</Text>
            <P t={t}>{body}</P>
          </View>
        ))}
      </View>
      <View style={{ backgroundColor: t.s1, borderRadius: 24, padding: 20 }}>
        <P t={t} mono>
          {CODE}
        </P>
      </View>
    </Section>
  )
}

export function ThemeSection({
  t,
  palette,
  scheme,
  onPalette,
}: {
  t: Theme
  palette: Palette
  scheme: Scheme
  onPalette: (p: Palette) => void
}) {
  const tokens = Object.entries(t)
    .filter(([, v]) => typeof v === 'string' && /^(#|rgb)/.test(v as string))
    .slice(0, 23)
  return (
    <Section
      t={t}
      title="Theme"
      intro="23 palettes, each four oklch numbers, generated into ~23 sRGB tokens per scheme (native RN needs resolved colours, so the oklch math runs in core). Tap a palette — the whole demo follows."
    >
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {PALETTE_LIST.map((p) => {
          const pt = getTheme(p.name, scheme)
          const on = p.name === palette
          return (
            <Pressable
              key={p.name}
              onPress={() => onPalette(p.name)}
              style={{
                width: 150,
                padding: 12,
                borderRadius: 18,
                backgroundColor: pt.bg,
                borderWidth: on ? 3 : 1,
                borderColor: on ? pt.primary : pt.outline,
                gap: 8,
              }}
            >
              <View style={{ flexDirection: 'row', gap: 4 }}>
                {[pt.primary, pt.tertiary, pt.s2, pt.ok, pt.warn, pt.crit].map((c, i) => (
                  <View key={i} style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: c }} />
                ))}
              </View>
              <Text style={{ fontFamily: FONT.uiBold, fontSize: 13, color: pt.on }}>{p.label}</Text>
            </Pressable>
          )
        })}
      </View>
      <Panes>
        <Pane t={t} label="React Native" pkg="@lazarus-ui/native" note="Tokens are plain strings on the Theme object.">
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {tokens.map(([k, v]) => (
              <View
                key={k}
                style={{
                  width: 170,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 10,
                  padding: 8,
                  borderRadius: 12,
                  backgroundColor: t.s1,
                }}
              >
                <View
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 8,
                    backgroundColor: v as string,
                    borderWidth: 1,
                    borderColor: t.outline,
                  }}
                />
                <Text style={{ fontFamily: FONT.monoReg, fontSize: 12, color: t.on }}>t.{k}</Text>
              </View>
            ))}
          </View>
        </Pane>
        <DomPane t={t} note="The same tokens as CSS custom properties (themeCssVars / useThemeVars / ThemeScope).">
          <TokensDom t={t} />
        </DomPane>
      </Panes>
    </Section>
  )
}

export function StatesSection({ t }: { t: Theme }) {
  return (
    <Section
      t={t}
      title="Tile states"
      intro="The edit and interaction chrome that wraps any tile — rest, hover, press, focus, alert, disabled, edit, selected, pads and arrows, resizing, dragging, the landing ghost, remove with Undo. Same geometry (core padPos / arrowPos), two implementations."
    >
      <Panes>
        <Pane t={t} label="React Native" pkg="@lazarus-ui/native · TileChrome">
          <StatesNative t={t} />
        </Pane>
        <DomPane t={t}>
          <StatesDom t={t} />
        </DomPane>
      </Panes>
    </Section>
  )
}

export function GridSection({ t }: { t: Theme }) {
  return (
    <Section
      t={t}
      title="Grid · drag & drop · pages"
      intro="A 4×8 paged dashboard on both grids. Moves snap to whole cells; a drop onto other tiles swaps or shifts them minimally (never off the page while it has room); resize steps one cell along an edge, only to footprints the tile allows; hold a dragged tile at the edge to flip pages; removing a tile leaves an Undo for 5 s."
    >
      <Panes>
        <Pane t={t} label="React Native" pkg="@lazarus-ui/native · GridView + usePager">
          <GridNative t={t} />
        </Pane>
        <DomPane t={t}>
          <GridDom t={t} />
        </DomPane>
      </Panes>
    </Section>
  )
}

/** One table cell: a renderer's specimen on the page background. */
function Cell({ t, children }: { t: Theme; children: React.ReactNode }) {
  return (
    <View
      style={{
        flexGrow: 1,
        flexBasis: 320,
        minWidth: 0,
        backgroundColor: t.bg,
        borderRadius: 22,
        borderWidth: 1,
        borderColor: t.outline,
        padding: 18,
      }}
    >
      {children}
    </View>
  )
}

export function ControlsSection({ t, palette, scheme }: { t: Theme; palette: Palette; scheme: Scheme }) {
  const head = (label: string, pkg: string) => (
    <View
      style={{
        flexGrow: 1,
        flexBasis: 320,
        flexDirection: 'row',
        alignItems: 'baseline',
        gap: 10,
        paddingHorizontal: 6,
      }}
    >
      <Text style={{ fontFamily: FONT.uiBold, fontSize: 18, fontWeight: '800', color: t.on }}>{label}</Text>
      <Text style={{ fontFamily: FONT.monoReg, fontSize: 12, color: t.onVar }}>{pkg}</Text>
    </View>
  )
  return (
    <Section
      t={t}
      title="Controls"
      intro={`Every control in both renderers, row by row — React DOM, React Native, and the design itself: the "Ref - Components" page's own markup (scripts/design-specimens.mjs), drawn with the same theme vars, so all three follow the palette and scheme. Same names, same props, same initial state (src/parity). A difference is a bug. ${ROWS.length} rows.`}
    >
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
        {head('React DOM', '@lazarus-ui/web')}
        {head('React Native', '@lazarus-ui/native')}
        {head('Design', 'Ref - Components')}
      </View>
      {ROWS.map((r) => {
        const Dom = DOM_SPECS[r.key]
        const Rn = RN_SPECS[r.key]
        return (
          <View key={r.key} style={{ gap: 10 }}>
            <View
              style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10, flexWrap: 'wrap', paddingHorizontal: 6 }}
            >
              <Text style={{ fontFamily: FONT.uiBold, fontSize: 16, fontWeight: '700', color: t.on }}>{r.name}</Text>
              <Text style={{ fontFamily: FONT.monoReg, fontSize: 12, color: t.onVar }}>{r.cap}</Text>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14, alignItems: 'stretch' }}>
              <Cell t={t}>
                {DOM_AVAILABLE && Dom ? (
                  <DomScope t={t}>
                    <Dom />
                  </DomScope>
                ) : (
                  <P t={t}>{WEB_ONLY}</P>
                )}
              </Cell>
              <Cell t={t}>
                <ThemeProvider palette={palette} scheme={scheme}>
                  {Rn ? <Rn /> : <P t={t}>Missing</P>}
                </ThemeProvider>
              </Cell>
              <Cell t={t}>
                {DOM_AVAILABLE ? (
                  <DomScope t={t}>
                    <DesignSpecimen k={r.key} />
                  </DomScope>
                ) : (
                  <P t={t}>{WEB_ONLY}</P>
                )}
              </Cell>
            </View>
          </View>
        )
      })}
    </Section>
  )
}

export function IconsSection({ t }: { t: Theme }) {
  const names = Object.keys(ICON_PATHS)
  return (
    <Section
      t={t}
      title="Icons"
      intro={`${names.length} icons — Material Design Icons + brand marks as inlined 24×24 paths (no icon font). Regenerate with npm run icons.`}
    >
      <Panes>
        <Pane t={t} label="React Native" pkg="@lazarus-ui/native · Icon (react-native-svg)">
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {names.map((n) => (
              <View
                key={n}
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  backgroundColor: t.s1,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon name={n} size={22} color={t.on} />
              </View>
            ))}
          </View>
        </Pane>
        <DomPane t={t} note="The same paths as DOM <svg>.">
          <IconsDom />
        </DomPane>
      </Panes>
    </Section>
  )
}
