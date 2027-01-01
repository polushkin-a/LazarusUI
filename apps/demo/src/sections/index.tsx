import { useState } from 'react'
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
  VesselProvider,
} from '@unspoken/vessel-ui-native'
import { DOM_AVAILABLE, DOM_SPECS, DomScope, GridDom, IconsDom, StatesDom, TokensDom } from '../dom'
import { P, Pane, Panes, Section } from '../kit'
import { ROWS } from '../parity/data'
import { GRID_DEFAULTS, type GridSettings } from '../gridDemo'
import { GridControls } from './GridControls'
import { GridNative } from './GridNative'
import { RN_SPECS } from './parityNative'
import { StatesNative } from './StatesNative'

const WEB_ONLY = 'React DOM renders in the web build of this demo (npm run demo).'

/** The DOM half of a section — or a note on native, where there is no DOM. */
function DomPane({ t, note, children }: { t: Theme; note?: string; children: React.ReactNode }) {
  return (
    <Pane t={t} label="React DOM" pkg="@unspoken/vessel-ui" note={DOM_AVAILABLE ? note : WEB_ONLY}>
      {DOM_AVAILABLE ? <DomScope t={t}>{children}</DomScope> : null}
    </Pane>
  )
}

const CODE = `// React Native (or react-native-web)
import { getTheme } from '@unspoken/vessel-ui-core'
import { Tile, Button } from '@unspoken/vessel-ui-native'
import { GridView, usePager } from '@unspoken/vessel-ui-native/grid'
const t = getTheme('palenight', 'dark')
<Tile t={t} style={{ width: 164, height: 74 }}>{/* your content */}</Tile>

// React DOM
import { useThemeVars, VesselGlobalStyle, Button, GridCanvas } from '@unspoken/vessel-ui'
useThemeVars(t)          // the theme as CSS vars on <html>
<VesselGlobalStyle fonts />   // Google Fonts (opt-in)
<Button variant="filled">Save</Button>`

export function Overview({ t }: { t: Theme }) {
  const pkgs: [string, string][] = [
    [
      '@unspoken/vessel-ui-core',
      'Pure TS engine: 23 oklch palettes → Theme tokens, grid geometry, collisions + minimal-shift fit, paging, snap / one-cell resize math, chrome geometry, icon paths, web CSS. No React in it but the hooks both renderers share. 100% unit-covered.',
    ],
    [
      '@unspoken/vessel-ui-native',
      'React Native (iOS / Android / react-native-web): the tile surface and chrome, the full control set (one-for-one twins of the DOM controls — same names and props), and GridView — the paged gesture grid (gesture-handler + reanimated) with pager, edge-dwell flip, wiggle edit mode.',
    ],
    [
      '@unspoken/vessel-ui',
      'React DOM (static CSS): 40+ controls (buttons, inputs, selects, sliders, faders, trees, toasts, dialogs…), the DOM chrome, and GridCanvas — the same grid for mouse, touch and keyboard, with red/green ghosts and page flips. Controls compares every one against its RN twin.',
    ],
  ]
  return (
    <Section
      t={t}
      title="VesselUI"
      intro="Controls and a paged drag-and-drop grid — one design, two renderers. Every page of this demo shows a capability in React Native and in React DOM side by side, both driven by the same pure engine, so a drop, a resize or a page flip lands identically on touch and with a mouse."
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
  const tokens = Object.entries(t).filter(([, v]) => typeof v === 'string' && /^(#|rgb)/.test(v))
  return (
    <Section
      t={t}
      title="Theme"
      intro="23 palettes, each four oklch numbers, generated into a set of sRGB tokens per scheme (native RN needs resolved colours, so the oklch math runs in core). Tap a palette — the whole demo follows."
    >
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {PALETTE_LIST.map((p) => {
          const pt = getTheme(p.name, scheme)
          const on = p.name === palette
          return (
            <Pressable
              key={p.name}
              role="button"
              aria-pressed={on}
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
        <Pane
          t={t}
          label="React Native"
          pkg="@unspoken/vessel-ui-native"
          note="Tokens are plain strings on the Theme object."
        >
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
        <Pane t={t} label="React Native" pkg="@unspoken/vessel-ui-native · TileChrome">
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
  const [s, setS] = useState<GridSettings>(GRID_DEFAULTS)
  const panes = [
    <Pane key="rn" t={t} label="React Native" pkg="@unspoken/vessel-ui-native · GridView + usePager">
      <GridNative t={t} s={s} />
    </Pane>,
    <DomPane key="dom" t={t}>
      <GridDom t={t} s={s} />
    </DomPane>,
  ]
  return (
    <Section
      t={t}
      title="Grid · drag & drop · pages"
      intro="A paged board on both grids, driven by one engine. Moves snap to whole cells; a drop onto other tiles swaps or shifts them under the collision rules below; resize steps one cell along an edge, only to footprints the tile allows; hold a dragged tile at the edge to flip pages, or page with the arrows and the strip; removing a tile leaves an Undo for 5 s. Every switch below changes both grids at once."
    >
      <GridControls t={t} s={s} onChange={setS} />
      {/* the landscape phone is too wide to share a row */}
      {s.landscape ? <View style={{ gap: 22 }}>{panes}</View> : <Panes>{panes}</Panes>}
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
      <Text style={{ fontFamily: FONT.uiExtra, fontSize: 18, fontWeight: '800', color: t.on }}>{label}</Text>
      <Text style={{ fontFamily: FONT.monoReg, fontSize: 12, color: t.onVar }}>{pkg}</Text>
    </View>
  )
  return (
    <Section
      t={t}
      title="Controls"
      intro={`Every control in both renderers, row by row — React DOM and React Native, drawn with the same theme, so both follow the palette and scheme. Same names, same props, same initial state (src/parity). A difference is a bug. ${ROWS.length} rows.`}
    >
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
        {head('React DOM', '@unspoken/vessel-ui')}
        {head('React Native', '@unspoken/vessel-ui-native')}
      </View>
      {ROWS.map((r) => {
        const Dom = DOM_SPECS[r.key]
        const Rn = RN_SPECS[r.key]
        return (
          <View key={r.key} style={{ gap: 10 }}>
            <View
              style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10, flexWrap: 'wrap', paddingHorizontal: 6 }}
            >
              <Text
                role="heading"
                aria-level={2}
                style={{ fontFamily: FONT.uiBold, fontSize: 16, fontWeight: '700', color: t.on }}
              >
                {r.name}
              </Text>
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
                <VesselProvider palette={palette} scheme={scheme}>
                  {Rn ? <Rn /> : <P t={t}>Missing</P>}
                </VesselProvider>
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
      intro={`${names.length} glyphs — Material Symbols Rounded, outlined and filled, as inlined 24×24 paths (no icon font). Regenerate with npm run icons.`}
    >
      <Panes>
        <Pane t={t} label="React Native" pkg="@unspoken/vessel-ui-native · Icon (react-native-svg)">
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
