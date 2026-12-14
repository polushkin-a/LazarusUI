import { Component, type ReactNode, useReducer } from 'react'
import { ScrollView, Text, View } from 'react-native'
import { Button, Chip, FONT, sizeLabel, Segmented, Stepper, Switch, type Theme } from '@lazarus-ui/native'
import { TileTextProvider } from '@lazarus-ui/tiles'
import { Section } from '../kit'
import { FieldEditor, Row } from './Editors'
import { ENTRIES } from './entries'
import {
  boxFor,
  type Entry,
  GROUPS,
  MAX_CELLS,
  MIN_CELLS,
  type RenderArgs,
  STRIP,
  type Values,
  visible,
} from './schema'
import { initial, MAX_CELL, MIN_CELL, reduce, valuesOf } from './state'
import { TEXT_MODES, textFor } from './texts'

/** A tile's render error, shown in its place instead of taking the page down. A new `again` (the words changed) tries
 * the tile again; the error is kept for the `again` it happened under, so the retry happens once, not twice. */
class Guard extends Component<
  { t: Theme; again: string; children: ReactNode },
  { error: string | null; at: string | null }
> {
  state = { error: null as string | null, at: null as string | null }
  static getDerivedStateFromError(e: unknown) {
    return { error: e instanceof Error ? e.message : String(e) }
  }
  static getDerivedStateFromProps(p: { again: string }, s: { at: string | null }) {
    return s.at === p.again ? null : { at: p.again, error: null }
  }
  render() {
    const { t } = this.props
    if (this.state.error === null) return this.props.children
    return (
      <View testID="gallery:error" style={{ padding: 12, borderRadius: 16, backgroundColor: t.critC }}>
        <Text style={{ fontFamily: FONT.monoReg, fontSize: 12, color: t.on }}>{this.state.error}</Text>
      </View>
    )
  }
}

/** English: the library's own words, nothing over them. */
const DEFAULT_WORDS = {}

/** A type's tile, drawn as a component so its errors land in the guard around it. */
function Draw({ entry, ...a }: RenderArgs & { entry: Entry }) {
  return <>{entry.render(a)}</>
}

/** One tile at a footprint and cell, captioned "w×h · px". */
function Specimen({
  t,
  entry,
  w,
  h,
  cell,
  v,
  mode,
}: {
  t: Theme
  entry: Entry
  w: number
  h: number
  cell: number
  v: Values
  mode: string
}) {
  const box = boxFor(w, h, cell)
  return (
    <View style={{ gap: 8 }}>
      <View testID={`gallery:tile:${entry.id}:${w}x${h}`} style={box}>
        {/* A new setting is a new tile (state seeded from a setting, like a picked mix, starts over); new words are
            the same tile, its page and open sheet kept. */}
        <Guard key={JSON.stringify([v, w, h, cell])} again={mode} t={t}>
          <Draw entry={entry} t={t} box={box} cell={cell} w={w} h={h} v={v} />
        </Guard>
      </View>
      <Text style={{ fontFamily: FONT.monoReg, fontSize: 11.5, color: t.onVar }}>
        {sizeLabel(w, h)} · {box.width}×{box.height}
      </Text>
    </View>
  )
}

function Card({ t, title, children, grow }: { t: Theme; title: string; children: ReactNode; grow?: boolean }) {
  return (
    <View
      style={{
        backgroundColor: t.bg,
        borderRadius: 28,
        borderWidth: 1,
        borderColor: t.outline,
        padding: 20,
        gap: 12,
        minWidth: 0,
        ...(grow ? { flexGrow: 1, flexBasis: 480 } : { width: 360, maxWidth: '100%' }),
      }}
    >
      <Text style={{ fontFamily: FONT.uiBold, fontSize: 16, fontWeight: '800', color: t.on }}>{title}</Text>
      {children}
    </View>
  )
}

/** The tile gallery: pick a tile type, set its footprint, cell, words and every one of its own settings. */
export function GallerySection({ t, entries = ENTRIES }: { t: Theme; entries?: Entry[] }) {
  const [s, dispatch] = useReducer(reduce, entries[0], initial)
  const entry = entries.find((e) => e.id === s.id) ?? entries[0]
  const v = valuesOf(s, entry)
  const group = entry.group
  const words = textFor(s.text)
  const preview = (
    <View style={{ gap: 22 }}>
      <ScrollView horizontal contentContainerStyle={{ paddingBottom: 4 }}>
        {/* Keyed by type: another type is a new tile, never this one's state with new props. */}
        <Specimen key={entry.id} t={t} entry={entry} w={s.w} h={s.h} cell={s.cell} v={v} mode={s.text} />
      </ScrollView>
      {s.strip ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 22, alignItems: 'flex-start' }}>
          {STRIP.map(([w, h]) => (
            <Specimen key={`${entry.id}:${w}x${h}`} t={t} entry={entry} w={w} h={h} cell={s.cell} v={v} mode={s.text} />
          ))}
        </View>
      ) : null}
    </View>
  )
  return (
    <Section
      t={t}
      title="Tile gallery"
      intro="Pick a tile type, then try it at any footprint and cell size, with the library's words, a partial Russian override or the pseudo-locale (every dictionary word in brackets), and every setting the type has."
    >
      <View style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {GROUPS.filter((g) => entries.some((e) => e.group === g)).map((g) => (
            <Chip
              key={g}
              t={t}
              label={g}
              selected={g === group}
              onClick={() => dispatch({ type: 'pick', entry: entries.find((e) => e.group === g) as Entry })}
            />
          ))}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {entries
            .filter((e) => e.group === group)
            .map((e) => (
              <Chip
                key={e.id}
                t={t}
                icon={e.icon}
                label={e.name}
                selected={e.id === entry.id}
                onClick={() => dispatch({ type: 'pick', entry: e })}
              />
            ))}
        </View>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 22, alignItems: 'flex-start' }}>
        <View style={{ gap: 22, width: 360, maxWidth: '100%' }}>
          <Card t={t} title="Tile">
            <Row t={t} label="Width, cells">
              <Stepper
                t={t}
                label="Width, cells"
                value={s.w}
                min={MIN_CELLS}
                max={MAX_CELLS}
                onChange={(w) => dispatch({ type: 'size', w })}
              />
            </Row>
            <Row t={t} label="Height, cells">
              <Stepper
                t={t}
                label="Height, cells"
                value={s.h}
                min={MIN_CELLS}
                max={MAX_CELLS}
                onChange={(h) => dispatch({ type: 'size', h })}
              />
            </Row>
            <Row t={t} label="Cell, px">
              <Stepper
                t={t}
                label="Cell, px"
                value={s.cell}
                min={MIN_CELL}
                max={MAX_CELL}
                step={2}
                onChange={(cell) => dispatch({ type: 'cell', cell })}
              />
            </Row>
            <Text style={{ fontFamily: FONT.uiMed, fontSize: 13.5, color: t.on }}>Text</Text>
            <Segmented
              t={t}
              size={36}
              options={TEXT_MODES.map((m) => ({ value: m, label: m }))}
              value={s.text}
              onChange={(mode) => dispatch({ type: 'text', mode })}
            />
            <Row t={t} label="Every size">
              <Switch t={t} active={s.strip} onValueChange={(on) => dispatch({ type: 'strip', on })} />
            </Row>
            <Button
              t={t}
              variant="tonal"
              size="small"
              icon="restart_alt"
              onClick={() => dispatch({ type: 'reset', entry })}
            >
              Reset {entry.name}
            </Button>
          </Card>
          <Card t={t} title={`${entry.name} settings`}>
            {visible(entry.fields, v).map((f) => (
              <FieldEditor
                key={`${entry.id}:${f.key}`}
                t={t}
                field={f}
                value={v[f.key]}
                onChange={(value) => dispatch({ type: 'set', field: f, value })}
              />
            ))}
          </Card>
        </View>
        <Card t={t} title={entry.name} grow>
          {/* Always the provider, so switching the words never remounts the tile. */}
          <TileTextProvider text={words ?? DEFAULT_WORDS}>{preview}</TileTextProvider>
        </Card>
      </View>
    </Section>
  )
}
