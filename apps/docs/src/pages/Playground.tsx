// The customization playground: a seed colour, the three global knobs and a font, applied to a live preview through
// <ThemeScope> — and the exact code that produces it.
import {
  Badge,
  Button,
  Chip,
  createTheme,
  Grid,
  Progress,
  Row,
  Segmented,
  Select,
  Slider,
  Stack,
  Tabs,
  Text,
  TextField,
  ThemeScope,
  Toggle,
  View,
} from '@lazarus-ui/web'
import { useMemo, useState } from 'react'
import { Code } from '../live/Live'
import { useSite } from '../site'

const FONTS: Record<string, string> = {
  canon: '',
  system: 'system-ui, -apple-system, "Segoe UI", sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
  mono: 'ui-monospace, "JetBrains Mono", monospace',
}

function Preview() {
  return (
    <Stack gap={16}>
      <Tabs
        defaultValue="general"
        options={[
          { value: 'general', label: 'General' },
          { value: 'audio', label: 'Audio' },
          { value: 'video', label: 'Video' },
        ]}
      />
      <TextField label="Display name" defaultValue="Ada Lovelace" />
      <Row gap={8} wrap>
        <Chip label="Wi-Fi" icon="wifi" selected />
        <Chip label="Bluetooth" />
        <Badge tone="ok" icon="check">
          Synced
        </Badge>
      </Row>
      <Toggle title="Start with system" sub="Launch minimized to tray" defaultOn card />
      <Slider label="Volume" defaultValue={42} format={(v) => `${v}%`} />
      <Progress value={0.68} width="100%" />
      <Row gap={10}>
        <Button flex={1}>Save</Button>
        <Button flex={1} variant="outlined">
          Cancel
        </Button>
      </Row>
    </Stack>
  )
}

export function Playground() {
  const site = useSite()
  const [hue, setHue] = useState(265)
  const [chroma, setChroma] = useState(14)
  const [scale, setScale] = useState(100)
  const [fontScale, setFontScale] = useState(100)
  const [radius, setRadius] = useState(100)
  const [font, setFont] = useState('canon')
  const [scheme, setScheme] = useState<'dark' | 'light'>(site.scheme)

  const theme = useMemo(() => createTheme({ seed: { h: hue, c: chroma / 100 }, scheme }), [hue, chroma, scheme])
  const knobs = {
    scale: scale / 100,
    fontScale: fontScale / 100,
    radiusScale: radius / 100,
    fontFamily: FONTS[font] || undefined,
  }
  const code = [
    `const theme = createTheme({ seed: { h: ${hue}, c: ${(chroma / 100).toFixed(2)} }, scheme: '${scheme}' })`,
    '',
    '<LazarusProvider',
    '  theme={theme}',
    '  fonts',
    knobs.scale !== 1 && `  scale={${knobs.scale}}`,
    knobs.fontScale !== 1 && `  fontScale={${knobs.fontScale}}`,
    knobs.radiusScale !== 1 && `  radiusScale={${knobs.radiusScale}}`,
    knobs.fontFamily && `  fontFamily='${knobs.fontFamily}'`,
    '>',
    '  <App />',
    '</LazarusProvider>',
  ]
    .filter((l) => l !== false && l !== undefined)
    .join('\n')

  return (
    <Grid columns="minmax(0, 1fr) minmax(0, 1.1fr)" gap={20} className="pg">
      <style>{'@media (max-width: 860px) { .pg { grid-template-columns: minmax(0, 1fr) !important; } }'}</style>
      <Stack gap={18} padding={24} bg="s1" radius={28}>
        <Row justify="space-between">
          <Text as="h3" variant="subtitle">
            Theme
          </Text>
          <Segmented
            size={34}
            value={scheme}
            onChange={(v) => setScheme(v as 'dark' | 'light')}
            options={[
              { value: 'dark', label: 'Dark', icon: 'dark_mode' },
              { value: 'light', label: 'Light', icon: 'light_mode' },
            ]}
          />
        </Row>
        <View
          height={14}
          radius={7}
          aria-hidden
          style={{
            background: `linear-gradient(90deg, ${Array.from({ length: 13 }, (_, i) => `oklch(0.7 0.15 ${i * 30})`).join(', ')})`,
          }}
        />
        <Slider label="Seed hue" min={0} max={360} value={hue} onChange={setHue} format={(v) => `${v}°`} />
        <Slider
          label="Chroma"
          min={0}
          max={30}
          value={chroma}
          onChange={setChroma}
          format={(v) => (v / 100).toFixed(2)}
        />
        <Text as="h3" variant="subtitle" style={{ marginTop: 6 }}>
          Knobs
        </Text>
        <Slider
          label="Scale"
          min={75}
          max={130}
          step={5}
          value={scale}
          onChange={setScale}
          format={(v) => `${v / 100}×`}
        />
        <Slider
          label="Font scale"
          min={80}
          max={130}
          step={5}
          value={fontScale}
          onChange={setFontScale}
          format={(v) => `${v / 100}×`}
        />
        <Slider
          label="Radius scale"
          min={0}
          max={150}
          step={10}
          value={radius}
          onChange={setRadius}
          format={(v) => `${v / 100}×`}
        />
        <Select
          label="Font"
          floating
          value={font}
          onChange={setFont}
          options={Object.keys(FONTS).map((f) => ({ value: f, label: f[0].toUpperCase() + f.slice(1) }))}
        />
        <Button
          variant="text"
          icon="restart_alt"
          alignSelf="flex-start"
          onClick={() => {
            setHue(265)
            setChroma(14)
            setScale(100)
            setFontScale(100)
            setRadius(100)
            setFont('canon')
          }}
        >
          Reset
        </Button>
      </Stack>
      <Stack gap={16} minWidth={0}>
        <ThemeScope
          theme={theme}
          {...knobs}
          style={{ borderRadius: 28, padding: 28, boxShadow: '0 0 0 1px var(--outline)' }}
        >
          <Preview />
        </ThemeScope>
        <Code lang="tsx">{code}</Code>
      </Stack>
    </Grid>
  )
}
