import { useState } from 'react'
import { Sec, Lane, Col } from './kit.web'
import { PathField, DropArea, ShortcutRecorder, CsvRecorder } from '@lazarus-ui/web'

// Gallery sections 17–20: folder/file select, drop area, shortcut recorder, CSV recorder.
export function S4() {
  const [folder, setFolder] = useState('')
  const [combo, setCombo] = useState<string[]>([])
  return (
    <>
      <Sec
        n="17"
        title="Folder & file select"
        desc="Path field with a leading folder glyph and a Browse square. Accepts a dropped folder; shows an error ring when the path is invalid."
      >
        <Lane>
          <Col cap="empty · live drop" w={320}>
            <PathField
              value={folder}
              onBrowse={() => setFolder('C:\\Users\\yan\\Pictures\\Lazarus')}
              onDropPath={setFolder}
            />
          </Col>
          <Col cap="filled" w={320}>
            <PathField value="C:\\Users\\yan\\Pictures\\Lazarus" onBrowse={() => {}} />
          </Col>
          <Col cap="invalid path" w={320}>
            <PathField value="D:\\Captures" error="Folder not found" onBrowse={() => {}} />
          </Col>
          <Col cap="file variant" w={320}>
            <PathField value="notes\\setup-checklist.txt" glyph="description" onBrowse={() => {}} />
          </Col>
          <Col cap="drag over" w={320}>
            <PathField value="" dragOver onBrowse={() => {}} />
          </Col>
        </Lane>
      </Sec>

      <Sec
        n="18"
        title="Drop area"
        desc="Install plugins by dropping a folder or archive. Idle, drag-over (scale 1.02), uploading, success and error states."
      >
        <Lane>
          <Col cap="idle · live" w={300}>
            <DropArea onFiles={() => {}} onClick={() => {}} />
          </Col>
          <Col cap="drag over" w={300}>
            <DropArea state="over" sub="spotify-plugin.zip" />
          </Col>
          <Col cap="uploading" w={300}>
            <DropArea state="uploading" title="Installing spotify-plugin.zip" progress={0.64} />
          </Col>
          <Col cap="success" w={300}>
            <DropArea state="success" title="Spotify 1.4 installed" sub="Finish setup to connect" />
          </Col>
          <Col cap="error" w={300}>
            <DropArea state="error" title="Not a plugin" sub="manifest.json is missing" />
          </Col>
          <Col cap="disabled" w={300}>
            <DropArea state="disabled" />
          </Col>
        </Lane>
      </Sec>

      <Sec
        n="19"
        title="Shortcut recorder"
        desc="Records a key combo. Click to arm, then press keys — they show as keycaps. Conflicts with other apps warn but do not block."
      >
        <Lane>
          <Col cap="live · click and press" w={300}>
            <ShortcutRecorder combo={combo} onChange={setCombo} />
          </Col>
          <Col cap="recorded · re-record / clear" w={300}>
            <ShortcutRecorder combo={['Ctrl', 'Shift', 'K']} onChange={() => {}} />
          </Col>
          <Col cap="conflict" w={300}>
            <ShortcutRecorder
              combo={['Ctrl', 'Shift', 'M']}
              onChange={() => {}}
              conflict="Also used by Discord · Toggle mute"
            />
          </Col>
          <Col cap="disabled" w={300}>
            <ShortcutRecorder combo={[]} disabled onChange={() => {}} />
          </Col>
        </Lane>
      </Sec>

      <Sec
        n="20"
        title="CSV recorder"
        desc="The Telemetry diagnostic log. While recording the card turns --crit-c, a timer and a moving wave appear, and the button squares off into Stop & save."
      >
        <Col cap="live · press record" w={360}>
          <CsvRecorder />
        </Col>
      </Sec>
    </>
  )
}
