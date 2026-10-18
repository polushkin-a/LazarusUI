import { useState } from 'react'
import { Sec, Lane, Col } from './kit.web'
import { TextField, TextArea, SecretField, SearchBar, Stepper, Select, IconGrid, MultiSelect } from '@lazarus-ui/web'

const ICONS = [
  'speed',
  'thermostat',
  'memory',
  'bolt',
  'wifi',
  'album',
  'mic',
  'headset',
  'sports_esports',
  'terminal',
  'language',
  'schedule',
]

// Gallery sections 04–10: text input, secret field, textarea, stepper, search, select, icon select.
export function S2() {
  const [a, setA] = useState('cs2.exe')
  const [b, setB] = useState('42')
  const [area, setArea] = useState('Good luck, have fun!')
  const [secret, setSecret] = useState('8f3a1c9e72b4')
  const [search, setSearch] = useState('frame')
  const [step, setStep] = useState(250)
  const [stepMin, setStepMin] = useState(100)
  const [sel, setSel] = useState('line')
  const [pick, setPick] = useState('copy')
  const [app, setApp] = useState('cs2')
  const [icon, setIcon] = useState('speed')
  const [multi, setMulti] = useState<string[]>(['pixel'])
  return (
    <>
      <Sec
        n="04"
        title="Text input"
        desc="h44·r14·--s2. Hover lifts to --s3; focus and error draw a 2px inner ring. Carries a leading icon, a suffix unit, a max-length counter and a disabled state."
      >
        <Lane $end>
          <Col cap="with helper" w={240}>
            <TextField label="Tile name" value={a} onChange={setA} helper="Shown under the tile" />
          </Col>
          <Col cap="required · error" w={240}>
            <TextField label="Page name" required value={b} error="Max 18 characters" onChange={setB} />
          </Col>
          <Col cap="live · max 18" w={240}>
            <TextField label="Live input" value={a} maxLength={18} onChange={setA} />
          </Col>
        </Lane>
        <Lane $end>
          <Col cap="leading icon" w={240}>
            <TextField label="Open URL" icon="link" value="twitch.tv/lazarus" onChange={() => {}} />
          </Col>
          <Col cap="suffix unit" w={150}>
            <TextField label="Interval" suffix="ms" value="500" onChange={() => {}} />
          </Col>
          <Col cap="disabled" w={240}>
            <TextField label="Tile name" value="Main rig" disabled onChange={() => {}} />
          </Col>
        </Lane>
      </Sec>

      <Sec
        n="05"
        title="Secret field"
        desc="For plugin credentials. Once set it shows the first 4 characters and dots, with Edit and Remove — all inside the field."
      >
        <Lane>
          <Col cap="empty" w={300}>
            <SecretField label="Client ID" value="" onChange={() => {}} placeholder="Paste from the dashboard" />
          </Col>
          <Col cap="set · masked, first 4 chars" w={300}>
            <SecretField label="Client secret" value={secret} onChange={setSecret} />
          </Col>
          <Col cap="editing · reveal toggle" w={300}>
            <SecretField
              label="Client secret"
              value="8f3a1c9e72b4"
              onChange={() => {}}
              defaultEditing
              helper="Stays on this PC"
            />
          </Col>
        </Lane>
      </Sec>

      <Sec
        n="06"
        title="Textarea"
        desc="Multi-line text, used by Type text. Counter appears on focus; errors draw a crit ring."
      >
        <Lane>
          <Col cap="rest · focus for counter" w={300}>
            <TextArea
              label="Type text"
              max={500}
              value={area}
              onChange={setArea}
              placeholder="Text to type on the PC…"
            />
          </Col>
          <Col cap="error" w={300}>
            <TextArea label="Type text" value="" onChange={() => {}} error="Text can't be empty" />
          </Col>
        </Lane>
      </Sec>

      <Sec
        n="07"
        title="Numeric stepper"
        desc="− value + on a pill. Buttons dim at the limits; tapping the value lets you type; the whole pill dims when disabled."
      >
        <Lane $end>
          <Col cap="default">
            <Stepper value={step} min={100} max={2000} step={50} suffix="ms" onChange={setStep} />
          </Col>
          <Col cap="at min · − dim">
            <Stepper value={stepMin} min={100} max={2000} step={50} suffix="ms" onChange={setStepMin} />
          </Col>
          <Col cap="at max · + dim">
            <Stepper value={2000} min={100} max={2000} step={50} suffix="ms" onChange={() => {}} />
          </Col>
          <Col cap="disabled">
            <Stepper value={68} min={0} max={100} suffix="pt" disabled onChange={() => {}} />
          </Col>
        </Lane>
      </Sec>

      <Sec n="08" title="Search bar" desc="h42 pill. Shows a match count and a clear button while typing.">
        <Lane>
          <Col cap="typing · match count" w={320}>
            <SearchBar value={search} matches={4} onChange={setSearch} />
          </Col>
          <Col cap="empty" w={320}>
            <SearchBar value="" onChange={() => {}} placeholder="Search sensors… name or path" />
          </Col>
        </Lane>
      </Sec>

      <Sec
        n="09"
        title="Select"
        desc="Opens an --s3 sheet; the selected row is a right check in --primary, only the hovered row fills. Options can carry shortcut hints, group headers and disabled rows; the select itself shows errors and a dependent/disabled state."
      >
        <Lane>
          <Col cap="grouped · hints · disabled row" w={240}>
            <Select
              value={pick}
              placeholder="Shortcut preset"
              onPick={setPick}
              options={[
                { value: 'copy', label: 'Copy', hint: 'Ctrl C', group: 'Editing' },
                { value: 'paste', label: 'Paste', hint: 'Ctrl V', group: 'Editing' },
                { value: 'snap', label: 'Snap left', hint: 'Win ←', group: 'Window' },
                { value: 'region', label: 'Region', hint: 'Win ⇧ S', group: 'Screenshots' },
                { value: 'opera', label: 'Opera GX · not installed', disabled: true, group: 'Window' },
              ]}
            />
          </Col>
          <Col cap="live · simple" w={240}>
            <Select
              value={sel}
              placeholder="Chart type"
              onPick={setSel}
              options={[
                { value: 'line', label: 'Line', icon: 'monitoring' },
                { value: 'bar', label: 'Bars', icon: 'bolt' },
                { value: 'area', label: 'Area', icon: 'insights' },
              ]}
            />
          </Col>
          <Col cap="error" w={240}>
            <Select
              value=""
              placeholder="Device not found"
              onPick={() => {}}
              options={[]}
              error="Arctis Nova is unplugged"
            />
          </Col>
          <Col cap="dependent · disabled" w={240}>
            <Select
              value=""
              placeholder="Pick a server first"
              onPick={() => {}}
              options={[]}
              disabled
              note="Choose a server above"
            />
          </Col>
          <Col cap="searchable · Browse" w={300}>
            <Select
              searchable
              onBrowse={() => {}}
              value={app}
              placeholder="Application"
              onPick={setApp}
              options={[
                { value: 'cs2', label: 'Counter-Strike 2', icon: 'sports_esports' },
                { value: 'discord', label: 'Discord', icon: 'tag' },
                { value: 'spotify', label: 'Spotify', icon: 'album' },
                { value: 'obs', label: 'OBS Studio', icon: 'videocam' },
                { value: 'chrome', label: 'Chrome', icon: 'language' },
              ]}
            />
          </Col>
        </Lane>
      </Sec>

      <Sec
        n="10"
        title="Icon select"
        desc="44px glyph cells; the selected cell is --pc-filled with a 2px --primary ring (rest r12 → selected r14). A dashed cell adds a custom image or emoji; cells can be disabled."
      >
        <Lane>
          <Col cap="live · custom cell" w={300}>
            <IconGrid icons={ICONS} value={icon} onPick={setIcon} onUpload={() => {}} disabledIcons={['schedule']} />
          </Col>
        </Lane>
      </Sec>

      <Sec
        n="10b"
        title="Multiselect"
        desc="An --s2 card with a Select-all header + checkbox rows; the current item carries an In-use badge."
      >
        <Lane>
          <Col cap="select all · in use" w={320}>
            <MultiSelect
              items={[
                { value: 'pixel', name: 'Pixel 9', sub: 'Connected now', current: true },
                { value: 'iphone', name: 'iPhone 15', sub: 'Last seen 2 days ago' },
              ]}
              selected={multi}
              onToggle={(v) => setMulti((m) => (m.includes(v) ? m.filter((x) => x !== v) : [...m, v]))}
              onAll={() => setMulti((m) => (m.length === 2 ? [] : ['pixel', 'iphone']))}
              countLabel={`${multi.length} of 2`}
            />
          </Col>
        </Lane>
      </Sec>
    </>
  )
}
