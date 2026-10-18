import { useState } from 'react'
import { Sec, Lane, Col, SubLabel } from './kit.web'
import {
  Check,
  Toggle,
  Slider,
  VolumeFader,
  RadioGroup,
  Breadcrumbs,
  TreeSelect,
  type TreeSection,
} from '@lazarus-ui/web'

const TREE: TreeSection[] = [
  {
    id: 'cpu',
    name: 'AMD Ryzen 7 7800X3D',
    icon: 'developer_board',
    total: 58,
    rows: [
      { path: 'hardware.cpu.temperature.core_tctl_tdie', name: 'Core (Tctl/Tdie)', value: '62°C' },
      { path: 'hardware.cpu.load.cpu_total', name: 'CPU total', value: '43%' },
      { path: 'hardware.cpu.power.package', name: 'Package power', value: '74 W' },
    ],
  },
  {
    id: 'gpu',
    name: 'AMD Radeon RX 9070 XT',
    icon: 'deployed_code',
    total: 44,
    rows: [
      { path: 'hardware.gpu.temperature.core', name: 'GPU core', value: '78°C' },
      { path: 'hardware.gpu.temperature.hotspot', name: 'Hotspot', value: '92°C' },
      { path: 'hardware.gpu.load.d3d', name: 'D3D 3D', value: '71%' },
    ],
  },
  {
    id: 'ssd',
    name: 'Samsung SSD 970 EVO Plus',
    icon: 'hard_drive',
    total: 22,
    rows: [
      { path: 'hardware.ssd0.temp.composite', name: 'Composite', value: '41°C' },
      { path: 'hardware.ssd0.smart.raw', name: 'SMART attributes', value: '29 attr', warn: true },
    ],
  },
]

// Gallery sections 11–16: checkbox, radio, toggle, slider, breadcrumbs, tree select.
export function S3() {
  const [c1, setC1] = useState(true)
  const [t1, setT1] = useState(true)
  const [t2, setT2] = useState(false)
  const [radio, setRadio] = useState('ptt')
  const [card, setCard] = useState('balanced')
  const [slider, setSlider] = useState(62)
  const [vol, setVol] = useState(100)
  const [cell, setCell] = useState(68)
  const [fader, setFader] = useState(100)
  const [crumb, setCrumb] = useState(['Telemetry', 'GPU', 'Temperature'])
  return (
    <>
      <Sec
        n="11"
        title="Checkbox"
        desc="22 · r6 · 2px border. Separate from the toggle: use it in lists and for Select all."
      >
        <Lane $end>
          <Col cap="on">
            <span onClick={() => setC1((v) => !v)} style={{ cursor: 'pointer', display: 'grid' }}>
              <Check on={c1} />
            </span>
          </Col>
          <Col cap="off">
            <Check on={false} />
          </Col>
          <Col cap="mixed">
            <Check on={false} mixed />
          </Col>
          <Col cap="required">
            <Check on={false} required />
          </Col>
          <Col cap="disabled">
            <span style={{ opacity: 0.4, display: 'grid' }}>
              <Check on={false} />
            </span>
          </Col>
          <Col cap="disabled on">
            <span style={{ opacity: 0.4, display: 'grid' }}>
              <Check on />
            </span>
          </Col>
        </Lane>
      </Sec>

      <Sec
        n="12"
        title="Radio button"
        desc="One choice from a short list. Radio cards when each option needs a description."
      >
        <Lane>
          <Col cap="list" w={220}>
            <RadioGroup
              value={radio}
              onChange={setRadio}
              items={[
                { value: 'ptt', label: 'Push to talk' },
                { value: 'always', label: 'Always on' },
                { value: 'off', label: 'Off' },
              ]}
            />
          </Col>
          <Col cap="radio cards" w={300}>
            <RadioGroup
              cards
              value={card}
              onChange={setCard}
              items={[
                { value: 'eco', label: 'Eco', sub: 'Poll twice a second' },
                { value: 'balanced', label: 'Balanced', sub: 'Four times a second' },
              ]}
            />
          </Col>
        </Lane>
      </Sec>

      <Sec
        n="13"
        title="Toggle"
        desc="52×32. The knob grows from 16 to 24 when on, and swells on press. For settings that apply at once."
      >
        <Lane $end>
          <Col cap="on" w={240}>
            <Toggle title="Start with Windows" sub="Launch on boot" on={t1} onToggle={() => setT1((v) => !v)} />
          </Col>
          <Col cap="off" w={240}>
            <Toggle title="Beta channel" on={t2} onToggle={() => setT2((v) => !v)} />
          </Col>
          <Col cap="disabled" w={240}>
            <Toggle title="Auto-detect games" on={false} onToggle={() => {}} disabled />
          </Col>
          <Col cap="row with label · card" w={320}>
            <Toggle
              card
              title="Keep screen awake"
              sub="While the deck is open"
              on={t1}
              onToggle={() => setT1((v) => !v)}
            />
          </Col>
        </Lane>
      </Sec>

      <Sec
        n="14"
        title="Slider"
        desc="Track 32 two-tone (--primary / --pc, asymmetric radii) with an end-stop dot; a 5×48 handle that thins while dragging and shows a value bubble above. Ticks + a detent, a wider labelled (Volume) form, and a compact pill (track 8, handle 3×24) for Cell size."
      >
        <Lane $end>
          <Col cap="default · ticks · drag for bubble" w={300}>
            <Slider
              min={0}
              max={200}
              step={5}
              value={slider}
              display={`${slider}%`}
              ticks={[0.5]}
              scale={['0%', '100%', '200%']}
              onChange={setSlider}
            />
          </Col>
          <Col cap="wider · Volume · >150 boosted" w={300}>
            <Slider
              min={0}
              max={200}
              step={5}
              value={vol}
              display={`${vol}%`}
              label="Volume"
              tone={vol > 150 ? 'var(--warn)' : undefined}
              ticks={[0.5]}
              scale={['0%', '100%', '200%']}
              onChange={setVol}
            />
          </Col>
          <Col cap="compact · Cell size" w={240}>
            <Slider
              min={48}
              max={96}
              step={2}
              value={cell}
              display={`${cell} pt`}
              compact
              icon="grid_view"
              onChange={setCell}
            />
          </Col>
        </Lane>
        <SubLabel>Fader · per-user volume on the phone</SubLabel>
        <Lane $end>
          <Col cap="default" w={260}>
            <VolumeFader name="Sasha" value={fader} onChange={setFader} />
          </Col>
          <Col cap="boosted · >150% --warn" w={260}>
            <VolumeFader name="Dima" value={165} onChange={() => {}} />
          </Col>
          <Col cap="muted · 0% --crit" w={260}>
            <VolumeFader name="Max" value={0} onChange={() => {}} />
          </Col>
          <Col cap="read-only" w={260}>
            <VolumeFader name="Yan" value={100} readOnly />
          </Col>
        </Lane>
      </Sec>

      <Sec
        n="15"
        title="Breadcrumbs"
        desc="Path back up a drill-down. A 32 back square (dim at the root), muted crumbs with the current one bold, a collapsed middle, crumb hover → --primary underline, and an open-next affordance."
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'flex-start' }}>
          <Col cap="root · back disabled">
            <Breadcrumbs path={['Telemetry']} canBack={false} />
          </Col>
          <Col cap="deep · click a crumb · open next">
            <Breadcrumbs
              path={crumb}
              onNavigate={(i) => setCrumb((p) => p.slice(0, i + 1))}
              onBack={() => setCrumb((p) => (p.length > 1 ? p.slice(0, -1) : p))}
              onDeeper={() => setCrumb((p) => [...p, 'Hotspot'])}
            />
          </Col>
          <Col cap="collapsed middle">
            <Breadcrumbs path={['Telemetry', 'GPU', 'Temperature', 'Hotspot']} collapse onBack={() => {}} />
          </Col>
        </div>
      </Sec>

      <Sec
        n="16"
        title="Tree select"
        desc="Hardware sections → sensors. Tri-state checkboxes roll up; counts show ticked/total. Rows that may stall polling carry a warning."
      >
        <Col cap="live · tri-state" w={460}>
          <TreeSelect sections={TREE} />
        </Col>
      </Sec>
    </>
  )
}
