// `scale` and `fontScale` of the VesselProvider reach every size of every control: each number of a control's styles is
// compared between two providers.
import { cleanup, fireEvent, render } from '@testing-library/react'
import type { ReactElement } from 'react'
import { expect, it } from 'vitest'
import { layout } from '../../vite/layout'
import { PageDots } from '../grid'
import * as v from '../index'
import { useVesselTheme, VesselProvider, type VesselProviderProps } from './VesselProvider'

const Dots = () => <PageDots t={useVesselTheme()} count={2} page={0} onPageChange={() => {}} />
const opts = [
  { value: 'a', label: 'One', icon: 'mic', sub: 'Below', hint: 'H', group: 'G' },
  { value: 'b', label: 'Two', sub: 'Below' },
]
const field = { label: 'Name', helper: 'Why', icon: 'mic', required: true }
const column = { key: 'n', title: 'Name', sortable: true }
const row = { path: 'p', name: 'Row', warn: true, value: '1' }

const SCENES: Record<string, ReactElement> = {
  buttons: (
    <>
      {(['default', 'medium', 'small'] as const).map((size) => (
        <v.Button key={size} size={size} variant="outlined" icon="mic" iconEnd="add" loading={size === 'medium'}>
          Go
        </v.Button>
      ))}
      <v.IconButton icon="mic" />
      <v.IconButton icon="mic" size={30} iconSize={12} selected />
      <v.Fab />
      <v.Chip label="x" icon="mic" count={3} />
      <v.Chip label="x" selected onRemove={() => {}} />
      <v.Link href="#a" size={14} external>
        Link
      </v.Link>
    </>
  ),
  choices: (
    <>
      <v.Segmented options={opts} {...field} />
      <v.Tabs options={opts} />
      <v.ScrollableTabs options={opts.map((o) => ({ ...o, count: 3 }))} />
      <v.ConnectedGroup options={opts} />
      <v.RadioGroup options={opts} value="a" />
      <v.RadioGroup options={opts} value="a" cards />
      <v.RadioGroup options={opts} value="a" row />
      <v.Toggle label="x" sub="y" error="No" />
      <v.Toggle label="x" card on />
      <v.Switch />
      <v.Check label="x" on />
      <v.MultiSelect options={opts} value={['a']} />
      <v.IconGrid icons={['mic']} value="mic" onUpload={() => {}} />
      <v.FloatingTabBar options={opts.map((o) => ({ ...o, icon: 'mic' }))} value="a" onChange={() => {}} />
      <v.Breadcrumbs path={['A', 'B']} onBack={() => {}} />
      <v.Pagination count={9} />
      <v.PageStrip count={2} page={0} onPageChange={() => {}} onAdd={() => {}} />
      <Dots />
    </>
  ),
  fields: (
    <>
      <v.TextField {...field} />
      <v.TextArea {...field} />
      <v.NumberField {...field} />
      <v.DatePicker {...field} />
      <v.DateRangePicker {...field} />
      <v.TimePicker {...field} />
      <v.Combobox {...field} options={opts} defaultOpen />
      <v.Select {...field} options={opts} value="a" defaultOpen searchable onBrowse={() => {}} />
      <v.SecretField {...field} value="secret" />
      <v.SecretField defaultValue="secret" defaultEditing />
      <v.SearchBar defaultValue="x" />
      <v.FieldLabel label="x" kind="y" />
      <v.FieldText />
      <v.Note>x</v.Note>
      <v.Stepper {...field} suffix="%" />
      <v.PathField value="/a" onBrowse={() => {}} />
      <v.DropArea />
      <v.DropArea state="uploading" progress={0.5} sub="y" />
      <v.ShortcutRecorder combo={['A', 'B']} conflict="x" onChange={() => {}} />
      <v.ShortcutRecorder combo={[]} onChange={() => {}} />
      <v.Calendar />
      <v.RangeCalendar defaultValue={['2026-03-01', '2026-03-05']} />
      <v.TreeSelect
        sections={[{ id: 's', name: 'S', icon: 'mic', total: 2, rows: [row, { ...row, path: 'q', group: 'G' }] }]}
      />
    </>
  ),
  sliders: (
    <>
      <v.Slider label="x" value={50} marks={[{ value: 0, label: 'a' }, 50, { value: 70, label: 'b' }]} />
      <v.Slider value={50} compact icon="mic" />
      <v.Slider value={50} inline />
      <v.HueSlider label="x" value={50} />
      <v.Fader label="x" value={50} readOnly />
      <v.RangeSlider label="x" value={[20, 50]} readout />
    </>
  ),
  surfaces: (
    <>
      <v.Card title="x" sub="y" icon="mic" media={<i />} footer={<i />}>
        Text
      </v.Card>
      <v.ListRow icon="mic" title="x" sub="y" chevron />
      <v.Menu items={[{ label: 'x', icon: 'mic', shortcut: 'K' }, { divider: true }]} />
      <v.Menu items={[{ heading: 'x' }, { label: 'x', checked: true }, { label: 'x', items: [] }]} />
      <v.EmptyState icon="mic" title="x" text="y" />
      <v.Alert title="x" action={{ label: 'x', onClick: () => {} }} onClose={() => {}}>
        Text
      </v.Alert>
      <v.Accordion items={[{ value: 'a', title: 'x', sub: 'y', icon: 'mic', content: 'Text' }]} defaultValue={['a']} />
      <v.Toast title="x" text="y" action={{ label: 'x', onClick: () => {} }} onClose={() => {}} />
      <v.Avatar name="Ann Lee" status="online" />
      <v.Avatar shape="square" size={30} status="online" />
      <v.AvatarGroup max={1}>
        <v.Avatar name="A" />
        <v.Avatar name="B" />
      </v.AvatarGroup>
      <v.Badge icon="mic">3</v.Badge>
      <v.Badge compact>3</v.Badge>
      <v.StatusDot>x</v.StatusDot>
      <v.Progress value={0.5} />
      <v.Skeleton />
      <v.WaveProgress />
      <v.Loader />
      <v.Loader container />
      <v.Table columns={[column]} rows={[{ id: 'a', n: 1 }]} selectable pageSize={1} total={3} caption="x" />
      <v.Table columns={[column]} rows={[]} dense />
    </>
  ),
  layers: (
    <>
      <v.Dialog open title="x" text="y" icon="mic" />
      <v.Dialog open inline title="x" text="y" />
      <v.Drawer open onClose={() => {}} title="x" footer={<i />} hideClose={false}>
        Text
      </v.Drawer>
      <v.Drawer open onClose={() => {}} title="x" side="bottom">
        Text
      </v.Drawer>
    </>
  ),
}

const KEYS = (
  'width height minWidth minHeight maxWidth maxHeight paddingTop paddingRight paddingBottom paddingLeft marginTop ' +
  'marginRight marginBottom marginLeft top right bottom left rowGap columnGap borderTopLeftRadius fontSize lineHeight ' +
  'letterSpacing'
).split(' ') as (keyof CSSStyleDeclaration)[]

/** Every size in `node` drawn under a provider: `[where, key, number]`. */
function sizes(node: ReactElement, knobs: Partial<VesselProviderProps>) {
  const props = { palette: 'palenight', scheme: 'dark', ...knobs } as VesselProviderProps
  render(
    <VesselProvider {...props}>
      <div id="page">{node}</div>
    </VesselProvider>,
  )
  for (const e of document.querySelectorAll('[role="radiogroup"] > div')) if (!e.childElementCount) layout(e, 1000, 100)
  for (const e of document.querySelectorAll('[aria-expanded="false"]')) fireEvent.click(e)
  const out: [string, string, number][] = []
  for (const e of document.body.querySelectorAll('*')) {
    if (e.closest('defs, i') || e.id === 'page') continue
    const style = getComputedStyle(e)
    const where = `<${e.tagName.toLowerCase()}> ${(e.getAttribute('aria-label') ?? e.textContent ?? '').slice(0, 20)}`
    for (const k of KEYS) {
      const n = /^-?[\d.]+px$/.test(String(style[k])) ? Number.parseFloat(String(style[k])) : 0
      if (n) out.push([where, String(k), n])
    }
  }
  cleanup()
  return out
}
const LEFT_OVER =
  /^(left (6 14|22 46)|(width|height) 159.8\d+ 153.1\d+|borderTopLeftRadius (21 43|999 999)|padding\w+ 24 24|marginTop 48 48)$/
/** Letters in a circle of a set size keep to it, as on the web. */
const AVATAR = /> (AL|A|\u200E\+1) fontSize/
const TEXT = /fontSize|lineHeight|letterSpacing/

for (const [name, node] of Object.entries(SCENES)) {
  it(`${name}: scale multiplies every size, fontScale the text alone`, () => {
    const plain = sizes(node, {})
    expect(plain.length).toBeGreaterThan(30)
    const wrong = (knobs: Partial<VesselProviderProps>, by: (key: string) => number) =>
      sizes(node, knobs).flatMap(([where, k, n], i) => {
        const was = plain[i]?.[2] as number
        // A line stays 1 thick; the 16 is that of the page, for an element with no text of its own.
        const same = (was === 1 && /eight|idth/.test(k)) || (was === 16 && k === 'fontSize')
        // Next to a line, or by what the screen leaves (the cells of a grid of icons, the edges of a layer), not twice.
        const near = by(k) === 2 && LEFT_OVER.test(`${k} ${was} ${n}`)
        return Math.abs(n - was * by(k)) < 0.01 || (same && n === was) || near ? [] : [`${where} ${k}: ${was} → ${n}`]
      })
    expect(wrong({ scale: 2 }, () => 2)).toEqual([])
    expect(wrong({ fontScale: 2 }, (k) => (TEXT.test(k) ? 2 : 1)).filter((w) => !AVATAR.test(w))).toEqual([])
  })
}
