// The cases of gestures.mjs with a <form> in them, and the frame of every case.
import {
  Button,
  Combobox,
  DatePicker,
  DropArea,
  Menu,
  NumberField,
  Select,
  Stepper,
  TextField,
  TimePicker,
} from '@unspoken/vessel-ui'
import { type ReactNode, useState } from 'react'

/** What a case reports stands in #out, as JSON. */
export function Page({ out, children }: { out: unknown; children: ReactNode }) {
  return (
    <div style={{ padding: 16, height: 3000 }}>
      <output id="out">{JSON.stringify(out)}</output>
      {children}
    </div>
  )
}

export function Fields() {
  const [off, setOff] = useState(false)
  const [sent, setSent] = useState<string[]>([])
  // Turned off and on by the script, with nothing pressed, as by an answer of a server.
  Object.assign(window, { turn: setOff })
  return (
    <Page out={{ off, sent }}>
      <TextField label="Note" />
      <form
        onSubmit={(e) => {
          e.preventDefault()
          setSent([...sent, [...new FormData(e.currentTarget).values()].join()])
        }}
      >
        <fieldset disabled={off}>
          <Select label="Kind" options={[{ value: 'a', label: 'Alpha' }]} />
          <TimePicker name="at" label="At" required locale="en-GB" />
        </fieldset>
        <NumberField name="n" label="Sum" defaultValue={1235} locale="en-US" />
        <Stepper name="s" label="Count" defaultValue={3} />
      </form>
    </Page>
  )
}

export function RequiredFields() {
  const [sent, setSent] = useState<string[]>([])
  return (
    <Page out={{ sent }}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          setSent([...sent, [...new FormData(e.currentTarget).values()].join()])
        }}
      >
        <NumberField name="sum" label="Sum" defaultValue={12} required />
        <Combobox
          name="kind"
          label="Kind"
          options={[
            { value: 'a', label: 'Alpha' },
            { value: 'b', label: 'Beta' },
          ]}
          defaultValue="a"
          required
        />
        <Button type="submit">Send</Button>
      </form>
    </Page>
  )
}

export function Forms() {
  const [sent, setSent] = useState<string[]>([])
  const [names, setNames] = useState(['One', 'Two', 'Three'])
  const [files, setFiles] = useState(0)
  return (
    <Page out={{ sent, files }}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          setSent([...sent, String(new FormData(e.currentTarget).get('day'))])
        }}
      >
        <DatePicker id="day" name="day" label="Day" locale="en-GB" />
        <Button type="submit">Send</Button>
      </form>
      <DropArea id="off" title="Off" state="disabled" onFiles={() => setFiles(files + 1)} />
      <DropArea id="on" title="On" onFiles={() => setFiles(files + 1)} />
      <Menu items={names.map((label) => ({ label, onClick: () => setNames(names.filter((n) => n !== label)) }))} />
    </Page>
  )
}
