import { Text, View } from 'react-native'
import { FONT, Segmented, Slider, Stepper, type Theme, Toggle } from '@unspoken/vessel-ui-native'
import { P } from '../kit'
import { CELL_RANGE, demoDims, type GridSettings } from '../gridDemo'

/** The `rules` a host would pass for these settings, as code. */
function rulesCode(s: GridSettings): string {
  const custom = [
    s.perPage > 0 ? `maxPerPage(${s.perPage})` : null,
    s.clearCorner ? 'keepClear({ x: 0, y: 0, w: 1, h: 1 })' : null,
    s.small ? 'maxSize(2, 2)' : null,
  ].filter(Boolean)
  return [
    '<GridView /* or GridCanvas */',
    `  cols={${demoDims(s).cols}} rows={${demoDims(s).rows}} cell={${s.cell}}`,
    `  rules={{ swap: ${s.swap}, push: ${s.push}, compact: '${s.compact}', respectLocked: ${s.respectLocked},`,
    `    custom: [${custom.join(', ')}] }}  // a rule of your own: (ctx) => boolean`,
    '/>',
  ].join('\n')
}

function Group({ t, title, children }: { t: Theme; title: string; children: React.ReactNode }) {
  return (
    <View style={{ flexBasis: 280, flexGrow: 1, gap: 6, backgroundColor: t.s1, borderRadius: 24, padding: 16 }}>
      <Text style={{ fontFamily: FONT.uiBold, fontSize: 14, color: t.on }}>{title}</Text>
      {children}
    </View>
  )
}

/** The grid page's settings, shared by both grids: the phone, the cell size, and the collision rules. */
export function GridControls({
  t,
  s,
  onChange,
}: {
  t: Theme
  s: GridSettings
  onChange: (next: GridSettings) => void
}) {
  const set = (patch: Partial<GridSettings>) => onChange({ ...s, ...patch })
  const { cols, rows } = demoDims(s)
  return (
    <View style={{ gap: 16 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16, alignItems: 'flex-start' }}>
        <Group t={t} title="Phone">
          <Segmented
            t={t}
            options={[
              { value: 'portrait', label: 'Portrait' },
              { value: 'landscape', label: 'Landscape' },
            ]}
            value={s.landscape ? 'landscape' : 'portrait'}
            onChange={(v) => set({ landscape: v === 'landscape' })}
          />
          <Slider
            t={t}
            label="Cell size"
            min={CELL_RANGE.min}
            max={CELL_RANGE.max}
            step={4}
            value={s.cell}
            display={`${s.cell} px · ${cols}×${rows}`}
            onChange={(cell) => set({ cell })}
          />
          <P t={t}>
            Turning the phone or changing the cell re-fits the same layout (core refitLayout): tiles keep their page
            where they fit and spill onto the next one where they don't.
          </P>
        </Group>
        <Group t={t} title="Built-in rules">
          <Toggle
            t={t}
            label="Swap"
            sub="one tile in the way trades places"
            on={s.swap}
            onChange={(swap) => set({ swap })}
          />
          <Toggle
            t={t}
            label="Push"
            sub="tiles in the way step aside; off: a drop on a tile is refused"
            on={s.push}
            onChange={(push) => set({ push })}
          />
          <Toggle
            t={t}
            label="Respect locked"
            sub="no drop may shift the locked Time tile"
            on={s.respectLocked}
            onChange={(respectLocked) => set({ respectLocked })}
          />
          <Text style={{ fontFamily: FONT.monoReg, fontSize: 12, color: t.onVar }}>compact the gaps a drop leaves</Text>
          <Segmented
            t={t}
            options={[
              { value: 'auto', label: 'When it saves a page' },
              { value: 'always', label: 'Always' },
              { value: 'never', label: 'Never' },
            ]}
            value={s.compact}
            onChange={(v) => set({ compact: v as GridSettings['compact'] })}
          />
        </Group>
        <Group t={t} title="Custom rules">
          <Toggle
            t={t}
            label="Tiles per page"
            sub={s.perPage > 0 ? `maxPerPage(${s.perPage})` : 'no limit'}
            on={s.perPage > 0}
            onChange={(on) => set({ perPage: on ? 6 : 0 })}
          />
          {s.perPage > 0 ? (
            <Stepper
              t={t}
              aria-label="Tiles per page"
              value={s.perPage}
              min={1}
              max={20}
              onChange={(perPage) => set({ perPage })}
            />
          ) : null}
          <Toggle
            t={t}
            label="Keep the corner clear"
            sub="keepClear: no tile may come onto a page's top-left cell"
            on={s.clearCorner}
            onChange={(clearCorner) => set({ clearCorner })}
          />
          <Toggle
            t={t}
            label="Small tiles only"
            sub="maxSize(2, 2): no move or resize past 2×2"
            on={s.small}
            onChange={(small) => set({ small })}
          />
        </Group>
      </View>
      <View style={{ backgroundColor: t.s1, borderRadius: 24, padding: 20 }}>
        <P t={t} mono>
          {rulesCode(s)}
        </P>
      </View>
    </View>
  )
}
